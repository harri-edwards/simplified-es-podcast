import { AuthGate } from "@/components/AuthGate";

// The live session flow (setup → play → summary). Full-screen, no tab bar, so
// the hot logging screen owns the whole viewport.
export default function SessionLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div
        className="safe-top"
        style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}
      >
        {children}
      </div>
    </AuthGate>
  );
}
