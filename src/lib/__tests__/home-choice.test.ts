import { describe, expect, it } from "vitest";
import { homePath, isHomeChoice } from "@/lib/home-choice";
import { safeReturn } from "@/lib/lessons/return";

describe("where sign-in lands", () => {
  it("goes to the remembered place, or asks once", () => {
    expect(homePath("lessons", "en")).toBe("/lessons");
    expect(homePath("lessons", "es")).toBe("/lessons?lang=es");
    expect(homePath("story", "es")).toBe("/");
    expect(homePath(null, "en")).toBe("/start");
  });
  it("only accepts the two choices", () => {
    expect(isHomeChoice("lessons")).toBe(true);
    expect(isHomeChoice("story")).toBe(true);
    for (const v of ["game", "", null, "LESSONS"]) expect(isHomeChoice(v)).toBe(false);
  });
  it("the library's Sign in link returns to the same library view", () => {
    expect(safeReturn("/lessons?lang=es&skill=forms")).toBe("/lessons?lang=es&skill=forms");
    expect(safeReturn("/lessons?pathway=job-application")).toBe("/lessons?pathway=job-application");
  });
});
