'use client';

import { createContext, useCallback, useContext, type ReactNode } from 'react';

interface SmoothScrollContextValue {
  scrollTo: (target: string | number) => void;
  setLocked: (locked: boolean) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  setLocked: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

/**
 * Native browser scrolling provider (Lenis removed for fast native response).
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const scrollTo = useCallback((target: string | number) => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior });
      return;
    }

    const el = document.querySelector(target);
    if (el) {
      el.scrollIntoView({ behavior, block: 'start' });
    }
  }, []);

  const setLocked = useCallback((_locked: boolean) => {
    // Native <dialog> uses overscroll-behavior: contain without mutating root overflow.
    void _locked;
  }, []);

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, setLocked }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
