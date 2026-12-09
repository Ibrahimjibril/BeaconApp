// @ts-nocheck
"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import Countdown from "@/components/Countdown";
import { buildTx, explorerAddr, explorerTx } from "@/lib/escrow";
import { readMarket, readPart, poolIxJoin, poolIxClaim, poolIxRefund } from "@/lib/pool";

const sol = (l: number) => (Number(l) / 1e9).toString();

export default function PoolClient({ id }: { id: string }) {
  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const me = sw?.address;
  const [p, setP] = useState<any>(null);
  const [m, setM] = useState<any>(null);
  const [pt, setPt] = useState<any>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [rmsg, setRmsg] = useState("");
  const [tx, setTx] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 10000); return () => clearInterval(t); }, []);
  const now = Math.floor(Date.now() / 1000);

  const loadChain = useCallback(async (row: any) => {
    if (!row) return;
    try {
      const mk = await readMarket(row.creator_wallet, row.escrow_id);
      setM(mk);
      if (mk && me) setPt(await readPart(mk.pda, me).catch(() => null));
    } catch { setMsg("Could not read Solana state. Refresh."); }
  }, [me]);

  useEffect(() => {
    fetch("/api/pools/" + id).then((r) => r.json()).then((j) => (j.pool ? setP(j.pool) : setErr(j.error || "Not found"))).catch(() => setErr("Network error"));
  }, [id]);
  useEffect(() => { if (p) loadChain(p); }, [p, loadChain]);

  async function run(makeIx: () => Promise<any>, label: string) {
    if (!sw) return setMsg("Wallet is still loading.");
    setBusy(true); setMsg(""); setTx("");
    try {
      const transaction = await buildTx(me, [await makeIx()]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      setTx(getBase58Decoder().decode(res.signature));
      setMsg(label + " sent. Updating…");
      for (let i = 0; i < 6; i++) { await new Promise((r) => setTimeout(r, 2000)); await loadChain(p); }
      setMsg(label + " done.");
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 220)); }
    setBusy(false);
  }

  async function checkResult() {
    setRmsg("Checking the price…");
    try {
      const r = await fetch("/api/pools/" + id + "/resolve", { method: "POST" });
      const j = await r.json();
      setRmsg(!r.ok ? (j.error || "Could not check yet.") : "Result: " + j.outcome + (j.price ? " (price $" + Number(j.price).toFixed(2) + ")" : ""));
      const rr = await fetch("/api/pools/" + id); const jj = await rr.json();
      if (jj.pool) { setP(jj.pool); await loadChain(jj.pool); }
    } catch { setRmsg("Network error. Try again."); }
  }

  const total = m ? m.yes + m.no : 0;
  const valid = !!m && total >= m.min && m.yes > 0 && m.no > 0;
  const isResolver = !!me && m?.resolver === me;
  const winners = m ? (m.outcomeYes ? m.yes : m.no) : 0;
  const payout = m && winners ? Math.floor((m.stake * total) / winners) : 0;
  const canJoin = m && m.status === 0 && now <= m.joinDeadline && !!me && !pt && !isResolver && (m.max === 0 || total < m.max);
  const canClaim = m && m.status === 1 && pt && !pt.claimed && pt.yes === m.outcomeYes;
  const refundOk = m && m.status === 0 && pt && !pt.claimed && ((now > m.joinDeadline && !valid) || now > m.resolutionDeadline);
  const endTs = p ? Math.floor(new Date(p.end_at).getTime() / 1000) : 0;

  useEffect(() => {
    if (p && m && m.status === 0 && valid && now >= endTs + 15 && now <= m.resolutionDeadline) checkResult();
  }, [p?.id, m?.status, now >= endTs + 15]);

  const label = !m ? "…" : m.status === 1 ? "Resolved" : now <= m.joinDeadline ? "Open" : valid ? "Waiting for result" : "Refunds open";
  const link = typeof window !== "undefined" ? window.location.origin + "/s/p/" + id : "";
  const text = p ? `Group prediction: "${p.question}" Join and pick your side on BeaconApp.` : "";
  function copy() { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  return (
    <div className="shell">
      <main className="wrap section">
        {err && <div className="empty"><p style={{ color: "#ff8a8a" }}>{err}</p><Link className="btn btn-ghost" href="/dashboard">Home</Link></div>}
        {!p && !err && <Loader />}
        {p && (
          <>
            <span className="tag">Group · {label}</span>
            <h2 style={{ marginTop: 12 }}>{p.question}</h2>
            {m ? (
              <>
                <div className="tiles">
                  <div className="tile"><b>{total}{m.max ? " / " + m.max : ""}</b><span>Players{m.max ? "" : " (no limit)"}</span></div>
                  <div className="tile"><b>{sol(m.stake * total)}</b><span>Pool (SOL)</span></div>
                  <div className="tile"><b style={{ color: "#2ee59d" }}>{m.yes}</b><span>On YES</span></div>
                  <div className="tile"><b style={{ color: "#ff5c6c" }}>{m.no}</b><span>On NO</span></div>
                </div>
                <div className="card" style={{ marginTop: 12 }}>
                  <p style={{ margin: 0 }}>Each player stakes <b>{sol(m.stake)} SOL</b>. Minimum <b>{m.min}</b> players{total < m.min ? " (" + (m.min - total) + " more needed)" : ""}.</p>
                  <p className="muted" style={{ fontSize: 14 }}>
                    Joining closes: {new Date(m.joinDeadline * 1000).toLocaleString()}<br />
                    Price checked at: {new Date(p.end_at).toLocaleString()} (Pyth)
                  </p>
                  <p className="muted" style={{ fontSize: 13, margin: 0 }}>Verified on Solana Devnet. <a href={explorerAddr(m.pda)} target="_blank" style={{ color: "#DDF33F" }}>View pool account</a></p>
                  {m.status === 1 && <p style={{ margin: "10px 0 0", fontWeight: 700 }}>Result: {m.outcomeYes ? "YES" : "NO"} won. Each winner can claim {sol(payout)} SOL.{p.resolved_price ? " Price at the end time: $" + Number(p.resolved_price).toFixed(2) + " (Pyth)." : ""}</p>}
                  {m.status === 0 && now > m.joinDeadline && !valid && <p style={{ margin: "10px 0 0", color: "#ff8a8a" }}>Not enough players on both sides. Everyone can claim a full refund.</p>}
                  {pt && <p style={{ margin: "10px 0 0", color: "#DDF33F" }}>You joined on {pt.yes ? "YES" : "NO"}{pt.claimed ? " (claimed)" : ""}.</p>}
                </div>
              </>
            ) : <Loader />}

            <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
              {m && !authenticated && <button className="btn btn-lime" onClick={login}>Sign in to take part</button>}
              {canJoin && (
                <div className="row" style={{ marginTop: 0 }}>
                  <button className="btn btn-lime" disabled={busy} onClick={() => run(() => poolIxJoin(me, m.creator, m.id, true), "Join")}>Join YES · {sol(m.stake)} SOL</button>
                  <button className="btn btn-lime" disabled={busy} onClick={() => run(() => poolIxJoin(me, m.creator, m.id, false), "Join")}>Join NO · {sol(m.stake)} SOL</button>
                </div>
              )}
              {m && m.status === 0 && !canJoin && now <= m.joinDeadline && pt === null && !!me && m.max !== 0 && total >= m.max && <p className="muted" style={{ margin: 0 }}>This pool is full.</p>}
              {canClaim && <button className="btn btn-lime" disabled={busy} onClick={() => run(() => poolIxClaim(me, m.creator, m.id), "Claim")}>Claim {sol(payout)} SOL</button>}
              {refundOk && <button className="btn btn-lime" disabled={busy} onClick={() => run(() => poolIxRefund(me, m.creator, m.id), "Refund")}>Claim refund</button>}
              {m && m.status === 0 && valid && now > m.joinDeadline && (now < endTs + 15 ? <div className="card"><b>Result in <Countdown to={endTs + 15} /></b><div className="muted" style={{ fontSize: 13 }}>The winner can claim right after the result is recorded, usually within a minute of this time.</div></div> : <button className="btn btn-ghost" onClick={checkResult}>Check result now</button>)}
              {rmsg && <p style={{ margin: 0, color: "#DDF33F", wordBreak: "break-word" }}>{rmsg}</p>}
              {msg && <p style={{ margin: 0, color: "#DDF33F", wordBreak: "break-word" }}>{msg}</p>}
              {tx && <a href={explorerTx(tx)} target="_blank" style={{ color: "#DDF33F" }}>View transaction on explorer</a>}
            </div>

            <h3 style={{ marginTop: 24 }}>Invite players</h3>
            <div className="row" style={{ marginTop: 8 }}>
              <a className="btn btn-ghost" target="_blank" href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}>WhatsApp</a>
              <a className="btn btn-ghost" target="_blank" href={"https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text)}>Telegram</a>
              <a className="btn btn-ghost" target="_blank" href={"https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(link)}>X</a>
              <button className="btn btn-ghost" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
            </div>
          </>
        )}
      </main>
      <BottomNav active="Explore" />
    </div>
  );
}
