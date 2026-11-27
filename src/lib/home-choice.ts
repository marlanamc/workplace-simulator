import type { Lang } from "@/lib/task-types";

/**
 * Where a learner lands after signing in from the main screen: Lessons or
 * Workplace Story. The choice is a preference cookie, so it follows the
 * browser, not the account. A sign-in that names a destination (a lesson's
 * "Sign in" link) always goes there instead.
 */
export const HOME_COOKIE = "home";
export const HOME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type HomeChoice = "lessons" | "story";

export const isHomeChoice = (value: unknown): value is HomeChoice => value === "lessons" || value === "story";

/** No choice yet: the one-time chooser at /start. */
export function homePath(choice: HomeChoice | null, lang: Lang): string {
  if (choice === "lessons") return lang === "es" ? "/lessons?lang=es" : "/lessons";
  if (choice === "story") return "/";
  return "/start";
}
