"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Check, Clock } from "lucide-react";
import type { Lang } from "@/lib/task-types";
import type { SkillTag } from "@/lib/lessons/skills";
import { fill, HOME_COPY, LIBRARY_COPY } from "@/lib/lessons/copy";
import { nextLesson, otherLessons } from "@/lib/lessons/next-lesson";
import { useLibraryDone } from "./LibraryDone";
import { LessonPreview } from "./LessonPreview";

/** One ready lesson, in the suggested order, as the home and browse pages show it. */
export type HomeLesson = {
  lessonKey: string;
  title: string;
  summary: string;
  /** What the learner would say ("This email looks strange."). */
  situation: string;
  minutes: number;
  href: string;
  skill?: SkillTag;
};

const startButton =
  "inline-flex min-h-16 min-w-[220px] items-center justify-center gap-2.5 rounded-full bg-harbor-signal px-6 text-[20px] font-extrabold whitespace-nowrap sm:px-8 sm:text-[22px] text-harbor-ink no-underline shadow-[0_4px_0_var(--harbor-signal-press)] hover:bg-harbor-signal-hover active:translate-y-1 active:shadow-none motion-reduce:active:translate-y-0";

/**
 * The students' home: one lesson to do next, with a big Start, and a quieter
 * way to pick something else. "Next" is the first lesson not done, from the
 * same done list the badges use, so it follows the learner across computers
 * once they sign in. `lead` replaces the next-lesson card (the New Job track,
 * once it is built).
 */
