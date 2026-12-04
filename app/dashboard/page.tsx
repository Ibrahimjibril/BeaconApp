"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { Logo } from "@/components/Logo";
import BottomNav from "@/components/BottomNav";

export default function Dashboard() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const [bal, setBal] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  const wallet: any = user?.linkedAccounts?.find(
    (a: any) => a.type === "wallet" && a.chainType === "solana"
  );
  const address: string | undefined = wallet?.address;
  const email: any = user?.linkedAccounts?.find((a: any) => a.type === "email");
  const name = email?.address ? email.address.split("@")[0] : "Predictor";

  async function loadBalance(addr: string) {
    try {
      setErr("");
      const r = await fetch("https://api.devnet.solana.com", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [addr] }),
      });
      const j = await r.json();
      setBal(j.result.value / 1_000_000_000);
    } catch {
      setErr("Could not load balance. Try again.");
    }
  }

  useEffect(() => { if (address) loadBalance(address); }, [address]);

  function copy() {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (ready && !authenticated) {
    return (
      <main className="wrap">
        <nav className="nav"><Link href="/"><Logo size={32} /></Link></nav>
        <section className="hero">
          <h1>Sign in to <span>BeaconApp</span></h1>
          <p>Use your email. We create a Solana wallet for you. No Phantom needed.</p>
          <div className="row"><button className="btn btn-lime" onClick={login}>Sign in</button></div>
        </section>
      </main>
    );
  }

  return (
    <div className="shell">
      <main className="wrap">
        <div className="topbar">
          <Link href="/"><Logo size={30} /></Link>
          {authenticated && <button className="mini" onClick={logout}>Logout</button>}
        </div>

        {!ready ? <p className="muted">Loading…</p> : (
          <>
            <div className="hello">
              <span className="tag">Solana Devnet</span>
              <h1>Welcome, {name} 👋</h1>
              <p className="muted" style={{ margin: 0 }}>Research. Predict. Prove it.</p>
            </div>

            <div className="hero-card">
              <h2>Start a prediction</h2>
              <p>Challenge a friend with a clear YES/NO question.</p>
              <Link href="/create" className="btn btn-lime">Create prediction</Link>
            </div>

            <div className="stats">
              <div className="stat"><b>{bal === null ? "…" : bal.toFixed(3)}</b><span>SOL balance</span></div>
              <div className="stat"><b>0</b><span>Active predictions</span></div>
              <div className="stat"><b>0</b><span>Joined</span></div>
              <div className="stat"><b>—</b><span>Accuracy</span></div>
            </div>
            {err && <p style={{ color: "#ff8a8a" }}>{err}</p>}

            <div className="card" style={{ marginBottom: 16 }}>
              <h3>Your wallet</h3>
              <div className="addr">
                <code>{address ? address.slice(0, 6) + "…" + address.slice(-6) : "Creating wallet…"}</code>
                <button className="mini" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                {address && <button className="mini" onClick={() => loadBalance(address)}>Refresh</button>}
                <a className="mini" href="https://faucet.solana.com" target="_blank">Get Devnet SOL</a>
              </div>
            </div>

            <h2 style={{ fontSize: 22 }}>Recent activity</h2>
            <div className="empty">
              <div className="ico">💡</div>
              <h3 style={{ margin: "8px 0 4px" }}>No predictions yet</h3>
              <p className="muted" style={{ margin: "0 0 14px" }}>Create your first duel or research a token first.</p>
              <div className="row" style={{ justifyContent: "center", marginTop: 0 }}>
                <Link href="/create" className="btn btn-lime">Create</Link>
                <Link href="/intelligence" className="btn btn-ghost">Research</Link>
              </div>
            </div>
          </>
        )}
      </main>
      <BottomNav active="Home" />
    </div>
  );
}
