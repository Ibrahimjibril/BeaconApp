// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import { readDuel } from "@/lib/escrow";

const sol = (l: number) => (l / 1e9).toFixed(3);

export default function WalletExtras({ address, duels, onSummary }) {
  const [sum, setSum] = useState<any>(null);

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
      if (!off) { setSum({ locked, win, refund }); if (onSummary) onSummary({ locked, win, refund }); }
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
      <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>Read from your head-to-head duels on Solana Devnet.</p>
    </div>
  );
}
