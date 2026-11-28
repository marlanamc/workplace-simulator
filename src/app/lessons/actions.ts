"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie } from "@/lib/auth";
import type { Lang } from "@/lib/task-types";

/** Sign out from the lesson library and stay on it, so the next student can sign in. */
export async function signOutOfLessons(lang: Lang) {
  await clearSessionCookie();
  redirect(lang === "es" ? "/lessons?lang=es" : "/lessons");
}
