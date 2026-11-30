import { notFound } from "next/navigation";
import type { TaskKey } from "@/lib/desktop-content";
import { draftLessonFor, lessonByKey } from "@/lib/lessons/catalog";
import { parseScenario, isConfidenceKey } from "@/lib/lessons/confidence";
import LessonRunner from "../LessonRunner";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: { params: Promise<{ taskKey: string }> }) {
  const lesson = lessonByKey((await params).taskKey);
  return { title: lesson ? `${lesson.title.en} · Lessons` : "Lessons" };
}

/** Public: a lesson needs no account. Unknown keys and tasks without a lesson block 404. */
export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ taskKey: string }>;
  searchParams: Promise<{ case?: string | string[]; scenario?: string | string[]; mode?: string | string[]; lang?: string | string[]; smoke?: string | string[]; preview?: string | string[]; returnTo?: string | string[]; transfer?: string | string[] }>;
}) {
  const { taskKey } = await params;
  const query = await searchParams;
  // The smoke sweep opens tasks that are not lessons yet. Never in a deployed
  // app: only in development, or in CI's production build (LESSON_SMOKE=1).
  const smokeAllowed = process.env.NODE_ENV !== "production" || process.env.LESSON_SMOKE === "1";
  const draft = smokeAllowed && first(query.smoke) === "1";
  if (!lessonByKey(taskKey) && !(draft && draftLessonFor(taskKey))) notFound();
  const scenario = parseScenario(first(query.scenario));
  if (!scenario || (scenario !== "classroom" && !isConfidenceKey(taskKey))) notFound();
  // ?case=practice: the made-up person's run, only for a lesson that has one.
  const practiceCase = first(query.case) === "practice";
  if (practiceCase && !lessonByKey(taskKey)?.practiceCase) notFound();
  return (
    <LessonRunner
      key={`${taskKey}:${scenario}:${practiceCase ? "practice" : "own"}`}
      scenario={scenario}
      practiceCase={practiceCase}
      taskKey={taskKey as TaskKey}
      returnTo={first(query.returnTo)}
      draft={draft}
      preview={first(query.preview) === "1"}
      transfer={first(query.transfer) === "1"}
      initialMode={first(query.mode) === "independent" ? "independent" : "guided"}
      initialLang={first(query.lang) === "es" ? "es" : "en"}
    />
  );
}
