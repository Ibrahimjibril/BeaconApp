// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";
import BottomNav from "@/components/BottomNav";
import NetworkSwitch from "@/components/NetworkSwitch";
import { explorerAddr } from "@/lib/escrow";
import { duelsUrl } from "@/lib/mine";

export default function Profile() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const address = sw?.address;
  const acct: any = user?.linkedAccounts?.find((a: any) => a.type === "email" || a.type === "google_oauth");
  const email = acct?.address || acct?.email || "";
  const name = email ? email.split("@")[0] : "Predictor";
  const [duels, setDuels] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (address) fetch(duelsUrl(address)).then((r) => r.json()).then((j) => setDuels(j.duels || [])).catch(() => {});
  }, [address]);

  const resolved = duels.filter((d) => d.status === "resolved");
  const won = resolved.filter((d) => { const cw = d.creator_side === d.outcome; return d.creator_wallet === address ? cw : !cw; }).length;
  const lost = resolved.length - won;
  const rate = resolved.length ? Math.round((won / resolved.length) * 100) + "%" : "—";
  function copy() { if (!address) return; navigator.clipboard.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  if (ready && !authenticated) {
    return (
      <div className="shell"><main className="wrap section">
        <h2>Profile</h2>
        <div className="empty"><p className="muted">Sign in to see your profile.</p><button className="btn btn-lime" onClick={login}>Sign in</button></div>
      </main><BottomNav active="Profile" /></div>
    );
  }

  return (
    <div className="shell">
      <main className="wrap section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Profile</h2><NetworkSwitch />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "20px 0" }}>
          <div className="avatar">{name.charAt(0).toUpperCase()}</div>
          <div><b style={{ fontSize: 20 }}>{name}</b><div className="muted" style={{ fontSize: 14 }}>{email}</div></div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div className="muted" style={{ fontSize: 13 }}>Wallet (Solana Devnet)</div>
          <code style={{ wordBreak: "break-all", fontSize: 13 }}>{address || "Creating wallet…"}</code>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="mini" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
            {address && <a className="mini" href={explorerAddr(address)} target="_blank">Explorer</a>}
          </div>
        </div>

        <h3 style={{ margin: "8px 0" }}>Your record</h3>
        <div className="stats">
          <div className="stat"><b>{resolved.length}</b><span>Settled</span></div>
          <div className="stat"><b>{won}</b><span>Won</span></div>
          <div className="stat"><b>{lost}</b><span>Lost</span></div>
          <div className="stat"><b>{rate}</b><span>Win rate</span></div>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>Calculated from duels settled on Solana Devnet.</p>

        <button className="btn btn-ghost" style={{ width: "100%", marginTop: 20, color: "#ff8a8a" }} onClick={logout}>Log out</button>
      </main>
      <BottomNav active="Profile" />
    </div>
  );
}
