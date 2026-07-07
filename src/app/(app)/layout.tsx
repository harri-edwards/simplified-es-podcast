import { AuthGate } from "@/components/AuthGate";
import { BottomNav } from "@/components/BottomNav";

// Tabbed app screens (Home / Progress / session detail): auth-guarded, with the
// bottom tab bar. The session flow lives in its own group and runs full-screen.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
        <main style={{ flex: 1, paddingBottom: "0.5rem" }} className="safe-top">
          {children}
        </main>
        <BottomNav />
      </div>
    </AuthGate>
  );
}
