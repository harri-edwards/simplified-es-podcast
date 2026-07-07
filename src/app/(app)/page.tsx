"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useHistory } from "@/components/HistoryProvider";
import { useRun } from "@/components/RunProvider";
import { getPrefs } from "@/lib/prefs";
import { clubLabel, orderBag } from "@/lib/clubs";
import { currentRolling, perClubHitRate } from "@/lib/stats";
import { LEVEL_META, type Level } from "@/lib/buckets";
import { pct } from "@/lib/stats";
import { relativeDay } from "@/lib/format";
import { Spinner } from "@/components/Spinner";
import { rateColor } from "@/lib/color";

export default function HomePage() {
  const { data: session } = useSession();
  const { sessions, loading, loaded, pendingCount } = useHistory();
  const { run, done, total } = useRun();
  const [prefs, setPrefs] = useState(() => getPrefs());

  useEffect(() => setPrefs(getPrefs()), [sessions.length]);

  const level = prefs.level;
  const chipClubs = useMemo(() => orderBag(prefs.bag), [prefs.bag]);
  const lastSession = sessions[0];

  const firstName = (session?.user?.name ?? "there").split(" ")[0];
  const hasActiveRun = !!run && done < total && total > 0;

  return (
    <div className="shell" style={{ paddingTop: "0.5rem", paddingBottom: "1.5rem" }}>
      <header
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0 1rem" }}
      >
        <div>
          <p style={{ color: "var(--text-dim)", fontSize: "0.85rem", margin: 0 }}>Welcome back</p>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>{firstName}</h1>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="btn btn-ghost"
          style={{ padding: "0.5rem 0.85rem", fontSize: "0.85rem" }}
        >
          Sign out
        </button>
      </header>

      {pendingCount > 0 ? (
        <div
          className="card"
          style={{ padding: "0.6rem 0.85rem", marginBottom: "0.85rem", fontSize: "0.85rem", color: "var(--text-dim)" }}
        >
          {pendingCount} session{pendingCount > 1 ? "s" : ""} saved offline — will sync when you&apos;re back online.
        </div>
      ) : null}

      {/* resume banner */}
      {hasActiveRun ? (
        <Link href="/session/play" style={{ textDecoration: "none" }}>
          <div
            className="card"
            style={{
              padding: "1rem",
              marginBottom: "0.85rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderColor: "var(--accent)",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: "var(--text)" }}>Resume session</div>
              <div style={{ color: "var(--text-dim)", fontSize: "0.85rem" }}>
                Shot {done + 1} of {total}
              </div>
            </div>
            <span style={{ color: "var(--accent)", fontWeight: 800 }}>›</span>
          </div>
        </Link>
      ) : null}

      {/* primary action */}
      <Link href="/session/new" style={{ textDecoration: "none", display: "block" }}>
        <button className="btn btn-primary btn-lg" style={{ width: "100%", marginBottom: "1.5rem" }}>
          + Start Session
        </button>
      </Link>

      {/* recent status chips */}
      <section style={{ marginBottom: "1.5rem" }}>
        <SectionHead
          title="Where you stand"
          right={`${LEVEL_META[level].name} · L${level}`}
        />
        {!loaded && loading ? (
          <div style={{ padding: "1.5rem", display: "grid", placeItems: "center" }}>
            <Spinner />
          </div>
        ) : (
          <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", paddingBottom: 4, WebkitOverflowScrolling: "touch" }}>
            {chipClubs.map((club) => {
              const rate = currentRolling(sessions, club, level as Level);
              return (
                <div
                  key={club}
                  className="card"
                  style={{ padding: "0.6rem 0.75rem", minWidth: 78, textAlign: "center", flex: "0 0 auto" }}
                >
                  <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", fontWeight: 600 }}>{club}</div>
                  <div style={{ fontSize: "1.25rem", fontWeight: 800, color: rate === null ? "var(--text-dim)" : rateColor(rate) }}>
                    {pct(rate)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p style={{ color: "var(--text-dim)", fontSize: "0.72rem", marginTop: 6 }}>
          Rolling hit-rate at your last level. Change level any time in setup.
        </p>
      </section>

      {/* last session recap */}
      <section>
        <SectionHead title="Last session" />
        {lastSession ? (
          <Link href={`/session/${lastSession.id}`} style={{ textDecoration: "none" }}>
            <RecapCard session={lastSession} />
          </Link>
        ) : (
          <div className="card" style={{ padding: "1.25rem", textAlign: "center", color: "var(--text-dim)" }}>
            No sessions yet. Start one above to begin tracking.
          </div>
        )}
      </section>
    </div>
  );
}

function SectionHead({ title, right }: { title: string; right?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.6rem" }}>
      <h2 style={{ fontSize: "0.95rem", fontWeight: 700, margin: 0 }}>{title}</h2>
      {right ? <span style={{ color: "var(--text-dim)", fontSize: "0.78rem", fontWeight: 600 }}>{right}</span> : null}
    </div>
  );
}

function RecapCard({ session }: { session: ReturnType<typeof useHistory>["sessions"][number] }) {
  const perClub = perClubHitRate(session);
  const clubs = orderBag([...new Set(session.shots.map((s) => s.club))]);
  return (
    <div className="card" style={{ padding: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.5rem" }}>
        <span style={{ fontWeight: 700 }}>{relativeDay(session.createdAt)}</span>
        <span style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>
          {LEVEL_META[session.level].name} · {session.shots.length} shots
        </span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
        {clubs.map((club) => {
          const r = perClub.get(club);
          return (
            <span
              key={club}
              className="chip"
              style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", gap: 6 }}
              title={clubLabel(club)}
            >
              <strong>{club}</strong>
              <span style={{ color: rateColor(r?.rate ?? 0) }}>{pct(r?.rate ?? null)}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
