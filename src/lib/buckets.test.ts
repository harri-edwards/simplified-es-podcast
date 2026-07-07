import { describe, it, expect } from "vitest";
import { bucketOf, isHit, bucketsForLevel, bucketByKey } from "./buckets";

describe("bucketOf — Level 1 (sign, split at 0)", () => {
  it("negative is closed", () => expect(bucketOf(-0.1, 1).key).toBe("closed"));
  it("exactly 0 is open (lower-inclusive)", () => expect(bucketOf(0, 1).key).toBe("open"));
  it("positive is open", () => expect(bucketOf(3.4, 1).key).toBe("open"));
  it("large negative is closed", () => expect(bucketOf(-40, 1).key).toBe("closed"));
});

describe("bucketOf — Level 2 (±1.5 square band)", () => {
  it("below -1.5 is closed", () => expect(bucketOf(-1.6, 2).key).toBe("closed"));
  it("exactly -1.5 is square (lower-inclusive edge)", () => expect(bucketOf(-1.5, 2).key).toBe("square"));
  it("0 is square", () => expect(bucketOf(0, 2).key).toBe("square"));
  it("exactly +1.5 is open (upper-exclusive edge)", () => expect(bucketOf(1.5, 2).key).toBe("open"));
  it("just under 1.5 is square", () => expect(bucketOf(1.49, 2).key).toBe("square"));
});

describe("bucketOf — Level 3 (5 buckets, edges ±1, ±3)", () => {
  it("< -3 very closed", () => expect(bucketOf(-3.1, 3).key).toBe("very_closed"));
  it("exactly -3 is closed", () => expect(bucketOf(-3, 3).key).toBe("closed"));
  it("exactly -1 is square", () => expect(bucketOf(-1, 3).key).toBe("square"));
  it("just under +1 is square", () => expect(bucketOf(0.99, 3).key).toBe("square"));
  it("exactly +1 is open", () => expect(bucketOf(1, 3).key).toBe("open"));
  it("exactly +3 is very open", () => expect(bucketOf(3, 3).key).toBe("very_open"));
});

describe("bins tile the whole line with no gaps", () => {
  for (const level of [1, 2, 3] as const) {
    it(`level ${level} assigns every sampled degree exactly one bucket`, () => {
      for (let d = -20; d <= 20; d = Math.round((d + 0.1) * 10) / 10) {
        const b = bucketOf(d, level);
        expect(b).toBeDefined();
        // and the value truly lies in [min, max)
        expect(d).toBeGreaterThanOrEqual(b.min);
        expect(d).toBeLessThan(b.max);
      }
    });
    it(`level ${level} buckets are contiguous (each max == next min)`, () => {
      const bs = bucketsForLevel(level);
      for (let i = 1; i < bs.length; i++) {
        expect(bs[i].min).toBe(bs[i - 1].max);
      }
    });
  }
});

describe("isHit", () => {
  it("hit when actual lands in the called bucket", () => {
    expect(isHit(0.5, "square", 2)).toBe(true);
  });
  it("miss when it lands elsewhere", () => {
    expect(isHit(2.0, "square", 2)).toBe(false);
  });
  it("a square hit at L2 need not be square at L3", () => {
    // +1.2° is square at L2 (<1.5) but open at L3 (>=1)
    expect(isHit(1.2, "square", 2)).toBe(true);
    expect(isHit(1.2, "square", 3)).toBe(false);
    expect(bucketByKey("open", 3)).toBeDefined();
  });
});
