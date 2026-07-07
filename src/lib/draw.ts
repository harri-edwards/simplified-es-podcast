// -----------------------------------------------------------------------------
// The draw: round-robin passes. Each pass is the full bag in a fresh random
// order; the number of passes equals shots-per-club. So a 5-club bag at 6
// shots-per-club = 6 passes × 5 clubs = 30 shots, exactly 6 per club.
//
// Pass boundaries may repeat a club (last of one pass, first of the next).
// Allowed in v1 — rare, harmless, arguably more course-realistic.
//
// Each shot is also assigned a randomly *called* bucket for the session's
// level (differential mode).
// -----------------------------------------------------------------------------

import { bucketsForLevel, type Level } from "./buckets";

export interface PlannedShot {
  club: string;
  /** Which round-robin pass this shot belongs to (0-based). */
  passIndex: number;
  /** Absolute order within the session (0-based). */
  orderIndex: number;
  /** The bucket key called for this shot. */
  calledBucket: string;
}

export type Rng = () => number;

const defaultRng: Rng = Math.random;

/** In-place Fisher–Yates shuffle of a copy. */
export function shuffle<T>(items: readonly T[], rng: Rng = defaultRng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickBucket(level: Level, rng: Rng = defaultRng): string {
  const buckets = bucketsForLevel(level);
  return buckets[Math.floor(rng() * buckets.length)].key;
}

/**
 * Build the full ordered shot plan for a session.
 *
 * @param bag           club ids to practise
 * @param shotsPerClub  number of passes
 * @param level         difficulty (drives the pool of callable buckets)
 */
export function buildDraw(
  bag: readonly string[],
  shotsPerClub: number,
  level: Level,
  rng: Rng = defaultRng,
): PlannedShot[] {
  const plan: PlannedShot[] = [];
  let orderIndex = 0;
  for (let pass = 0; pass < shotsPerClub; pass++) {
    const order = shuffle(bag, rng);
    for (const club of order) {
      plan.push({
        club,
        passIndex: pass,
        orderIndex: orderIndex++,
        calledBucket: pickBucket(level, rng),
      });
    }
  }
  return plan;
}

export function totalShots(bagSize: number, shotsPerClub: number): number {
  return bagSize * shotsPerClub;
}
