'use client';

import { useEffect, useState } from 'react';
import { Menu, MessageSquare, X } from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { useChat } from '@/components/chat/ChatProvider';
import { useSmoothScroll } from '@/components/layout/SmoothScroll';

const NAV_ITEMS = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollTo } = useSmoothScroll();
  const { openChat } = useChat();

  useEffect(() => {
    // Only flip boolean when crossing 28px threshold (no continuous scroll state updates)
    let last = false;
    const onScroll = () => {
      const next = window.scrollY > 28;
      if (next !== last) {
        last = next;
        setScrolled(next);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNav = (href: string) => {
    setMobileOpen(false);
    scrollTo(href);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className={`mx-auto flex h-14 max-w-[1400px] items-center justify-between rounded-full px-4 transition-colors duration-200 sm:px-6 ${
            scrolled ? 'glass-header' : 'bg-transparent'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('#top')}
            aria-label={`${PROFILE.name} — Back to top`}
            className="group flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] font-display text-xs font-semibold tracking-[0.14em] text-white transition-colors duration-200 group-hover:bg-white group-hover:text-black">
              {PROFILE.initials}
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.22em] text-neutral-300 sm:inline">
              {PROFILE.name}
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNav(item.href)}
                className="py-1 text-[11px] uppercase tracking-[0.22em] text-neutral-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => openChat()}
              className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-[0.2em] text-neutral-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Chat</span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('#quote')}
              className="inline-flex items-center rounded-full bg-white px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Hire me
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="glass-panel inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:border-white/30 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-40 flex flex-col justify-between bg-black/96 px-6 pb-10 pt-24 md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_ITEMS.map((item, idx) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNav(item.href)}
                className="glass-panel flex items-baseline justify-between rounded-2xl px-5 py-4 text-left font-display text-2xl font-medium tracking-tight text-white transition-colors hover:bg-white/[0.08]"
              >
                <span>{item.label}</span>
                <span className="font-mono text-xs text-neutral-500">0{idx + 1}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleNav('#quote')}
              className="flex w-full items-center justify-center rounded-full bg-white py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-black"
            >
              Hire me
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openChat();
              }}
              className="glass-panel flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-white"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{PROFILE.heroCtas.secondary}</span>
            </button>
            <p className="text-center text-xs text-neutral-500">
              {PROFILE.availability}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
