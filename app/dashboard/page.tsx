"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { Logo } from "@/components/Logo";

export default function Dashboard() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const [bal, setBal] = useState<number | null>(null);
  const [err, setErr] = useState("");

  const wallet: any = user?.linkedAccounts?.find(
    (a: any) => a.type === "wallet" && a.chainType === "solana"
  );
  const address: string | undefined = wallet?.address;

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

  return (
    <main className="wrap">
      <nav className="nav">
        <Link href="/"><Logo size={32} /></Link>
        {authenticated && <button className="btn btn-ghost" onClick={logout}>Logout</button>}
      </nav>

      {!ready && <p className="muted">Loading…</p>}

      {ready && !authenticated && (
        <section className="hero">
          <h1>Sign in to <span>BeaconApp</span></h1>
          <p>Use your email. We create a Solana wallet for you. No Phantom needed.</p>
          <div className="row"><button className="btn btn-lime" onClick={login}>Sign in</button></div>
        </section>
      )}

      {ready && authenticated && (
        <section className="section">
          <h2>Welcome 👋</h2>
          <div className="grid">
            <div className="card">
              <span className="tag">Solana Devnet</span>
              <h3 style={{ marginTop: 12 }}>Your wallet</h3>
              <p className="muted" style={{ wordBreak: "break-all", fontSize: 14 }}>
                {address ?? "Creating wallet… refresh in a few seconds."}
              </p>
            </div>
            <div className="card">
              <h3>Balance</h3>
              <p style={{ fontSize: 32, fontWeight: 800, margin: "4px 0" }}>
                {bal === null ? "…" : bal.toFixed(4)} <span className="muted" style={{ fontSize: 16 }}>SOL</span>
              </p>
              {err && <p style={{ color: "#ff8a8a" }}>{err}</p>}
              <div className="row" style={{ marginTop: 8 }}>
                {address && <button className="btn btn-ghost" onClick={() => loadBalance(address)}>Refresh</button>}
                <a className="btn btn-lime" href="https://faucet.solana.com" target="_blank">Get Devnet SOL</a>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
