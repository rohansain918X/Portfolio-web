'use client';

import { useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE, type ProjectItem } from '@/config/profile';
import { ProjectModal } from '@/components/sections/ProjectModal';
import { ProjectSchematic } from '@/components/ui/ProjectSchematic';
import { RevealText } from '@/components/ui/RevealText';

function TiltProjectCard({
  project,
  onOpen,
}: {
  project: ProjectItem;
  onOpen: (project: ProjectItem) => void;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);

  const canTilt = () => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  };

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el || !canTilt()) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 9;
    const rotateX = (0.5 - y) * 9;
    el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -3px, 0)`;
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onOpen(project)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      data-cursor-text="VIEW"
      className="project-tilt-card glass-panel group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-3xl p-6 text-left hover:border-white/25 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:p-7"
    >
      {/* Subtle monochrome specular sheen following pointer */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.08), transparent 65%)',
        }}
      />

      <div className="relative z-10 w-full">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-neutral-500">
            {project.index}
          </span>
          {project.isSample && (
            <span className="rounded-full border border-white/20 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-200">
              SAMPLE
            </span>
          )}
        </div>

        <div className="my-6 rounded-2xl bg-black/55 px-4 py-6">
          <ProjectSchematic
            variant={project.visualVariant}
            className="h-28 w-full text-neutral-300 transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>

        <h3 className="font-display text-2xl font-medium tracking-[-0.025em] text-white sm:text-[1.7rem]">
          {project.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-neutral-400">
          {project.description}
        </p>
      </div>

      <div className="relative z-10 mt-8 flex items-end justify-between gap-4 pt-2">
        <div className="flex flex-wrap gap-2">
          {project.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full bg-white/[0.06] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-neutral-300"
            >
              {tech}
            </span>
          ))}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] uppercase tracking-[0.2em] text-neutral-300 transition-colors group-hover:text-white">
          <span>Study</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </button>
  );
}

export function Projects() {
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  return (
    <section
      id="projects"
      className="cv-auto relative bg-black py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 text-[11px] uppercase tracking-[0.24em] text-neutral-500">
          <span>02 — Projects</span>
          <span>Placeholder entries marked SAMPLE</span>
        </div>

        <div className="mb-14 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <RevealText>
            <h2 className="font-display text-[clamp(2.5rem,6vw,5.2rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-white">
              Selected Work
            </h2>
          </RevealText>
          <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
            Three starter project placeholders are shown below with empty Live
            and GitHub links. Open any card for the sample case-study outline.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PROFILE.projects.map((project) => (
            <TiltProjectCard
              key={project.id}
              project={project}
              onOpen={setSelected}
            />
          ))}
        </div>
      </div>

      <ProjectModal project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
