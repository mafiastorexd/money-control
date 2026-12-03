'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, ShieldAlert, Target, BarChart3 } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/transactions', label: 'Ledger', icon: Receipt },
  { href: '/budgets', label: 'Budgets & Leaks', icon: ShieldAlert },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/goals', label: 'Goals', icon: Target },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      {/* Editorial Masthead */}
      <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 border-b border-[#D8D4CC]">
        <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 h-14 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-baseline gap-2.5 cursor-pointer">
            <span className="font-display text-2xl text-[#141413]">MoneyControl</span>
            <span className="text-[11px] uppercase tracking-widest text-[#5C5A55]">INR · TURSO</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 text-xs uppercase tracking-wider py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#C84B31] text-[#141413] font-semibold'
                      : 'border-transparent text-[#5C5A55] hover:text-[#141413]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[#5C5A55]">
            <span className="w-2 h-2 rounded-full bg-[#6BBF7B]" aria-hidden="true" />
            <span>Turso Cloud</span>
          </span>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-12">
        <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F7F5F0] border-t border-[#D8D4CC] flex justify-around py-2.5 px-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`text-xs px-2 py-1 cursor-pointer ${
                active ? 'text-[#C84B31] font-semibold underline underline-offset-4' : 'text-[#5C5A55]'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
