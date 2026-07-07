// -----------------------------------------------------------------------------
// Derived scoring. Nothing here is stored — hit-rate is always recomputed from
// raw shots by comparing calledBucket against the bucket implied by
// actualDegrees. Granularity is per club, per level.
// -----------------------------------------------------------------------------

import { isHit, type Level } from "./buckets";
import type { SessionRecord, ShotRecord } from "./types";

export const DEFAULT_ROLLING_WINDOW = 30;

export interface HitRate {
  hits: number;
  total: number;
  /** 0..1, or null when there are no shots. */
  rate: number | null;
}

export function hitRate(shots: { hit: boolean }[]): HitRate {
  const total = shots.length;
  const hits = shots.reduce((n, s) => n + (s.hit ? 1 : 0), 0);
  return { hits, total, rate: total ? hits / total : null };
}

export function pct(rate: number | null): string {
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}

/** Was a stored shot a hit, at the given level? */
export function shotHit(shot: ShotRecord, level: Level): boolean {
  return isHit(shot.actualDegrees, shot.calledBucket, level);
}

/** Per-club hit-rate within a single session (level is the session's level). */
export function perClubHitRate(session: SessionRecord): Map<string, HitRate> {
  const byClub = new Map<string, { hit: boolean }[]>();
  for (const shot of session.shots) {
    const arr = byClub.get(shot.club) ?? [];
    arr.push({ hit: shotHit(shot, session.level) });
    byClub.set(shot.club, arr);
  }
  const out = new Map<string, HitRate>();
  for (const [club, arr] of byClub) out.set(club, hitRate(arr));
  return out;
}

/** One shot flattened onto a timeline, for a specific club+level query. */
export interface TimelineShot {
  sessionId: string;
  createdAt: string;
  hit: boolean;
  calledBucket: string;
  actualDegrees: number;
}

/**
 * All shots for one club filtered to sessions run at `level`, oldest first.
 * Sessions are sorted by createdAt; within a session, by orderIndex.
 */
export function clubTimeline(
  sessions: SessionRecord[],
  club: string,
  level: Level,
): TimelineShot[] {
  const rows: TimelineShot[] = [];
  const ordered = [...sessions]
    .filter((s) => s.level === level)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const s of ordered) {
    const shots = [...s.shots]
      .filter((sh) => sh.club === club)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    for (const sh of shots) {
      rows.push({
        sessionId: s.id,
        createdAt: s.createdAt,
        hit: shotHit(sh, level),
        calledBucket: sh.calledBucket,
        actualDegrees: sh.actualDegrees,
      });
    }
  }
  return rows;
}

export interface RollingPoint {
  /** Index in the club's timeline (0-based). */
  i: number;
  /** Rolling hit-rate over the trailing window ending at this shot (0..1). */
  rate: number;
  sessionId: string;
  createdAt: string;
}

/**
 * Trailing rolling hit-rate over a club's timeline. Each point is the mean of
 * the last `window` shots up to and including that shot, so early points use a
 * shorter (growing) window rather than being dropped.
 */
export function rollingHitRate(
  timeline: TimelineShot[],
  window: number = DEFAULT_ROLLING_WINDOW,
): RollingPoint[] {
  const points: RollingPoint[] = [];
  for (let i = 0; i < timeline.length; i++) {
    const start = Math.max(0, i - window + 1);
    let hits = 0;
    for (let j = start; j <= i; j++) if (timeline[j].hit) hits++;
    const n = i - start + 1;
    points.push({
      i,
      rate: hits / n,
      sessionId: timeline[i].sessionId,
      createdAt: timeline[i].createdAt,
    });
  }
  return points;
}

/** Per-session dot for a club+level: (session hit-rate, when). Oldest first. */
export interface SessionDot {
  sessionId: string;
  createdAt: string;
  rate: number;
  hits: number;
  total: number;
}

export function sessionDots(
  sessions: SessionRecord[],
  club: string,
  level: Level,
): SessionDot[] {
  return [...sessions]
    .filter((s) => s.level === level && s.shots.some((sh) => sh.club === club))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((s) => {
      const shots = s.shots.filter((sh) => sh.club === club);
      const hits = shots.reduce((n, sh) => n + (shotHit(sh, level) ? 1 : 0), 0);
      return {
        sessionId: s.id,
        createdAt: s.createdAt,
        rate: shots.length ? hits / shots.length : 0,
        hits,
        total: shots.length,
      };
    });
}

/**
 * Current rolling hit-rate for a club at a level — the last rolling point, used
 * for the Home status chips. null when the club has no shots at that level.
 */
export function currentRolling(
  sessions: SessionRecord[],
  club: string,
  level: Level,
  window: number = DEFAULT_ROLLING_WINDOW,
): number | null {
  const timeline = clubTimeline(sessions, club, level);
  if (!timeline.length) return null;
  const pts = rollingHitRate(timeline, window);
  return pts[pts.length - 1].rate;
}

/** Which clubs appear in a user's history at a given level (canonical-agnostic). */
export function clubsWithData(sessions: SessionRecord[], level: Level): Set<string> {
  const set = new Set<string>();
  for (const s of sessions) {
    if (s.level !== level) continue;
    for (const sh of s.shots) set.add(sh.club);
  }
  return set;
}
