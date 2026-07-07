"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CLUBS } from "@/lib/clubs";
import { LEVEL_META, type Level } from "@/lib/buckets";
import { getPrefs, savePrefs } from "@/lib/prefs";
import { useRun } from "@/components/RunProvider";
import { ZoneBar } from "@/components/ZoneBar";
import { totalShots } from "@/lib/draw";

const LEVELS: Level[] = [1, 2, 3];

export default function SetupPage() {
  const router = useRouter();
  const { start } = useRun();
  const initial = getPrefs();

  const [bag, setBag] = useState<Set<string>>(new Set(initial.bag));
  const [shots, setShots] = useState(initial.shotsPerClub);
  const [level, setLevel] = useState<Level>(initial.level);

  const orderedSelected = useMemo(
    () => CLUBS.filter((c) => bag.has(c.id)).map((c) => c.id),
    [bag],
  );
  const total = totalShots(orderedSelected.length, shots);
  const canBegin = orderedSelected.length > 0 && shots > 0;

  const toggle = (id: string) => {
    setBag((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const begin = () => {
    if (!canBegin) return;
    const config = { bag: orderedSelected, shotsPerClub: shots, level };
    savePrefs(config);
    start(config);
    router.push("/session/play");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
      <div className="shell" style={{ flex: 1, paddingTop: "0.5rem", paddingBottom: "7rem" }}>
        <header style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.25rem 0 1rem" }}>
          <Link href="/" className="btn btn-ghost" style={{ padding: "0.4rem 0.7rem", textDecoration: "none" }}>
            ‹
          </Link>
          <h1 style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0 }}>New session</h1>
        </header>

        {/* Bag */}
        <section style={{ marginBottom: "1.5rem" }}>
          <Label text="Bag" hint={`${orderedSelected.length} club${orderedSelected.length === 1 ? "" : "s"}`} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {CLUBS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="chip"
                data-on={bag.has(c.id)}
                onClick={() => toggle(c.id)}
                style={{ padding: "0.55rem 0.85rem", minHeight: 44 }}
                aria-pressed={bag.has(c.id)}
                title={c.label}
              >
                {c.id}
              </button>
            ))}
          </div>
        </section>

        {/* Shots per club */}
        <section style={{ marginBottom: "1.5rem" }}>
          <Label text="Shots per club" hint="one draw pass each" />
          <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0.75rem" }}>
            <StepperBtn label="−" onClick={() => setShots((s) => Math.max(1, s - 1))} disabled={shots <= 1} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{shots}</div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-dim)" }}>per club</div>
            </div>
            <StepperBtn label="+" onClick={() => setShots((s) => Math.min(50, s + 1))} disabled={shots >= 50} />
          </div>
        </section>

        {/* Level */}
        <section>
          <Label text="Level" hint="difficulty (bucket resolution)" />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {LEVELS.map((lv) => {
              const meta = LEVEL_META[lv];
              const on = level === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className="card"
                  style={{
                    textAlign: "left",
                    padding: "0.85rem",
                    border: on ? "2px solid var(--accent)" : "1px solid var(--border)",
                    background: on ? "color-mix(in srgb, var(--accent) 8%, var(--surface))" : "var(--surface)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                  aria-pressed={on}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontWeight: 700 }}>
                      Level {lv} · {meta.name}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>{meta.count} buckets</span>
                  </div>
                  <ZoneBar level={lv} height={34} showLabels />
                  <span style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>{meta.blurb}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* sticky footer */}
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
        <div className="shell" style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ flex: "0 0 auto" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{total}</div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-dim)" }}>total shots</div>
          </div>
          <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={begin} disabled={!canBegin}>
            Begin →
          </button>
        </div>
      </footer>
    </div>
  );
}

function Label({ text, hint }: { text: string; hint?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.6rem" }}>
      <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: 0 }}>{text}</h2>
      {hint ? <span style={{ color: "var(--text-dim)", fontSize: "0.78rem" }}>{hint}</span> : null}
    </div>
  );
}

function StepperBtn({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="btn btn-ghost"
      style={{ width: 60, height: 60, fontSize: "1.6rem", fontWeight: 700, borderRadius: 14 }}
      aria-label={label === "+" ? "increase" : "decrease"}
    >
      {label}
    </button>
  );
}
