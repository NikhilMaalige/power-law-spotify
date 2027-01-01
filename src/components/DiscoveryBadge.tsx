import React from 'react';
import { DiscoveryBadgeInfo } from '@/lib/types';

interface Props {
  badge: DiscoveryBadgeInfo;
  score: number;
  compact?: boolean;
}

export function DiscoveryBadge({ badge, score, compact }: Props) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-tight"
      style={{
        backgroundColor: badge.bgLight,
        borderColor: badge.color,
        color: badge.color,
      }}
    >
      <span>{badge.label}</span>
      {!compact && (
        <span
          className="rounded-full px-1.5 py-0.5 text-[10px] font-black text-[#0F1119]"
          style={{ backgroundColor: badge.color }}
        >
          {score}
        </span>
      )}
    </span>
  );
}
