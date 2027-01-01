import React from 'react';
import Link from 'next/link';
import { Coins, TrendingDown, TrendingUp } from 'lucide-react';
import { TrackedArtist } from '@/lib/types';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=200&q=80';

export function TrackedArtistRow({ artist }: { artist: TrackedArtist }) {
  const change = artist.percentChange ?? 0;
  const isUp = change >= 0;

  return (
    <Link
      href={`/artist/${encodeURIComponent(artist.artistId)}`}
      className="flex items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3 transition hover:border-[#FF6B6B]/40 hover:shadow-sm"
    >
      <img
        src={artist.imageUrl || FALLBACK_IMG}
        alt={artist.artistName}
        className="h-12 w-12 shrink-0 rounded-xl bg-[#F3F5F9] object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#1F2937]">{artist.artistName}</p>
        <p className="text-xs text-[#6B7280]">
          Score {artist.discoveryScore ?? '—'}
          {artist.badgeLabel ? ` · ${artist.badgeLabel}` : ''}
        </p>
      </div>
      <div className="text-right">
        <p className="inline-flex items-center gap-1 text-sm font-extrabold text-[#FF6B6B]">
          <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
          {artist.price ?? '—'}
        </p>
        <p
          className={`flex items-center justify-end gap-0.5 text-xs font-bold ${
            isUp ? 'text-[#14B8A6]' : 'text-[#FF6B6B]'
          }`}
        >
          {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {Math.abs(change).toFixed(1)}%
        </p>
      </div>
    </Link>
  );
}
