'use client';

import React, { useEffect, useState } from 'react';
import { Gift, Loader2 } from 'lucide-react';
import {
  claimDailyReward,
  DailyRewardStatus,
  formatCountdown,
  getDailyRewardStatus,
} from '@/lib/dailyReward';

interface Props {
  userId: string;
  coins: number;
  onClaimed: (newCoins: number) => void;
}

export function DailyReward({ userId, coins, onClaimed }: Props) {
  const [status, setStatus] = useState<DailyRewardStatus | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getDailyRewardStatus(userId)
      .then((s) => {
        if (active) setStatus(s);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!status || status.canClaim) return;
    const id = setInterval(() => {
      setStatus((prev) => {
        if (!prev) return null;
        const nextMs = Math.max(0, prev.msUntilNext - 1000);
        return {
          ...prev,
          msUntilNext: nextMs,
          canClaim: nextMs <= 0,
        };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [status?.canClaim]);

  const handleClaim = async () => {
    try {
      setLoading(true);
      const result = await claimDailyReward(userId, coins);
      onClaimed(result.newCoins);
      setStatus(await getDailyRewardStatus(userId));
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  if (!status) return null;

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#FF6B6B]/50 bg-gradient-to-r from-[#FF6B6B]/5 via-white to-[#F59E0B]/5 p-5 shadow-sm">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FF6B6B]/15 text-[#FF6B6B]">
          <Gift className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-[#1F2937]">Daily Reward</h3>
          <p className="text-sm text-[#6B7280]">
            {status.canClaim
              ? `Ready to claim +${status.amount} free coins!`
              : `Next reward in ${formatCountdown(status.msUntilNext)}`}
          </p>
        </div>
      </div>

      <button
        onClick={handleClaim}
        disabled={!status.canClaim || loading}
        className="inline-flex min-w-[110px] items-center justify-center rounded-xl bg-[#FF6B6B] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#FA5252] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : status.canClaim ? (
          `Claim +${status.amount}`
        ) : (
          'Claimed'
        )}
      </button>
    </div>
  );
}
