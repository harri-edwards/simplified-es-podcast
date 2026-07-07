import "server-only";
import { prisma } from "./db";
import { isLevel, type Level } from "./buckets";
import type { SessionRecord } from "./types";
import type { SessionCreateBody } from "./validation";

// Server-side data access + mapping between Prisma rows and the framework-free
// SessionRecord used across the client.

type DbSessionWithShots = {
  id: string;
  createdAt: Date;
  bag: string;
  shotsPerClub: number;
  level: number;
  notes: string | null;
  cueTag: string | null;
  shots: {
    club: string;
    calledBucket: string;
    actualDegrees: number;
    passIndex: number;
    orderIndex: number;
  }[];
};

function toRecord(s: DbSessionWithShots): SessionRecord {
  let bag: string[] = [];
  try {
    const parsed = JSON.parse(s.bag);
    if (Array.isArray(parsed)) bag = parsed.filter((x) => typeof x === "string");
  } catch {
    bag = [];
  }
  const level: Level = isLevel(s.level) ? s.level : 1;
  return {
    id: s.id,
    createdAt: s.createdAt.toISOString(),
    bag,
    shotsPerClub: s.shotsPerClub,
    level,
    notes: s.notes,
    cueTag: s.cueTag,
    shots: [...s.shots]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((sh) => ({
        club: sh.club,
        calledBucket: sh.calledBucket,
        actualDegrees: sh.actualDegrees,
        passIndex: sh.passIndex,
        orderIndex: sh.orderIndex,
      })),
  };
}

export async function listSessions(userId: string): Promise<SessionRecord[]> {
  const rows = await prisma.practiceSession.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { shots: true },
  });
  return rows.map(toRecord);
}

export async function getSession(
  userId: string,
  id: string,
): Promise<SessionRecord | null> {
  const row = await prisma.practiceSession.findFirst({
    where: { id, userId },
    include: { shots: true },
  });
  return row ? toRecord(row) : null;
}

export async function createSession(
  userId: string,
  body: SessionCreateBody,
): Promise<SessionRecord> {
  const created = await prisma.practiceSession.create({
    data: {
      userId,
      bag: JSON.stringify(body.bag),
      shotsPerClub: body.shotsPerClub,
      level: body.level,
      notes: body.notes ?? null,
      cueTag: body.cueTag ?? null,
      shots: {
        create: body.shots.map((sh) => ({
          club: sh.club,
          calledBucket: sh.calledBucket,
          actualDegrees: sh.actualDegrees,
          passIndex: sh.passIndex,
          orderIndex: sh.orderIndex,
        })),
      },
    },
    include: { shots: true },
  });
  return toRecord(created);
}
