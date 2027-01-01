import { SpotifyArtist, SpotifyTrack } from '@/lib/types';
import { calculateDiscoveryScore } from '@/lib/discoveryScore';
import { buildPriceHistory, derivePercentChangeFromHistory, nameSeed } from '@/lib/stockPrice';
import { findCatalogArtist } from './catalog';
import { getLastFmArtistInfo } from './lastfm';

let cachedToken: { token: string; expiresAt: number } | null = null;

function getSpotifyCredentials() {
  const clientId = (process.env.SPOTIFY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.SPOTIFY_CLIENT_SECRET || '').trim();
  return { clientId, clientSecret };
}

export async function getSpotifyToken(): Promise<string | null> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId || !clientSecret || clientId.includes('your_')) {
    return null;
  }

  try {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      cache: 'no-store',
    });

    if (!response.ok) return null;

    const data = await response.json();
    cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    };
    return cachedToken.token;
  } catch {
    return null;
  }
}

export async function searchSpotifyArtistsLive(
  query: string,
  limit = 20
): Promise<SpotifyArtist[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const token = await getSpotifyToken();
  if (!token) return [];

  try {
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=artist&q=${encodeURIComponent(q)}&limit=${limit}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
    );
    if (!res.ok) return [];

    const data = await res.json();
    const items = data.artists?.items || [];
    if (items.length === 0) return [];

    const mapped: SpotifyArtist[] = await Promise.all(
      items.map(async (art: {
        id: string;
        name: string;
        images?: { url: string; height?: number; width?: number }[];
        genres?: string[];
        followers?: { total: number };
        popularity?: number;
        external_urls?: { spotify: string };
      }) => {
        const followers = art.followers?.total || 50000;
        const popularity = art.popularity || 50;
        const seed = nameSeed(art.name || String(followers));
        const lastFmInfo = await getLastFmArtistInfo(art.name);
        const listeners = lastFmInfo.listeners || followers;
        const playcount = lastFmInfo.playcount || Math.max(followers * 8, 10000);
        const discovery = calculateDiscoveryScore(listeners, playcount, popularity, seed);
        const history = buildPriceHistory(discovery.initialPrice, 7, seed);
        const percentChange = derivePercentChangeFromHistory(history, discovery.initialPrice);

        return {
          id: art.id,
          name: art.name,
          images: art.images || [],
          imageUrl: art.images?.[0]?.url || undefined,
          genres: art.genres || [],
          followers: { total: followers },
          listeners,
          playcount,
          popularity,
          discoveryScore: discovery.score,
          badge: discovery.badge,
          price: discovery.initialPrice,
          percentChange,
          external_urls: art.external_urls,
        };
      })
    );

    mapped.sort((a, b) => (b.price || 0) - (a.price || 0));
    return mapped;
  } catch {
    return [];
  }
}

export async function getSpotifyArtistById(artistId: string): Promise<SpotifyArtist | null> {
  const token = await getSpotifyToken();
  if (!token) return null;

  try {
    const res = await fetch(`https://api.spotify.com/v1/artists/${encodeURIComponent(artistId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const art = await res.json();
    return {
      ...art,
      imageUrl: art.images?.[0]?.url,
    } as SpotifyArtist;
  } catch {
    return null;
  }
}

export async function getSpotifyArtistByName(name: string): Promise<SpotifyArtist | null> {
  const token = await getSpotifyToken();
  if (!token) return null;

  try {
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=artist&q=${encodeURIComponent(name)}&limit=5`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const items = data.artists?.items || [];
    if (!items.length) return null;
    const match =
      items.find((a: { name?: string }) => a.name?.toLowerCase() === name.toLowerCase()) ||
      items[0];
    return {
      ...match,
      imageUrl: match.images?.[0]?.url,
    } as SpotifyArtist;
  } catch {
    return null;
  }
}

export async function getSpotifyTopTracks(
  artistId: string,
  artistNameHint?: string
): Promise<SpotifyTrack[]> {
  const token = await getSpotifyToken();
  if (!token) return [];

  let spotifyId = artistId;
  const artistName =
    artistNameHint ||
    (artistId.startsWith('name:') ? artistId.slice(5) : findCatalogArtist(artistId)?.name);

  if (artistId.startsWith('artist-') || artistId.startsWith('name:') || artistNameHint) {
    if (artistName) {
      const found = await getSpotifyArtistByName(artistName);
      if (found?.id) spotifyId = found.id;
    }
  }

  if (!spotifyId.startsWith('artist-') && !spotifyId.startsWith('name:')) {
    try {
      const res = await fetch(
        `https://api.spotify.com/v1/artists/${encodeURIComponent(spotifyId)}/top-tracks?market=US`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json();
        const tracks = (data.tracks || []) as SpotifyTrack[];
        if (tracks.length > 0) return tracks;
      }
    } catch {
      // fall through to track search fallback
    }
  }

  // Fallback for Spotify apps where /artists/{id}/top-tracks returns 403
  if (artistName) {
    try {
      const q = `artist:${artistName}`;
      const res = await fetch(
        `https://api.spotify.com/v1/search?type=track&q=${encodeURIComponent(q)}&limit=5`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json();
        return (data.tracks?.items || []) as SpotifyTrack[];
      }
    } catch {
      // ignore
    }
  }

  return [];
}

export async function searchSpotifyTrack(
  song: string,
  artist: string
): Promise<SpotifyTrack | null> {
  const token = await getSpotifyToken();
  if (!token) return null;

  try {
    const q = `track:${song} artist:${artist}`;
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=track&q=${encodeURIComponent(q)}&limit=5`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const items = data.tracks?.items || [];
    if (items.length === 0) return null;

    const lowerSong = song.toLowerCase();
    const lowerArtist = artist.toLowerCase();
    const exact =
      items.find(
        (t: { name?: string; artists?: { name?: string }[] }) =>
          t.name?.toLowerCase() === lowerSong &&
          t.artists?.some((a) => a.name?.toLowerCase() === lowerArtist)
      ) ||
      items.find((t: { artists?: { name?: string }[] }) =>
        t.artists?.some((a) => a.name?.toLowerCase() === lowerArtist)
      ) ||
      items[0];

    return exact as SpotifyTrack;
  } catch {
    return null;
  }
}
