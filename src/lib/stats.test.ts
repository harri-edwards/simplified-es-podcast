import { describe, it, expect } from "vitest";
import {
  clubTimeline,
  currentRolling,
  perClubHitRate,
  rollingHitRate,
  sessionDots,
} from "./stats";
import type { SessionRecord, ShotRecord } from "./types";
import type { Level } from "./buckets";

function shot(club: string, deg: number, called: string, order: number): ShotRecord {
  return { club, actualDegrees: deg, calledBucket: called, passIndex: order, orderIndex: order };
}

function session(id: string, createdAt: string, level: Level, shots: ShotRecord[]): SessionRecord {
  return {
    id,
    createdAt,
    level,
    bag: [...new Set(shots.map((s) => s.club))],
    shotsPerClub: 1,
    notes: null,
    cueTag: null,
    shots,
  };
}

describe("perClubHitRate", () => {
  it("computes hits/total per club at the session level", () => {
    const s = session("s1", "2026-01-01T00:00:00Z", 2, [
      shot("7i", 0.0, "square", 0), // hit
      shot("7i", 2.0, "square", 1), // miss (open at L2)
      shot("PW", -2.0, "closed", 2), // hit
    ]);
    const per = perClubHitRate(s);
    expect(per.get("7i")).toMatchObject({ hits: 1, total: 2 });
    expect(per.get("7i")!.rate).toBeCloseTo(0.5);
    expect(per.get("PW")).toMatchObject({ hits: 1, total: 1, rate: 1 });
  });
});

describe("clubTimeline", () => {
  it("filters by club and level, ordered oldest-first", () => {
    const sessions = [
      session("b", "2026-02-01T00:00:00Z", 2, [shot("7i", 0, "square", 0)]),
      session("a", "2026-01-01T00:00:00Z", 2, [shot("7i", 5, "square", 0)]),
      session("c", "2026-03-01T00:00:00Z", 1, [shot("7i", 0, "open", 0)]), // wrong level
    ];
    const tl = clubTimeline(sessions, "7i", 2);
    expect(tl.map((t) => t.sessionId)).toEqual(["a", "b"]);
    expect(tl[0].hit).toBe(false); // 5° called square -> miss
    expect(tl[1].hit).toBe(true);
  });
});

describe("rollingHitRate", () => {
  it("uses a trailing window and a growing window at the start", () => {
    const tl = [true, true, false, true].map((hit, i) => ({
      sessionId: "s",
      createdAt: "2026-01-0" + (i + 1),
      hit,
      calledBucket: "square",
      actualDegrees: 0,
    }));
    const pts = rollingHitRate(tl, 2);
    // window=2: [t], [t,t], [t,f], [f,t]
    expect(pts.map((p) => p.rate)).toEqual([1, 1, 0.5, 0.5]);
  });

  it("full history when window exceeds length", () => {
    const tl = [true, false].map((hit, i) => ({
      sessionId: "s",
      createdAt: "d" + i,
      hit,
      calledBucket: "square",
      actualDegrees: 0,
    }));
    expect(rollingHitRate(tl, 30).map((p) => p.rate)).toEqual([1, 0.5]);
  });
});

describe("sessionDots + currentRolling", () => {
  const sessions = [
    session("a", "2026-01-01T00:00:00Z", 2, [shot("7i", 0, "square", 0), shot("7i", 0, "square", 1)]),
    session("b", "2026-01-02T00:00:00Z", 2, [shot("7i", 5, "square", 0), shot("7i", 0, "square", 1)]),
  ];
  it("session dots are per-session rates oldest-first", () => {
    const dots = sessionDots(sessions, "7i", 2);
    expect(dots.map((d) => d.rate)).toEqual([1, 0.5]);
  });
  it("currentRolling reflects the trailing window across sessions", () => {
    // timeline hits: [t, t, f, t] -> last rolling point over full window
    expect(currentRolling(sessions, "7i", 2, 30)).toBeCloseTo(3 / 4);
  });
  it("returns null for a club with no shots at that level", () => {
    expect(currentRolling(sessions, "Dr", 2)).toBeNull();
  });
});
