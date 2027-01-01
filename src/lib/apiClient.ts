import {
  BuiltPlaylist,
  CachedArtist,
  LivePrice,
  PlaylistPreferences,
  SpotifyArtist,
} from './types';

const livePriceCache = new Map<string, LivePrice>();

export function getCachedLivePrice(artistId: string): LivePrice | null {
  return livePriceCache.get(artistId) ?? null;
}

export async function fetchArtists(params: {
  q?: string;
  category?: string;
  offset?: number;
  limit?: number;
}): Promise<{ artists: SpotifyArtist[]; total: number; source: 'spotify' | 'catalog' }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.category) sp.set('category', params.category);
  if (typeof params.offset === 'number') sp.set('offset', String(params.offset));
  if (typeof params.limit === 'number') sp.set('limit', String(params.limit));

  const res = await fetch(`/api/artists?${sp.toString()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to load artists');
  return res.json();
}

export async function fetchArtistDetail(artistId: string): Promise<CachedArtist> {
  const res = await fetch(`/api/artists/${encodeURIComponent(artistId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(res.status === 404 ? 'Artist not found' : 'Failed to load artist details');
  }
  const data = (await res.json()) as { artist: CachedArtist };
  livePriceCache.set(data.artist.id, {
    artistId: data.artist.id,
    name: data.artist.name,
    price: data.artist.price,
    percentChange: data.artist.percentChange ?? 0,
    lastPriceUpdate: data.artist.lastPriceUpdate ?? data.artist.lastUpdated,
  });
  return data.artist;
}

export async function refreshArtistPrices(
  artists: { artistId: string; artistName: string }[]
): Promise<Record<string, LivePrice>> {
  if (artists.length === 0) return {};
  try {
    const res = await fetch('/api/prices/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artists }),
      cache: 'no-store',
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { prices: Record<string, LivePrice> };
    for (const [id, live] of Object.entries(data.prices || {})) {
      livePriceCache.set(id, live);
    }
    return data.prices || {};
  } catch {
    return {};
  }
}

export async function generatePlaylist(prefs: PlaylistPreferences): Promise<BuiltPlaylist> {
  const res = await fetch('/api/playlist/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(prefs),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Failed to generate playlist');
  }
  const data = (await res.json()) as { playlist: BuiltPlaylist };
  return data.playlist;
}
