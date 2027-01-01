import { NextRequest, NextResponse } from 'next/server';
import { findCatalogArtist } from '@/lib/server/catalog';
import { getLastFmArtistInfo } from '@/lib/server/lastfm';
import { calculateDiscoveryScore } from '@/lib/discoveryScore';
import { buildPriceHistory, nameSeed } from '@/lib/stockPrice';
import { LivePrice } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      artists?: { artistId: string; artistName: string }[];
    };
    const artists = Array.isArray(body?.artists) ? body.artists : [];
    const prices: Record<string, LivePrice> = {};

    const unique = new Map<string, string>();
    for (const a of artists.slice(0, 40)) {
      if (a?.artistId && !unique.has(a.artistId)) {
        unique.set(a.artistId, a.artistName || a.artistId);
      }
    }

    await Promise.all(
      [...unique.entries()].map(async ([artistId, artistName]) => {
        const local = findCatalogArtist(artistId) || findCatalogArtist(artistName);
        const lastFm = await getLastFmArtistInfo(local?.name || artistName);
        const listeners = lastFm.listeners || local?.listeners || 10000;
        const playcount = lastFm.playcount || local?.playcount || 100000;
        const seed = nameSeed(local?.name || artistName);

        const basePrice =
          local?.price ??
          calculateDiscoveryScore(listeners, playcount, local?.popularity ?? 40, seed).initialPrice;

        const history = buildPriceHistory(basePrice, 7, seed);
        const percentChange =
          local?.percentChange ??
          (history[0]?.price
            ? Math.round(((basePrice - history[0].price) / history[0].price) * 1000) / 10
            : 0);

        prices[artistId] = {
          artistId,
          name: local?.name || artistName,
          price: basePrice,
          percentChange,
          lastPriceUpdate: Date.now(),
        };
      })
    );

    return NextResponse.json({ prices });
  } catch (err) {
    console.error('POST /api/prices/refresh error:', err);
    return NextResponse.json({ prices: {} }, { status: 500 });
  }
}
