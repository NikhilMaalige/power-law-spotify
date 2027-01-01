import { NextRequest, NextResponse } from 'next/server';
import { findCatalogArtist } from '@/lib/server/catalog';
import {
  getSpotifyArtistById,
  getSpotifyArtistByName,
  getSpotifyTopTracks,
} from '@/lib/server/spotify';
import { getLastFmArtistInfo, getLastFmTopTracks } from '@/lib/server/lastfm';
import { calculateDiscoveryScore } from '@/lib/discoveryScore';
import { buildPriceHistory, nameSeed } from '@/lib/stockPrice';
import { CachedArtist } from '@/lib/types';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const decodedId = decodeURIComponent(rawId);
    const local = findCatalogArtist(decodedId);
    const now = Date.now();

    if (local) {
      const [lastFmInfo, spotifyTop, lastFmTop] = await Promise.all([
        getLastFmArtistInfo(local.name),
        getSpotifyTopTracks(local.id, local.name),
        getLastFmTopTracks(local.name, 5),
      ]);

      const listeners = lastFmInfo.listeners || local.listeners;
      const playcount = lastFmInfo.playcount || local.playcount;
      const seed = nameSeed(local.name);
      const discovery = calculateDiscoveryScore(listeners, playcount, local.popularity, seed);

      const topTracks =
        spotifyTop.length > 0
          ? spotifyTop.slice(0, 5).map((t) => ({
              id: t.id,
              name: t.name,
              previewUrl: t.preview_url || undefined,
              durationMs: t.duration_ms,
              spotifyUrl: t.external_urls?.spotify,
            }))
          : lastFmTop.slice(0, 5).map((t, i) => ({
              id: `lfm-${local.id}-${i}`,
              name: t.name,
              durationMs: t.durationMs,
            }));

      const artist: CachedArtist = {
        id: local.id,
        name: local.name,
        imageUrl: local.imageUrl,
        genres: local.genres || ['indie', 'alternative'],
        followers: local.followers,
        listeners,
        playcount,
        discoveryScore: discovery.score || local.discoveryScore,
        badge: discovery.badge || local.badge,
        price: local.price,
        percentChange: local.percentChange ?? discovery.percentChange,
        priceHistory: buildPriceHistory(local.price, 7, seed),
        bio:
          lastFmInfo.bio ||
          `${local.name} is a recording artist with ${(local.followers || 0).toLocaleString()} followers on Spotify.`,
        topTracks,
        similarArtists: (lastFmInfo.similar || []).slice(0, 6).map((s, idx) => ({
          id: `sim-${idx}`,
          name: s.name,
          imageUrl: `https://picsum.photos/seed/${encodeURIComponent(s.name)}/200`,
        })),
        externalUrl: `https://open.spotify.com/search/${encodeURIComponent(local.name)}`,
        previousListeners: local.listeners,
        previousPlaycount: local.playcount,
        lastPriceUpdate: now,
        lastMetricsRefresh: now,
        lastUpdated: now,
      };

      return NextResponse.json({ artist });
    }

    // Not in local catalog — look up via Spotify / Last.fm (handles Spotify IDs or name links)
    const cleanName = decodedId.startsWith('name:') ? decodedId.slice(5) : decodedId;
    const isLikelySpotifyId = /^[a-zA-Z0-9]{22}$/.test(decodedId);

    const spotifyData = isLikelySpotifyId
      ? await getSpotifyArtistById(decodedId)
      : await getSpotifyArtistByName(cleanName);

    const artistName = spotifyData?.name || cleanName;
    const resolvedId = spotifyData?.id || decodedId;

    const [lastFmInfo, spotifyTop, lastFmTop] = await Promise.all([
      getLastFmArtistInfo(artistName),
      getSpotifyTopTracks(resolvedId, artistName),
      getLastFmTopTracks(artistName, 5),
    ]);

    if (!spotifyData && lastFmInfo.listeners === 0 && lastFmInfo.playcount === 0) {
      return NextResponse.json({ error: 'Artist not found' }, { status: 404 });
    }

    const seed = nameSeed(artistName);
    const discovery = calculateDiscoveryScore(
      lastFmInfo.listeners || spotifyData?.followers?.total || 10000,
      lastFmInfo.playcount || (spotifyData?.followers?.total || 10000) * 10,
      spotifyData?.popularity ?? 40,
      seed
    );

    const topTracks =
      spotifyTop.length > 0
        ? spotifyTop.slice(0, 5).map((t) => ({
            id: t.id,
            name: t.name,
            previewUrl: t.preview_url || undefined,
            durationMs: t.duration_ms,
            spotifyUrl: t.external_urls?.spotify,
          }))
        : lastFmTop.slice(0, 5).map((t, i) => ({
            id: `lfm-${resolvedId}-${i}`,
            name: t.name,
            durationMs: t.durationMs,
          }));

    const artist: CachedArtist = {
      id: resolvedId,
      name: artistName,
      imageUrl:
        spotifyData?.imageUrl ||
        spotifyData?.images?.[0]?.url ||
        `https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80`,
      genres: spotifyData?.genres?.length
        ? spotifyData.genres
        : lastFmInfo.tags?.slice(0, 3) || ['indie', 'alternative'],
      followers: spotifyData?.followers?.total || lastFmInfo.listeners,
      listeners: lastFmInfo.listeners,
      playcount: lastFmInfo.playcount,
      discoveryScore: discovery.score,
      badge: discovery.badge,
      price: discovery.initialPrice,
      percentChange: discovery.percentChange,
      priceHistory: buildPriceHistory(discovery.initialPrice, 7, seed),
      bio: lastFmInfo.bio,
      topTracks,
      similarArtists: (lastFmInfo.similar || []).slice(0, 6).map((s, idx) => ({
        id: `sim-${idx}`,
        name: s.name,
        imageUrl: `https://picsum.photos/seed/${encodeURIComponent(s.name)}/200`,
      })),
      externalUrl:
        spotifyData?.external_urls?.spotify ||
        `https://open.spotify.com/search/${encodeURIComponent(artistName)}`,
      previousListeners: lastFmInfo.listeners,
      previousPlaycount: lastFmInfo.playcount,
      lastPriceUpdate: now,
      lastMetricsRefresh: now,
      lastUpdated: now,
    };

    return NextResponse.json({ artist });
  } catch (err) {
    console.error('GET /api/artists/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load artist details' }, { status: 500 });
  }
}
