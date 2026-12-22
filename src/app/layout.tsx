import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { UserDocProvider } from '@/components/UserDocProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Artist Exchange — Discover & Invest in Rising Artists',
  description:
    'A gamified music discovery platform where you invest virtual coins in up-and-coming artists and generate AI-powered hidden-gem playlists.',
  icons: {
    icon: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: '#FF6B6B',
          colorText: '#1F2937',
          colorBackground: '#FFFFFF',
          borderRadius: '0.875rem',
        },
      }}
    >
      <html lang="en">
        <body className="min-h-screen bg-[#F7F8FC] text-[#1F2937] antialiased">
          <UserDocProvider>{children}</UserDocProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
