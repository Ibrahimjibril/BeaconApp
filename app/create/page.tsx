// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import BottomNav from "@/components/BottomNav";
import { buildTx, ixCreate, readDuel } from "@/lib/escrow";

const field: React.CSSProperties = { width: "100%", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Create() {
  const { ready, authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const router = useRouter();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const [question, setQuestion] = useState("");
  const [side, setSide] = useState("YES");
  const [stake, setStake] = useState("0.1");
  const [joinM, setJoinM] = useState("60");
  const [resM, setResM] = useState("1440");
  const [resolver, setResolver] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuestion(q);
  }, []);

  async function submit() {
    setErr("");
    if (!sw) return setErr("Wallet is still being created. Wait a few seconds.");
    const q = question.trim();
    const st = Number(stake);
    const rs = resolver.trim();
    if (q.length < 10) return setErr("Write a clear question (10+ characters).");
    if (!(st >= 0.01 && st <= 5)) return setErr("Stake must be 0.01 to 5 SOL.");
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rs)) return setErr("Enter a valid resolver wallet address.");
    if (rs === sw.address) return setErr("The resolver must be someone other than you.");
    setBusy(true);
    try {
      const id = BigInt(Date.now()) * BigInt(1000) + BigInt(Math.floor(Math.random() * 1000));
      const nowS = Math.floor(Date.now() / 1000);
      const joinDeadline = nowS + Number(joinM) * 60;
      const resolutionDeadline = joinDeadline + Number(resM) * 60;
      setStep("Confirm in your wallet…");
      const ix = await ixCreate({ creator: sw.address, id, stake: BigInt(Math.round(st * 1e9)), creatorYes: side === "YES", joinDeadline, resolutionDeadline, resolver: rs });
      const transaction = await buildTx(sw.address, [ix]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      const sig = getBase58Decoder().decode(res.signature);
      setStep("Waiting for Solana to confirm…");
      let ok = false;
      for (let i = 0; i < 12 && !ok; i++) { await sleep(2000); ok = !!(await readDuel(sw.address, id.toString()).catch(() => null)); }
      if (!ok) throw new Error("Sent but not confirmed yet. Check the transaction: " + sig);
      setStep("Saving…");
      const r = await fetch("/api/duels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, wallet: sw.address, escrowId: id.toString(), signature: sig }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed");
      router.push("/d/" + j.id);
    } catch (e) {
      setErr(String(e?.message || e).slice(0, 240));
      setBusy(false);
      setStep("");
    }
  }

  const pick = (on: boolean): React.CSSProperties => (on ? { background: "#DDF33F", color: "#180C10" } : {});

  return (
    <div className="shell">
      <main className="wrap section">
        <span className="tag">Solana Devnet</span>
        <h2 style={{ marginTop: 12 }}>Create a duel</h2>
        {ready && !authenticated ? (
          <div className="empty">
            <p className="muted">Sign in to create a prediction.</p>
            <button className="btn btn-lime" onClick={login}>Sign in</button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Your prediction (clear YES/NO question)</div>
              <textarea rows={3} style={field} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Will SOL close above $200 on Jan 20?" />
            </label>
            <div>
              <div className="muted" style={{ marginBottom: 6 }}>Your side</div>
              <div className="row" style={{ marginTop: 0 }}>
                <button className="mini" style={pick(side === "YES")} onClick={() => setSide("YES")}>YES</button>
                <button className="mini" style={pick(side === "NO")} onClick={() => setSide("NO")}>NO</button>
              </div>
            </div>
            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Stake (SOL, 0.01 to 5)</div>
              <input style={field} inputMode="decimal" value={stake} onChange={(e) => setStake(e.target.value)} />
            </label>
            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Opponent can join for</div>
              <select style={field} value={joinM} onChange={(e) => setJoinM(e.target.value)}>
                <option value="5">5 minutes (demo)</option>
                <option value="60">1 hour</option>
                <option value="360">6 hours</option>
                <option value="1440">24 hours</option>
              </select>
            </label>
            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Result must be reported within</div>
              <select style={field} value={resM} onChange={(e) => setResM(e.target.value)}>
                <option value="10">10 minutes after joining closes (demo)</option>
                <option value="1440">1 day after joining closes</option>
                <option value="4320">3 days after joining closes</option>
                <option value="10080">7 days after joining closes</option>
              </select>
            </label>
            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Resolver wallet address</div>
              <input style={field} value={resolver} onChange={(e) => setResolver(e.target.value)} placeholder="A neutral person who reports the result" />
            </label>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Your stake is locked in a Solana escrow program on Devnet. If nobody joins before the deadline, you can claim a full refund. If no result is reported in time, both sides can reclaim their stake. The resolver cannot be you or your opponent.
            </p>
            {step && <p style={{ color: "#DDF33F", margin: 0 }}>{step}</p>}
            {err && <p style={{ color: "#ff8a8a", margin: 0, wordBreak: "break-word" }}>{err}</p>}
            <button className="btn btn-lime" disabled={busy} onClick={submit}>{busy ? "Working…" : "Lock stake and create duel"}</button>
          </div>
        )}
      </main>
      <BottomNav active="Create" />
    </div>
  );
}
