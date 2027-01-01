'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Coins, TrendingDown, TrendingUp } from 'lucide-react';

interface Props {
  history: { date: string; price: number }[];
  currentPrice: number;
}

export function PriceChart({ history, currentPrice }: Props) {
  const data =
    history.length > 0
      ? history
      : [
          { date: 'Day 1', price: Math.max(8, currentPrice - 4) },
          { date: 'Day 2', price: Math.max(8, currentPrice - 2) },
          { date: 'Day 3', price: Math.max(8, currentPrice - 3) },
          { date: 'Day 4', price: currentPrice - 1 },
          { date: 'Today', price: currentPrice },
        ];

  const firstPrice = data[0].price;
  const lastPrice = data[data.length - 1].price;
  const delta = Math.round((lastPrice - firstPrice) * 10) / 10;
  const deltaPercent =
    firstPrice > 0 ? Math.round(((lastPrice - firstPrice) / firstPrice) * 1000) / 10 : 0;
  const isPositive = delta >= 0;
  const strokeColor = isPositive ? '#14B8A6' : '#FF6B6B';

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
            Stock Price History (7 Days)
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-black text-[#FF6B6B]">
            <Coins className="h-5 w-5 text-[#F59E0B]" />
            {currentPrice}
            <span className="text-sm font-medium text-[#6B7280]">coins / share</span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            isPositive
              ? 'bg-[#14B8A6]/15 text-[#0D9488]'
              : 'bg-[#FF6B6B]/15 text-[#C92A2A]'
          }`}
        >
          {isPositive ? (
            <TrendingUp className="h-3.5 w-3.5" />
          ) : (
            <TrendingDown className="h-3.5 w-3.5" />
          )}
          {isPositive ? `+${delta}` : delta} ({isPositive ? '+' : ''}
          {deltaPercent}%)
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis
              dataKey="date"
              tick={{ fill: '#6B7280', fontSize: 12 }}
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fill: '#6B7280', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E5E7EB',
                borderRadius: '12px',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
              }}
              formatter={(value: number) => [`${value} coins`, 'Price']}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={strokeColor}
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#priceFill)"
              activeDot={{ r: 5, fill: strokeColor, stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
