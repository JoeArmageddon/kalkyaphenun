'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid3X3, Menu, Shirt, Sparkles, UserRound } from 'lucide-react';

const nav = [
  { href: '/', label: 'Stylist', Icon: Sparkles },
  { href: '/wardrobe', label: 'Closet', Icon: Shirt },
  { href: '/outfit-results', label: 'Looks', Icon: Grid3X3 }
];

export function AppShell({ children }) {
  const pathname = usePathname();

  return (
    <main className="atelier-shell">
      <header className="fixed left-0 right-0 top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-[8px] text-mist transition hover:bg-white/5 hover:text-paper"
            aria-label="Open menu"
          >
            <Menu size={20} strokeWidth={1.4} />
          </button>
          <Link href="/" className="text-sm font-light uppercase text-paper">
            Kal Kya Pehnun
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-[8px] text-mist transition hover:bg-white/5 hover:text-paper"
            aria-label="Personal profile"
          >
            <UserRound size={19} strokeWidth={1.35} />
          </button>
        </div>
      </header>

      <div className="relative mx-auto min-h-screen max-w-6xl px-4 pb-32 pt-24 sm:px-8">{children}</div>

      <nav className="fixed bottom-5 left-1/2 z-50 flex w-[min(92vw,390px)] -translate-x-1/2 items-center justify-around gap-2 rounded-[8px] border border-white/10 bg-white/[0.08] px-3 py-3 shadow-[0_18px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        {nav.map(({ href, label, Icon }) => {
          const active = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-20 flex-col items-center gap-1 rounded-[8px] px-3 py-2 text-[0.68rem] transition ${
                active ? 'bg-white/[0.12] text-paper' : 'text-mist hover:bg-white/[0.06] hover:text-paper'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 1.8 : 1.35} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </main>
  );
}
