"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import BottomNav from "@/components/BottomNav";

export default function DuelClient({ id }: { id: string }) {
  const { authenticated, login, user } = usePrivy();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const w: any = user?.linkedAccounts?.find((a: any) => a.type === "wallet" && a.chainType === "solana");
  const me: string | undefined = w?.address;

  async function load() {
    try {
      const r = await fetch("/api/duels/" + id);
      const j = await r.json();
      if (j.duel) setD(j.duel); else setErr(j.error || "Not found");
    } catch { setErr("Network error"); }
  }
  useEffect(() => { load(); }, [id]);

  async function join() {
    if (!me) return setMsg("Wallet is still being created. Wait a few seconds.");
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/duels/" + id + "/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet: me }),
      });
      const j = await r.json();
      if (!r.ok) setMsg(j.error || "Failed"); else await load();
    } catch { setMsg("Network error"); }
    setBusy(false);
  }

  const link = typeof window !== "undefined" ? window.location.href : "";
  const text = d ? `I predict ${d.creator_side}: "${d.question}" Think I'm wrong? Challenge me on BeaconApp.` : "";
  const other = d?.creator_side === "YES" ? "NO" : "YES";
  const short = (a: string) => a.slice(0, 4) + "…" + a.slice(-4);
  function copy() { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  const isCreator = !!me && d?.creator_wallet === me;

  return (
    <div className="shell">
      <main className="wrap section">
        {err && <div className="empty"><div className="ico">⚠️</div><p style={{ color: "#ff8a8a" }}>{err}</p><Link className="btn btn-ghost" href="/dashboard">Home</Link></div>}
        {!d && !err && <p className="muted">Loading…</p>}
        {d && (
          <>
            <span className="tag">Duel · {d.status}</span>
            <h2 style={{ marginTop: 12 }}>{d.question}</h2>
            <div className="card">
              <p style={{ margin: 0 }}>Creator ({short(d.creator_wallet)}) picked <b style={{ color: "#DDF33F" }}>{d.creator_side}</b> with <b>{d.stake_lamports / 1e9} SOL</b></p>
              {d.opponent_wallet && <p style={{ margin: "8px 0 0" }}>Opponent ({short(d.opponent_wallet)}) took <b style={{ color: "#DDF33F" }}>{other}</b></p>}
              <p className="muted" style={{ fontSize: 14 }}>
                Joining closes: {new Date(d.join_deadline).toLocaleString()}<br />
                Result by: {new Date(d.resolution_deadline).toLocaleString()}
              </p>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                Devnet challenge record. On-chain escrow is not live yet, so no SOL is locked or paid out.
              </p>
            </div>

            <div style={{ marginTop: 16 }}>
              {d.status === "open" && !authenticated && <button className="btn btn-lime" onClick={login}>Sign in to accept</button>}
              {d.status === "open" && authenticated && isCreator && <p className="muted">This is your duel. Share the link below.</p>}
              {d.status === "open" && authenticated && !isCreator && (
                <button className="btn btn-lime" disabled={busy} onClick={join}>{busy ? "Joining…" : "Accept challenge as " + other}</button>
              )}
              {d.status === "accepted" && <p style={{ color: "#DDF33F", fontWeight: 700 }}>Challenge accepted ✓</p>}
              {msg && <p style={{ color: "#ff8a8a" }}>{msg}</p>}
            </div>

            <h3 style={{ marginTop: 24 }}>Challenge a friend</h3>
            <div className="row" style={{ marginTop: 8 }}>
              <a className="btn btn-ghost" target="_blank" href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}>WhatsApp</a>
              <a className="btn btn-ghost" target="_blank" href={"https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text)}>Telegram</a>
              <button className="btn btn-ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
          </>
        )}
      </main>
      <BottomNav active="Create" />
    </div>
  );
}
