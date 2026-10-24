import { describe, expect, it } from "vitest";
import {
  applyGapDecay,
  recordCleanRun,
  recordMissedRun,
  rungFor,
  type RungMap,
} from "@/lib/release-ladder";

const T0 = "2026-01-01T00:00:00.000Z";
const DAYS = (n: number) => new Date(Date.parse(T0) + n * 24 * 60 * 60 * 1000).toISOString();

describe("release ladder", () => {
  it("climbs 1 → 2 on the first clean run, 2 → 3 after two, 3 → 4 after one", () => {
    let map: RungMap = {};
    map = recordCleanRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(2);

    map = recordCleanRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(2);
    map = recordCleanRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(3);

    map = recordCleanRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(4);
  });

  it("one miss is forgiven; two in a row drop one rung", () => {
    let map: RungMap = {};
    map = recordCleanRun(map, "mail", T0);
    map = recordCleanRun(map, "mail", T0);
    map = recordCleanRun(map, "mail", T0); // rung 3

    map = recordMissedRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(3);
    map = recordMissedRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(2);
  });

  it("a clean run resets the miss streak", () => {
    let map: RungMap = {};
    map = recordCleanRun(map, "mail", T0); // rung 2
    map = recordMissedRun(map, "mail", T0);
    map = recordCleanRun(map, "mail", T0);
    map = recordMissedRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(2);
  });

  it("requires consecutive clean runs at rung 2: clean/miss/clean does not advance", () => {
    let map: RungMap = { mail: { rung: 2, cleanRunStreak: 0, missStreak: 0, lastPracticedAt: T0 } };
    map = recordCleanRun(map, "mail", DAYS(1));
    map = recordMissedRun(map, "mail", DAYS(2));
    expect(map.mail).toMatchObject({ rung: 2, cleanRunStreak: 0, missStreak: 1 });
    map = recordCleanRun(map, "mail", DAYS(3));
    expect(map.mail).toMatchObject({ rung: 2, cleanRunStreak: 1, missStreak: 0 });
    map = recordCleanRun(map, "mail", DAYS(4));
    expect(map.mail).toMatchObject({ rung: 3, cleanRunStreak: 0 });
  });

  it.each([1, 2, 3, 4] as const)("a first miss clears the clean streak without dropping rung %s", rung => {
    const before: RungMap = { mail: { rung, cleanRunStreak: 1, missStreak: 0, lastPracticedAt: T0 }, other: { rung: 2, cleanRunStreak: 1, missStreak: 0, lastPracticedAt: T0 } };
    const after = recordMissedRun(before, "mail", DAYS(1));
    expect(after.mail).toEqual({ rung, cleanRunStreak: 0, missStreak: 1, lastPracticedAt: DAYS(1) });
    expect(before.mail.cleanRunStreak).toBe(1);
    expect(after.other).toBe(before.other);
  });

  it("never drops below rung 1", () => {
    let map: RungMap = {};
    for (let i = 0; i < 6; i++) map = recordMissedRun(map, "mail", T0);
    expect(rungFor(map, "mail")).toBe(1);
  });

  it("decays one rung after a 21-day gap, and returns the same map when nothing changed", () => {
    let map: RungMap = {};
    map = recordCleanRun(map, "mail", T0); // rung 2

    expect(applyGapDecay(map, DAYS(20))).toBe(map); // identity: nothing decayed
    const decayed = applyGapDecay(map, DAYS(21));
    expect(rungFor(decayed, "mail")).toBe(1);
    // Rung 1 never decays further.
    expect(applyGapDecay(decayed, DAYS(100))).toBe(decayed);
  });
  it("decays once per elapsed gap and keeps the actual practice timestamp", () => {
    const original: RungMap = { mail: { rung: 4, cleanRunStreak: 1, missStreak: 0, lastPracticedAt: T0 } };
    const once = applyGapDecay(original, DAYS(21));
    expect(once.mail).toMatchObject({ rung: 3, lastPracticedAt: T0, lastDecayedAt: DAYS(21) });
    const restored = JSON.parse(JSON.stringify(once));
    expect(applyGapDecay(restored, DAYS(21))).toBe(restored);
    expect(applyGapDecay(restored, DAYS(41))).toBe(restored);
    expect(applyGapDecay(restored, DAYS(42)).mail.rung).toBe(2);
    expect(recordMissedRun(once, "mail", DAYS(22)).mail.lastDecayedAt).toBeUndefined();
    const practiced = recordCleanRun(once, "mail", DAYS(22));
    expect(practiced.mail.lastDecayedAt).toBeUndefined();
    expect(applyGapDecay(practiced, DAYS(42))).toBe(practiced);
    expect(original.mail.rung).toBe(4);
  });

});
