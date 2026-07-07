"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { buildDraw, type PlannedShot } from "@/lib/draw";
import type { Level } from "@/lib/buckets";
import type { ShotRecord } from "@/lib/types";
import { clearActiveRun, loadActiveRun, saveActiveRun } from "@/lib/offline";

export interface RunConfig {
  bag: string[];
  shotsPerClub: number;
  level: Level;
}

export interface RunState {
  config: RunConfig;
  plan: PlannedShot[];
  logged: ShotRecord[]; // one per completed shot, in order
  startedAt: string;
}

interface RunApi {
  run: RunState | null;
  /** true once localStorage has been read (distinguishes "no run" from "loading"). */
  ready: boolean;
  /** current shot to hit, or null when finished / no run. */
  current: PlannedShot | null;
  cursor: number;
  total: number;
  done: number;
  isComplete: boolean;
  start: (config: RunConfig) => void;
  log: (actualDegrees: number) => void;
  undo: () => void;
  clear: () => void;
}

const Ctx = createContext<RunApi | null>(null);

export function RunProvider({ children }: { children: React.ReactNode }) {
  const [run, setRun] = useState<RunState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setRun(loadActiveRun<RunState>());
    setHydrated(true);
  }, []);

  const persist = useCallback((next: RunState | null) => {
    setRun(next);
    if (next) saveActiveRun(next);
    else clearActiveRun();
  }, []);

  const start = useCallback(
    (config: RunConfig) => {
      const plan = buildDraw(config.bag, config.shotsPerClub, config.level);
      persist({
        config,
        plan,
        logged: [],
        startedAt: new Date().toISOString(),
      });
    },
    [persist],
  );

  const log = useCallback(
    (actualDegrees: number) => {
      setRun((prev) => {
        if (!prev) return prev;
        const idx = prev.logged.length;
        if (idx >= prev.plan.length) return prev;
        const planned = prev.plan[idx];
        const shot: ShotRecord = {
          club: planned.club,
          calledBucket: planned.calledBucket,
          actualDegrees: Math.round(actualDegrees * 10) / 10,
          passIndex: planned.passIndex,
          orderIndex: planned.orderIndex,
        };
        const next = { ...prev, logged: [...prev.logged, shot] };
        saveActiveRun(next);
        return next;
      });
    },
    [],
  );

  const undo = useCallback(() => {
    setRun((prev) => {
      if (!prev || prev.logged.length === 0) return prev;
      const next = { ...prev, logged: prev.logged.slice(0, -1) };
      saveActiveRun(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => persist(null), [persist]);

  const api = useMemo<RunApi>(() => {
    const cursor = run?.logged.length ?? 0;
    const total = run?.plan.length ?? 0;
    const current = run && cursor < total ? run.plan[cursor] : null;
    return {
      run: hydrated ? run : null,
      ready: hydrated,
      current,
      cursor,
      total,
      done: cursor,
      isComplete: !!run && total > 0 && cursor >= total,
      start,
      log,
      undo,
      clear,
    };
  }, [run, hydrated, start, log, undo, clear]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useRun(): RunApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRun must be used within RunProvider");
  return ctx;
}
