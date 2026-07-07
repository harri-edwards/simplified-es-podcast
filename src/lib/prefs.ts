"use client";

// Lightweight per-device preferences: the last session setup, so Home chips and
// the setup screen default to what you last practised.

import { isLevel, type Level } from "./buckets";
import { DEFAULT_BAG } from "./clubs";

const KEY = "far:prefs";

export interface Prefs {
  bag: string[];
  shotsPerClub: number;
  level: Level;
}

const DEFAULTS: Prefs = { bag: DEFAULT_BAG, shotsPerClub: 6, level: 2 };

export function getPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const p = JSON.parse(raw) as Partial<Prefs>;
    return {
      bag: Array.isArray(p.bag) && p.bag.length ? p.bag.filter((x) => typeof x === "string") : DEFAULTS.bag,
      shotsPerClub:
        typeof p.shotsPerClub === "number" && p.shotsPerClub > 0 ? p.shotsPerClub : DEFAULTS.shotsPerClub,
      level: typeof p.level === "number" && isLevel(p.level) ? p.level : DEFAULTS.level,
    };
  } catch {
    return DEFAULTS;
  }
}

export function savePrefs(p: Prefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
