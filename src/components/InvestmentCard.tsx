'use client';

import React from 'react';
import Link from 'next/link';
import { Coins } from 'lucide-react';
import { Investment } from '@/lib/types';

interface Props {
  investment: Investment;
  currentPrice: number;
  onSell: () => void;
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=200&q=80';

export function InvestmentCard({ investment, currentPrice, onSell }: Props) {
  const currentValue = Math.round(currentPrice * investment.shares * 100) / 100;
  const costBasis = Math.round(investment.purchasePrice * investment.shares * 100) / 100;
  const pnl = Math.round((currentValue - costBasis) * 100) / 100;
  const pnlPct = costBasis > 0 ? Math.round((pnl / costBasis) * 1000) / 10 : 0;
  const isUp = pnl >= 0;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition hover:border-[#FF6B6B]/40">
      <Link href={`/artist/${encodeURIComponent(investment.artistId)}`} className="shrink-0">
        <img
          src={investment.imageUrl || FALLBACK_IMG}
          alt={investment.artistName}
          className="h-16 w-16 rounded-xl bg-[#F3F5F9] object-cover"
        />
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          href={`/artist/${encodeURIComponent(investment.artistId)}`}
          className="block truncate text-base font-extrabold text-[#1F2937] hover:text-[#FF6B6B]"
        >
          {investment.artistName}
        </Link>
        <p className="mt-0.5 text-xs text-[#6B7280]">
          {investment.shares} share{investment.shares === 1 ? '' : 's'} · avg buy{' '}
          <span className="font-semibold text-[#1F2937]">{investment.purchasePrice}</span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1 text-sm font-extrabold text-[#FF6B6B]">
            <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
            {currentPrice}
          </span>
          <span
            className={`text-xs font-bold ${isUp ? 'text-[#14B8A6]' : 'text-[#FF6B6B]'}`}
          >
            {isUp ? '+' : ''}
            {pnl} ({isUp ? '+' : ''}
            {pnlPct}%)
          </span>
        </div>
      </div>

      <button
        onClick={onSell}
        className="shrink-0 rounded-xl border border-[#FF6B6B] bg-[#FF6B6B]/10 px-4 py-2 text-xs font-extrabold text-[#FF6B6B] transition hover:bg-[#FF6B6B] hover:text-white"
      >
        Sell
      </button>
    </div>
  );
}
