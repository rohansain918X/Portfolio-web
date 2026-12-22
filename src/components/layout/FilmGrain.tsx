'use client';

/**
 * Subtle animated SVG noise film-grain overlay.
 * Kept strictly `pointer-events-none` and low-opacity so it adds tactile
 * obsidian texture without hurting readability or click targets.
 * Animation is automatically disabled under `prefers-reduced-motion: reduce`.
 */
export function FilmGrain() {
  return (
    <div
      aria-hidden="true"
      className="film-grain pointer-events-none fixed inset-0 z-[90]"
    />
  );
}
