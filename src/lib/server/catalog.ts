import rawCatalog from '@/data/artistsData.json';
import { DiscoveryBadgeInfo, SpotifyArtist } from '@/lib/types';
import { buildPriceHistory, derivePercentChangeFromHistory } from '@/lib/stockPrice';

export interface CatalogArtistRow {
  id: string;
  name: string;
  followers: number;
  listeners: number;
  playcount: number;
  popularity: number;
  genres: string[];
  discoveryScore: number;
  badge: DiscoveryBadgeInfo;
  price: number;
  basePrice?: number;
  percentChange: number;
  imageUrl?: string;
}

const CATALOG: CatalogArtistRow[] = rawCatalog as CatalogArtistRow[];

export function findCatalogArtist(idOrName: string): CatalogArtistRow | null {
  const decoded = decodeURIComponent(idOrName);
  const lower = decoded.toLowerCase();
  return (
    CATALOG.find((a) => a.id === decoded || a.id === idOrName) ||
    CATALOG.find((a) => a.name.toLowerCase() === lower) ||
    null
  );
}

export function findCatalogArtistFuzzy(name: string): CatalogArtistRow | null {
  const lower = name.toLowerCase();
  return (
    CATALOG.find((a) => a.name.toLowerCase() === lower) ||
    CATALOG.find(
      (a) =>
        a.name.toLowerCase().includes(lower) || lower.includes(a.name.toLowerCase())
    ) ||
    null
  );
}

export function getAllCatalogArtists(): CatalogArtistRow[] {
  return CATALOG;
}

export function searchCatalogArtists(
  query: string = '',
  categoryFilter: string = 'all'
): SpotifyArtist[] {
  const q = query.toLowerCase().trim();

  let matches = CATALOG;

  if (categoryFilter && categoryFilter !== 'all') {
    matches = matches.filter((a) => a.badge?.category === categoryFilter);
  }

  if (q) {
    matches = matches.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.genres || []).some((g) => g.toLowerCase().includes(q))
    );
  }

  const sorted = [...matches].sort((a, b) => (b.price || 0) - (a.price || 0));

  return sorted.map((a) => {
    const history = buildPriceHistory(a.price || 20, 7, a.id?.length || 1);
    const percentChange = derivePercentChangeFromHistory(history, a.price || 20);
    return {
      id: a.id,
      name: a.name,
      images: a.imageUrl ? [{ url: a.imageUrl }] : [],
      imageUrl: a.imageUrl,
      genres: a.genres || [],
      followers: { total: a.followers || 0 },
      listeners: a.listeners,
      playcount: a.playcount,
      popularity: a.popularity || 40,
      discoveryScore: a.discoveryScore,
      badge: a.badge,
      price: a.price,
      percentChange,
      external_urls: { spotify: `https://open.spotify.com/search/${encodeURIComponent(a.name)}` },
    };
  });
}
