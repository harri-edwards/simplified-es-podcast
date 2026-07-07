import { describe, it, expect } from "vitest";
import { buildDraw, shuffle, totalShots, type Rng } from "./draw";
import { bucketsForLevel } from "./buckets";

// Deterministic RNG for reproducible assertions.
function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

describe("buildDraw", () => {
  const bag = ["Dr", "6i", "7i", "8i", "PW"];

  it("deals exactly shots-per-club of each club", () => {
    const plan = buildDraw(bag, 6, 2, seeded(1));
    expect(plan).toHaveLength(30);
    const counts = new Map<string, number>();
    for (const s of plan) counts.set(s.club, (counts.get(s.club) ?? 0) + 1);
    for (const club of bag) expect(counts.get(club)).toBe(6);
  });

  it("uses round-robin passes: each pass is the full bag once", () => {
    const plan = buildDraw(bag, 4, 1, seeded(7));
    for (let pass = 0; pass < 4; pass++) {
      const inPass = plan.filter((s) => s.passIndex === pass);
      expect(inPass).toHaveLength(bag.length);
      expect(new Set(inPass.map((s) => s.club))).toEqual(new Set(bag));
    }
  });

  it("orderIndex is a dense 0..n-1 sequence in deal order", () => {
    const plan = buildDraw(bag, 3, 1, seeded(3));
    expect(plan.map((s) => s.orderIndex)).toEqual([...Array(plan.length).keys()]);
  });

  it("called buckets are always valid for the level", () => {
    const plan = buildDraw(bag, 5, 3, seeded(99));
    const valid = new Set(bucketsForLevel(3).map((b) => b.key));
    for (const s of plan) expect(valid.has(s.calledBucket)).toBe(true);
  });

  it("randomises order within a pass (not always canonical)", () => {
    // Across several passes at least one should differ from the input order.
    const plan = buildDraw(bag, 10, 1, seeded(42));
    const anyShuffled = [...Array(10).keys()].some((pass) => {
      const order = plan.filter((s) => s.passIndex === pass).map((s) => s.club);
      return order.join(",") !== bag.join(",");
    });
    expect(anyShuffled).toBe(true);
  });
});

describe("shuffle", () => {
  it("is a permutation (same multiset)", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffle(input, seeded(5));
    expect([...out].sort()).toEqual(input);
  });
  it("does not mutate the input", () => {
    const input = [1, 2, 3];
    shuffle(input, seeded(2));
    expect(input).toEqual([1, 2, 3]);
  });
});

describe("totalShots", () => {
  it("multiplies bag size by shots-per-club", () => {
    expect(totalShots(5, 6)).toBe(30);
  });
});
