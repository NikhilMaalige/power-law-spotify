'use client';

import React from 'react';

const GENRES = [
  'indie',
  'alternative',
  'dream pop',
  'lo-fi',
  'electronic',
  'r&b',
  'hip hop',
  'folk',
  'rock',
  'ambient',
  'jazz',
  'soul',
];

interface Props {
  selected: string[];
  onChange: (genres: string[]) => void;
}

export function GenrePicker({ selected, onChange }: Props) {
  const toggle = (genre: string) => {
    if (selected.includes(genre)) {
      onChange(selected.filter((g) => g !== genre));
    } else if (selected.length < 5) {
      onChange([...selected, genre]);
    }
  };

  return (
    <div>
      <p className="mb-3 text-sm text-[#6B7280]">
        Pick up to 5 genres ({selected.length}/5 selected)
      </p>
      <div className="flex flex-wrap gap-2.5">
        {GENRES.map((g) => {
          const active = selected.includes(g);
          return (
            <button
              key={g}
              type="button"
              onClick={() => toggle(g)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize transition ${
                active
                  ? 'border-[#FF6B6B] bg-[#FF6B6B] text-white shadow-sm'
                  : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#FF6B6B]/50 hover:text-[#1F2937]'
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>
    </div>
  );
}
