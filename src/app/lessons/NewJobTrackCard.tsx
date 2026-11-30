"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLibraryDone } from "./LibraryDone";

export type TrackCardStep = { label: string; lessonKey?: string; href?: string };

/**
 * The featured track. Finished steps get a check, and the button goes to the
 * first ready step not done yet ("Continue"), so a student picks up where
 * they stopped, on any computer once they are signed in.
 */
export function NewJobTrackCard({
  eyebrow,
  title,
  summary,
  soon,
  doneLabel,
  start,
  continueLabel,
  again,
  steps,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  soon: string;
  doneLabel: string;
  start: string;
  continueLabel: string;
  again: string;
  steps: TrackCardStep[];
}) {
  const done = useLibraryDone();
  const isDone = (s: TrackCardStep) => !!(s.lessonKey && done?.has(s.lessonKey));
  const ready = steps.filter((s) => s.href);
  const next = ready.find((s) => !isDone(s));
  const target = next ?? ready[0];
  // When the first steps are not built yet, say where Start goes, so the
  // track does not seem to skip them.
  const startLabel = target && target !== steps[0] ? `${start}: ${target.label}` : start;
  const label = !next && target ? again : ready.some(isDone) ? continueLabel : startLabel;

  return (
    <section
      aria-labelledby="new-job-heading"
      data-testid="new-job-track"
      className="relative flex flex-wrap overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.4)]"
    >
      <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3.5 p-7 sm:p-9">
        <span className="self-start rounded-md bg-harbor-signal px-2.5 py-1 text-[13px] font-bold tracking-[0.1em] text-harbor-navy uppercase">
          {eyebrow}
        </span>
        <h2 id="new-job-heading" className="m-0 text-[clamp(27px,3.4vw,34px)] leading-tight font-extrabold text-balance">
          {title}
        </h2>
        <p className="m-0 max-w-[46ch] text-lg leading-normal text-harbor-muted">{summary}</p>
        {target?.href && (
          <Link
            data-testid="new-job-start"
            href={target.href}
            className="mt-2 inline-flex min-h-12 items-center self-start rounded-[10px] bg-harbor-navy px-7 text-[17px] font-bold text-white hover:bg-harbor-deep"
          >
            {label}
            {next && label === continueLabel ? `: ${next.label}` : ""}
          </Link>
        )}
      </div>
      <ol className="m-0 flex min-w-0 flex-[1_1_320px] list-none flex-col gap-4 bg-harbor-sand-panel px-7 py-8 sm:px-9">
        {steps.map((step, i) => {
          const finished = isDone(step);
          return (
            <li key={step.label} className="flex items-center gap-3.5 text-[17px]">
              <span
                className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                  finished
                    ? "bg-harbor-signal text-harbor-navy"
                    : step.href
                      ? "border-2 border-harbor-navy text-harbor-navy"
                      : "border-2 border-dashed border-harbor-muted-3 text-harbor-muted"
                }`}
              >
                {finished ? <Check size={17} strokeWidth={3} aria-label={doneLabel} /> : <span aria-hidden>{i + 1}</span>}
              </span>
              {step.href ? (
                <Link href={step.href} className="font-bold text-harbor-ink underline-offset-4 hover:underline">
                  {step.label}
                </Link>
              ) : (
                <span className="flex flex-col leading-snug">
                  <span>{step.label}</span>
                  <span className="text-sm text-harbor-muted">{soon}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
