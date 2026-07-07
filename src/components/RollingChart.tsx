"use client";

// Compact, phone-width chart: a rolling hit-rate line with faint per-session
// dots underneath. One club at a time (see Progress screen). Pure SVG, no chart
// library, so it stays light and legible at narrow widths.

export interface ChartDot {
  x: number; // timeline index (0..maxX)
  y: number; // 0..1
  label?: string;
}

const W = 320;
const H = 180;
const PAD_L = 30;
const PAD_R = 10;
const PAD_T = 12;
const PAD_B = 22;

export function RollingChart({
  rolling,
  dots,
  maxX,
}: {
  rolling: { x: number; y: number }[];
  dots: ChartDot[];
  maxX: number;
}) {
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const xMax = Math.max(1, maxX);

  const sx = (x: number) => PAD_L + (x / xMax) * plotW;
  const sy = (y: number) => PAD_T + (1 - y) * plotH;

  const linePath = rolling
    .map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(" ");

  const areaPath =
    rolling.length > 1
      ? `${linePath} L ${sx(rolling[rolling.length - 1].x).toFixed(1)} ${sy(0).toFixed(1)} L ${sx(
          rolling[0].x,
        ).toFixed(1)} ${sy(0).toFixed(1)} Z`
      : "";

  const gridY = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label="Rolling hit-rate over recent shots"
      style={{ display: "block" }}
    >
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* gridlines + y labels */}
      {gridY.map((g) => (
        <g key={g}>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={sy(g)}
            y2={sy(g)}
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray={g === 0 ? "0" : "3 4"}
          />
          <text
            x={PAD_L - 6}
            y={sy(g) + 3}
            textAnchor="end"
            fontSize="9"
            fill="var(--text-dim)"
          >
            {Math.round(g * 100)}
          </text>
        </g>
      ))}

      {/* session dots underneath */}
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={sx(d.x)}
          cy={sy(d.y)}
          r="3.2"
          fill="var(--text-dim)"
          fillOpacity="0.45"
        >
          {d.label ? <title>{d.label}</title> : null}
        </circle>
      ))}

      {/* rolling line + fill */}
      {areaPath ? <path d={areaPath} fill="url(#fill)" /> : null}
      {rolling.length > 1 ? (
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ) : null}
      {rolling.length === 1 ? (
        <circle cx={sx(rolling[0].x)} cy={sy(rolling[0].y)} r="4" fill="var(--accent)" />
      ) : null}
    </svg>
  );
}
