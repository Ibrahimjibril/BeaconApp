// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import { readDuel, explorerTx } from "@/lib/escrow";

const sol = (l: number) => (l / 1e9).toFixed(3);
const ago = (t: number) => { const s = Math.floor(Date.now() / 1000) - t; return s < 60 ? s + "s ago" : s < 3600 ? Math.floor(s / 60) + "m ago" : s < 86400 ? Math.floor(s / 3600) + "h ago" : Math.floor(s / 86400) + "d ago"; };

export default function WalletExtras({ address, duels }) {
  const [tx, setTx] = useState<any[] | null>(null);
  const [sum, setSum] = useState<any>(null);

  useEffect(() => {
    if (!address) return;
    fetch("/api/history?wallet=" + address).then((r) => r.json()).then((j) => setTx(j.items || [])).catch(() => setTx([]));
  }, [address]);

  useEffect(() => {
    if (!address) return;
    let off = false;
    (async () => {
      const now = Math.floor(Date.now() / 1000);
      let locked = 0, win = 0, refund = 0;
      for (const d of duels.filter((x) => x.escrow_id).slice(0, 12)) {
        const c = await readDuel(d.creator_wallet, d.escrow_id).catch(() => null);
        if (!c) continue;
        const isC = c.creator === address, isO = c.hasOpponent && c.opponent === address;
        if (!isC && !isO) continue;
        const claimed = isC ? c.creatorClaimed : c.opponentClaimed;
        const creatorWins = c.creatorYes === c.outcomeYes;
        if (c.status === 2) { if (((creatorWins && isC) || (!creatorWins && isO)) && !c.paid) win += 2 * c.stake; }
        else if (c.status === 0) { if (isC && !c.creatorClaimed) { if (now > c.joinDeadline) refund += c.stake; else locked += c.stake; } }
        else if (c.status === 3) { if (isC && !c.creatorClaimed) refund += c.stake; }
        else if (c.status === 1) { if (!claimed) { if (now > c.resolutionDeadline) refund += c.stake; else locked += c.stake; } }
      }
      if (!off) setSum({ locked, win, refund });
    })();
    return () => { off = true; };
  }, [address, duels]);

  return (
    <div style={{ margin: "0 0 16px" }}>
      <div className="tiles">
        <div className="tile"><b>{sum ? sol(sum.locked) : "…"}</b><span>SOL in escrow</span></div>
        <div className="tile"><b>{sum ? sol(sum.win) : "…"}</b><span>Winnings to claim</span></div>
        <div className="tile"><b>{sum ? sol(sum.refund) : "…"}</b><span>Refundable</span></div>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: "6px 0 14px" }}>Read from the escrow accounts on Solana Devnet.</p>
      <h3 style={{ margin: "0 0 4px" }}>Recent transactions</h3>
      {tx === null && <p className="muted">Loading…</p>}
      {tx && tx.length === 0 && <p className="muted">No transactions yet.</p>}
      {tx && tx.map((t) => (
        <a className="item" key={t.sig} href={explorerTx(t.sig)} target="_blank">
          <div><b>{t.sig.slice(0, 8)}…{t.sig.slice(-6)}</b><span className="muted" style={{ fontSize: 13 }}>{t.time ? ago(t.time) : "pending"}</span></div>
          <span className={t.ok ? "chip c-live" : "chip c-dev"}>{t.ok ? "Success" : "Failed"}</span>
        </a>
      ))}
    </div>
  );
}
