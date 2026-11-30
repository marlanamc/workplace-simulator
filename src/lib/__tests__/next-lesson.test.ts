import { describe, expect, it } from "vitest";
import { nextLesson, otherLessons } from "@/lib/lessons/next-lesson";

const order = ["a", "b", "c", "d", "e"].map((lessonKey) => ({ lessonKey }));
const keys = (ls: { lessonKey: string }[]) => ls.map((l) => l.lessonKey);

describe("next lesson on the lessons home", () => {
  it("is the first lesson until the done list is known", () => {
    expect(nextLesson(order, null)?.lessonKey).toBe("a");
    expect(nextLesson(order, new Set())?.lessonKey).toBe("a");
  });
  it("is the first lesson not done, even when a later one is done", () => {
    expect(nextLesson(order, new Set(["a"]))?.lessonKey).toBe("b");
    expect(nextLesson(order, new Set(["a", "c"]))?.lessonKey).toBe("b");
    expect(nextLesson(order, new Set(["b"]))?.lessonKey).toBe("a");
  });
  it("is null once every lesson is done", () => {
    expect(nextLesson(order, new Set(keys(order)))).toBeNull();
  });
  it("lists other lessons not done first, never the next one", () => {
    const done = new Set(["a", "c"]);
    const next = nextLesson(order, done);
    expect(keys(otherLessons(order, next, done))).toEqual(["d", "e", "a"]);
    expect(keys(otherLessons(order, null, new Set(keys(order))))).toEqual(["a", "b", "c"]);
  });
});
