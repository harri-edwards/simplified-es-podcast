"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRun } from "@/components/RunProvider";
import { DegreeDial } from "@/components/DegreeDial";
import { ZoneBar } from "@/components/ZoneBar";
import { Spinner } from "@/components/Spinner";
import { bucketLabel, bucketOf } from "@/lib/buckets";
import { clubLabel } from "@/lib/clubs";
import { pct } from "@/lib/stats";
import { rateColor } from "@/lib/color";

export default function PlayPage() {
  const router = useRouter();
  const { run, ready, current, done, total, isComplete, log, undo, clear } = useRun();
  const [value, setValue] = useState(0);
  const [flash, setFlash] = useState<"hit" | "miss" | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Route out of the play screen for the two terminal cases.
  useEffect(() => {
    if (!ready) return;
    if (!run) router.replace("/session/new");
    else if (isComplete) router.replace("/session/summary");
  }, [ready, run, isComplete, router]);

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);

  const level = run?.config.level ?? 1;

  const onLog = useCallback(() => {
    if (!current) return;
    const landed = bucketOf(value, level).key === current.calledBucket;
    setFlash(landed ? "hit" : "miss");
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 500);
    log(value);
    setValue(0);
  }, [current, value, level, log]);

  const quit = useCallback(() => {
    if (window.confirm("Discard this session? Logged shots will be lost.")) {
      clear();
      router.replace("/");
    }
  }, [clear, router]);

  if (!ready || !run || !current) {
    return (
      <div style={{ display: "grid", placeItems: "center", minHeight: "100dvh" }}>
        <Spinner />
      </div>
    );
  }

  // Live per-club running hit-rate.
  const clubShots = run.logged.filter((s) => s.club === current.club);
  const clubHits = clubShots.filter((s) => bucketOf(s.actualDegrees, level).key === s.calledBucket).length;
  const clubRate = clubShots.length ? clubHits / clubShots.length : null;

  const called = bucketLabel(current.calledBucket, level);
  const progress = total > 0 ? done / total : 0;

  return (
    <div
      className={flash === "hit" ? "flash-hit" : flash === "miss" ? "flash-miss" : ""}
      style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}
    >
      <div className="shell" style={{ flex: 1, display: "flex", flexDirection: "column", paddingTop: "0.4rem" }}>
        {/* progress row */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
          <button
            onClick={quit}
            className="btn btn-ghost"
            style={{ padding: "0.3rem 0.6rem", fontSize: "1rem", lineHeight: 1 }}
            aria-label="Quit session"
          >
            ✕
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-dim)", fontWeight: 600, marginBottom: 4 }}>
              <span>
                Shot {done + 1} of {total}
              </span>
              <span>Pass {current.passIndex + 1}</span>
            </div>
            <div style={{ height: 6, borderRadius: 6, background: "var(--surface-2)", overflow: "hidden" }}>
              <div style={{ width: `${progress * 100}%`, height: "100%", background: "var(--accent)", transition: "width 0.2s ease" }} />
            </div>
          </div>
        </div>

        {/* called bucket — huge and central */}
        <div style={{ textAlign: "center", padding: "1.2rem 0 0.6rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
            <span style={{ fontSize: "1.05rem", fontWeight: 800, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 999, padding: "0.25rem 0.8rem" }}>
              {current.club} · {clubLabel(current.club)}
            </span>
          </div>
          <div style={{ color: "var(--text-dim)", fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.08em" }}>HIT</div>
          <div style={{ fontSize: "3.2rem", fontWeight: 900, lineHeight: 1.02, letterSpacing: "-0.02em" }}>{called}</div>
        </div>

        {/* zone bar highlighting the called bucket */}
        <div style={{ margin: "0.2rem 0 0.4rem" }}>
          <ZoneBar level={level} highlightKey={current.calledBucket} height={30} />
        </div>

        {/* live per-club hit-rate */}
        <div style={{ textAlign: "center", marginTop: "0.4rem" }}>
          <span style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>
            {current.club} this session:{" "}
            <strong style={{ color: clubRate === null ? "var(--text-dim)" : rateColor(clubRate), fontSize: "1rem" }}>
              {pct(clubRate)}
            </strong>{" "}
            <span style={{ color: "var(--text-dim)" }}>({clubHits}/{clubShots.length})</span>
          </span>
        </div>

        <div style={{ flex: 1 }} />

        {/* degree entry — lower-middle for thumb reach */}
        <div style={{ marginBottom: "0.5rem" }}>
          <DegreeDial value={value} onChange={setValue} />
        </div>
      </div>

      {/* log + undo — bottom third */}
      <div className="safe-bottom" style={{ paddingTop: "0.5rem" }}>
        <div className="shell" style={{ display: "flex", gap: "0.6rem", alignItems: "stretch" }}>
          <button
            onClick={undo}
            disabled={run.logged.length === 0}
            className="btn btn-ghost"
            style={{ flex: "0 0 auto", width: 88, fontWeight: 700 }}
          >
            Undo
          </button>
          <button onClick={onLog} className="btn btn-primary btn-lg" style={{ flex: 1 }}>
            Log shot
          </button>
        </div>
      </div>
    </div>
  );
}
