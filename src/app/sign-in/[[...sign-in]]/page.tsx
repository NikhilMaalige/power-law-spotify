import React from 'react';
import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { TrendingUp } from 'lucide-react';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FC] px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#FF6B6B] text-white shadow-sm">
          <TrendingUp className="h-5 w-5" />
        </div>
        <span className="text-xl font-extrabold tracking-tight text-[#1F2937]">
          Artist <span className="text-[#FF6B6B]">Exchange</span>
        </span>
      </Link>

      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        forceRedirectUrl="/dashboard"
      />
    </div>
  );
}
