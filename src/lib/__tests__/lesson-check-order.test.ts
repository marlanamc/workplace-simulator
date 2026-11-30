import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/lessons/catalog";
import { choiceOrder } from "@/lib/lessons/check-order";

describe("quick check choice order", () => {
  it("is a full reordering of the choices", () => {
    for (const n of [2, 3, 4]) expect([...choiceOrder(n, "any question")].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
  });

  it("is the same every time for the same question (no Math.random in render)", () => {
    expect(choiceOrder(4, "Why click Reply?")).toEqual(choiceOrder(4, "Why click Reply?"));
  });

  it("does not leave the correct answer in first place", () => {
    const questions = LESSONS.flatMap((l) => l.check ?? []);
    const firstPlace = questions.filter((q) => q.choices[choiceOrder(q.choices.length, q.question.en)[0]].correct);
    // Written order put it first in 58 of 61. Shuffled, about a third is expected.
    expect(firstPlace.length / questions.length).toBeLessThan(0.5);
  });
});
