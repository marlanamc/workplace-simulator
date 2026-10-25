"use server";

import { claimLoginAttempt } from "@/lib/db/login-attempts";
import { safeReturn } from "@/lib/lessons/return";
import { redirect } from "next/navigation";
import { setSessionCookie, hashPin, verifyPin } from "@/lib/auth";
import { createLearner, findLearner, setLearnerLang } from "@/lib/db/queries";
import { asLang, langToSaveAtSignIn } from "@/lib/learner-lang";
import { loginsPaused } from "@/lib/login-gate";

/**
 * Login failures are reported as a key rather than a sentence: this is a
 * server action, so it has no access to the learner's chosen language, and
 * returning English text here put an English wall on the one screen a Spanish
 * learner meets before anything else. `LoginForm` holds `lang` and renders it.
 */
export type LoginErrorKey = "name" | "pin" | "classCode" | "wrongPin" | "paused";

export interface LoginResult {
  error: LoginErrorKey | null;
}

const PIN_RE = /^\d{4}$/;

export async function loginOrSignup(_prev: LoginResult, formData: FormData): Promise<LoginResult> {
  if (loginsPaused()) return { error: "paused" };
  const displayName = String(formData.get("displayName") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();
  const classCode = String(formData.get("classCode") ?? "").trim().toUpperCase();

  if (!displayName) return { error: "name" };
  if (!PIN_RE.test(pin)) return { error: "pin" };
  if (!classCode) return { error: "classCode" };

  try {
    if (!(await claimLoginAttempt(displayName, classCode))) return { error: "wrongPin" };
  } catch {
    // A missing limiter table or database failure must not open unlimited guesses.
    return { error: "wrongPin" };
  }

  // The language picked on the login page (Wave 5 F-20, see learner-lang.ts).
  const loginPage = asLang(formData.get("lang"));

  const existing = await findLearner(displayName, classCode);

  if (existing) {
    const ok = await verifyPin(pin, existing.pinHash);
    if (!ok) return { error: "wrongPin" };
    const save = langToSaveAtSignIn({ isNew: false, account: asLang(existing.lang), loginPage });
    if (save) await setLearnerLang(existing.id, save);
    await setSessionCookie(existing.id);
  } else {
    const pinHash = await hashPin(pin);
    const lang = langToSaveAtSignIn({ isNew: true, account: null, loginPage }) ?? "en";
    const learner = await createLearner(displayName, pinHash, classCode, lang);
    // A concurrent signup may have won this normalized identity with another PIN.
    if (!(await verifyPin(pin, learner.pinHash))) return { error: "wrongPin" };
    await setSessionCookie(learner.id);
  }

  const nextRaw = String(formData.get("next") ?? "/");
  redirect(safeReturn(nextRaw));
}
