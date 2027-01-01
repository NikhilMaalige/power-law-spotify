'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useClerk } from '@clerk/nextjs';
import { Coins, ChevronDown, ChevronUp, Loader2, LogOut, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useUserDoc } from '@/components/UserDocProvider';
import { TrackedArtistRow } from '@/components/TrackedArtistRow';
import { getCachedLivePrice, refreshArtistPrices } from '@/lib/apiClient';
import { getTrackedArtists } from '@/lib/trackedArtists';
import { getInvestments } from '@/lib/investments';
import { getTransactions } from '@/lib/transactions';
import { deleteSavedPlaylist, getSavedPlaylists } from '@/lib/savedPlaylists';
import { SavedPlaylist, TrackedArtist } from '@/lib/types';

export default function ProfilePage() {
  const { signOut } = useClerk();
  const { user, profile } = useUserDoc();
  const [tracked, setTracked] = useState<TrackedArtist[]>([]);
  const [playlists, setPlaylists] = useState<SavedPlaylist[]>([]);
  const [expandedPlaylist, setExpandedPlaylist] = useState<string | null>(null);
  const [stats, setStats] = useState({
    investments: 0,
    trades: 0,
    profit: 0,
    tracked: 0,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const [trackedList, investments, txs, saved] = await Promise.all([
        getTrackedArtists(user.id),
        getInvestments(user.id),
        getTransactions(user.id),
        getSavedPlaylists(user.id),
      ]);

      if (investments.length > 0) {
        await refreshArtistPrices(
          investments.map((inv) => ({
            artistId: inv.artistId,
            artistName: inv.artistName,
          }))
        );
      }

      const portfolioValue = investments.reduce((sum, inv) => {
        const price = getCachedLivePrice(inv.artistId)?.price ?? inv.purchasePrice;
        return sum + price * inv.shares;
      }, 0);
      const costBasis = investments.reduce(
        (sum, inv) => sum + inv.purchasePrice * inv.shares,
        0
      );
      const simpleProfit = Math.round((portfolioValue - costBasis) * 100) / 100;

      setTracked(trackedList.slice(0, 12));
      setPlaylists(saved);
      setStats({
        investments: investments.length,
        trades: txs.length,
        profit: simpleProfit,
        tracked: trackedList.length,
      });
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeletePlaylist = async (pl: SavedPlaylist) => {
    if (!user?.id) return;
    if (!window.confirm(`Delete playlist "${pl.title}"?`)) return;
    await deleteSavedPlaylist(user.id, pl.id);
    setPlaylists((prev) => prev.filter((p) => p.id !== pl.id));
  };

  const displayName = profile?.name || user?.fullName || 'Music Collector';
  const email = profile?.email || user?.primaryEmailAddress?.emailAddress || '';

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-black text-[#1F2937]">Your Profile</h1>
        <button
          onClick={() => signOut({ redirectUrl: '/' })}
          className="inline-flex items-center gap-2 rounded-xl border border-[#FF6B6B] bg-[#FF6B6B]/10 px-4 py-2 text-sm font-bold text-[#FF6B6B] transition hover:bg-[#FF6B6B] hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="space-y-6">
          <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-7 text-center shadow-sm">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={displayName}
                className="mb-4 h-20 w-20 rounded-full object-cover ring-4 ring-[#FF6B6B]/15"
              />
            ) : (
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#F59E0B] to-[#FF6B6B] text-3xl font-black text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <h2 className="text-xl font-extrabold text-[#1F2937]">{displayName}</h2>
            <p className="mt-0.5 text-sm text-[#6B7280]">{email}</p>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#FF6B6B]/40 bg-[#F3F5F9] px-4 py-1.5 text-sm font-extrabold text-[#FF6B6B]">
              <Coins className="h-4 w-4 text-[#F59E0B]" />
              {(profile?.coins ?? 1000).toLocaleString()} coins
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-extrabold text-[#1F2937]">Your Stats</h3>
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-6 w-6 animate-spin text-[#F59E0B]" />
              </div>
            ) : (
              <div className="divide-y divide-[#F3F5F9] text-sm">
                <div className="flex justify-between py-2.5">
                  <span className="text-[#6B7280]">Open positions</span>
                  <span className="font-extrabold text-[#1F2937]">{stats.investments}</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#6B7280]">Trades made</span>
                  <span className="font-extrabold text-[#1F2937]">{stats.trades}</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#6B7280]">Unrealized P&amp;L</span>
                  <span
                    className={`font-extrabold ${
                      stats.profit >= 0 ? 'text-[#14B8A6]' : 'text-[#FF6B6B]'
                    }`}
                  >
                    {stats.profit >= 0 ? '+' : ''}
                    {stats.profit}
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#6B7280]">Artists tracked</span>
                  <span className="font-extrabold text-[#1F2937]">{stats.tracked}</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#6B7280]">Saved playlists</span>
                  <span className="font-extrabold text-[#1F2937]">{playlists.length}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Columns: Playlists + Tracked */}
        <div className="space-y-8 lg:col-span-2">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#1F2937]">Saved Playlists</h2>
              <Link
                href="/playlist"
                className="text-sm font-semibold text-[#FF6B6B] hover:underline"
              >
                + Generate New
              </Link>
            </div>

            {playlists.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
                Generate a playlist and click Save to Profile to keep it here.
              </div>
            ) : (
              <div className="space-y-3">
                {playlists.map((pl) => {
                  const open = expandedPlaylist === pl.id;
                  return (
                    <div
                      key={pl.id}
                      className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          onClick={() => setExpandedPlaylist(open ? null : pl.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <h3 className="truncate text-base font-extrabold text-[#1F2937]">
                            {pl.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            {pl.tracks.length} songs ·{' '}
                            {pl.source === 'groq' ? 'AI curated' : 'Catalog curated'} ·{' '}
                            {pl.genres.slice(0, 3).join(', ')}
                          </p>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setExpandedPlaylist(open ? null : pl.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#14B8A6] hover:bg-[#14B8A6]/10"
                          >
                            {open ? (
                              <>
                                Hide <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                Tracks <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleDeletePlaylist(pl)}
                            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FF6B6B]/10 hover:text-[#FF6B6B]"
                            title="Delete playlist"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {open && (
                        <div className="mt-3 divide-y divide-[#F3F5F9] border-t border-[#F3F5F9] pt-2">
                          {pl.tracks.map((t, i) => (
                            <Link
                              key={`${pl.id}-${t.id}-${i}`}
                              href={`/artist/${encodeURIComponent(t.artistId)}`}
                              className="flex items-center gap-3 py-2 text-sm hover:text-[#FF6B6B]"
                            >
                              <span className="w-5 text-xs font-black text-[#FF6B6B]">
                                {i + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-bold text-[#1F2937]">{t.name}</p>
                                <p className="truncate text-xs text-[#6B7280]">
                                  {t.artistName}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-extrabold text-[#1F2937]">Tracked Artists</h2>
            {tracked.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
                Star artists from their detail page to track them here.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {tracked.map((a) => (
                  <TrackedArtistRow key={a.id} artist={a} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
