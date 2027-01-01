import { NextRequest, NextResponse } from 'next/server';
import { searchCatalogArtists } from '@/lib/server/catalog';
import { searchSpotifyArtistsLive } from '@/lib/server/spotify';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const category = (searchParams.get('category') || 'all').trim();
  const offset = Math.max(0, parseInt(searchParams.get('offset') || '0', 10) || 0);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '30', 10) || 30));

  try {
    if (q.length >= 2) {
      const live = await searchSpotifyArtistsLive(q, 24);
      if (live.length > 0) {
        const filtered =
          category !== 'all'
            ? live.filter((a) => a.badge?.category === category)
            : live;
        return NextResponse.json({
          artists: filtered.slice(offset, offset + limit),
          total: filtered.length,
          source: 'spotify',
        });
      }
    }

    const catalogResults = searchCatalogArtists(q, category);
    return NextResponse.json({
      artists: catalogResults.slice(offset, offset + limit),
      total: catalogResults.length,
      source: 'catalog',
    });
  } catch (err) {
    console.error('GET /api/artists error:', err);
    return NextResponse.json({ error: 'Failed to load artists' }, { status: 500 });
  }
}
