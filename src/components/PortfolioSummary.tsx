import React from 'react';
import { Coins } from 'lucide-react';

interface Props {
  coins: number;
  portfolioValue: number;
  totalPnL: number;
  holdingsCount: number;
}

export function PortfolioSummary({
  coins,
  portfolioValue,
  totalPnL,
  holdingsCount,
}: Props) {
  const isUp = totalPnL >= 0;
  const totalWealth = Math.round((coins + portfolioValue) * 100) / 100;
  const roundedHoldings = Math.round(portfolioValue * 100) / 100;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
            Portfolio Summary
          </p>
          <p className="mt-1 text-sm text-[#6B7280]">Total Net Worth</p>
          <p className="mt-0.5 inline-flex items-center gap-2 text-3xl font-black text-[#F59E0B] sm:text-4xl">
            <Coins className="h-7 w-7" />
            {totalWealth.toLocaleString()}
          </p>
        </div>

        <span
          className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${
            isUp
              ? 'bg-[#14B8A6]/15 text-[#0D9488]'
              : 'bg-[#FF6B6B]/15 text-[#C92A2A]'
          }`}
        >
          {isUp ? '+' : ''}
          {totalPnL.toLocaleString()} P&L
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Cash
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#1F2937]">
            {coins.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Holdings
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#1F2937]">
            {roundedHoldings.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Unrealized P&L
          </p>
          <p
            className={`mt-1 text-lg font-extrabold ${
              isUp ? 'text-[#14B8A6]' : 'text-[#FF6B6B]'
            }`}
          >
            {isUp ? '+' : ''}
            {totalPnL.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Positions
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#1F2937]">{holdingsCount}</p>
        </div>
      </div>
    </div>
  );
}
