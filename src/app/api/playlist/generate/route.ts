import { NextRequest, NextResponse } from 'next/server';
import {
  BuiltPlaylist,
  PlaylistPreferences,
  PlaylistTrack,
  SuggestedSong,
} from '@/lib/types';
import { getAllCatalogArtists, searchCatalogArtists } from '@/lib/server/catalog';
import { generatePlaylistSongs } from '@/lib/server/groq';
import {
  getSpotifyTopTracks,
  searchSpotifyArtistsLive,
  searchSpotifyTrack,
} from '@/lib/server/spotify';
import { getLastFmTopTracks } from '@/lib/server/lastfm';

function pickLocalArtists(prefs: PlaylistPreferences, count: number) {
  const all = getAllCatalogArtists();
  const genreSet = new Set(prefs.genres.map((g) => g.toLowerCase()));
  const seedNames = [
    ...(prefs.investedArtists || []),
    ...(prefs.favoriteArtists || []),
  ].map((a) => a.toLowerCase());
  const favSet = new Set(seedNames);

  let pool = all.filter((a) => {
    const genres = a.genres || [];
    return (
      genreSet.size === 0 ||
      genres.some((g) => [...genreSet].some((sel) => g.toLowerCase().includes(sel)))
    );
  });

  if (pool.length < count) pool = all;

  pool = [...pool].sort((a, b) => {
    const aBoost = favSet.has(String(a.name).toLowerCase()) ? 200 : 0;
    const bBoost = favSet.has(String(b.name).toLowerCase()) ? 200 : 0;
    return bBoost + (b.discoveryScore || 0) - (aBoost + (a.discoveryScore || 0));
  });

  const prioritized: typeof all = [];
  for (const name of seedNames) {
    const hit = all.find((a) => a.name.toLowerCase() === name);
    if (hit && !prioritized.some((p) => p.id === hit.id)) prioritized.push(hit);
  }

  const seed = prefs.mood.length + prefs.genres.join('').length + (Date.now() % 97);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(((Math.sin(seed + i) + 1) / 2) * (i + 1)) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const combined = [...prioritized];
  for (const a of shuffled) {
    if (combined.some((c) => c.id === a.id)) continue;
    combined.push(a);
    if (combined.length >= count) break;
  }
  return combined.slice(0, count);
}

async function resolveArtistId(artistName: string): Promise<{ id: string; name: string }> {
  const catalogHits = searchCatalogArtists(artistName);
  const exactCatalog = catalogHits.find(
    (r) => r.name.toLowerCase() === artistName.toLowerCase()
  );
  if (exactCatalog) return { id: exactCatalog.id, name: exactCatalog.name };

  const liveHits = await searchSpotifyArtistsLive(artistName, 5);
  const match =
    liveHits.find((r) => r.name.toLowerCase() === artistName.toLowerCase()) ||
    liveHits[0] ||
    catalogHits[0];

  if (match) return { id: match.id, name: match.name };
  return { id: `name:${artistName}`, name: artistName };
}

async function tracksForArtist(
  artistId: string,
  artistName: string,
  perArtist: number
): Promise<PlaylistTrack[]> {
  try {
    const top = await getSpotifyTopTracks(artistId, artistName);
    if (top.length > 0) {
      return top.slice(0, perArtist).map((t) => ({
        id: t.id,
        name: t.name,
        artistName,
        artistId,
        durationMs: t.duration_ms,
        albumArt: t.album?.images?.[0]?.url,
        spotifyUrl: t.external_urls?.spotify,
      }));
    }
  } catch {
    // continue to Last.fm fallback
  }

  try {
    const lastFm = await getLastFmTopTracks(artistName, perArtist);
    if (lastFm.length > 0) {
      return lastFm.slice(0, perArtist).map((t, i) => ({
        id: `lfm-${artistId}-${i}-${t.name}`,
        name: t.name,
        artistName,
        artistId,
        durationMs: t.durationMs,
        spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${t.name} ${artistName}`)}`,
      }));
    }
  } catch {
    // continue
  }

  return [];
}

async function hydrateSuggestedSong(suggestion: SuggestedSong): Promise<PlaylistTrack | null> {
  const [resolved, spotifyTrack] = await Promise.all([
    resolveArtistId(suggestion.artist),
    searchSpotifyTrack(suggestion.song, suggestion.artist),
  ]);

  if (spotifyTrack) {
    return {
      id: spotifyTrack.id,
      name: spotifyTrack.name,
      artistName: suggestion.artist,
      artistId: resolved.id,
      durationMs: spotifyTrack.duration_ms,
      albumArt: spotifyTrack.album?.images?.[0]?.url,
      spotifyUrl: spotifyTrack.external_urls?.spotify,
    };
  }

  return {
    id: `groq-${suggestion.artist}-${suggestion.song}`.replace(/\s+/g, '-').toLowerCase(),
    name: suggestion.song,
    artistName: suggestion.artist,
    artistId: resolved.id,
    durationMs: 210000,
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${suggestion.song} ${suggestion.artist}`)}`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const prefs = (await req.json()) as PlaylistPreferences;
    const targetTracks = Math.max(8, Math.min(prefs.length || 12, 24));
    const perArtist = 2;
    const artistCount = Math.ceil(targetTracks / perArtist);
    const invested = prefs.investedArtists?.filter(Boolean) || [];

    let source: 'groq' | 'local' = 'local';
    const suggestions = await generatePlaylistSongs({ ...prefs, length: targetTracks });
    const tracks: PlaylistTrack[] = [];
    const seen = new Set<string>();

    if (suggestions.length > 0) {
      source = 'groq';
      const hydrated = await Promise.all(
        suggestions.map((suggestion) => hydrateSuggestedSong(suggestion))
      );
      for (const track of hydrated) {
        if (!track) continue;
        const key = `${track.artistName.toLowerCase()}::${track.name.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        tracks.push(track);
        if (tracks.length >= targetTracks) break;
      }
    }

    if (tracks.length < targetTracks) {
      const resolved: { id: string; name: string }[] = [];
      for (const name of invested) {
        const r = await resolveArtistId(name);
        if (!resolved.some((x) => x.id === r.id)) resolved.push(r);
      }

      const locals = pickLocalArtists(prefs, artistCount + 4);
      for (const a of locals) {
        if (resolved.some((r) => r.id === a.id)) continue;
        resolved.push({ id: a.id, name: a.name });
        if (resolved.length >= artistCount + invested.length) break;
      }

      for (const artist of resolved) {
        const batch = await tracksForArtist(artist.id, artist.name, perArtist);
        for (const track of batch) {
          const key = `${track.artistName.toLowerCase()}::${track.name.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);
          tracks.push(track);
          if (tracks.length >= targetTracks) break;
        }
        if (tracks.length >= targetTracks) break;
      }
    }

    const genreLabel = prefs.genres?.[0] || 'indie';
    const title =
      invested.length > 0
        ? `${prefs.mood || 'Discovery'} · inspired by ${invested[0]}`
        : `${prefs.mood || 'Discovery'} · ${genreLabel}`;

    const playlist: BuiltPlaylist = {
      title,
      mood: prefs.mood || 'chill',
      genres: prefs.genres || [],
      tracks: tracks.slice(0, targetTracks),
      source: tracks.length > 0 && suggestions.length > 0 ? source : 'local',
      investedArtists: invested,
    };

    return NextResponse.json({ playlist });
  } catch (err) {
    console.error('POST /api/playlist/generate error:', err);
    return NextResponse.json({ error: 'Failed to generate playlist' }, { status: 500 });
  }
}
