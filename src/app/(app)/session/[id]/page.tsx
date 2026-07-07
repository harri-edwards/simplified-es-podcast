"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useHistory } from "@/components/HistoryProvider";
import { bucketLabel, bucketOf, LEVEL_META } from "@/lib/buckets";
import { clubLabel, orderBag } from "@/lib/clubs";
import { perClubHitRate, pct } from "@/lib/stats";
import { formatSigned } from "@/components/DegreeDial";
import { rateColor } from "@/lib/color";
import { formatDateTime } from "@/lib/format";
import { Spinner } from "@/components/Spinner";

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { sessions, loading, loaded } = useHistory();

  const session = sessions.find((s) => s.id === id);

  if (!session) {
    if (!loaded && loading) {
      return (
        <div style={{ display: "grid", placeItems: "center", minHeight: "60dvh" }}>
          <Spinner />
        </div>
      );
    }
    return (
      <div className="shell" style={{ paddingTop: "1.5rem", textAlign: "center" }}>
        <p style={{ color: "var(--text-dim)" }}>Session not found.</p>
        <button className="btn btn-ghost" onClick={() => router.push("/progress")} style={{ marginTop: "1rem" }}>
          Back to Progress
        </button>
      </div>
    );
  }

  const level = session.level;
  const perClub = perClubHitRate(session);
  const clubs = orderBag([...perClub.keys()]);

  return (
    <div className="shell" style={{ paddingTop: "0.5rem", paddingBottom: "2rem" }}>
      <header style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.25rem 0 1rem" }}>
        <Link href="/progress" className="btn btn-ghost" style={{ padding: "0.4rem 0.7rem", textDecoration: "none" }}>
          ‹
        </Link>
        <div>
          <h1 style={{ fontSize: "1.2rem", fontWeight: 800, margin: 0 }}>{formatDateTime(session.createdAt)}</h1>
          <div style={{ fontSize: "0.8rem", color: "var(--text-dim)" }}>
            {LEVEL_META[level].name} (L{level}) · {session.shotsPerClub}/club · {session.shots.length} shots
          </div>
        </div>
      </header>

      {/* per-club summary */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "1rem" }}>
        {clubs.map((club) => {
          const r = perClub.get(club);
          return (
            <span key={club} className="chip" style={{ padding: "0.35rem 0.7rem", fontSize: "0.82rem", gap: 6 }} title={clubLabel(club)}>
              <strong>{club}</strong>
              <span style={{ color: rateColor(r?.rate ?? 0) }}>{pct(r?.rate ?? null)}</span>
            </span>
          );
        })}
      </div>

      {/* notes + cue */}
      {session.notes || session.cueTag ? (
        <div className="card" style={{ padding: "0.85rem", marginBottom: "1.25rem" }}>
          {session.cueTag ? (
            <div style={{ marginBottom: session.notes ? "0.5rem" : 0 }}>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 999,
                  padding: "0.2rem 0.6rem",
                }}
              >
                🏷 {session.cueTag}
              </span>
            </div>
          ) : null}
          {session.notes ? (
            <p style={{ margin: 0, color: "var(--text)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{session.notes}</p>
          ) : null}
        </div>
      ) : null}

      {/* shot-by-shot */}
      <h2 style={{ fontSize: "0.95rem", fontWeight: 700, margin: "0 0 0.6rem" }}>Shot by shot</h2>
      <div className="card" style={{ overflow: "hidden" }}>
        {session.shots.map((shot, i) => {
          const hit = bucketOf(shot.actualDegrees, level).key === shot.calledBucket;
          const landed = bucketLabel(bucketOf(shot.actualDegrees, level).key, level);
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                padding: "0.6rem 0.75rem",
                borderTop: i === 0 ? "none" : "1px solid var(--border)",
                background: hit ? "color-mix(in srgb, var(--hit) 8%, transparent)" : "transparent",
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 22,
                  height: 22,
                  flex: "0 0 auto",
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: hit ? "var(--hit)" : "var(--miss)",
                  color: "#fff",
                  fontSize: "0.7rem",
                  fontWeight: 800,
                }}
              >
                {hit ? "✓" : "✕"}
              </span>
              <span style={{ width: 34, fontWeight: 700, fontSize: "0.85rem" }}>{shot.club}</span>
              <div style={{ flex: 1, fontSize: "0.82rem" }}>
                <span style={{ color: "var(--text-dim)" }}>called </span>
                <strong>{bucketLabel(shot.calledBucket, level)}</strong>
                {!hit ? (
                  <span style={{ color: "var(--text-dim)" }}>
                    {" "}
                    → {landed}
                  </span>
                ) : null}
              </div>
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, color: shot.actualDegrees < 0 ? "var(--closed)" : shot.actualDegrees > 0 ? "var(--open)" : "var(--text)" }}>
                {formatSigned(shot.actualDegrees)}°
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
