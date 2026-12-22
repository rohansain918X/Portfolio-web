'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface RevealTextProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Lightweight one-shot IntersectionObserver reveal animating ONLY transform and opacity.
 * No GSAP/ScrollTrigger scrub overhead and zero scroll listeners.
 */
export function RevealText({ children, className = '', delay = 0 }: RevealTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      setVisible(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      <div
        data-visible={visible ? 'true' : 'false'}
        style={delay ? { transitionDelay: `${delay}s` } : undefined}
        className="reveal-inner"
      >
        {children}
      </div>
    </div>
  );
}
