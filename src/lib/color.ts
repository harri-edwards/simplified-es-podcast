// Map a hit-rate (0..1) to a traffic-light-ish colour for at-a-glance reading.
// Uses CSS variables so it tracks the light/dark theme.
export function rateColor(rate: number): string {
  if (rate >= 0.8) return "var(--hit)";
  if (rate >= 0.55) return "var(--open)"; // teal — solid
  if (rate >= 0.35) return "var(--closed)"; // amber — work to do
  return "var(--danger)";
}
