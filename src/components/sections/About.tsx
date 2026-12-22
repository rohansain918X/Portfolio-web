'use client';

import { PROFILE } from '@/config/profile';
import { RevealText } from '@/components/ui/RevealText';

const FACT_ROWS = [
  { label: 'Role', value: PROFILE.roleShort },
  { label: 'Institution', value: PROFILE.institution },
  { label: 'Location', value: PROFILE.location },
  { label: 'Languages', value: 'Python, C, C++' },
  { label: 'Availability', value: PROFILE.availabilityShort },
];

export function About() {
  return (
    <section
      id="about"
      className="cv-auto relative bg-black py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-neutral-500">
          <span>01 — About</span>
          <span>Profile</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <RevealText>
              <h2 className="font-display text-[clamp(2rem,4.4vw,3.85rem)] font-medium leading-[1.08] tracking-[-0.03em] text-white">
                {PROFILE.about}
              </h2>
            </RevealText>

            <div className="mt-10 flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-neutral-300">
              <span className="glass-panel rounded-full px-4 py-2">
                Learning with {PROFILE.learningPartner}
              </span>
              <span className="glass-panel rounded-full px-4 py-2">
                Small, working projects
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-6">
            <dl className="space-y-3">
              {FACT_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="glass-panel grid grid-cols-12 items-baseline gap-4 rounded-2xl px-5 py-4"
                >
                  <dt className="col-span-5 text-[10px] uppercase tracking-[0.22em] text-neutral-500 sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="col-span-7 text-sm text-neutral-200 sm:col-span-8">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
