"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useHistory } from "@/components/HistoryProvider";
import { RollingChart, type ChartDot } from "@/components/RollingChart";
import { Spinner } from "@/components/Spinner";
import {
  clubsWithData,
  clubTimeline,
  perClubHitRate,
  pct,
  rollingHitRate,
} from "@/lib/stats";
import { LEVEL_META, type Level } from "@/lib/buckets";
import { clubLabel, orderBag } from "@/lib/clubs";
import { rateColor } from "@/lib/color";
import { relativeDay } from "@/lib/format";

const LEVELS: Level[] = [1, 2, 3];

export default function ProgressPage() {
  const { sessions, loading, loaded } = useHistory();
  const [level, setLevel] = useState<Level>(2);
  const [club, setClub] = useState<string | null>(null);

  const availableClubs = useMemo(
    () => orderBag([...clubsWithData(sessions, level)]),
    [sessions, level],
  );

  // Keep a valid club selected as level/data changes.
  useEffect(() => {
    if (availableClubs.length === 0) {
      setClub(null);
    } else if (!club || !availableClubs.includes(club)) {
      setClub(availableClubs[0]);
    }
  }, [availableClubs, club]);

  const chart = useMemo(() => {
    if (!club) return null;
    const timeline = clubTimeline(sessions, club, level);
    if (timeline.length === 0) return null;
    const rolling = rollingHitRate(timeline).map((p) => ({ x: p.i, y: p.rate }));

    // Per-session dots positioned at the session's last shot in the timeline.
    const bySession = new Map<string, { last: number; hits: number; total: number; createdAt: string }>();
    timeline.forEach((t, i) => {
      const cur = bySession.get(t.sessionId) ?? { last: i, hits: 0, total: 0, createdAt: t.createdAt };
      cur.last = i;
      cur.total += 1;
      cur.hits += t.hit ? 1 : 0;
      bySession.set(t.sessionId, cur);
    });
    const dots: ChartDot[] = [...bySession.values()].map((s) => ({
      x: s.last,
      y: s.total ? s.hits / s.total : 0,
      label: `${relativeDay(s.createdAt)}: ${s.hits}/${s.total}`,
    }));

    const current = rolling.length ? rolling[rolling.length - 1].y : null;
    return { rolling, dots, maxX: timeline.length - 1, current, shots: timeline.length };
  }, [club, sessions, level]);

  if (!loaded && loading) {
    return (
      <div style={{ display: "grid", placeItems: "center", minHeight: "60dvh" }}>
        <Spinner />
      </div>
    );
  }

  return (
    <div className="shell" style={{ paddingTop: "0.5rem", paddingBottom: "1.5rem" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.5rem 0 1rem" }}>Progress</h1>

      {/* level filter */}
      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.85rem" }}>
        {LEVELS.map((lv) => (
          <button
            key={lv}
            className="btn"
            onClick={() => setLevel(lv)}
            style={{
              flex: 1,
              minHeight: 42,
              fontWeight: 700,
              background: level === lv ? "var(--accent)" : "var(--surface-2)",
              color: level === lv ? "var(--accent-ink)" : "var(--text)",
              border: "1px solid " + (level === lv ? "var(--accent)" : "var(--border)"),
            }}
          >
            L{lv} · {LEVEL_META[lv].name}
          </button>
        ))}
      </div>

      {sessions.length === 0 ? (
        <EmptyState />
      ) : availableClubs.length === 0 ? (
        <div className="card" style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-dim)" }}>
          No shots logged at {LEVEL_META[level].name} (L{level}) yet. Try another level, or run a session at this level.
        </div>
      ) : (
        <>
          {/* club selector */}
          <div style={{ display: "flex", gap: "0.4rem", overflowX: "auto", paddingBottom: 4, marginBottom: "0.85rem" }}>
            {availableClubs.map((c) => (
              <button
                key={c}
                className="chip"
                data-on={club === c}
                onClick={() => setClub(c)}
                style={{ padding: "0.5rem 0.9rem", flex: "0 0 auto", minHeight: 42 }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* chart card */}
          <div className="card" style={{ padding: "1rem 0.75rem 0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "0 0.25rem 0.5rem" }}>
              <div>
                <div style={{ fontWeight: 700 }}>{club ? clubLabel(club) : ""}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>
                  Rolling hit-rate · {chart?.shots ?? 0} shots
                </div>
              </div>
              {chart?.current != null ? (
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: rateColor(chart.current) }}>
                  {pct(chart.current)}
                </div>
              ) : null}
            </div>
            {chart ? (
              <RollingChart rolling={chart.rolling} dots={chart.dots} maxX={chart.maxX} />
            ) : (
              <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-dim)" }}>No data.</div>
            )}
          </div>
        </>
      )}

      {/* session list */}
      {sessions.length > 0 ? (
        <section style={{ marginTop: "1.5rem" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 700, margin: "0 0 0.6rem" }}>Sessions</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {sessions.map((s) => {
              const per = perClubHitRate(s);
              const rates = [...per.values()].map((r) => r.rate ?? 0);
              const avg = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0;
              return (
                <Link key={s.id} href={`/session/${s.id}`} style={{ textDecoration: "none" }}>
                  <div className="card" style={{ padding: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{relativeDay(s.createdAt)}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-dim)" }}>
                        {orderBag(s.bag).join(" · ")} · L{s.level}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ fontWeight: 800, color: rateColor(avg) }}>{pct(avg)}</span>
                      <span style={{ color: "var(--text-dim)" }}>›</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card" style={{ padding: "2rem 1.25rem", textAlign: "center" }}>
      <p style={{ color: "var(--text-dim)", margin: "0 0 1rem" }}>
        No sessions yet. Your per-club trend lines show up here once you&apos;ve logged some shots.
      </p>
      <Link href="/session/new" style={{ textDecoration: "none" }}>
        <button className="btn btn-primary btn-lg" style={{ width: "100%" }}>
          Start your first session
        </button>
      </Link>
    </div>
  );
}
