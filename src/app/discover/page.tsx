'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ArtistCard } from '@/components/ArtistCard';
import { fetchArtists } from '@/lib/apiClient';
import { SpotifyArtist } from '@/lib/types';

const BADGE_FILTERS = [
  { id: 'all', label: 'All Artists' },
  { id: 'underground', label: 'Underground' },
  { id: 'rising_star', label: 'Rising Star' },
];

const PAGE_SIZE = 28;

export default function DiscoverPage() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [artists, setArtists] = useState<SpotifyArtist[]>([]);
  const [total, setTotal] = useState(0);
  const [source, setSource] = useState<'spotify' | 'catalog'>('catalog');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchArtists({
        q: debouncedQuery,
        category: selectedFilter,
        offset: 0,
        limit: PAGE_SIZE,
      });
      setArtists(data.artists);
      setTotal(data.total);
      setSource(data.source);
    } catch (err) {
      console.error('Discover search error:', err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, selectedFilter]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await fetchArtists({
        q: debouncedQuery,
        category: selectedFilter,
        offset: artists.length,
        limit: PAGE_SIZE,
      });
      setArtists((prev) => [...prev, ...data.artists]);
      setTotal(data.total);
    } catch (err) {
      console.error('Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = artists.length < total;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#1F2937]">Discover Artists</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Sorted by share price ·{' '}
            {total > 0
              ? `Showing ${artists.length.toLocaleString()} of ${total.toLocaleString()}`
              : '0'}{' '}
            artists
            {source === 'spotify' ? ' · Live Spotify results' : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {BADGE_FILTERS.map((f) => {
            const active = selectedFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setSelectedFilter(f.id)}
                className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-[#FF6B6B] bg-[#FF6B6B] text-white shadow-sm'
                    : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#FF6B6B]/50 hover:text-[#1F2937]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by artist name or genre (e.g. dream pop, Clairo, indie)..."
          className="h-12 w-full rounded-2xl border border-[#E5E7EB] bg-white pl-12 pr-12 text-sm text-[#1F2937] shadow-sm outline-none transition placeholder:text-[#9CA3AF] focus:border-[#FF6B6B] focus:ring-2 focus:ring-[#FF6B6B]/15"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F5F9]"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
          <p className="mt-3 text-sm text-[#6B7280]">Searching artists...</p>
        </div>
      ) : artists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white py-20 text-center">
          <p className="text-base font-bold text-[#1F2937]">
            No artists found matching &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-[#6B7280]">
            Try a different artist name, genre, or category filter.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {artists.map((artist, idx) => (
              <ArtistCard key={`${artist.id}-${idx}`} artist={artist} />
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            {hasMore ? (
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#FF6B6B] bg-white px-6 py-3 text-sm font-extrabold text-[#FF6B6B] shadow-sm transition hover:bg-[#FF6B6B] hover:text-white disabled:opacity-60"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                Load More Artists ({(total - artists.length).toLocaleString()} remaining)
              </button>
            ) : (
              <p className="text-xs italic text-[#6B7280]">
                All {total.toLocaleString()} matching artists displayed
              </p>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
