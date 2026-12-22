export interface DiscoveryBadgeInfo {
  category: 'underground' | 'rising_star';
  label: string;
  color: string;
  bgLight: string;
}

export interface SpotifyArtist {
  id: string;
  name: string;
  images: { url: string; height?: number; width?: number }[];
  imageUrl?: string;
  genres: string[];
  followers: { total: number };
  popularity: number;
  listeners?: number;
  playcount?: number;
  discoveryScore?: number;
  badge?: DiscoveryBadgeInfo;
  price?: number;
  percentChange?: number;
  external_urls?: { spotify: string };
}

export interface SpotifyTrack {
  id: string;
  name: string;
  duration_ms: number;
  preview_url: string | null;
  album: {
    name: string;
    images: { url: string }[];
  };
  external_urls?: { spotify: string };
}

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  coins: number;
  lastRewardTimestamp?: number;
  createdAt: string | unknown;
  updatedAt?: unknown;
}

export interface CachedArtist {
  id: string;
  name: string;
  imageUrl?: string;
  genres: string[];
  followers: number;
  listeners: number;
  playcount: number;
  discoveryScore: number;
  badge: DiscoveryBadgeInfo;
  price: number;
  percentChange?: number;
  priceHistory: { date: string; price: number }[];
  bio?: string;
  topTracks?: { id: string; name: string; previewUrl?: string; durationMs: number; spotifyUrl?: string }[];
  similarArtists?: { id: string; name: string; imageUrl?: string }[];
  externalUrl?: string;
  previousListeners?: number;
  previousPlaycount?: number;
  lastPriceUpdate?: number;
  lastMetricsRefresh?: number;
  lastUpdated: number;
}

export interface Investment {
  id: string;
  userId: string;
  artistId: string;
  artistName: string;
  imageUrl?: string;
  shares: number;
  purchasePrice: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  artistId: string;
  artistName: string;
  type: 'buy' | 'sell';
  shares: number;
  pricePerShare: number;
  total: number;
  createdAt: string;
}

export interface TrackedArtist {
  id: string;
  userId: string;
  artistId: string;
  artistName: string;
  imageUrl?: string;
  discoveryScore?: number;
  price?: number;
  percentChange?: number;
  badgeLabel?: string;
  trackedAt: string;
}

export interface PlaylistTrack {
  id: string;
  name: string;
  artistName: string;
  artistId: string;
  durationMs: number;
  albumArt?: string;
  spotifyUrl?: string;
}

export interface BuiltPlaylist {
  title: string;
  mood: string;
  genres: string[];
  tracks: PlaylistTrack[];
  source: 'groq' | 'local';
  investedArtists?: string[];
}

export interface SavedPlaylist extends BuiltPlaylist {
  id: string;
  userId: string;
  createdAt: string;
}

export interface PlaylistPreferences {
  genres: string[];
  favoriteArtists: string[];
  investedArtists?: string[];
  mood: string;
  length: number;
}

export interface SuggestedSong {
  artist: string;
  song: string;
}

export interface LastFmArtistInfo {
  name: string;
  listeners: number;
  playcount: number;
  bio?: string;
  tags: string[];
  similar: { name: string; url?: string }[];
}

export interface LivePrice {
  artistId: string;
  name: string;
  price: number;
  percentChange: number;
  lastPriceUpdate: number;
}
