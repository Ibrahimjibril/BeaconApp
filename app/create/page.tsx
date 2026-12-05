"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import BottomNav from "@/components/BottomNav";

const field: React.CSSProperties = { width: "100%", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 };

export default function Create() {
  const { ready, authenticated, login, user } = usePrivy();
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [stake, setStake] = useState("0.1");
  const [joinH, setJoinH] = useState("24");
  const [resD, setResD] = useState("7");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuestion(q);
  }, []);

  const wallet: any = user?.linkedAccounts?.find((a: any) => a.type === "wallet" && a.chainType === "solana");
  const address: string | undefined = wallet?.address;

  async function submit() {
    setErr("");
    if (!address) return setErr("Wallet is still being created. Wait a few seconds.");
    setBusy(true);
    try {
      const r = await fetch("/api/duels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, side, wallet: address, stakeSol: Number(stake), joinHours: Number(joinH), resolutionDays: Number(resD) }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed");
      router.push("/d/" + j.id);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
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
              <select style={field} value={joinH} onChange={(e) => setJoinH(e.target.value)}>
                <option value="1">1 hour</option>
                <option value="6">6 hours</option>
                <option value="24">24 hours</option>
                <option value="48">48 hours</option>
              </select>
            </label>

            <label>
              <div className="muted" style={{ marginBottom: 6 }}>Result is decided within</div>
              <select style={field} value={resD} onChange={(e) => setResD(e.target.value)}>
                <option value="1">1 day after joining closes</option>
                <option value="3">3 days after joining closes</option>
                <option value="7">7 days after joining closes</option>
              </select>
            </label>

            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Rules: if nobody joins before the deadline, the creator can claim a full refund. Escrow is not live yet, so no SOL is locked at this step.
            </p>
            {err && <p style={{ color: "#ff8a8a", margin: 0 }}>{err}</p>}
            <button className="btn btn-lime" disabled={busy} onClick={submit}>{busy ? "Creating…" : "Create duel"}</button>
          </div>
        )}
      </main>
      <BottomNav active="Create" />
    </div>
  );
}
