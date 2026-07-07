"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Horizontal dial/odometer centred on 0°: negative (closed) left, positive
// (open) right, 0.1° steps, with a big signed readout. Drag the ruler like a
// physical dial (track follows the finger), or nudge with the ± steppers.
// Falls back to a numeric keypad via the readout — never a full keyboard.

const MIN = -20;
const MAX = 20;
const PX_PER_DEG = 62; // drag sensitivity: 0.1° ≈ 6px
const STEP = 0.1;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number): number {
  return Math.max(MIN, Math.min(MAX, n));
}

export function formatSigned(v: number): string {
  const r = round1(v);
  if (r === 0) return "0.0";
  const sign = r > 0 ? "+" : "−"; // U+2212 minus for readability
  return `${sign}${Math.abs(r).toFixed(1)}`;
}

export function DegreeDial({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startVal: number } | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const set = useCallback((v: number) => onChange(clamp(round1(v))), [onChange]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      drag.current = { startX: e.clientX, startVal: value };
    },
    [value],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag.current) return;
      const dx = e.clientX - drag.current.startX;
      // Track follows the finger: dragging right shows smaller (more closed)
      // numbers at the needle, so value decreases.
      set(drag.current.startVal - dx / PX_PER_DEG);
    },
    [set],
  );

  const endDrag = useCallback((e: React.PointerEvent) => {
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    drag.current = null;
  }, []);

  const promptKeypad = useCallback(() => {
    const raw = window.prompt("Enter face angle in degrees (e.g. -1.5, 2.3)", String(value));
    if (raw === null) return;
    const n = Number(raw.replace("−", "-").trim());
    if (Number.isFinite(n)) set(n);
  }, [set, value]);

  // Ticks every 0.1°, labelled every 1°.
  const ticks: { deg: number; major: boolean; medium: boolean }[] = [];
  for (let d = MIN; d <= MAX + 1e-9; d = round1(d + STEP)) {
    const isMajor = Math.abs(d - Math.round(d)) < 1e-9;
    const isMedium = !isMajor && Math.abs((d * 2) - Math.round(d * 2)) < 1e-9;
    ticks.push({ deg: round1(d), major: isMajor, medium: isMedium });
  }

  const center = width / 2;
  const translateX = center - (value - MIN) * PX_PER_DEG;
  const tone =
    round1(value) < 0 ? "var(--closed)" : round1(value) > 0 ? "var(--open)" : "var(--text)";

  return (
    <div style={{ userSelect: "none", touchAction: "pan-y" }}>
      {/* big signed readout — tap to type instead */}
      <button
        type="button"
        onClick={promptKeypad}
        aria-label="Face angle. Tap to type a value."
        style={{
          display: "block",
          width: "100%",
          background: "transparent",
          border: "none",
          textAlign: "center",
          color: tone,
          fontVariantNumeric: "tabular-nums",
          fontWeight: 800,
          fontSize: "3.4rem",
          lineHeight: 1,
          letterSpacing: "-0.02em",
          padding: "0.2rem 0 0.1rem",
        }}
      >
        {formatSigned(value)}
        <span style={{ fontSize: "1.1rem", fontWeight: 700, marginLeft: 4, color: "var(--text-dim)" }}>
          °
        </span>
      </button>
      <div style={{ textAlign: "center", color: "var(--text-dim)", fontSize: "0.72rem", marginBottom: 6 }}>
        <span style={{ color: "var(--closed)", fontWeight: 700 }}>◄ closed</span>
        {"   ·   "}
        <span style={{ color: "var(--open)", fontWeight: 700 }}>open ►</span>
      </div>

      {/* the ruler */}
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          position: "relative",
          height: 92,
          overflow: "hidden",
          borderRadius: 14,
          background: "var(--surface-2)",
          border: "1px solid var(--border)",
          cursor: "ew-resize",
          touchAction: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            transform: `translateX(${translateX}px)`,
            willChange: "transform",
          }}
        >
          {ticks.map((t) => {
            const x = (t.deg - MIN) * PX_PER_DEG;
            const h = t.major ? 34 : t.medium ? 22 : 13;
            return (
              <div key={t.deg} style={{ position: "absolute", left: x, top: 14 }}>
                <div
                  style={{
                    width: t.major ? 2 : 1,
                    height: h,
                    background: t.major ? "var(--text-dim)" : "var(--border)",
                    transform: "translateX(-50%)",
                  }}
                />
                {t.major ? (
                  <div
                    style={{
                      position: "absolute",
                      top: 40,
                      transform: "translateX(-50%)",
                      color: "var(--text-dim)",
                      fontSize: "0.7rem",
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.deg > 0 ? `+${t.deg}` : t.deg}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        {/* fixed centre needle */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: "50%",
            top: 6,
            bottom: 6,
            width: 3,
            transform: "translateX(-50%)",
            background: tone,
            borderRadius: 3,
            boxShadow: "0 0 0 3px color-mix(in srgb, var(--bg) 60%, transparent)",
          }}
        />
      </div>

      {/* fine steppers — large tap targets */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 10 }}>
        <StepBtn label="−1" onClick={() => set(value - 1)} />
        <StepBtn label="−0.1" onClick={() => set(value - STEP)} />
        <StepBtn label="+0.1" onClick={() => set(value + STEP)} />
        <StepBtn label="+1" onClick={() => set(value + 1)} />
      </div>
    </div>
  );
}

function StepBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn btn-ghost"
      style={{ minHeight: 52, fontSize: "1.05rem", fontWeight: 700 }}
    >
      {label}
    </button>
  );
}
