'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookmarkCheck, BookmarkPlus, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { BuiltPlaylist } from '@/lib/types';

interface Props {
  playlist: BuiltPlaylist;
  onReset: () => void;
  onSave?: () => Promise<void>;
  saved?: boolean;
}

function formatDuration(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function PlaylistResult({ playlist, onReset, onSave, saved }: Props) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSave = async () => {
    if (!onSave || saved) return;
    try {
      setSaving(true);
      setSaveError('');
      await onSave();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save playlist');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#14B8A6]">
              {playlist.source === 'groq' ? 'AI Curated Playlist' : 'Catalog Curated Playlist'}
            </p>
            <h2 className="mt-1 text-2xl font-black text-[#1F2937]">{playlist.title}</h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              {playlist.tracks.length} songs · {playlist.genres.join(', ')}
              {playlist.investedArtists && playlist.investedArtists.length > 0
                ? ' · inspired by your holdings'
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {onSave && (
              <button
                onClick={handleSave}
                disabled={saved || saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-4 py-2.5 text-sm font-extrabold text-[#0F1119] transition hover:bg-[#0D9488] hover:text-white disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : saved ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" />
                )}
                {saved ? 'Saved to Profile' : 'Save to Profile'}
              </button>
            )}
            <button
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FF6B6B] bg-[#F3F5F9] px-4 py-2.5 text-sm font-bold text-[#FF6B6B] transition hover:bg-[#FF6B6B] hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Generate Another
            </button>
          </div>
        </div>

        {saveError && (
          <p className="mt-3 rounded-lg bg-[#FF6B6B]/10 px-3 py-2 text-sm font-semibold text-[#C92A2A]">
            {saveError}
          </p>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="divide-y divide-[#F3F5F9]">
          {playlist.tracks.map((track, index) => (
            <div
              key={`${track.id}-${index}`}
              className="flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-[#F8FAFC]"
            >
              <span className="w-6 text-center text-sm font-black text-[#FF6B6B]">
                {index + 1}
              </span>
              {track.albumArt ? (
                <img
                  src={track.albumArt}
                  alt={track.name}
                  className="h-11 w-11 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F3F5F9] text-sm font-bold text-[#6B7280]">
                  🎵
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#1F2937]">{track.name}</p>
                <Link
                  href={`/artist/${encodeURIComponent(track.artistId)}`}
                  className="truncate text-xs font-medium text-[#6B7280] hover:text-[#FF6B6B]"
                >
                  {track.artistName}
                </Link>
              </div>
              <span className="text-xs font-medium text-[#6B7280]">
                {formatDuration(track.durationMs)}
              </span>
              <a
                href={
                  track.spotifyUrl ||
                  `https://open.spotify.com/search/${encodeURIComponent(
                    `${track.name} ${track.artistName}`
                  )}`
                }
                target="_blank"
                rel="noreferrer"
                className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#14B8A6]/10 hover:text-[#14B8A6]"
                title="Open on Spotify"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
