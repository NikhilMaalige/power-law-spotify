'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useUserDoc } from '@/components/UserDocProvider';
import { PortfolioSummary } from '@/components/PortfolioSummary';
import { InvestmentCard } from '@/components/InvestmentCard';
import { SellModal } from '@/components/SellModal';
import { getCachedLivePrice, refreshArtistPrices } from '@/lib/apiClient';
import { getInvestments, sellShares } from '@/lib/investments';
import { getTransactions } from '@/lib/transactions';
import { Investment, Transaction } from '@/lib/types';

export default function PortfolioPage() {
  const { user, profile, updateCoinsLocally } = useUserDoc();
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selling, setSelling] = useState<Investment | null>(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) {
      setInvestments([]);
      setTransactions([]);
      setLoading(false);
      return;
    }
    try {
      const [invData, txData] = await Promise.all([
        getInvestments(user.id),
        getTransactions(user.id),
      ]);
      if (invData.length > 0) {
        await refreshArtistPrices(
          invData.map((inv) => ({ artistId: inv.artistId, artistName: inv.artistName }))
        );
      }
      setInvestments(invData);
      setTransactions(txData);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const priceFor = (inv: Investment) =>
    getCachedLivePrice(inv.artistId)?.price ?? inv.purchasePrice;

  const portfolioValue = investments.reduce(
    (sum, inv) => sum + priceFor(inv) * inv.shares,
    0
  );
  const costBasis = investments.reduce(
    (sum, inv) => sum + inv.purchasePrice * inv.shares,
    0
  );
  const totalPnL = Math.round((portfolioValue - costBasis) * 100) / 100;

  const handleSell = async (shares: number) => {
    if (!user?.id || !selling || !profile) throw new Error('Not signed in');
    const currentPrice = priceFor(selling);
    const result = await sellShares(
      user.id,
      selling.id,
      shares,
      currentPrice,
      profile.coins
    );
    updateCoinsLocally(result.newCoins);
    setNotice(
      `Sold ${shares} share(s) of ${selling.artistName} for ${result.proceeds} coins (${
        result.profit >= 0 ? '+' : ''
      }${result.profit} P&L).`
    );
    setSelling(null);
    await load();
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#1F2937]">Your Portfolio</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Holdings, valuation, P&amp;L, and transaction history
          </p>
        </div>
        <button
          onClick={() => {
            setRefreshing(true);
            load();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-bold text-[#6B7280] transition hover:border-[#FF6B6B] hover:text-[#FF6B6B]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Prices
        </button>
      </div>

      {notice && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-4 py-3 text-sm font-semibold text-[#0F766E]">
          <span>{notice}</span>
          <button
            onClick={() => setNotice('')}
            className="text-xs font-bold underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
        </div>
      ) : (
        <div className="space-y-8">
          <PortfolioSummary
            coins={profile?.coins ?? 0}
            portfolioValue={portfolioValue}
            totalPnL={totalPnL}
            holdingsCount={investments.length}
          />

          <section>
            <h2 className="mb-4 text-xl font-extrabold text-[#1F2937]">Current Holdings</h2>
            {investments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center">
                <p className="text-base font-extrabold text-[#1F2937]">
                  No investments yet
                </p>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Discover artists and buy shares to start building your portfolio.
                </p>
                <Link
                  href="/discover"
                  className="mt-5 inline-flex items-center rounded-xl bg-[#FF6B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#FA5252]"
                >
                  Browse Artists
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {investments.map((item) => (
                  <InvestmentCard
                    key={item.id}
                    investment={item}
                    currentPrice={priceFor(item)}
                    onSell={() => setSelling(item)}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-extrabold text-[#1F2937]">
              Transaction History
            </h2>
            {transactions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
                Your buy and sell activity will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
                <table className="min-w-full divide-y divide-[#F3F5F9] text-sm">
                  <thead className="bg-[#F8FAFC] text-left text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    <tr>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Artist</th>
                      <th className="px-4 py-3">Shares</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F5F9]">
                    {transactions.slice(0, 25).map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${
                              tx.type === 'buy'
                                ? 'bg-[#14B8A6]/15 text-[#0D9488]'
                                : 'bg-[#FF6B6B]/15 text-[#C92A2A]'
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-[#1F2937]">
                          <Link
                            href={`/artist/${encodeURIComponent(tx.artistId)}`}
                            className="hover:text-[#FF6B6B]"
                          >
                            {tx.artistName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#6B7280]">{tx.shares}</td>
                        <td className="px-4 py-3 text-[#6B7280]">{tx.pricePerShare}</td>
                        <td className="px-4 py-3 font-bold text-[#1F2937]">
                          {tx.total.toLocaleString()} coins
                        </td>
                        <td className="px-4 py-3 text-xs text-[#6B7280]">
                          {new Date(tx.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {selling && (
        <SellModal
          open={Boolean(selling)}
          artistName={selling.artistName}
          sharesOwned={selling.shares}
          purchasePrice={selling.purchasePrice}
          currentPrice={priceFor(selling)}
          onClose={() => setSelling(null)}
          onConfirm={handleSell}
        />
      )}
    </AppShell>
  );
}