export function LessonsHome({ lang, lessons, browseHref, lead }: { lang: Lang; lessons: HomeLesson[]; browseHref: string; lead?: ReactNode }) {
  const done = useLibraryDone();
  const next = nextLesson(lessons, done);
  const doneCount = done ? lessons.filter((l) => done.has(l.lessonKey)).length : 0;
  const others = otherLessons(lessons, next, done);
  const heading = !next ? fill(HOME_COPY.allDone[lang], { n: lessons.length }) : doneCount ? HOME_COPY.next[lang] : HOME_COPY.first[lang];

  return (
    <div data-testid="lessons-home" className="flex flex-col gap-9">
      <h1 aria-live="polite" className="m-0 text-[clamp(32px,4.4vw,44px)] leading-[1.1] font-extrabold text-balance">
        {lead ? HOME_COPY.yourLessons[lang] : heading}
      </h1>

      {lead ??
        (next ? (
          <section
            aria-labelledby="next-lesson-title"
            data-testid="next-lesson"
            data-lesson={next.lessonKey}
            className="flex flex-wrap overflow-hidden rounded-3xl bg-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.4)]"
          >
            <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4 p-7 sm:p-10">
              <h2 id="next-lesson-title" className="m-0 text-[clamp(30px,3.6vw,40px)] leading-[1.1] font-extrabold text-balance">
                {next.title}
              </h2>
              <p className="m-0 max-w-[34ch] text-xl leading-normal text-pretty">{next.summary}</p>
              <p className="m-0 flex items-center gap-2 text-lg text-harbor-muted">
                <Clock size={20} aria-hidden className="shrink-0" />
                {fill(HOME_COPY.aboutMinutes[lang], { n: next.minutes })}
              </p>
              <Link data-testid="next-lesson-start" href={next.href} className={`mt-2 self-start ${startButton}`}>
                {HOME_COPY.startLesson[lang]}
                <ArrowRight size={24} strokeWidth={2.5} aria-hidden />
              </Link>
              <div className="mt-3 flex flex-col gap-2.5 border-t border-harbor-sand pt-5">
                <span className="text-[17px] font-bold">
                  {fill(HOME_COPY.position[lang], { i: lessons.indexOf(next) + 1, n: lessons.length })}
                  {doneCount > 0 && ` · ${fill(LIBRARY_COPY.progress[lang], { d: doneCount, n: lessons.length })}`}
                </span>
                <span aria-hidden className="grid max-w-[360px] gap-1.5" style={{ gridTemplateColumns: `repeat(${lessons.length}, minmax(0, 1fr))` }}>
                  {lessons.map((l) => (
                    <span
                      key={l.lessonKey}
                      className={`h-2.5 rounded-[5px] ${l === next ? "bg-harbor-signal" : done?.has(l.lessonKey) ? "bg-harbor-success" : "bg-harbor-sand"}`}
                    />
                  ))}
                </span>
              </div>
            </div>
            <LessonPreview lessonKey={next.lessonKey} skill={next.skill} lang={lang} className="min-h-[240px] min-w-0 flex-[1_1_340px] p-8" />
          </section>
        ) : (
          <section data-testid="all-lessons-done" className="flex flex-col items-start gap-5 rounded-3xl bg-harbor-done-bg p-7 shadow-[0_0_0_2px_var(--harbor-done-ring)] sm:p-10">
            <span className="flex size-14 items-center justify-center rounded-full bg-harbor-success text-white" aria-hidden>
              <Check size={30} strokeWidth={3} />
            </span>
            <p className="m-0 max-w-[46ch] text-xl leading-normal">{HOME_COPY.allDoneNote[lang]}</p>
            <Link href={browseHref} className={startButton}>
              {HOME_COPY.allLessons[lang]}
              <ArrowRight size={24} strokeWidth={2.5} aria-hidden />
            </Link>
          </section>
        ))}

      {next && others.length > 0 && (
        <section aria-labelledby="something-else" className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-3xl bg-harbor-sand-panel p-7 sm:p-8">
          <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3.5">
            <h2 id="something-else" className="m-0 text-[28px] leading-tight font-extrabold">
              {HOME_COPY.somethingElse[lang]}
            </h2>
            <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
              {others.map((l) => (
                <li key={l.lessonKey}>
                  <Link
                    data-testid={`situation-${l.lessonKey}`}
                    href={l.href}
                    aria-label={`${l.situation} ${l.title}`}
                    className="inline-flex min-h-12 items-center rounded-full bg-white px-[18px] py-2 text-[17px] font-bold text-harbor-ink no-underline shadow-[0_0_0_2px_var(--harbor-sand-strong)] hover:shadow-[0_0_0_2px_var(--harbor-navy)]"
                  >
                    “{l.situation}”
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Link
            data-testid="see-all-lessons"
            href={browseHref}
            className="inline-flex min-h-14 shrink-0 items-center gap-2.5 rounded-full bg-harbor-navy px-[26px] text-[19px] font-extrabold text-white no-underline hover:bg-harbor-deep"
          >
            {fill(HOME_COPY.seeAll[lang], { n: lessons.length })}
            <ArrowRight size={22} strokeWidth={2.5} aria-hidden />
          </Link>
        </section>
      )}
    </div>
  );
}

/** Every ready lesson, led by the situation it is for, with done and up next marked. */
export function LessonsBrowse({ lang, lessons }: { lang: Lang; lessons: HomeLesson[] }) {
  const done = useLibraryDone();
  const next = done ? nextLesson(lessons, done) : null;
  const doneCount = done ? lessons.filter((l) => done.has(l.lessonKey)).length : 0;

  return (
    <div data-testid="lessons-browse" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-2.5">
          <h1 className="m-0 text-[clamp(32px,4.4vw,46px)] leading-[1.05] font-extrabold text-balance">{HOME_COPY.browseTitle[lang]}</h1>
          <p className="m-0 text-[21px] text-harbor-muted">{HOME_COPY.browseNote[lang]}</p>
        </div>
        {doneCount > 0 && (
          <span className="text-lg font-extrabold text-harbor-success">{fill(LIBRARY_COPY.progress[lang], { d: doneCount, n: lessons.length })}</span>
        )}
      </div>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-5 p-0">
        {lessons.map((l) => {
          const isDone = !!done?.has(l.lessonKey);
          const isNext = l === next;
          return (
            <li key={l.lessonKey} className="flex" data-testid={`lesson-card-${l.lessonKey}`}>
              <Link
                href={l.href}
                className={`flex flex-1 flex-col overflow-hidden rounded-[20px] text-harbor-ink no-underline ${
                  isDone
                    ? "bg-harbor-done-bg shadow-[0_0_0_2px_var(--harbor-done-ring)]"
                    : isNext
                      ? "bg-white shadow-[0_0_0_3px_var(--harbor-navy),0_10px_24px_-16px_rgba(20,41,77,.4)]"
                      : "bg-white shadow-[0_0_0_2px_var(--harbor-sand),0_10px_24px_-16px_rgba(20,41,77,.4)] hover:shadow-[0_0_0_2px_var(--harbor-sand-strong),0_10px_24px_-16px_rgba(20,41,77,.4)]"
                }`}
              >
                <LessonPreview lessonKey={l.lessonKey} skill={l.skill} lang={lang} className={`h-[170px] shrink-0 ${isDone ? "opacity-75" : ""}`} />
                <div className="flex flex-1 flex-col gap-2.5 px-[22px] pt-[22px] pb-6">
                  {isDone && (
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-harbor-success-tint px-3 py-1 text-base font-extrabold text-harbor-success">
                      <Check size={16} strokeWidth={3} aria-hidden />
                      {LIBRARY_COPY.done[lang]}
                    </span>
                  )}
                  {isNext && (
                    <span className="self-start rounded-full bg-harbor-signal px-3 py-1 text-base font-extrabold text-harbor-ink">{HOME_COPY.upNext[lang]}</span>
                  )}
                  <p className="m-0 text-[23px] leading-tight font-extrabold text-pretty">“{l.situation}”</p>
                  <p className="m-0 text-[17px] text-harbor-muted">
                    {l.title} · {fill(LIBRARY_COPY.minutes[lang], { n: l.minutes })}
                  </p>
                  <span className="mt-auto flex items-center gap-1.5 pt-2 text-lg font-extrabold text-harbor-navy">
                    {isDone ? LIBRARY_COPY.again[lang] : HOME_COPY.practice[lang]}
                    <ArrowRight size={20} strokeWidth={2.5} aria-hidden />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
