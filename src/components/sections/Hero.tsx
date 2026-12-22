'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { PROFILE } from '@/config/profile';
import { useSmoothScroll } from '@/components/layout/SmoothScroll';
import { HeroFallback } from '@/components/sections/HeroFallback';
import { HeroLogos } from '@/components/sections/HeroLogos';

const HeroScene = dynamic(
  () => import('@/components/sections/HeroScene').then((mod) => mod.HeroScene),
  { ssr: false, loading: () => <HeroFallback /> }
);

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function canUseLive3D(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) {
    return false;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const { scrollTo } = useSmoothScroll();

  const [use3D, setUse3D] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setIsDesktop(desktopMq.matches);
      setUse3D(canUseLive3D());
      setMounted(true);
    };
    sync();

    const onVisibility = () => {
      setTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    desktopMq.addEventListener('change', sync);
    motionMq.addEventListener('change', sync);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      desktopMq.removeEventListener('change', sync);
      motionMq.removeEventListener('change', sync);
    };
  }, []);

  // Pause rendering when hero is scrolled off screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Lightweight pointer tracking into a ref ONLY (zero React state updates)
  useEffect(() => {
    if (!use3D || !isDesktop) {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
      return;
    }

    const onMove = (e: PointerEvent) => {
      mouseRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      mouseRef.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [use3D, isDesktop]);

  const active = inView && tabVisible;

  const renderVisual = (mobileMode: boolean) =>
    mounted && use3D ? (
      <SceneErrorBoundary fallback={<HeroFallback />}>
        <HeroScene
          mouseRef={mouseRef}
          isMobile={mobileMode}
          active={active}
          onContextLost={() => setUse3D(false)}
        />
      </SceneErrorBoundary>
    ) : (
      <HeroFallback />
    );

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full items-center overflow-x-clip bg-black pb-24 pt-24 sm:pb-16 sm:pt-20"
    >
      {/* Subtle monochrome atmospheric glow behind right-side network */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_52%_at_76%_52%,rgba(56,189,248,0.08),transparent_72%)]"
      />

      {/* Right-side bleeding 3D brain-shaped neural network + swaying devicon logos (desktop only) */}
      {isDesktop && (
        <div className="pointer-events-none absolute inset-y-0 right-[-8%] hidden w-[62%] lg:block">
          <div
            role="img"
            aria-label="3D brain-shaped neural network visualization"
            className="relative h-full w-full"
          >
            {renderVisual(false)}

            {/* Minimal mono layer & node ID annotations (no stats/percentages) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400"
            >
              <span className="absolute left-[23%] top-[27%] text-neutral-300">
                INPUT · N-01
              </span>
              <span className="absolute left-[46%] top-[15%] text-neutral-300">
                HIDDEN · H-14
              </span>
              <span className="absolute bottom-[30%] left-[56%] text-neutral-400">
                OUTPUT · O-03
              </span>
              <span className="absolute bottom-[20%] left-[36%] text-neutral-500">
                C-07
              </span>
            </div>

            <HeroLogos />
          </div>
        </div>
      )}

      {/* Main layout grid: left copy, mobile network below */}
      <div className="relative z-30 mx-auto grid w-full max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <h1 className="font-display font-bold uppercase leading-[0.88] tracking-[-0.04em]">
            <span className="block text-[clamp(2.85rem,7.2vw,6.8rem)] text-black [paint-order:stroke_fill] [-webkit-text-stroke:2.2px_rgba(255,255,255,0.92)] sm:[-webkit-text-stroke:2.8px_rgba(255,255,255,0.94)]">
              {PROFILE.name.toUpperCase()}
            </span>
            <span className="mt-2 block text-[clamp(1.95rem,4.9vw,4.6rem)] text-white">
              AI &amp; ML STUDENT
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-relaxed text-neutral-300 sm:text-[15px]">
            {PROFILE.about}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo('#projects')}
              className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span>See my work</span>
              <ArrowDownRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => scrollTo('#quote')}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-transparent px-6 py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span>Get a website built</span>
            </button>
          </div>
        </div>

        {/* Mobile/tablet neural network preview stacked cleanly below copy (single WebGL context) */}
        {!isDesktop && (
          <div className="relative mx-auto h-[320px] w-full max-w-[460px] sm:h-[380px] lg:hidden">
            {renderVisual(true)}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-400"
            >
              <span className="absolute left-[10%] top-[10%] text-neutral-300">
                INPUT
              </span>
              <span className="absolute right-[12%] top-[14%] text-neutral-300">
                HIDDEN
              </span>
              <span className="absolute bottom-[10%] right-[16%] text-neutral-400">
                OUTPUT
              </span>
            </div>

            <HeroLogos />
          </div>
        )}
      </div>
    </section>
  );
}
