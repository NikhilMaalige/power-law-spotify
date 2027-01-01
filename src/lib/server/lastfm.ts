import { LastFmArtistInfo } from '@/lib/types';
import { findCatalogArtistFuzzy } from './catalog';

function getLastFmKey(): string {
  return (process.env.LASTFM_API_KEY || '').trim();
}

function getFallbackLastFmInfo(artistName: string): LastFmArtistInfo {
  const local = findCatalogArtistFuzzy(artistName);
  if (local) {
    return {
      name: local.name,
      listeners: local.listeners || 0,
      playcount: local.playcount || 0,
      bio: `${local.name} is featured in the Musevestments catalog with ${(local.followers || 0).toLocaleString()} Spotify followers.`,
      tags: local.genres || ['indie', 'alternative'],
      similar: [],
    };
  }
  return {
    name: artistName,
    listeners: 0,
    playcount: 0,
    bio: '',
    tags: [],
    similar: [],
  };
}

export async function getLastFmArtistInfo(artistName: string): Promise<LastFmArtistInfo> {
  const apiKey = getLastFmKey();
  if (!apiKey || apiKey.includes('your_')) {
    return getFallbackLastFmInfo(artistName);
  }

  try {
    const url =
      `https://ws.audioscrobbler.com/2.0/?method=artist.getinfo` +
      `&artist=${encodeURIComponent(artistName)}` +
      `&api_key=${encodeURIComponent(apiKey)}&format=json`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return getFallbackLastFmInfo(artistName);

    const data = await res.json();
    const artist = data.artist;
    if (!artist) return getFallbackLastFmInfo(artistName);

    const listeners = parseInt(artist.stats?.listeners || '10000', 10);
    const playcount = parseInt(artist.stats?.playcount || '50000', 10);
    const rawBio: string = artist.bio?.summary || '';
    const bio = rawBio.replace(/<[^>]*>?/gm, '').replace(/Read more on Last\.fm\.?$/i, '').trim();

    const tagData = artist.tags?.tag;
    const tags: string[] = tagData
      ? Array.isArray(tagData)
        ? tagData.map((t: { name: string }) => t.name)
        : [tagData.name]
      : [];

    const simData = artist.similar?.artist;
    const similar: { name: string; url?: string }[] = simData
      ? Array.isArray(simData)
        ? simData.map((s: { name: string; url?: string }) => ({ name: s.name, url: s.url }))
        : [{ name: simData.name, url: simData.url }]
      : [];

    return {
      name: artist.name || artistName,
      listeners,
      playcount,
      bio,
      tags,
      similar,
    };
  } catch {
    return getFallbackLastFmInfo(artistName);
  }
}

export async function getLastFmTopTracks(
  artistName: string,
  limit = 5
): Promise<{ name: string; playcount: number; durationMs: number }[]> {
  const apiKey = getLastFmKey();
  if (!apiKey || apiKey.includes('your_')) return [];

  try {
    const url =
      `https://ws.audioscrobbler.com/2.0/?method=artist.gettoptracks` +
      `&artist=${encodeURIComponent(artistName)}` +
      `&api_key=${encodeURIComponent(apiKey)}&format=json&limit=${limit}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];

    const data = await res.json();
    if (data.error) {
      console.warn(`Last.fm top tracks API error ${data.error}:`, data.message);
      return [];
    }
    const tracks = data.toptracks?.track;
    if (!tracks) return [];
    const list = Array.isArray(tracks) ? tracks : [tracks];

    return list
      .map((t: { name?: string; playcount?: string; duration?: string }) => ({
        name: String(t.name || '').trim(),
        playcount: parseInt(t.playcount || '0', 10),
        durationMs: (parseInt(t.duration || '0', 10) || 210) * 1000,
      }))
      .filter((t) => t.name.length > 0);
  } catch {
    return [];
  }
}
