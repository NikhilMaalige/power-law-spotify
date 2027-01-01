import React from 'react';
import Link from 'next/link';
import { Users } from 'lucide-react';

interface SimilarArtist {
  id: string;
  name: string;
  imageUrl?: string;
}

export function SimilarArtists({ artists }: { artists: SimilarArtist[] }) {
  if (!artists || artists.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-[#1F2937]">
        <Users className="h-5 w-5 text-[#14B8A6]" />
        Fans Also Like
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        {artists.map((artist, idx) => (
          <Link
            key={artist.id || idx}
            href={`/artist/${encodeURIComponent(artist.name)}`}
            className="group flex flex-col items-center rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-center transition hover:border-[#FF6B6B]/40 hover:bg-white hover:shadow-sm"
          >
            <img
              src={artist.imageUrl || `https://picsum.photos/seed/${encodeURIComponent(artist.name)}/200`}
              alt={artist.name}
              className="mb-2.5 h-16 w-16 rounded-full bg-[#E5E7EB] object-cover"
              loading="lazy"
            />
            <span className="line-clamp-2 text-xs font-bold text-[#1F2937] group-hover:text-[#FF6B6B]">
              {artist.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
