import React from 'react';
import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  Coins,
  ListMusic,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB]/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#FF6B6B] text-white shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#1F2937]">
              Artist <span className="text-[#FF6B6B]">Exchange</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="rounded-xl px-4 py-2 text-sm font-bold text-[#1F2937] transition hover:bg-[#F3F5F9]"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="rounded-xl bg-[#FF6B6B] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#FA5252]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#F59E0B]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-12 h-96 w-96 rounded-full bg-[#14B8A6]/15 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 pb-20 pt-20 text-center sm:px-6 lg:px-8 lg:pt-28">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309]">
            <Sparkles className="h-3.5 w-3.5" />
            Gamified Music Discovery · Virtual Coins Only
          </div>

          <h1 className="mt-6 text-4xl font-black tracking-tight text-[#1F2937] sm:text-6xl lg:text-7xl">
            Discover hidden gems.{' '}
            <span className="bg-gradient-to-r from-[#F59E0B] via-[#FF6B6B] to-[#14B8A6] bg-clip-text text-transparent">
              Invest in their rise.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#6B7280]">
            Start with <strong className="text-[#1F2937]">1,000 virtual coins</strong>. Back
            up-and-coming artists before they go mainstream, track your portfolio P&amp;L as
            their audience grows, and build AI-curated playlists of smaller artists.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/sign-up"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-[#FF6B6B] px-8 py-4 text-base font-extrabold text-white shadow-lg shadow-[#FF6B6B]/20 transition hover:opacity-95 sm:w-auto"
            >
              Create Free Account
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex w-full items-center justify-center rounded-2xl border-2 border-[#E5E7EB] bg-white px-8 py-4 text-base font-bold text-[#1F2937] transition hover:border-[#FF6B6B] hover:text-[#FF6B6B] sm:w-auto"
            >
              Sign In
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm font-semibold text-[#6B7280]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#14B8A6]" />
              No real money involved
            </span>
            <span className="inline-flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#F59E0B]" />
              1,600+ catalog artists + live Spotify search
            </span>
            <span className="inline-flex items-center gap-2">
              <Coins className="h-4 w-4 text-[#FF6B6B]" />
              +25 daily reward coins
            </span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14B8A6]/15 text-[#14B8A6]">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-xl font-extrabold text-[#1F2937]">Discovery Score</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
              Every artist gets a live score from Last.fm listener counts, total plays, and
              fan ratio so you can spot Underground and Rising Star talent early.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-xl font-extrabold text-[#1F2937]">Virtual Stock Market</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
              Buy and sell shares using virtual coins. Prices update with listener growth and
              market sentiment, complete with 7-day interactive charts and portfolio P&amp;L.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF6B6B]/15 text-[#FF6B6B]">
              <ListMusic className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-xl font-extrabold text-[#1F2937]">
              AI Playlist Generator
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
              Pick your genres, mood, and favorite or invested artists. Groq AI curates real
              tracks from smaller artists and lets you save playlists straight to your profile.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E5E7EB] bg-white py-8 text-center text-sm text-[#6B7280]">
        Artist Exchange — Built for music discovery. Virtual coins only, no real money.
      </footer>
    </div>
  );
}
