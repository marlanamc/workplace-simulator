import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/lessons/catalog";
import type { TaskKey } from "@/lib/desktop-content";

/**
 * Every lesson students see tells an advisor who it is for, what to know
 * first, and what they will see a student do once they have it (readiness
 * plan item 1.8). Keep this list in step with STUDENT_READY.
 */
const PILOT: TaskKey[] = ["account-recovery", "phishing-check", "mail-reply", "call-out-sick", "w4-form"];

describe("advisor guide: does this lesson fit, and did they get it", () => {
  for (const key of PILOT) {
    it(`${key} has who it's for, what comes first, and observable signs, in both languages`, () => {
      // The catalog is what teacher preview shows; it swaps in a guide for some lessons.
      const fit = LESSONS.find((l) => l.taskKey === key)?.guide.fit;
      expect(fit, key).toBeTruthy();
      for (const text of [fit!.forWhom, fit!.before, ...fit!.gotIt]) {
        expect(text.en.trim(), key).not.toBe("");
        expect(text.es.trim(), key).not.toBe("");
      }
      expect(fit!.gotIt.length, key).toBeGreaterThanOrEqual(2);
    });
  }

  it("says what a student does, not what they feel or know", () => {
    const signs = PILOT.flatMap((k) => LESSONS.find((l) => l.taskKey === k)!.guide.fit!.gotIt.map((g) => g.en));
    for (const s of signs) expect(s, s).not.toMatch(/\b(understands?|knows?|feels?|is comfortable)\b/i);
  });
});
