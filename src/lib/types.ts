import type { Level } from "./buckets";

// Shapes exchanged with the API and used across the client. Kept framework-free
// so they can be imported by pure logic and by React components alike.

export interface ShotRecord {
  club: string;
  calledBucket: string;
  actualDegrees: number;
  passIndex: number;
  orderIndex: number;
}

export interface SessionRecord {
  id: string;
  createdAt: string; // ISO
  bag: string[];
  shotsPerClub: number;
  level: Level;
  notes: string | null;
  cueTag: string | null;
  shots: ShotRecord[];
}

/** Payload the client POSTs to save a completed session. */
export interface SessionCreateInput {
  bag: string[];
  shotsPerClub: number;
  level: Level;
  notes?: string | null;
  cueTag?: string | null;
  shots: ShotRecord[];
  /** Optional client-supplied id for idempotent offline sync. */
  clientId?: string;
}
