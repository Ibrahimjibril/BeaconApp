// @ts-nocheck
"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import { Logo } from "@/components/Logo";
import BottomNav from "@/components/BottomNav";
import NetworkSwitch from "@/components/NetworkSwitch";
import Loader from "@/components/Loader";
import { duelsUrl } from "@/lib/mine";
import WalletExtras from "@/components/WalletExtras";
import PriceBoard from "@/components/PriceBoard";
import { buildTx, ixTransfer, explorerTx } from "@/lib/escrow";

const field: React.CSSProperties = { width: "100%", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--wine)", color: "var(--cream)", fontSize: 16 };
const short = (a: string) => (a ? a.slice(0, 6) + "…" + a.slice(-6) : "");

export default function Dashboard() {
  const { ready, authenticated, login, user } = usePrivy();
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const address = sw?.address;
  const acct: any = user?.linkedAccounts?.find((a: any) => a.type === "email" || a.type === "google_oauth");
  const name = (acct?.address || acct?.email || "Predictor").split("@")[0];
  const [bal, setBal] = useState<number | null>(null);
  const [duels, setDuels] = useState<any[]>([]);
  const [modal, setModal] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const [amt, setAmt] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [tx, setTx] = useState("");
  const [copied, setCopied] = useState(false);

  const loadBalance = useCallback(async (a: string) => {
    const r = await fetch("/api/balance?wallet=" + a, { cache: "no-store" });
    const j = await r.json();
    if (!r.ok || typeof j.sol !== "number") throw new Error(j.error || "Network busy");
    setBal(j.sol);
  }, []);

  const loadDuels = useCallback(async (a: string) => {
    try {
      let list = (await (await fetch(duelsUrl(a))).json()).duels || [];
      const live = list.filter((d: any) => d.status === "open" || d.status === "active").slice(0, 10);
      if (live.length) {
        await Promise.all(live.map((d: any) => fetch("/api/duels/" + d.id + "/sync", { method: "POST" }).catch(() => {})));
        list = (await (await fetch(duelsUrl(a))).json()).duels || [];
      }
      setDuels(list);
    } catch {}
  }, []);

  useEffect(() => { if (address) { loadBalance(address).catch(() => {}); loadDuels(address); } }, [address, loadBalance, loadDuels]);
  const [rs, setRs] = useState("idle");
  const [needs, setNeeds] = useState(false);
  async function refresh() {
    if (!address || rs === "busy") return;
    setRs("busy");
    try { await Promise.all([loadBalance(address), loadDuels(address)]); setRs("done"); } catch { setRs("fail"); }
    setTimeout(() => setRs("idle"), 2000);
  }

  const active = duels.filter((d) => d.status === "open" || d.status === "active").length;
  const joined = duels.filter((d) => d.opponent_wallet === address).length;
  const resolved = duels.filter((d) => d.status === "resolved");
  const won = resolved.filter((d) => { const cw = d.creator_side === d.outcome; return d.creator_wallet === address ? cw : !cw; }).length;
  const rate = resolved.length ? Math.round((won / resolved.length) * 100) + "%" : "—";

  function copy() { if (!address) return; navigator.clipboard.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  async function send() {
    setMsg(""); setTx("");
    const a = Number(amt);
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(to.trim())) return setMsg("Enter a valid Solana address.");
    if (!(a > 0)) return setMsg("Enter an amount.");
    if (bal !== null && a > bal - 0.001) return setMsg("Amount exceeds your available balance.");
    if (!sw) return setMsg("Wallet is still loading.");
    setBusy(true);
    try {
      const transaction = await buildTx(address, [await ixTransfer(address, to.trim(), Math.round(a * 1e9))]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      setTx(getBase58Decoder().decode(res.signature));
      setMsg("Sent.");
      setTo(""); setAmt("");
      setTimeout(() => loadBalance(address).catch(() => {}), 3500);
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 200)); }
    setBusy(false);
  }

  if (ready && !authenticated) {
    return (
      <main className="wrap">
        <nav className="nav"><Link href="/"><Logo size={32} /></Link></nav>
        <section className="hero">
          <h1>Sign in to <span>BeaconApp</span></h1>
          <p>Use your email. We create a Solana wallet for you. No Phantom needed.</p>
          <div className="row"><button className="btn btn-lime" onClick={login}>Sign in</button></div>
        </section>
      </main>
    );
  }

  const ico = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

  return (
    <div className="shell">
      <main className="wrap">
        <div className="topbar"><Link href="/"><Logo size={30} /></Link>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link href="/activity" className="bell" aria-label="Activity">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" /></svg>
              {needs && <span style={{ position: "absolute", top: 7, right: 9, width: 9, height: 9, borderRadius: 99, background: "#DDF33F" }} />}
            </Link>
            <NetworkSwitch />
          </div>
        </div>

        {!ready ? <Loader /> : (
          <>
            <p className="muted" style={{ margin: "6px 0 0" }}>Welcome back, {name}</p>
            <div className="walletcard">
              <div className="lbl">Total balance</div>
              <div className="bal">{bal === null ? "…" : bal.toFixed(3)} <small>SOL</small></div>
              <div className="addr">
                <code>{address ? short(address) : "Creating wallet…"}</code>
                <button className="mini" disabled={rs === "busy"} onClick={refresh}>{rs === "busy" ? "Refreshing…" : rs === "done" ? "Updated ✓" : rs === "fail" ? "Try again" : "Refresh"}</button>
              </div>
              <div className="acts">
                <button className="act p" onClick={() => { setModal("send"); setMsg(""); setTx(""); }}>{ico("M7 17 17 7M8 7h9v9")} Send</button>
                <button className="act" onClick={() => setModal("receive")}>{ico("M17 7 7 17M16 17H7V8")} Receive</button>
              </div>
            </div>

            <PriceBoard />

            <WalletExtras address={address} duels={duels} onSummary={(s) => setNeeds(s.win > 0 || s.refund > 0)} />

            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <Link href="/create" className="btn btn-lime" style={{ textAlign: "center" }}>Create prediction</Link>
              <Link href="/intelligence" className="btn btn-ghost" style={{ textAlign: "center" }}>Research</Link>
            </div>

            <div className="stats">
              <div className="stat"><b>{active}</b><span>Active</span></div>
              <div className="stat"><b>{joined}</b><span>Joined</span></div>
              <div className="stat"><b>{won}</b><span>Won</span></div>
              <div className="stat"><b>{rate}</b><span>Win rate</span></div>
            </div>

            <h2 style={{ fontSize: 20, margin: "20px 0 4px" }}>Your duels</h2>
            {duels.length === 0 ? (
              <div className="empty">
                <h3 style={{ margin: "0 0 4px" }}>No duels yet</h3>
                <p className="muted" style={{ margin: "0 0 14px" }}>Research a token, then challenge a friend.</p>
                <Link href="/create" className="btn btn-lime">Create</Link>
              </div>
            ) : (
              <div>
                {duels.slice(0, 6).map((d) => (
                  <Link href={"/d/" + d.id} className="item" key={d.id}>
                    <div><b>{d.question}</b><span className="muted" style={{ fontSize: 13 }}>{d.creator_wallet === address ? "You picked " + d.creator_side : "You took " + (d.creator_side === "YES" ? "NO" : "YES")} · {d.stake_lamports / 1e9} SOL</span></div>
                    <span className="chip c-dev">{d.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {modal && (
        <div className="modal-bg" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            {modal === "send" ? (
              <div style={{ display: "grid", gap: 12 }}>
                <h3 style={{ margin: 0 }}>Send SOL</h3>
                <input style={field} placeholder="Recipient address" value={to} onChange={(e) => setTo(e.target.value)} />
                <input style={field} placeholder="Amount (SOL)" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
                <p className="muted" style={{ fontSize: 13, margin: 0 }}>Available: {bal === null ? "…" : bal.toFixed(3)} SOL on Solana Devnet</p>
                {msg && <p style={{ margin: 0, color: msg === "Sent." ? "#DDF33F" : "#ff8a8a", wordBreak: "break-word" }}>{msg}</p>}
                {tx && <a href={explorerTx(tx)} target="_blank" style={{ color: "#DDF33F" }}>View transaction</a>}
                <button className="btn btn-lime" disabled={busy} onClick={send}>{busy ? "Sending…" : "Send"}</button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                <h3 style={{ margin: 0 }}>Receive SOL</h3>
                <p className="muted" style={{ margin: 0, fontSize: 14 }}>Your Solana Devnet address:</p>
                <code style={{ wordBreak: "break-all", fontSize: 14, background: "var(--wine)", padding: 14, borderRadius: 14 }}>{address}</code>
                <button className="btn btn-lime" onClick={copy}>{copied ? "Copied" : "Copy address"}</button>
                <p className="muted" style={{ fontSize: 12, margin: 0 }}>Send Solana Devnet SOL only. Test funds: <a href="https://faucet.solana.com" target="_blank" style={{ color: "#DDF33F" }}>faucet.solana.com</a></p>
              </div>
            )}
          </div>
        </div>
      )}
      <BottomNav active="Home" />
    </div>
  );
}
