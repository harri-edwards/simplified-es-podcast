"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useRun } from "@/components/RunProvider";
import { useHistory } from "@/components/HistoryProvider";
import { bucketOf, LEVEL_META } from "@/lib/buckets";
import { clubLabel, orderBag } from "@/lib/clubs";
import { hitRate, pct } from "@/lib/stats";
import { rateColor } from "@/lib/color";
import { Spinner } from "@/components/Spinner";
import type { SessionCreateInput } from "@/lib/types";

const CUE_SUGGESTIONS = ["Grip", "Takeaway", "Lead wrist", "Tempo", "Trail hand", "Feel: hold-off"];

export default function SummaryPage() {
  const router = useRouter();
  const { run, ready, clear } = useRun();
  const { save } = useHistory();
  const [notes, setNotes] = useState("");
  const [cue, setCue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ready && !run) router.replace("/");
  }, [ready, run, router]);

  const perClub = useMemo(() => {
    if (!run) return [];
    const level = run.config.level;
    const map = new Map<string, { hit: boolean }[]>();
    for (const s of run.logged) {
      const arr = map.get(s.club) ?? [];
      arr.push({ hit: bucketOf(s.actualDegrees, level).key === s.calledBucket });
      map.set(s.club, arr);
    }
    return orderBag([...map.keys()]).map((club) => ({ club, ...hitRate(map.get(club)!) }));
  }, [run]);

  if (!ready || !run) {
    return (
      <div style={{ display: "grid", placeItems: "center", minHeight: "100dvh" }}>
        <Spinner />
      </div>
    );
  }

  const overall = hitRate(
    run.logged.map((s) => ({ hit: bucketOf(s.actualDegrees, run.config.level).key === s.calledBucket })),
  );

  const onSave = async () => {
    setSaving(true);
    const input: SessionCreateInput = {
      bag: run.config.bag,
      shotsPerClub: run.config.shotsPerClub,
      level: run.config.level,
      notes: notes.trim() || null,
      cueTag: cue.trim() || null,
      shots: run.logged,
    };
    await save(input);
    clear();
    router.replace("/");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
      <div className="shell" style={{ flex: 1, paddingTop: "0.5rem", paddingBottom: "7rem" }}>
        <div style={{ textAlign: "center", padding: "1.5rem 0 1rem" }}>
          <div style={{ color: "var(--text-dim)", fontWeight: 600, letterSpacing: "0.06em", fontSize: "0.8rem" }}>
            SESSION COMPLETE
          </div>
          <div style={{ fontSize: "3rem", fontWeight: 900, color: rateColor(overall.rate ?? 0), lineHeight: 1.1 }}>
            {pct(overall.rate)}
          </div>
          <div style={{ color: "var(--text-dim)", fontSize: "0.9rem" }}>
            {overall.hits}/{overall.total} shots · {LEVEL_META[run.config.level].name} (L{run.config.level})
          </div>
        </div>

        {/* per-club results */}
        <section style={{ marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 700, margin: "0 0 0.6rem" }}>Per club</h2>
          <div className="card" style={{ padding: "0.25rem 0.25rem" }}>
            {perClub.map((c, i) => (
              <div
                key={c.club}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.7rem 0.85rem",
                  borderTop: i === 0 ? "none" : "1px solid var(--border)",
                }}
              >
                <div>
                  <span style={{ fontWeight: 700 }}>{c.club}</span>
                  <span style={{ color: "var(--text-dim)", fontSize: "0.8rem", marginLeft: 8 }}>{clubLabel(c.club)}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>
                    {c.hits}/{c.total}
                  </span>
                  <span style={{ fontWeight: 800, color: rateColor(c.rate ?? 0), minWidth: 44, textAlign: "right" }}>
                    {pct(c.rate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* notes + cue */}
        <section>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 700, margin: "0 0 0.6rem" }}>Notes</h2>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did you work on? What felt good?"
            rows={3}
            className="card"
            style={{
              width: "100%",
              padding: "0.75rem",
              resize: "vertical",
              fontFamily: "inherit",
              fontSize: "1rem",
              color: "var(--text)",
              background: "var(--surface)",
            }}
          />
          <div style={{ marginTop: "0.85rem" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-dim)" }}>Cue tag (optional)</label>
            <input
              value={cue}
              onChange={(e) => setCue(e.target.value)}
              placeholder="e.g. Lead wrist"
              className="card"
              style={{
                width: "100%",
                padding: "0.7rem 0.75rem",
                marginTop: "0.4rem",
                fontFamily: "inherit",
                fontSize: "1rem",
                color: "var(--text)",
                background: "var(--surface)",
              }}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.5rem" }}>
              {CUE_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  data-on={cue === s}
                  onClick={() => setCue(cue === s ? "" : s)}
                  style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <footer
        className="safe-bottom"
        style={{
          position: "sticky",
          bottom: 0,
          background: "color-mix(in srgb, var(--surface) 92%, transparent)",
          backdropFilter: "blur(10px)",
          borderTop: "1px solid var(--border)",
          paddingTop: "0.75rem",
        }}
      >
        <div className="shell">
          <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save session"}
          </button>
        </div>
      </footer>
    </div>
  );
}
