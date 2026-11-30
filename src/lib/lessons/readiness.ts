import type { TaskKey } from "@/lib/desktop-content";
import type { Localized } from "@/lib/task-types";

/**
 * Lessons students see in the library. The rest stay in teacher view,
 * marked "in progress", until each is rebuilt and piloted
 * (curriculum/lessons-readiness-plan.md, decisions D1 and D2). Direct lesson
 * links still open, so a teacher can share any lesson on purpose.
 */
export const STUDENT_READY = [
  "account-recovery",
  "phishing-check",
  "mail-reply",
  "call-out-sick",
  "w4-form",
] as const satisfies readonly TaskKey[];

export function isStudentReady(key: string): boolean {
  return (STUDENT_READY as readonly string[]).includes(key);
}

/** Students see a track only when all its lessons are ready, so its summary stays true. */
export function trackIsReady(taskKeys: readonly string[]): boolean {
  return taskKeys.every(isStudentReady);
}

export const IN_PROGRESS: Localized = {
  en: "In progress: teacher view only",
  es: "En preparación: solo en la vista para docentes",
};
