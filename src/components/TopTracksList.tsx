import React from 'react';
import { ExternalLink, Music2 } from 'lucide-react';

interface Track {
  id: string;
  name: string;
  durationMs: number;
  previewUrl?: string;
  spotifyUrl?: string;
}

function formatDuration(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function TopTracksList({ tracks, artistName }: { tracks: Track[]; artistName: string }) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#1F2937]">
        <Music2 className="h-5 w-5 text-[#FF6B6B]" />
        Popular Tracks
      </h2>

      <div className="divide-y divide-[#F3F5F9]">
        {tracks.slice(0, 5).map((track, index) => {
          const href =
            track.spotifyUrl ||
            `https://open.spotify.com/search/${encodeURIComponent(`${track.name} ${artistName}`)}`;
          return (
            <a
              key={track.id || index}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3 py-3 transition hover:text-[#FF6B6B]"
            >
              <span className="w-6 text-sm font-black text-[#FF6B6B]">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1F2937] group-hover:text-[#FF6B6B]">
                {track.name}
              </span>
              <span className="text-xs text-[#6B7280]">{formatDuration(track.durationMs)}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF] group-hover:text-[#FF6B6B]" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
