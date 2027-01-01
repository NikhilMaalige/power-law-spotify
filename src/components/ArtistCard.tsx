'use client';

import React from 'react';
import Link from 'next/link';
import { Coins, TrendingDown, TrendingUp } from 'lucide-react';
import { DiscoveryBadge } from './DiscoveryBadge';
import { calculateDiscoveryScore } from '@/lib/discoveryScore';
import { DiscoveryBadgeInfo } from '@/lib/types';

interface Props {
  artist: {
    id: string;
    name: string;
    images?: { url: string }[];
    imageUrl?: string;
    genres?: string[];
    listeners?: number;
    playcount?: number;
    price?: number;
    percentChange?: number;
    discoveryScore?: number;
    badge?: DiscoveryBadgeInfo;
  };
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80';

export function ArtistCard({ artist }: Props) {
  const imgUrl = artist.imageUrl || artist.images?.[0]?.url || FALLBACK_IMG;
  const discovery = calculateDiscoveryScore(
    artist.listeners || 10000,
    artist.playcount || 160000
  );
  const badge = artist.badge || discovery.badge;
  const score = artist.discoveryScore || discovery.score;
  const price = artist.price ?? discovery.initialPrice;
  const percentChange = artist.percentChange ?? discovery.percentChange ?? 0;
  const isUp = percentChange >= 0;

  return (
    <Link
      href={`/artist/${encodeURIComponent(artist.id)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF6B6B]/40 hover:shadow-md"
    >
      <div className="relative h-44 w-full overflow-hidden bg-[#F3F5F9]">
        <img
          src={imgUrl}
          alt={artist.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute left-3 top-3">
          <DiscoveryBadge badge={badge} score={score} compact />
        </div>
        <div
          className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold backdrop-blur-sm ${
            isUp ? 'bg-[#14B8A6]/90 text-white' : 'bg-[#FF6B6B]/90 text-white'
          }`}
        >
          {isUp ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {Math.abs(percentChange).toFixed(1)}%
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="truncate text-base font-extrabold text-[#1F2937] group-hover:text-[#FF6B6B]">
            {artist.name}
          </h3>
          <p className="mt-1 truncate text-xs capitalize text-[#6B7280]">
            {artist.genres?.slice(0, 2).join(' • ') || 'Indie / Alternative'}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#F3F5F9] pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Score
            </p>
            <p className="text-sm font-bold text-[#1F2937]">{score} / 100</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Share Price
            </p>
            <p className="inline-flex items-center gap-1 text-base font-black text-[#FF6B6B]">
              <Coins className="h-4 w-4 text-[#F59E0B]" />
              {price}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
