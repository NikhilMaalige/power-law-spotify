'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Coins, Loader2, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useUserDoc } from '@/components/UserDocProvider';
import { ArtistCard } from '@/components/ArtistCard';
import { DailyReward } from '@/components/DailyReward';
import { TrackedArtistRow } from '@/components/TrackedArtistRow';
import { fetchArtists, getCachedLivePrice, refreshArtistPrices } from '@/lib/apiClient';
import { getTrackedArtists } from '@/lib/trackedArtists';
import { getInvestments } from '@/lib/investments';
import { Investment, SpotifyArtist, TrackedArtist } from '@/lib/types';

export default function DashboardPage() {
  const { user, profile, updateCoinsLocally } = useUserDoc();
  const [trendingArtists, setTrendingArtists] = useState<SpotifyArtist[]>([]);
  const [tracked, setTracked] = useState<TrackedArtist[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [artistRes, trackedList, inv] = await Promise.all([
        fetchArtists({ limit: 8 }),
        user?.id ? getTrackedArtists(user.id) : Promise.resolve([]),
        user?.id ? getInvestments(user.id) : Promise.resolve([]),
      ]);

      if (inv.length > 0) {
        await refreshArtistPrices(
          inv.map((i) => ({ artistId: i.artistId, artistName: i.artistName }))
        );
      }

      setTrendingArtists(artistRes.artists);
      setTracked(trackedList.slice(0, 6));
      setInvestments(inv.slice(0, 6));
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const portfolioValue = investments.reduce((sum, inv) => {
    const price = getCachedLivePrice(inv.artistId)?.price ?? inv.purchasePrice;
    return sum + price * inv.shares;
  }, 0);
  const costBasis = investments.reduce(
    (sum, inv) => sum + inv.purchasePrice * inv.shares,
    0
  );
  const pnl = Math.round((portfolioValue - costBasis) * 100) / 100;
  const roundedPortfolio = Math.round(portfolioValue * 100) / 100;

  return (
    <AppShell>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            Welcome back
          </p>
          <h1 className="text-2xl font-black text-[#1F2937] sm:text-3xl">
            {profile?.name || user?.fullName || 'Collector'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setRefreshing(true);
              loadDashboard();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-bold text-[#6B7280] transition hover:border-[#FF6B6B] hover:text-[#FF6B6B]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B6B] px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#FA5252]"
          >
            Invest Now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Top Row: Account Summary + Daily Reward */}
      <div className="mb-8 grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
            Account Summary
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#6B7280]">Coin Balance</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-2xl font-black text-[#FF6B6B]">
                <Coins className="h-5 w-5 text-[#F59E0B]" />
                {(profile?.coins ?? 1000).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#6B7280]">Portfolio Value</p>
              <p className="mt-1 text-2xl font-black text-[#1F2937]">
                {roundedPortfolio.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#6B7280]">Unrealized P&amp;L</p>
              <p
                className={`mt-1 text-2xl font-black ${
                  pnl >= 0 ? 'text-[#14B8A6]' : 'text-[#FF6B6B]'
                }`}
              >
                {pnl >= 0 ? '+' : ''}
                {pnl.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          {user?.id ? (
            <DailyReward
              userId={user.id}
              coins={profile?.coins ?? 1000}
              onClaimed={updateCoinsLocally}
            />
          ) : (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center text-sm text-[#6B7280]">
              Loading reward status...
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Tracked Artists & Recent Investments */}
      <div className="mb-10 grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#1F2937]">Tracked Artists</h2>
            <Link
              href="/profile"
              className="text-sm font-semibold text-[#FF6B6B] hover:underline"
            >
              View Profile →
            </Link>
          </div>

          {tracked.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-6 text-center text-sm text-[#6B7280]">
              Star artists on their detail page to monitor their growth here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {tracked.map((a) => (
                <TrackedArtistRow key={a.id} artist={a} />
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#1F2937]">Recent Investments</h2>
            <Link
              href="/portfolio"
              className="text-sm font-semibold text-[#FF6B6B] hover:underline"
            >
              Full Portfolio →
            </Link>
          </div>

          {investments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-6 text-center text-sm text-[#6B7280]">
              Buy shares of any artist to see your positions here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {investments.map((inv) => {
                const price = getCachedLivePrice(inv.artistId)?.price ?? inv.purchasePrice;
                return (
                  <Link
                    key={inv.id}
                    href={`/artist/${encodeURIComponent(inv.artistId)}`}
                    className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white p-3.5 transition hover:border-[#FF6B6B]/40 hover:shadow-sm"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1F2937]">{inv.artistName}</p>
                      <p className="text-xs text-[#6B7280]">
                        {inv.shares} share{inv.shares === 1 ? '' : 's'}
                      </p>
                    </div>
                    <p className="inline-flex items-center gap-1 text-sm font-extrabold text-[#FF6B6B]">
                      <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {price}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recommended Artists Grid */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[#1F2937]">Recommended Artists</h2>
          <Link
            href="/discover"
            className="text-sm font-semibold text-[#FF6B6B] hover:underline"
          >
            Explore All →
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trendingArtists.map((artist) => (
              <ArtistCard key={artist.id} artist={artist} />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
