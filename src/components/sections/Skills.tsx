'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { RevealText } from '@/components/ui/RevealText';

const MARQUEE_LABELS = [
  'PYTHON',
  'C',
  'C++',
  'AI & MACHINE LEARNING (LEARNING)',
  'LEARNING WITH IBM',
];

export function Skills() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      id="skills"
      className="cv-auto relative overflow-hidden bg-black py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-neutral-500">
          <span>03 — Skills</span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play skills marquee' : 'Pause skills marquee'}
            className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-neutral-300 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {paused ? (
              <>
                <Play className="h-2.5 w-2.5" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-2.5 w-2.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>

        <RevealText className="mb-14">
          <h2 className="font-display text-[clamp(2.5rem,6vw,5.2rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-white">
            Core Toolkit
          </h2>
        </RevealText>
      </div>

      {/* Infinite monochrome marquee inside soft glass band (zero divider lines) */}
      <div
        aria-hidden="true"
        data-paused={paused ? 'true' : 'false'}
        className="skills-marquee-wrap relative mb-16 bg-white/[0.025] py-6"
      >
        <div className="skills-marquee-track flex w-max items-center">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {MARQUEE_LABELS.map((label) => (
                <div key={`${dup}-${label}`} className="flex items-center">
                  <span className="whitespace-nowrap px-8 font-display text-[clamp(1.6rem,4vw,3.1rem)] font-medium tracking-[-0.02em] text-neutral-200">
                    {label}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-600" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Dark glass skill cards separated by spacing instead of horizontal rules */}
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="space-y-3.5">
          {PROFILE.skills.map((skill, idx) => (
            <div
              key={skill.id}
              className="glass-panel grid gap-4 rounded-2xl px-6 py-6 transition-colors hover:border-white/20 hover:bg-white/[0.06] sm:grid-cols-12 sm:items-center"
            >
              <div className="font-mono text-xs text-neutral-600 sm:col-span-1">
                0{idx + 1}
              </div>
              <div className="sm:col-span-4">
                <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-white sm:text-3xl">
                  {skill.name}
                </h3>
              </div>
              <div className="text-sm leading-relaxed text-neutral-400 sm:col-span-5">
                {skill.note}
              </div>
              <div className="sm:col-span-2 sm:text-right">
                <span className="inline-block rounded-full bg-white/[0.07] px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-neutral-200">
                  {skill.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
