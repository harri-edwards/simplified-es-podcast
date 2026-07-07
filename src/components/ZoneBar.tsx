"use client";

import { bucketsForLevel, type Bucket, type Level } from "@/lib/buckets";

const TONE_VAR: Record<Bucket["tone"], string> = {
  closed: "var(--closed)",
  square: "var(--square)",
  open: "var(--open)",
};

// Display axis. The outer buckets are unbounded; we clamp to ±AXIS° purely for
// drawing the little zone diagram.
const AXIS = 5;

function clampToPct(deg: number): number {
  const clamped = Math.max(-AXIS, Math.min(AXIS, deg));
  return ((clamped + AXIS) / (2 * AXIS)) * 100;
}

/**
 * The face split for a level as a 2-, 3-, or 5-zone bar, so difficulty is
 * visible rather than just named. Optionally highlights one bucket (the called
 * bucket on the hot screen).
 */
export function ZoneBar({
  level,
  highlightKey,
  height = 40,
  showLabels = false,
}: {
  level: Level;
  highlightKey?: string;
  height?: number;
  showLabels?: boolean;
}) {
  const buckets = bucketsForLevel(level);
  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          display: "flex",
          height,
          borderRadius: 10,
          overflow: "hidden",
          border: "1px solid var(--border)",
        }}
        role="img"
        aria-label={`Level ${level}: ${buckets.map((b) => b.label).join(", ")}`}
      >
        {buckets.map((b) => {
          const lo = b.min === -Infinity ? 0 : clampToPct(b.min);
          const hi = b.max === Infinity ? 100 : clampToPct(b.max);
          const width = hi - lo;
          const on = highlightKey ? b.key === highlightKey : true;
          return (
            <div
              key={b.key}
              style={{
                width: `${width}%`,
                background: TONE_VAR[b.tone],
                opacity: on ? 1 : 0.22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRight: hi < 100 ? "1px solid rgba(255,255,255,0.35)" : "none",
                transition: "opacity 0.15s ease",
              }}
            >
              {showLabels ? (
                <span
                  style={{
                    color: "#fff",
                    fontSize: "0.6rem",
                    fontWeight: 700,
                    letterSpacing: "0.02em",
                    textShadow: "0 1px 2px rgba(0,0,0,0.35)",
                    padding: "0 2px",
                    textAlign: "center",
                    lineHeight: 1.05,
                  }}
                >
                  {b.label}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
