// Canonical club set. `id` is stored on Shot/Session; `label` is display-only.
// Ordered from longest to shortest so bags and chips read naturally.

export interface Club {
  id: string;
  label: string;
}

export const CLUBS: Club[] = [
  { id: "Dr", label: "Driver" },
  { id: "3w", label: "3 Wood" },
  { id: "5w", label: "5 Wood" },
  { id: "3h", label: "3 Hybrid" },
  { id: "4h", label: "4 Hybrid" },
  { id: "4i", label: "4 Iron" },
  { id: "5i", label: "5 Iron" },
  { id: "6i", label: "6 Iron" },
  { id: "7i", label: "7 Iron" },
  { id: "8i", label: "8 Iron" },
  { id: "9i", label: "9 Iron" },
  { id: "PW", label: "Pitching Wedge" },
  { id: "GW", label: "Gap Wedge" },
  { id: "SW", label: "Sand Wedge" },
  { id: "LW", label: "Lob Wedge" },
];

const BY_ID = new Map(CLUBS.map((c) => [c.id, c]));

/** Sensible default bag (mid-irons + a wedge + driver). */
export const DEFAULT_BAG = ["Dr", "6i", "7i", "8i", "PW"];

export function clubLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id;
}

/** Short label for tight chips, e.g. "7i", "Dr". */
export function clubShort(id: string): string {
  return id;
}

/** Order a set of club ids by their canonical position. */
export function orderBag(ids: string[]): string[] {
  const index = new Map(CLUBS.map((c, i) => [c.id, i]));
  return [...ids].sort((a, b) => (index.get(a) ?? 99) - (index.get(b) ?? 99));
}

export function isKnownClub(id: string): boolean {
  return BY_ID.has(id);
}
