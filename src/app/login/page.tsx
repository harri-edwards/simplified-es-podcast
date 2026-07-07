import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { googleConfigured, guestEnabled } from "@/lib/auth-config";
import { LoginButtons } from "./LoginButtons";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) redirect("/");

  return (
    <div
      className="safe-top safe-bottom"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div className="shell" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", gap: "1rem", paddingTop: "3rem" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={84} height={84} style={{ borderRadius: 22 }} />
        <div>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, margin: 0 }}>Face Angle Control</h1>
          <p style={{ color: "var(--text-dim)", marginTop: 6, maxWidth: "18rem" }}>
            Practise delivering the clubface to a called angle — tracked per club and per level.
          </p>
        </div>
      </div>

      <div className="shell" style={{ paddingBottom: "2.5rem" }}>
        <LoginButtons googleConfigured={googleConfigured} guestEnabled={guestEnabled} />
      </div>
    </div>
  );
}
