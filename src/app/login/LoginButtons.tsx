"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function LoginButtons({
  googleConfigured,
  guestEnabled,
}: {
  googleConfigured: boolean;
  guestEnabled: boolean;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  const go = (provider: string) => {
    setBusy(provider);
    void signIn(provider, { callbackUrl: "/" });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {googleConfigured ? (
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => go("google")}
          disabled={busy !== null}
          style={{ width: "100%" }}
        >
          <GoogleMark />
          {busy === "google" ? "Signing in…" : "Continue with Google"}
        </button>
      ) : null}

      {guestEnabled ? (
        <button
          type="button"
          className={googleConfigured ? "btn btn-ghost btn-lg" : "btn btn-primary btn-lg"}
          onClick={() => go("guest")}
          disabled={busy !== null}
          style={{ width: "100%" }}
        >
          {busy === "guest" ? "Starting…" : "Continue as guest"}
        </button>
      ) : null}

      {!googleConfigured && guestEnabled ? (
        <p style={{ color: "var(--text-dim)", fontSize: "0.78rem", textAlign: "center", margin: "0.25rem 0 0" }}>
          Google sign-in isn&apos;t configured yet — you&apos;re using the local guest account.
          Set <code>AUTH_GOOGLE_ID</code> / <code>AUTH_GOOGLE_SECRET</code> to enable it.
        </p>
      ) : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.2-.1-2.3-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 16 3 9.1 7.6 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 45c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.9 26.7 37 24 37c-5.3 0-9.7-3.6-11.3-8.4l-6.5 5C9.1 40.4 16 45 24 45z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.1-2.2 4-3.9 5.4l6.2 5.2C39.9 41 44 33.5 44 24c0-1.2-.1-2.3-.4-3.5z"/>
    </svg>
  );
}
