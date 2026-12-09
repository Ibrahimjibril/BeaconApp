// @ts-nocheck
"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { getBase58Decoder } from "@solana/kit";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { buildTx, ixClaimWinnings, ixClaimRefund, explorerTx } from "@/lib/escrow";
import { poolIxClaim, poolIxRefund } from "@/lib/pool";

const sol = (l: number) => (l / 1e9).toFixed(3);

export default function WalletExtras({ address, onSummary }) {
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [tx, setTx] = useState("");
  const tried = useRef(new Set<string>());

  const load = useCallback(async () => {
    if (!address) return;
    try {
      const j = await (await fetch("/api/claims?wallet=" + address, { cache: "no-store" })).json();
      if (j.error) throw new Error(j.error);
      setD(j); setErr("");
      const todo = (j.due || []).filter((x) => !tried.current.has(x.kind + x.id)).slice(0, 3);
      if (todo.length) {
        todo.forEach((x) => tried.current.add(x.kind + x.id));
        Promise.all(todo.map((x) => fetch("/api/" + (x.kind === "pool" ? "pools" : "duels") + "/" + x.id + "/resolve", { method: "POST" }).catch(() => {}))).then(() => setTimeout(load, 4000));
      }
      if (onSummary) onSummary({ win: j.winnings, refund: j.refunds });
    } catch (e: any) { setErr(String(e.message || "Could not load claims")); }
  }, [address]);

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  async function claim(it: any) {
    if (!sw) return setMsg("Wallet is still loading.");
    setBusy(it.key); setMsg(""); setTx("");
    try {
      const mk = it.kind === "pool" ? (it.action === "win" ? poolIxClaim : poolIxRefund) : (it.action === "win" ? ixClaimWinnings : ixClaimRefund);
      const transaction = await buildTx(address, [await mk(address, it.creator, it.id)]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      setTx(getBase58Decoder().decode(res.signature));
      setMsg("Sent. Updating…");
      for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r, 2500)); await load(); }
      setMsg("Done.");
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 200)); }
    setBusy("");
  }

  return (
    <div style={{ margin: "0 0 16px" }}>
      <div className="tiles">
        <div className="tile"><b>{d ? sol(d.locked) : "…"}</b><span>SOL in escrow</span></div>
        <div className="tile"><b>{d ? sol(d.winnings) : "…"}</b><span>Winnings to claim</span></div>
        <div className="tile"><b>{d ? sol(d.refunds) : "…"}</b><span>Refundable</span></div>
      </div>
      {err && <p style={{ color: "#ff8a8a", fontSize: 13, margin: "8px 0 0" }}>{err}</p>}
      {d && d.items.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <h3 style={{ margin: "0 0 4px" }}>Ready to claim</h3>
          {d.items.map((it) => (
            <div className="item" key={it.key}>
              <div style={{ minWidth: 0 }}>
                <b>{it.question || "Prediction"}</b>
                <span className="muted" style={{ fontSize: 13 }}>{it.action === "win" ? "You won" : "Refund"} · {sol(it.lamports)} SOL{it.href ? "" : ""}</span>
                {it.href && <Link href={it.href} className="muted" style={{ fontSize: 12, textDecoration: "underline" }}>View prediction</Link>}
              </div>
              <button className="mini" style={{ background: "#DDF33F", color: "#180C10", borderColor: "#DDF33F" }} disabled={!!busy} onClick={() => claim(it)}>{busy === it.key ? "Claiming…" : "Claim"}</button>
            </div>
          ))}
        </div>
      )}
      {d && d.items.length === 0 && <p className="muted" style={{ fontSize: 13, margin: "8px 0 0" }}>Nothing to claim right now. Winnings and refunds appear here when they are ready.</p>}
      {msg && <p style={{ color: "#DDF33F", margin: "8px 0 0", wordBreak: "break-word" }}>{msg}</p>}
      {tx && <a href={explorerTx(tx)} target="_blank" style={{ color: "#DDF33F", fontSize: 14 }}>View transaction on explorer</a>}
      <p className="muted" style={{ fontSize: 12, margin: "8px 0 0" }}>Read directly from the escrow programs on Solana Devnet.</p>
    </div>
  );
}
