// -----------------------------------------------------------------------------
// Difficulty ladder & bucketing.
//
// Convention: negative = closed, positive = open, in degrees.
// Boundaries are LOWER-INCLUSIVE, UPPER-EXCLUSIVE half-open bins, so every
// degree value falls in exactly one bucket (this settles the 0 line and any
// exact-edge shot).
//
// "square" deliberately tightens as level rises (±1.5° at L2, ±1° at L3).
// Levels' numbers never share an axis — scores are tracked per level.
// -----------------------------------------------------------------------------

export type Level = 1 | 2 | 3;

export interface Bucket {
  /** Stable key stored on the Shot row. */
  key: string;
  /** Short label for the calling screen, e.g. "OPEN". */
  label: string;
  /** Inclusive lower bound in degrees; -Infinity for the open-closed end. */
  min: number;
  /** Exclusive upper bound in degrees; +Infinity for the open-open end. */
  max: number;
  /** Position on the closed→open axis, for drawing the zone bar. */
  tone: "closed" | "square" | "open";
}

export const LEVELS: Record<Level, { name: string; buckets: Bucket[] }> = {
  1: {
    name: "Sign",
    buckets: [
      { key: "closed", label: "CLOSED", min: -Infinity, max: 0, tone: "closed" },
      { key: "open", label: "OPEN", min: 0, max: Infinity, tone: "open" },
    ],
  },
  2: {
    name: "3-bucket",
    buckets: [
      { key: "closed", label: "CLOSED", min: -Infinity, max: -1.5, tone: "closed" },
      { key: "square", label: "SQUARE", min: -1.5, max: 1.5, tone: "square" },
      { key: "open", label: "OPEN", min: 1.5, max: Infinity, tone: "open" },
    ],
  },
  3: {
    name: "5-bucket",
    buckets: [
      { key: "very_closed", label: "VERY CLOSED", min: -Infinity, max: -3, tone: "closed" },
      { key: "closed", label: "CLOSED", min: -3, max: -1, tone: "closed" },
      { key: "square", label: "SQUARE", min: -1, max: 1, tone: "square" },
      { key: "open", label: "OPEN", min: 1, max: 3, tone: "open" },
      { key: "very_open", label: "VERY OPEN", min: 3, max: Infinity, tone: "open" },
    ],
  },
};

export const LEVEL_META: Record<Level, { name: string; count: number; blurb: string }> = {
  1: { name: "Sign", count: 2, blurb: "Closed vs open. Split at 0°." },
  2: { name: "3-bucket", count: 3, blurb: "3° square band (±1.5°)." },
  3: { name: "5-bucket", count: 5, blurb: "2° bins. Edges at ±1° and ±3°." },
};

export function bucketsForLevel(level: Level): Bucket[] {
  return LEVELS[level].buckets;
}

/** The bucket a raw degree value falls into at the given level. */
export function bucketOf(degrees: number, level: Level): Bucket {
  const buckets = bucketsForLevel(level);
  for (const b of buckets) {
    // lower-inclusive, upper-exclusive
    if (degrees >= b.min && degrees < b.max) return b;
  }
  // Unreachable: the bins tile the whole real line. Guard anyway.
  return buckets[buckets.length - 1];
}

export function bucketByKey(key: string, level: Level): Bucket | undefined {
  return bucketsForLevel(level).find((b) => b.key === key);
}

/** Did a logged shot land in the bucket that was called? */
export function isHit(actualDegrees: number, calledBucketKey: string, level: Level): boolean {
  return bucketOf(actualDegrees, level).key === calledBucketKey;
}

/** Human label for a stored bucket key, tolerant of unknown keys. */
export function bucketLabel(key: string, level: Level): string {
  return bucketByKey(key, level)?.label ?? key.toUpperCase();
}

export function isLevel(n: number): n is Level {
  return n === 1 || n === 2 || n === 3;
}
