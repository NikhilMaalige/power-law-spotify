'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  Coins,
  ExternalLink,
  Loader2,
  Star,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useUserDoc } from '@/components/UserDocProvider';
import { DiscoveryBadge } from '@/components/DiscoveryBadge';
import { StatCard } from '@/components/StatCard';
import { PriceChart } from '@/components/PriceChart';
import { TopTracksList } from '@/components/TopTracksList';
import { SimilarArtists } from '@/components/SimilarArtists';
import { BuyModal } from '@/components/BuyModal';
import { fetchArtistDetail } from '@/lib/apiClient';
import { buyShares } from '@/lib/investments';
import { isArtistTracked, trackArtist, untrackArtist } from '@/lib/trackedArtists';
import {
  formatPriceRefreshCountdown,
  getPriceRefreshCountdownMs,
} from '@/lib/priceRefresh';
import { CachedArtist } from '@/lib/types';

export default function ArtistDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === 'string' ? params.id : '';
  const { user, profile, updateCoinsLocally } = useUserDoc();

  const [artist, setArtist] = useState<CachedArtist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isTracked, setIsTracked] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        setLoading(true);
        setError('');
        const data = await fetchArtistDetail(id);
        setArtist(data);
        if (user?.id) {
          setIsTracked(await isArtistTracked(user.id, data.id));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Artist not found');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, user?.id]);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleBuyConfirm = useCallback(
    async (shares: number) => {
      if (!user?.id || !artist || !profile) throw new Error('Not signed in');
      const result = await buyShares(
        user.id,
        {
          id: artist.id,
          name: artist.name,
          imageUrl: artist.imageUrl,
          price: artist.price,
        },
        shares,
        profile.coins
      );
      updateCoinsLocally(result.newCoins);
      setNotice(
        `Bought ${shares} share(s) of ${artist.name} for ${result.totalCost} coins.`
      );
    },
    [user?.id, artist, profile, updateCoinsLocally]
  );

  const toggleTrack = async () => {
    if (!user?.id || !artist) return;
    try {
      if (isTracked) {
        await untrackArtist(user.id, artist.id);
        setIsTracked(false);
      } else {
        await trackArtist(user.id, {
          id: artist.id,
          name: artist.name,
          imageUrl: artist.imageUrl,
          discoveryScore: artist.discoveryScore,
          price: artist.price,
          percentChange: artist.percentChange,
          badgeLabel: artist.badge?.label,
        });
        setIsTracked(true);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-28">
          <Loader2 className="h-9 w-9 animate-spin text-[#F59E0B]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading artist stats...</p>
        </div>
      </AppShell>
    );
  }

  if (!artist || error) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-extrabold text-[#FF6B6B]">
            {error || 'Artist not found.'}
          </p>
          <button
            onClick={() => router.back()}
            className="mt-5 rounded-xl bg-[#FF6B6B] px-5 py-2.5 text-sm font-bold text-white"
          >
            Go Back
          </button>
        </div>
      </AppShell>
    );
  }

  const fanRatio =
    artist.listeners > 0 ? (artist.playcount / artist.listeners).toFixed(1) : '0';
  const listenersText =
    artist.listeners > 1_000_000
      ? `${(artist.listeners / 1_000_000).toFixed(1)}M`
      : `${(artist.listeners / 1000).toFixed(0)}k`;
  const playsText =
    artist.playcount > 1_000_000
      ? `${(artist.playcount / 1_000_000).toFixed(1)}M`
      : `${(artist.playcount / 1000).toFixed(0)}k`;

  const refreshCountdownMs = getPriceRefreshCountdownMs(
    artist.lastPriceUpdate ?? artist.lastUpdated,
    now
  );
  const refreshCountdownText =
    refreshCountdownMs > 0
      ? `Next price refresh in ${formatPriceRefreshCountdown(refreshCountdownMs)}`
      : 'Price refresh ready now';

  return (
    <AppShell>
      {/* Top Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-bold text-[#1F2937] transition hover:border-[#FF6B6B] hover:text-[#FF6B6B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={toggleTrack}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${
              isTracked
                ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#B45309]'
                : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#F59E0B] hover:text-[#B45309]'
            }`}
          >
            <Star className={`h-4 w-4 ${isTracked ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
            {isTracked ? 'Tracking' : 'Track Artist'}
          </button>

          {artist.externalUrl && (
            <a
              href={artist.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-bold text-[#1F2937] transition hover:border-[#14B8A6] hover:text-[#0D9488]"
            >
              Open on Spotify
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>

      {notice && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-4 py-3 text-sm font-semibold text-[#0F766E]">
          <span>
            {notice}{' '}
            <Link href="/portfolio" className="underline">
              View Portfolio
            </Link>
          </span>
          <button onClick={() => setNotice('')} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Banner */}
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-[#1F2937] shadow-sm">
        <img
          src={
            artist.imageUrl ||
            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80'
          }
          alt={artist.name}
          className="h-64 w-full object-cover opacity-80 sm:h-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F1119]/90 via-[#0F1119]/30 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
          <div>
            <DiscoveryBadge badge={artist.badge} score={artist.discoveryScore} />
            <h1 className="mt-3 text-3xl font-black text-white sm:text-5xl">
              {artist.name}
            </h1>
            <p className="mt-1 text-sm capitalize text-gray-200">
              {artist.genres.slice(0, 4).join(' • ') || 'Alternative / Indie'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-200">
                Market Price
              </p>
              <p className="inline-flex items-center gap-1.5 text-2xl font-black text-white">
                <Coins className="h-5 w-5 text-[#FBBF24]" />
                {artist.price}
              </p>
            </div>
            <button
              onClick={() => setBuyOpen(true)}
              className="rounded-xl bg-[#14B8A6] px-6 py-3 text-sm font-extrabold text-[#0F1119] shadow-sm transition hover:bg-[#2DD4BF]"
            >
              Buy Shares
            </button>
          </div>
        </div>
      </div>

      {/* Refresh Countdown + Stats Grid */}
      <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm shadow-sm">
        <Clock className="h-4 w-4 text-[#F59E0B]" />
        <span className="font-semibold text-[#6B7280]">Price refresh:</span>
        <span className="font-bold text-[#1F2937]">{refreshCountdownText}</span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Share Price"
          value={`${artist.price} coins`}
          subValue={
            typeof artist.percentChange === 'number'
              ? `${artist.percentChange >= 0 ? '+' : ''}${artist.percentChange}% (7d)`
              : 'Coins / Share'
          }
          accentColor="#F59E0B"
        />
        <StatCard
          label="Discovery Score"
          value={`${artist.discoveryScore} / 100`}
          subValue={artist.badge.label}
          accentColor={artist.badge.color}
        />
        <StatCard
          label="Listeners"
          value={listenersText}
          subValue={`${artist.followers.toLocaleString()} followers`}
          accentColor="#14B8A6"
        />
        <StatCard
          label="Total Plays"
          value={playsText}
          subValue={`${fanRatio}x fan ratio`}
          accentColor="#FF6B6B"
        />
      </div>

      {/* Chart + Tracks */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PriceChart history={artist.priceHistory || []} currentPrice={artist.price} />
        </div>
        <div>
          {artist.topTracks && artist.topTracks.length > 0 ? (
            <TopTracksList tracks={artist.topTracks} artistName={artist.name} />
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
              No top tracks returned from Spotify/Last.fm yet.
            </div>
          )}
        </div>
      </div>

      {/* Bio */}
      {artist.bio && (
        <div className="mb-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-base font-extrabold text-[#1F2937]">Biography</h2>
          <p
            className={`text-sm leading-relaxed text-[#6B7280] ${
              bioExpanded ? '' : 'line-clamp-4'
            }`}
          >
            {artist.bio}
          </p>
          <button
            onClick={() => setBioExpanded((prev) => !prev)}
            className="mt-2.5 text-xs font-bold text-[#FF6B6B] hover:underline"
          >
            {bioExpanded ? 'Show Less ▲' : 'Read More ▼'}
          </button>
        </div>
      )}

      {/* Similar Artists */}
      {artist.similarArtists && artist.similarArtists.length > 0 && (
        <SimilarArtists artists={artist.similarArtists} />
      )}

      <BuyModal
        open={buyOpen}
        artistName={artist.name}
        price={artist.price}
        coins={profile?.coins ?? 0}
        onClose={() => setBuyOpen(false)}
        onConfirm={handleBuyConfirm}
      />
    </AppShell>
  );
}
