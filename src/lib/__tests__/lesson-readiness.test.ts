import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/lessons/catalog";
import { LESSON_PATHWAYS } from "@/lib/lessons/pathways";
import { searchLessons } from "@/lib/lessons/library";
import { IN_PROGRESS, STUDENT_READY, isStudentReady, trackIsReady } from "@/lib/lessons/readiness";
import { NEW_JOB_TRACK, NEW_JOB_TRACK_MIN_READY, newJobTrackReady } from "@/lib/lessons/new-job-track";

describe("lessons students see", () => {
  it("every ready lesson is a published lesson", () => {
    for (const key of STUDENT_READY) expect(LESSONS.some((l) => l.taskKey === key), key).toBe(true);
  });

  it("is the pilot set from the readiness plan (D1)", () => {
    expect([...STUDENT_READY].sort()).toEqual(["account-recovery", "call-out-sick", "mail-reply", "phishing-check", "w4-form"]);
  });

  it("every ready lesson says the situation it is for, in both languages", () => {
    // The browse page leads with it; without one a lesson's card has no headline.
    for (const key of STUDENT_READY) {
      const situation = LESSONS.find((l) => l.taskKey === key)?.situation;
      expect(situation?.en.trim(), key).toBeTruthy();
      expect(situation?.es.trim(), key).toBeTruthy();
    }
  });

  it("hides the thin practice lessons (D2)", () => {
    for (const key of ["mail-attach", "files", "schedule", "calendar", "spreadsheet", "coursework"]) expect(isStudentReady(key), key).toBe(false);
  });

  it("shows a track only when all of its lessons are ready", () => {
    expect(trackIsReady(["account-recovery", "mail-reply"])).toBe(true);
    expect(trackIsReady(["account-recovery", "mail-attach"])).toBe(false);
    // None of today's tracks is fully ready, so students see none of them yet.
    expect(LESSON_PATHWAYS.filter((p) => trackIsReady(p.taskKeys))).toEqual([]);
  });

  it("search can be limited to the lessons a view shows", () => {
    const ready = LESSONS.filter((l) => isStudentReady(l.taskKey));
    expect(searchLessons(null, "email", ready).every((l) => isStudentReady(l.taskKey))).toBe(true);
    expect(searchLessons(null, "email").some((l) => !isStudentReady(l.taskKey))).toBe(true);
  });

  it("labels hidden lessons for teachers in both languages", () => {
    expect(IN_PROGRESS.en).toMatch(/teacher/i);
    expect(IN_PROGRESS.es).toMatch(/docentes/);
  });

  it("the home leads with the ready lessons until the new-job track has enough built steps", () => {
    const built = NEW_JOB_TRACK.steps.filter((st) => st.taskKey).length;
    expect(newJobTrackReady()).toBe(built >= NEW_JOB_TRACK_MIN_READY);
    // Today only the W-4 step is built, so the home shows the ready list.
    expect(newJobTrackReady()).toBe(false);
  });
});
