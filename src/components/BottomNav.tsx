"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/progress", label: "Progress", icon: ChartIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="safe-bottom"
      style={{
        position: "sticky",
        bottom: 0,
        zIndex: 20,
        background: "color-mix(in srgb, var(--surface) 92%, transparent)",
        backdropFilter: "blur(10px)",
        borderTop: "1px solid var(--border)",
      }}
      aria-label="Primary"
    >
      <div
        className="shell"
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", paddingTop: "0.4rem" }}
      >
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                padding: "0.35rem 0",
                textDecoration: "none",
                color: active ? "var(--accent)" : "var(--text-dim)",
                fontWeight: active ? 700 : 500,
                fontSize: "0.72rem",
              }}
              aria-current={active ? "page" : undefined}
            >
              <Icon />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function HomeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-4v-6h-8v6H4a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 20V4M4 20h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M7 15l3.5-4 3 2.5L20 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
