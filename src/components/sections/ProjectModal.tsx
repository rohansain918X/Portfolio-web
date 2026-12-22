'use client';

import { useEffect, useRef } from 'react';
import { ArrowUpRight, Lock, X } from 'lucide-react';
import type { ProjectItem } from '@/config/profile';
import { ProjectSchematic } from '@/components/ui/ProjectSchematic';
import { useSmoothScroll } from '@/components/layout/SmoothScroll';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

/**
 * Accessible native `<dialog>` case-study modal styled with dark glass
 * and zero horizontal divider lines.
 */
export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { setLocked } = useSmoothScroll();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      if (!dialog.open) dialog.showModal();
      setLocked(true);
    } else if (dialog.open) {
      dialog.close();
      setLocked(false);
    }

    return () => setLocked(false);
  }, [project, setLocked]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    const handleClose = () => {
      dialog.returnValue = '';
    };

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) onClose();
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="project-modal-title"
      className="case-study-dialog glass-panel m-auto max-h-[90svh] w-[min(92vw,820px)] overflow-y-auto rounded-3xl bg-neutral-950 p-0 text-white backdrop:bg-black/85"
    >
      {project && (
        <div className="bg-neutral-950">
          <div className="sticky top-0 z-10 flex items-center justify-between bg-neutral-900 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-neutral-500">
                {project.index}
              </span>
              {project.isSample && (
                <span className="rounded-full border border-white/20 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-200">
                  SAMPLE
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.07] text-neutral-200 transition-colors hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mx-6 mt-5 rounded-2xl bg-black/70 px-6 py-8">
            <ProjectSchematic
              variant={project.visualVariant}
              className="mx-auto h-36 w-full max-w-md text-neutral-200"
            />
          </div>

          <div className="space-y-8 p-6 sm:p-8">
            <div>
              <h3
                id="project-modal-title"
                className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl"
              >
                {project.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-300 sm:text-base">
                {project.caseStudy.overview}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full bg-white/[0.06] px-3.5 py-1 text-[11px] uppercase tracking-[0.18em] text-neutral-200"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.035] p-5">
                <h4 className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
                  Problem Scope
                </h4>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">
                  {project.caseStudy.problem}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.035] p-5">
                <h4 className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
                  Expected Output
                </h4>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">
                  {project.caseStudy.expectedOutput}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.035] p-5">
              <h4 className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
                Sample Outline
              </h4>
              <ol className="mt-4 space-y-3">
                {project.caseStudy.approach.map((step, i) => (
                  <li key={step} className="flex gap-4 text-sm text-neutral-300">
                    <span className="font-mono text-xs text-neutral-500">
                      0{i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-neutral-200"
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-white/[0.04] px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-neutral-500">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Live Link — Empty</span>
                </span>
              )}

              {project.githubUrl ? (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-black"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-white/[0.04] px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-neutral-500">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>GitHub Link — Empty</span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
