import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Instrument_Serif, IBM_Plex_Sans } from 'next/font/google';
import './globals.css';
import AppShell from '@/components/AppShell';

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['400'],
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'MoneyControl — Personal Expense Ledger',
  description: 'A quiet, exact ledger for tracking every rupee and cutting unnecessary spend.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${instrumentSerif.variable} ${ibmPlexSans.variable} min-h-screen bg-[#F7F5F0] text-[#141413]`}>
        <Suspense fallback={<div className="min-h-screen bg-[#F7F5F0]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
