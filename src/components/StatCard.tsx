import React from 'react';

interface Props {
  label: string;
  value: string;
  subValue?: string;
  accentColor?: string;
}

export function StatCard({ label, value, subValue, accentColor = '#F59E0B' }: Props) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">{label}</p>
      <p className="mt-1.5 text-2xl font-black" style={{ color: accentColor }}>
        {value}
      </p>
      {subValue && <p className="mt-0.5 text-xs text-[#6B7280]">{subValue}</p>}
    </div>
  );
}
