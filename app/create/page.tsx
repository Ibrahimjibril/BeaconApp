// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import { SUPPORTED } from "@/lib/assets";
import PriceBoard from "@/components/PriceBoard";
import { buildTx, ixCreate, readDuel } from "@/lib/escrow";
import { poolIxCreate, readMarket } from "@/lib/pool";
import { remember } from "@/lib/mine";

const RESOLVER = process.env.NEXT_PUBLIC_RESOLVER_ADDRESS || "";
const ASSETS = ["SOL", "BTC", "ETH"];
const field: React.CSSProperties = { width: "100%", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--wine)", color: "var(--cream)", fontSize: 16 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const round = (p: number) => { const dec = p >= 100 ? 2 : p >= 1 ? 4 : p >= 0.01 ? 6 : 10; const s = p.toFixed(dec); return s.includes(".") ? s.replace(/\.?0+$/, "") : s; };

export default function Create() {
  const { ready, authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const [mode, setMode] = useState("duel");
  const [minP, setMinP] = useState("3");
  const [maxP, setMaxP] = useState("10");
  const [asset, setAsset] = useState("SOL");
  const [dir, setDir] = useState("above");
  const [target, setTarget] = useState("");
  const [price, setPrice] = useState<any>(null);
  const [perr, setPerr] = useState("");
  const [note, setNote] = useState("");
  const [custom, setCustom] = useState("");
  const [side, setSide] = useState("YES");
  const [stake, setStake] = useState("0.1");
  const [joinM, setJoinM] = useState("60");
  const [checkM, setCheckM] = useState("1440");
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const [bal, setBal] = useState<number | null>(null);
  const [done, setDone] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const group = mode === "group";

  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("asset");
    if (a) { const u = a.toUpperCase(); if (SUPPORTED.some((x) => x.s === u)) setAsset(u); else setNote("Automatic price results are not available for " + u + " yet. Pick a supported token."); }
    
  }, []);

  useEffect(() => {
    setPrice(null); setPerr("");
    fetch("/api/price?asset=" + asset, { cache: "no-store" }).then((r) => r.json()).then((j) => {
      if (j.error) setPerr(j.error); else { setPrice(j); setTarget(String(round(j.price))); }
    }).catch(() => setPerr("Price source unavailable"));
  }, [asset]);

  useEffect(() => {
    if (!sw?.address) return;
    fetch("/api/balance?wallet=" + sw.address, { cache: "no-store" }).then((r) => r.json())
      .then((j) => { if (typeof j.sol === "number") setBal(j.sol); }).catch(() => {});
  }, [sw?.address]);

  async function submit() {
    setErr("");
    if (!sw) return setErr("Wallet is still being created. Wait a few seconds.");
    if (!RESOLVER) return setErr("The resolver is not configured.");
    if (!price) return setErr("The price feed is unavailable right now. Try again in a minute.");
    const st = Number(stake), tp = Number(target), mn = Number(minP), mx = Number(maxP);
    if (!(tp > 0)) return setErr("Enter a target price.");
    if (!(st >= 0.01 && st <= 5)) return setErr("Stake must be between 0.01 and 5 SOL.");
    if (bal !== null && st > bal - 0.02) return setErr("Not enough SOL. You have " + bal.toFixed(3) + " SOL (a little is kept for fees).");
    if (group) {
      if (!(Number.isInteger(mn) && mn >= 2 && mn <= 100)) return setErr("Minimum players must be a whole number from 2 to 100.");
      if (!(Number.isInteger(mx) && (mx === 0 || (mx >= mn && mx <= 200)))) return setErr("Maximum must be 0 (no limit) or at least the minimum.");
    }
    setBusy(true);
    try {
      const id = BigInt(Date.now()) * BigInt(1000) + BigInt(Math.floor(Math.random() * 1000));
      const joinDeadline = Math.floor(Date.now() / 1000) + Number(joinM) * 60;
      const endAt = joinDeadline + Number(checkM) * 60;
      const resolutionDeadline = endAt + 1440 * 60;
      const params = { creator: sw.address, id, stake: BigInt(Math.round(st * 1e9)), creatorYes: side === "YES", joinDeadline, resolutionDeadline, resolver: RESOLVER };
      setStep("Confirm in your wallet…");
      const ix = group ? await poolIxCreate({ ...params, minPlayers: mn, maxPlayers: mx }) : await ixCreate(params);
      const transaction = await buildTx(sw.address, [ix]);
      const res = await signAndSendTransaction({ transaction, wallet: sw, chain: "solana:devnet" });
      const sig = getBase58Decoder().decode(res.signature);
      setStep("Waiting for Solana to confirm…");
      let ok = false;
      for (let i = 0; i < 12 && !ok; i++) { await sleep(2000); ok = !!(await (group ? readMarket : readDuel)(sw.address, id.toString()).catch(() => null)); }
      if (!ok) throw new Error("Sent but not confirmed yet. Check the transaction: " + sig);
      setStep("Saving…");
      const r = await fetch(group ? "/api/pools" : "/api/duels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ wallet: sw.address, escrowId: id.toString(), signature: sig, asset, direction: dir, targetPrice: tp, endAt, isPublic }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed");
      if (!group) remember(j.id);
      setDone({ id: j.id, q: j.question, side, st, isPublic, group, path: (group ? "/p/" : "/d/") + j.id });
    } catch (e) {
      setErr(String(e?.message || e).slice(0, 240));
    }
    setBusy(false);
    setStep("");
  }

  const shell = (c: any) => (<div className="shell"><main className="wrap section">{c}</main><BottomNav active="Create" /></div>);
  const stakeNum = Number(stake) || 0;

  if (!ready) return shell(<Loader />);
  if (ready && !authenticated) return shell(<div className="empty"><p className="muted">Sign in to create a prediction.</p><button className="btn btn-lime" onClick={login}>Sign in</button></div>);

  if (done) {
    const link = window.location.origin + "/s" + done.path;
    const text = `I predict ${done.side}: "${done.q}" Think I'm wrong? Take the other side on BeaconApp.`;
    const e = encodeURIComponent;
    return shell(<>
      <div style={{ textAlign: "center", margin: "10px 0 20px" }}>
        <div className="okpop" style={{ width: 76, height: 76, borderRadius: 99, background: "rgba(221,243,63,.14)", border: "2px solid #DDF33F", color: "#DDF33F", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        </div>
        <h2 style={{ margin: "14px 0 4px" }}>{done.group ? "Group prediction created" : "Prediction created"}</h2>
        <p className="muted" style={{ margin: 0 }}>Your stake is locked on Solana Devnet. Now invite {done.group ? "players" : "a friend"}.</p>
      </div>
      <div className="pcard">
        <b style={{ fontSize: 18 }}>{done.q}</b>
        <div className="row" style={{ marginTop: 0 }}>
          <span className="chip c-live">You: {done.side}</span>
          <span className="chip c-dev">{done.st} SOL locked</span>
          <span className="chip c-plan">{done.isPublic ? "Public" : "Unlisted"}</span>
          {done.group && <span className="chip c-plan">Group</span>}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>The result is decided automatically from the Pyth price at the end time.{!done.isPublic ? " Unlisted: only people with your link can open it." : ""}</p>
      </div>
      <h3 style={{ margin: "20px 0 10px" }}>Share your challenge</h3>
      <div className="acts">
        <a className="act" target="_blank" href={"https://twitter.com/intent/tweet?text=" + e(text) + "&url=" + e(link)}>Share on X</a>
        <a className="act" target="_blank" href={"https://wa.me/?text=" + e(text + " " + link)}>WhatsApp</a>
        <a className="act" target="_blank" href={"https://t.me/share/url?url=" + e(link) + "&text=" + e(text)}>Telegram</a>
        <button className="act" onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy link"}</button>
      </div>
      <Link className="btn btn-lime" style={{ display: "block", textAlign: "center", marginTop: 16 }} href={done.path}>View prediction</Link>
    </>);
  }

  const endPreview = new Date((Math.floor(Date.now() / 1000) + (Number(joinM) + Number(checkM)) * 60) * 1000).toLocaleString();
  const bump = (m: number) => price && setTarget(String(round(price.price * m)));

  return shell(<>
    <h2 style={{ margin: "0 0 4px" }}>Create a prediction</h2>
    <p className="muted" style={{ margin: "0 0 14px" }}>Pick a price call, lock your stake, bring people in.</p>
    <div className="seg" style={{ marginBottom: 6 }}>
      <button className={!group ? "on" : ""} onClick={() => setMode("duel")}>Head-to-head</button>
      <button className={group ? "on" : ""} onClick={() => setMode("group")}>Group</button>
    </div>
    <p className="muted" style={{ fontSize: 13, margin: "0 0 14px" }}>{group ? "Many players, one pool. Everyone stakes the same amount on YES or NO and the winners split the pool equally." : "You against one opponent. The winner takes both stakes."}</p>
    {note && <p style={{ color: "#DDF33F", fontSize: 14 }}>{note}</p>}
    <div style={{ display: "grid", gap: 14 }}>
      <div className="pcard">
        <h4>1 · Your prediction</h4>
        <PriceBoard active={asset} onPick={setAsset} />
        <Link href="/markets" className="muted" style={{ fontSize: 13, textDecoration: "underline" }}>Want another token? Browse all supported tokens.</Link>
        {perr && <p style={{ color: "#ff8a8a", margin: 0, fontSize: 14 }}>{perr}. If this token has no Pyth price feed, automatic results are not available for it.</p>}
        <div className="seg">
          <button className={dir === "above" ? "on" : ""} onClick={() => setDir("above")}>Above</button>
          <button className={dir === "below" ? "on" : ""} onClick={() => setDir("below")}>Below</button>
        </div>
        <input style={field} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Target price in USD" />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="mini" onClick={() => bump(1)}>Now</button>
          <button className="mini" onClick={() => bump(1.05)}>+5%</button>
          <button className="mini" onClick={() => bump(0.95)}>-5%</button>
        </div>
        <p style={{ margin: 0, fontWeight: 700 }}>Will {asset} be {dir} ${target || "…"} at {endPreview}?</p>
        <div className="muted" style={{ fontSize: 13 }}>Your side (YES means the statement is true)</div>
        <div className="seg">
          <button className={side === "YES" ? "on" : ""} onClick={() => setSide("YES")}>YES</button>
          <button className={side === "NO" ? "on" : ""} onClick={() => setSide("NO")}>NO</button>
        </div>
      </div>

      <div className="pcard">
        <h4>2 · Stake</h4>
        <div className="seg"><button className="on">SOL</button><button disabled>USDC · Soon</button><button disabled>USDT · Soon</button></div>
        <input style={field} inputMode="decimal" value={stake} onChange={(e) => setStake(e.target.value)} />
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {["0.1", "0.5", "1"].map((a) => <button key={a} className="mini" onClick={() => setStake(a)}>{a} SOL</button>)}
          <span className="muted" style={{ fontSize: 13, marginLeft: "auto" }}>Available: {bal === null ? "…" : bal.toFixed(3)} SOL</span>
        </div>
      </div>

      {group && (
        <div className="pcard">
          <h4>3 · Players</h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Minimum</div><input style={field} inputMode="numeric" value={minP} onChange={(e) => setMinP(e.target.value)} /></div>
            <div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Maximum (0 = no limit)</div><input style={field} inputMode="numeric" value={maxP} onChange={(e) => setMaxP(e.target.value)} /></div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>If fewer than the minimum join, or everyone picks the same side, everyone gets a full refund. Joining closes when the maximum is reached.</p>
        </div>
      )}

      <div className="pcard">
        <h4>{group ? "4" : "3"} · Who can see it</h4>
        <div className="seg">
          <button className={isPublic ? "on" : ""} onClick={() => setIsPublic(true)}>Public</button>
          <button className={!isPublic ? "on" : ""} onClick={() => setIsPublic(false)}>Unlisted</button>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>{isPublic ? "Listed in Explore. Anyone can join." : "Unlisted: not shown in Explore. Only people with your link can open it."}</p>
      </div>

      <details className="pcard">
        <summary style={{ fontWeight: 700 }}>Timing</summary>
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <div className="muted" style={{ fontSize: 13 }}>Players can join for</div>
          <select style={field} value={joinM} onChange={(e) => setJoinM(e.target.value)}>
            <option value="2">2 minutes (demo)</option>
            <option value="5">5 minutes (demo)</option>
            <option value="60">1 hour</option>
            <option value="360">6 hours</option>
            <option value="1440">24 hours</option>
          </select>
          <div className="muted" style={{ fontSize: 13 }}>Price is checked after joining closes</div>
          <select style={field} value={checkM} onChange={(e) => setCheckM(e.target.value)}>
            <option value="3">3 minutes (demo)</option>
            <option value="10">10 minutes (demo)</option>
            <option value="60">1 hour</option>
            <option value="1440">1 day</option>
            <option value="10080">7 days</option>
          </select>
        </div>
      </details>

      <div className="pcard">
        <div className="sig" style={{ borderBottom: 0, padding: 0 }}><span>You lock now</span><b>{stakeNum} SOL</b></div>
        <div className="sig" style={{ borderBottom: 0, padding: 0 }}><span>{group ? "Winners split" : "Winner takes"}</span><b>{group ? "the whole pool" : (stakeNum * 2).toFixed(2) + " SOL"}</b></div>
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>The result is decided automatically from the Pyth price at the end time. If no result is recorded within 24 hours of the end time, everyone can reclaim their stake.</p>
      </div>

      {step && <p style={{ color: "#DDF33F", margin: 0 }}>{step}</p>}
      {err && <p style={{ color: "#ff8a8a", margin: 0, wordBreak: "break-word" }}>{err}</p>}
      <button className="btn btn-lime" disabled={busy || !price} onClick={submit}>{busy ? "Working…" : "Lock " + stakeNum + " SOL and create"}</button>
    </div>
  </>);
}
