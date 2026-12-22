'use client';

import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { useSmoothScroll } from '@/components/layout/SmoothScroll';

export function Footer() {
  const { scrollTo } = useSmoothScroll();
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-black px-5 pb-24 pt-12 sm:px-8 sm:pb-12 lg:px-12">
      <div className="glass-panel mx-auto flex max-w-[1440px] flex-col gap-5 rounded-3xl px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          <span className="text-neutral-300">
            © {year} {PROFILE.name}
          </span>
          <span aria-hidden="true" className="text-neutral-700">
            ·
          </span>
          <span>{PROFILE.location}</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-[0.2em] text-neutral-400">
          {PROFILE.socials.map((social) => (
            <a
              key={social.label}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span>{social.label}</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          ))}
          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-neutral-200 transition-colors hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span>Top</span>
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
