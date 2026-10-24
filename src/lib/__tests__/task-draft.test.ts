import { describe, expect, it } from "vitest";
import { draftChoice, draftNullableText, draftRecord, draftShape, readDraft } from "@/lib/task-draft";

const stored = (value: unknown) => JSON.stringify({ value });

describe("readDraft", () => {
  it("returns the saved text for a text field", () => {
    expect(readDraft(stored("- Saturday close\n- Delivery"), "")).toBe("- Saturday close\n- Delivery");
  });

  it("keeps saved list and record drafts (résumé bullets, interview answers)", () => {
    expect(readDraft(stored(["Opened the cafe", "Closed out"]), [] as string[])).toEqual(["Opened the cafe", "Closed out"]);
    expect(readDraft(stored({ q1: "I like people." }), {} as Record<string, string>)).toEqual({ q1: "I like people." });
  });

  it("accepts null or a plain value for a nullable field", () => {
    expect(readDraft(stored(null), null as string | null, draftNullableText)).toBeNull();
    expect(readDraft(stored("tue-2pm"), null as string | null, draftNullableText)).toBe("tue-2pm");
    expect(readDraft(stored({ x: 1 }), null as string | null, draftNullableText)).toBeNull();
  });

  it("falls back to the seed for a draft of the wrong shape", () => {
    expect(readDraft(stored(3), "")).toBe("");
    expect(readDraft(stored("text"), [] as string[])).toEqual([]);
    expect(readDraft(stored(["a"]), {} as Record<string, string>)).toEqual({});
    expect(readDraft(stored(null), false)).toBe(false);
  });

  it("falls back to the seed when nothing usable is stored", () => {
    expect(readDraft(null, "seed")).toBe("seed");
    expect(readDraft("{not json", "seed")).toBe("seed");
    expect(readDraft(JSON.stringify({ other: 1 }), 0)).toBe(0);
    expect(readDraft("null", 0)).toBe(0);
  });
});

describe("deep draft validation", () => {
  it("rejects malformed list elements and nested messages", () => {
    for (const value of [[null], [1], [{}]]) expect(readDraft(stored(value), [""])).toEqual([""]);
    const seed = { caller: "", reason: "", callback: "" };
    for (const value of [{ ...seed, caller: null }, { caller: "Sam" }, { ...seed, callback: [] }])
      expect(readDraft(stored(value), seed)).toEqual(seed);
    expect(readDraft(stored({ ...seed, caller: "Sam" }), seed).caller).toBe("Sam");
  });
  it("validates structured empty records explicitly", () => {
    const validate = draftRecord(value => draftShape(value, { owner: "", day: "" }));
    for (const value of [{ a: null }, { a: { owner: [] , day: "" } }, { a: { owner: "Sam" } }])
      expect(readDraft(stored(value), {}, validate)).toEqual({});
    const valid = { a: { owner: "Sam", day: "Monday" } };
    expect(readDraft(stored(valid), {}, validate)).toEqual(valid);
    expect(readDraft(stored({ a: null }), {})).toEqual({});
  });
  it("accepts only known nullable choices and rejects unsafe keys", () => {
    const validate = draftChoice([null, "view", "edit"]);
    expect(readDraft(stored("edit"), null, validate)).toBe("edit");
    expect(readDraft(stored("admin"), null, validate)).toBeNull();
    expect(readDraft(stored(2), null, validate)).toBeNull();
    expect(readDraft('{"value":{"__proto__":"bad"}}', {})).toEqual({});
  });
});
