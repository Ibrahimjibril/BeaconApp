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
import { remember } from "@/lib/mine";
import { readDuel, buildTx, ixJoin, ixCancel, ixResolve, ixClaimWinnings, ixClaimRefund, explorerAddr, explorerTx } from "@/lib/escrow";

const STATUS = ["Open", "Active", "Resolved", "Cancelled"];
const sol = (l: number) => (Number(l) / 1e9).toString();
const short = (a: string) => (a ? a.slice(0, 4) + "…" + a.slice(-4) : "");

export default function DuelClient({ id }: { id: string }) {
  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const me = sw?.address;
  const [d, setD] = useState<any>(null);
  const [c, setC] = useState<any>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [tx, setTx] = useState("");
  const [copied, setCopied] = useState(false);
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 10000); return () => clearInterval(t); }, []);
  const now = Math.floor(Date.now() / 1000);

  const loadChain = useCallback(async (row: any) => {
    if (!row?.escrow_id) return;
    try { setC(await readDuel(row.creator_wallet, row.escrow_id)); } catch { setMsg("Could not read Solana state. Refresh."); }
  }, []);

  useEffect(() => {
    fetch("/api/duels/" + id).then((r) => r.json()).then((j) => {
      if (j.duel) { setD(j.duel); loadChain(j.duel); fetch("/api/duels/" + id + "/sync", { method: "POST" }).catch(() => {}); } else setErr(j.error || "Not found");
    }).catch(() => setErr("Network error"));
  }, [id, loadChain]);

  const [rmsg, setRmsg] = useState("");
  async function checkResult() {
    setRmsg("Checking the price…");
    try {
      const r = await fetch("/api/duels/" + id + "/resolve", { method: "POST" });
      const j = await r.json();
      if (!r.ok) setRmsg(j.error || "Could not check yet."); else setRmsg("Result: " + j.outcome + (j.price ? " (price $" + Number(j.price).toFixed(2) + ")" : ""));
      const rr = await fetch("/api/duels/" + id); const jj = await rr.json();
      if (jj.duel) { setD(jj.duel); await loadChain(jj.duel); }
    } catch { setRmsg("Network error. Try again."); }
  }
  useEffect(() => {
    const t = Math.floor(Date.now() / 1000);
    if (d?.asset && c && c.status === 1 && t >= Math.floor(new Date(d.end_at).getTime() / 1000) + 15 && t <= c.resolutionDeadline) checkResult();
  }, [d?.id, c?.status, now >= Math.floor(new Date(d?.end_at || 0).getTime() / 1000) + 15]);

  async function run(makeIx: () => Promise<any>, label: string) {
    if (!sw) return setMsg("Wallet is still loading.");
    setBusy(true); setMsg(""); setTx("");
    try {
      const transaction = await buildTx(me, [await makeIx()]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      setTx(getBase58Decoder().decode(res.signature));
      setMsg(label + " sent. Updating…");
      for (let i = 0; i < 6; i++) { await new Promise((r) => setTimeout(r, 2000)); await loadChain(d); }
      fetch("/api/duels/" + id + "/sync", { method: "POST" }).catch(() => {}); setMsg(label + " done.");
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 220)); }
    setBusy(false);
  }

  const isCreator = !!me && c?.creator === me;
  const isOpp = !!me && !!c?.hasOpponent && c?.opponent === me;
  const isResolver = !!me && c?.resolver === me;
  const creatorWins = c ? c.creatorYes === c.outcomeYes : false;
  const iWin = c?.status === 2 && ((creatorWins && isCreator) || (!creatorWins && isOpp));
  const canJoin = c && c.status === 0 && now <= c.joinDeadline && !!me && !isCreator && !isResolver;
  const canCancel = c && c.status === 0 && isCreator;
  const canResolve = c && c.status === 1 && isResolver && now <= c.resolutionDeadline;
  const canClaim = iWin && !c.paid;
  const refundOk = c && !!me && (
    (c.status === 0 && isCreator && now > c.joinDeadline && !c.creatorClaimed) ||
    (c.status === 3 && isCreator && !c.creatorClaimed) ||
    (c.status === 1 && now > c.resolutionDeadline && ((isCreator && !c.creatorClaimed) || (isOpp && !c.opponentClaimed)))
  );

  useEffect(() => { if (c && me && (c.creator === me || c.opponent === me)) remember(id); }, [c, me, id]);

  const link = typeof window !== "undefined" ? window.location.origin + "/s/d/" + id : "";
  const text = d ? `I predict ${d.creator_side}: "${d.question}" Think I'm wrong? Challenge me on BeaconApp.` : "";
  const other = d?.creator_side === "YES" ? "NO" : "YES";
  function copy() { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  return (
    <div className="shell">
      <main className="wrap section">
        {err && <div className="empty"><p style={{ color: "#ff8a8a" }}>{err}</p><Link className="btn btn-ghost" href="/dashboard">Home</Link></div>}
        {!d && !err && <Loader />}
        {d && (
          <>
            <span className="tag">Duel · {c ? STATUS[c.status] : d.status}</span>
            <h2 style={{ marginTop: 12 }}>{d.question}</h2>
            <div className="card">
              <p style={{ margin: 0 }}>Creator ({short(d.creator_wallet)}) picked <b style={{ color: "#DDF33F" }}>{d.creator_side}</b> and locked <b>{sol(d.stake_lamports)} SOL</b></p>
              {c?.hasOpponent && <p style={{ margin: "8px 0 0" }}>Opponent ({short(c.opponent)}) took <b style={{ color: "#DDF33F" }}>{other}</b> and locked <b>{sol(c.stake)} SOL</b></p>}
              {c && <p style={{ margin: "8px 0 0" }}>Pot: <b>{sol(c.stake * (c.hasOpponent ? 2 : 1))} SOL</b></p>}
              <p className="muted" style={{ fontSize: 14 }}>
                Joining closes: {new Date(d.join_deadline).toLocaleString()}<br />
                {d.asset ? "Refunds open if no result by: " : "Result due by: "}{new Date(d.resolution_deadline).toLocaleString()}<br />
                {d.asset ? <>Price checked at: {new Date(d.end_at).toLocaleString()} (Pyth)</> : <>Resolver: {short(d.resolver_wallet)}</>}
              </p>
              {c ? (
                <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                  Verified on Solana Devnet. <a href={explorerAddr(c.pda)} target="_blank" style={{ color: "#DDF33F" }}>View escrow account</a>
                </p>
              ) : (
                <p className="muted" style={{ fontSize: 13, margin: 0 }}>Older record created before escrow. No funds are locked.</p>
              )}
              {c?.status === 2 && <p style={{ margin: "10px 0 0", fontWeight: 700 }}>Result: {c.outcomeYes ? "YES" : "NO"} won. {creatorWins ? "Creator" : "Opponent"} can claim the pot.{d.resolved_price ? " Price at the end time: $" + Number(d.resolved_price).toFixed(2) + " (Pyth)." : ""}</p>}
            </div>

            <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
              {c && !authenticated && <button className="btn btn-lime" onClick={login}>Sign in to take part</button>}
              {canJoin && <button className="btn btn-lime" disabled={busy} onClick={() => run(() => ixJoin(me, c.creator, c.id), "Join")}>Lock {sol(c.stake)} SOL and join as {other}</button>}
              {canResolve && (
                <div className="row" style={{ marginTop: 0 }}>
                  <button className="btn btn-lime" disabled={busy} onClick={() => run(() => ixResolve(me, c.creator, c.id, true), "Resolve")}>Result: YES</button>
                  <button className="btn btn-lime" disabled={busy} onClick={() => run(() => ixResolve(me, c.creator, c.id, false), "Resolve")}>Result: NO</button>
                </div>
              )}
              {canClaim && <button className="btn btn-lime" disabled={busy} onClick={() => run(() => ixClaimWinnings(me, c.creator, c.id), "Claim")}>Claim winnings</button>}
              {refundOk && <button className="btn btn-lime" disabled={busy} onClick={() => run(() => ixClaimRefund(me, c.creator, c.id), "Refund")}>Claim refund</button>}
              {canCancel && <button className="btn btn-ghost" disabled={busy} onClick={() => run(() => ixCancel(c.creator, c.id), "Cancel")}>Cancel duel</button>}
              {d.asset && c && c.status === 1 && (now < Math.floor(new Date(d.end_at).getTime() / 1000) + 15 ? <div className="card"><b>Result in <Countdown to={Math.floor(new Date(d.end_at).getTime() / 1000) + 15} /></b><div className="muted" style={{ fontSize: 13 }}>The winner can claim right after the result is recorded, usually within a minute of this time.</div></div> : <button className="btn btn-ghost" onClick={checkResult}>Check result now</button>)}
              {rmsg && <p style={{ margin: 0, color: "#DDF33F", wordBreak: "break-word" }}>{rmsg}</p>}
              {msg && <p style={{ margin: 0, color: "#DDF33F", wordBreak: "break-word" }}>{msg}</p>}
              {tx && <a href={explorerTx(tx)} target="_blank" style={{ color: "#DDF33F" }}>View transaction on explorer</a>}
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
