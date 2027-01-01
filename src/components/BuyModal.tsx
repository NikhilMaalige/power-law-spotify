'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Coins, Loader2, Minus, Plus, X } from 'lucide-react';

interface Props {
  open: boolean;
  artistName: string;
  price: number;
  coins: number;
  onClose: () => void;
  onConfirm: (shares: number) => Promise<void>;
}

export function BuyModal({ open, artistName, price, coins, onClose, onConfirm }: Props) {
  const [shares, setShares] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setShares(1);
    setError('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const total = useMemo(() => Math.round(price * shares * 100) / 100, [price, shares]);
  const maxAffordable = Math.max(0, Math.floor(coins / Math.max(price, 0.01)));

  if (!open) return null;

  const adjust = (delta: number) => {
    setError('');
    setShares((prev) => Math.max(1, Math.min(Math.max(1, maxAffordable), prev + delta)));
  };

  const handleConfirm = async () => {
    if (total > coins) {
      setError('Not enough coins');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await onConfirm(shares);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Purchase failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black text-[#1F2937]">Buy Shares</h2>
            <p className="mt-0.5 text-sm text-[#6B7280]">{artistName}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F5F9] hover:text-[#1F2937]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-2 rounded-xl bg-[#F8FAFC] p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Price / share</span>
            <span className="inline-flex items-center gap-1 font-bold text-[#FF6B6B]">
              <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
              {price}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Your balance</span>
            <span className="font-bold text-[#1F2937]">{coins.toLocaleString()} coins</span>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            Shares
          </p>
          <div className="mt-3 flex items-center justify-center gap-5">
            <button
              onClick={() => adjust(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3F5F9] text-[#1F2937] transition hover:bg-[#E5E7EB]"
              aria-label="Decrease shares"
            >
              <Minus className="h-5 w-5" />
            </button>
            <span className="min-w-[56px] text-center text-3xl font-black text-[#1F2937]">
              {shares}
            </span>
            <button
              onClick={() => adjust(1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3F5F9] text-[#1F2937] transition hover:bg-[#E5E7EB]"
              aria-label="Increase shares"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 text-center">
            <button
              onClick={() => {
                setShares(Math.max(1, maxAffordable));
                setError('');
              }}
              className="text-xs font-bold text-[#14B8A6] hover:underline"
            >
              Max affordable ({maxAffordable})
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-4">
          <span className="text-sm font-semibold text-[#6B7280]">Total Cost</span>
          <span className="inline-flex items-center gap-1.5 text-xl font-black text-[#FF6B6B]">
            <Coins className="h-5 w-5 text-[#F59E0B]" />
            {total.toLocaleString()}
          </span>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-[#FF6B6B]/10 px-3 py-2 text-center text-sm font-semibold text-[#C92A2A]">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={handleConfirm}
            disabled={loading || maxAffordable < 1}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#14B8A6] py-3 text-sm font-extrabold text-[#0F1119] transition hover:bg-[#0D9488] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm Purchase'}
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-[#6B7280] hover:bg-[#F3F5F9]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
