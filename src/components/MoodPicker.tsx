'use client';

import React from 'react';

const MOODS = [
  { id: 'chill', label: 'Chill', emoji: '🌊' },
  { id: 'energetic', label: 'Energetic', emoji: '⚡' },
  { id: 'melancholy', label: 'Melancholy', emoji: '🌧️' },
  { id: 'uplifting', label: 'Uplifting', emoji: '☀️' },
  { id: 'focus', label: 'Focus', emoji: '🎯' },
  { id: 'nightlife', label: 'Nightlife', emoji: '🌃' },
];

interface Props {
  selected: string;
  onChange: (mood: string) => void;
}

export function MoodPicker({ selected, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {MOODS.map((m) => {
        const active = selected === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={`flex flex-col items-center justify-center rounded-2xl border p-5 transition ${
              active
                ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-[#0D9488] shadow-sm'
                : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#14B8A6]/50 hover:text-[#1F2937]'
            }`}
          >
            <span className="mb-2 text-2xl">{m.emoji}</span>
            <span className="text-sm font-bold">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
