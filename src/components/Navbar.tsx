'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import {
  Briefcase,
  Coins,
  Compass,
  Home,
  ListMusic,
  TrendingUp,
  User,
} from 'lucide-react';
import { useUserDoc } from './UserDocProvider';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/discover', label: 'Discover', icon: Compass },
  { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { href: '/playlist', label: 'Playlist', icon: ListMusic },
  { href: '/profile', label: 'Profile', icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const { profile } = useUserDoc();

  const isActive = (href: string) =>
    pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#FF6B6B] text-white shadow-sm">
                <TrendingUp className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#1F2937]">
                Artist <span className="text-[#FF6B6B]">Exchange</span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#FF6B6B]/10 text-[#FF6B6B]'
                        : 'text-[#6B7280] hover:bg-[#F3F5F9] hover:text-[#1F2937]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/portfolio"
              className="flex items-center gap-1.5 rounded-full border border-[#FF6B6B]/40 bg-[#FF6B6B]/5 px-3.5 py-1.5 text-sm font-bold text-[#FF6B6B] transition hover:bg-[#FF6B6B]/10"
            >
              <Coins className="h-4 w-4 text-[#F59E0B]" />
              <span>{(profile?.coins ?? 1000).toLocaleString()}</span>
            </Link>
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                  active ? 'text-[#FF6B6B]' : 'text-[#6B7280]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
