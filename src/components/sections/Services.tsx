'use client';

import { ArrowDownRight } from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { useSmoothScroll } from '@/components/layout/SmoothScroll';
import { RevealText } from '@/components/ui/RevealText';

/**
 * Config-driven "Websites for your business" services, 4-step process,
 * real-facts-only trust block, and conditional Testimonials section
 * (hidden whenever `PROFILE.testimonials` is empty).
 */
export function Services() {
  const { scrollTo } = useSmoothScroll();

  return (
    <section
      id="services"
      className="cv-auto relative bg-black py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 text-[11px] uppercase tracking-[0.24em] text-neutral-500">
          <span>Services</span>
          <span>No prices listed — discuss your scope first</span>
        </div>

        <div className="mb-14 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <RevealText>
            <h2 className="font-display text-[clamp(2.4rem,5.8vw,4.9rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-white">
              {PROFILE.servicesHeadline}
            </h2>
          </RevealText>

          <button
            type="button"
            onClick={() => scrollTo('#quote')}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span>Request a quote</span>
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Service cards (plain translucent fill, zero backdrop-filter) */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROFILE.services.map((service) => (
            <article
              key={service.id}
              className="glass-panel flex flex-col justify-between rounded-3xl p-6"
            >
              <div>
                <span className="font-mono text-xs text-neutral-500">
                  {service.index}
                </span>
                <h3 className="mt-5 font-display text-xl font-medium tracking-[-0.02em] text-white">
                  {service.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                  {service.benefit}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* How it works — 4 steps */}
        <div className="mt-24">
          <div className="mb-8 flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-neutral-500">
            <span>How it works</span>
            <span>4 steps</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROFILE.processSteps.map((step) => (
              <div
                key={step.index}
                className="glass-panel rounded-2xl p-6"
              >
                <span className="font-mono text-xs text-neutral-500">
                  {step.index}
                </span>
                <h3 className="mt-3 font-display text-lg font-medium text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Honest trust section (real facts only) */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {PROFILE.trustFacts.map((fact) => (
            <div
              key={fact}
              className="glass-panel flex items-center gap-3 rounded-2xl px-6 py-4 text-sm text-neutral-200"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-white"
              />
              <span>{fact}</span>
            </div>
          ))}
        </div>

        {/* Testimonials render ONLY when real entries are added in profile.ts */}
        {PROFILE.testimonials.length > 0 && (
          <div className="mt-20">
            <div className="mb-8 text-[11px] uppercase tracking-[0.24em] text-neutral-500">
              Testimonials
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {PROFILE.testimonials.map((item) => (
                <figure
                  key={`${item.name}-${item.role}`}
                  className="glass-panel rounded-3xl p-6"
                >
                  <blockquote className="text-sm leading-relaxed text-neutral-200">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-4 text-xs text-neutral-400">
                    {item.name} — {item.role}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
