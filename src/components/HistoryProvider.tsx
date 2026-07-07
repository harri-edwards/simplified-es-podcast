"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { SessionCreateInput, SessionRecord } from "@/lib/types";
import type { Level } from "@/lib/buckets";
import {
  dequeue,
  enqueue,
  getQueue,
  newClientId,
  type PendingSession,
} from "@/lib/offline";

interface HistoryState {
  sessions: SessionRecord[];
  loading: boolean;
  pendingCount: number;
  /** true after the first server fetch (online) has resolved. */
  loaded: boolean;
  refresh: () => Promise<void>;
  /** Save a completed session. Returns the (optimistic or server) record. */
  save: (input: SessionCreateInput) => Promise<SessionRecord>;
}

const Ctx = createContext<HistoryState | null>(null);

function pendingToRecord(p: PendingSession): SessionRecord {
  return {
    id: p.clientId,
    createdAt: p.queuedAt,
    bag: p.bag,
    shotsPerClub: p.shotsPerClub,
    level: p.level as Level,
    notes: p.notes ?? null,
    cueTag: p.cueTag ?? null,
    shots: p.shots,
  };
}

function mergeSort(server: SessionRecord[], pending: PendingSession[]): SessionRecord[] {
  const serverIds = new Set(server.map((s) => s.id));
  const extras = pending
    .filter((p) => !serverIds.has(p.clientId))
    .map(pendingToRecord);
  return [...server, ...extras].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [server, setServer] = useState<SessionRecord[]>([]);
  const [pending, setPending] = useState<PendingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const syncing = useRef(false);

  const postOne = useCallback(async (p: PendingSession): Promise<SessionRecord | null> => {
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      if (res.status === 201) {
        const data = (await res.json()) as { session: SessionRecord };
        return data.session;
      }
      // A 4xx means the payload will never succeed — drop it so we don't retry
      // forever. 5xx/network throw and stay queued.
      if (res.status >= 400 && res.status < 500) {
        dequeue(p.clientId);
        return null;
      }
      throw new Error(`status ${res.status}`);
    } catch {
      return null; // stays queued
    }
  }, []);

  const syncQueue = useCallback(async () => {
    if (syncing.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    syncing.current = true;
    try {
      const queue = getQueue();
      const savedIds: string[] = [];
      const saved: SessionRecord[] = [];
      for (const p of queue) {
        const rec = await postOne(p);
        if (rec) {
          dequeue(p.clientId);
          savedIds.push(p.clientId);
          saved.push(rec);
        }
      }
      if (saved.length) {
        setServer((prev) => {
          const ids = new Set(prev.map((s) => s.id));
          const add = saved.filter((s) => !ids.has(s.id));
          return [...prev, ...add];
        });
      }
      if (savedIds.length) {
        setPending(getQueue());
      }
    } finally {
      syncing.current = false;
    }
  }, [postOne]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { sessions: SessionRecord[] };
        setServer(data.sessions);
        setLoaded(true);
      }
    } catch {
      /* offline — keep whatever we have; pending queue still shows */
    } finally {
      setPending(getQueue());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPending(getQueue());
    void (async () => {
      await syncQueue();
      await refresh();
    })();
    const onOnline = () => void syncQueue().then(refresh);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refresh, syncQueue]);

  const save = useCallback(
    async (input: SessionCreateInput): Promise<SessionRecord> => {
      const clientId = input.clientId ?? newClientId();
      const p: PendingSession = {
        ...input,
        clientId,
        queuedAt: new Date().toISOString(),
      };
      // Queue first so a crash between here and the POST never loses the session.
      enqueue(p);
      setPending(getQueue());

      const rec = await postOne(p);
      if (rec) {
        dequeue(clientId);
        setPending(getQueue());
        setServer((prev) => [rec, ...prev.filter((s) => s.id !== rec.id)]);
        return rec;
      }
      // Stayed queued — return the optimistic record so the UI can proceed.
      return pendingToRecord(p);
    },
    [postOne],
  );

  const sessions = mergeSort(server, pending);
  const value: HistoryState = {
    sessions,
    loading,
    loaded,
    pendingCount: pending.length,
    refresh,
    save,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHistory(): HistoryState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useHistory must be used within HistoryProvider");
  return ctx;
}
