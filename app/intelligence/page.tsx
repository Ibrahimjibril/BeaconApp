"use client";
import { usePrivy } from "@privy-io/react-auth";
import BottomNav from "@/components/BottomNav";
import Research from "./Research";

export default function Page() {
  const { ready, authenticated, login } = usePrivy();

  if (!ready) return <p className="muted" style={{ padding: 20 }}>Loading…</p>;

  if (!authenticated) {
    return (
      <div className="shell">
        <main className="wrap section">
          <span className="tag">Powered by Nansen API</span>
          <h2 style={{ marginTop: 12 }}>Beacon Intelligence</h2>
          <div className="empty">
            <div className="ico">📊</div>
            <p className="muted">Sign in to see Smart Money research.</p>
            <button className="btn btn-lime" onClick={login}>Sign in</button>
          </div>
        </main>
        <BottomNav active="Research" />
      </div>
    );
  }
  return <Research />;
}
