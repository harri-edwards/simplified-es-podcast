"use client";

// Local-first persistence for completed sessions. A session runs entirely
// client-side and is saved as a single atomic POST at the end. If that POST
// fails (flaky sim/range wifi), the payload is queued in localStorage and
// retried whenever connectivity returns — a dropped signal never interrupts or
// loses a session.

import type { SessionCreateInput } from "./types";

const QUEUE_KEY = "far:pending-sessions";
const RUN_KEY = "far:active-run";

export interface PendingSession extends SessionCreateInput {
  clientId: string;
  queuedAt: string;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode — best effort */
  }
}

/** Reasonably-unique client id without pulling in a uuid dependency. */
export function newClientId(): string {
  const rnd = Math.random().toString(36).slice(2, 10);
  return `c_${Date.now().toString(36)}_${rnd}`;
}

export function getQueue(): PendingSession[] {
  return read<PendingSession[]>(QUEUE_KEY, []);
}

export function enqueue(item: PendingSession) {
  const q = getQueue().filter((p) => p.clientId !== item.clientId);
  q.push(item);
  write(QUEUE_KEY, q);
}

export function dequeue(clientId: string) {
  write(
    QUEUE_KEY,
    getQueue().filter((p) => p.clientId !== clientId),
  );
}

// --- active run persistence (survives a refresh mid-session) ----------------

export function saveActiveRun<T>(run: T) {
  write(RUN_KEY, run);
}

export function loadActiveRun<T>(): T | null {
  return read<T | null>(RUN_KEY, null);
}

export function clearActiveRun() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}
