// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import Alerts from "@/components/Alerts";
import { SUPPORTED } from "@/lib/assets";

const compact = (n) => { const a = Math.abs(n); return a >= 1e9 ? (a / 1e9).toFixed(2) + "B" : a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "K" : a.toFixed(0); };
const signed = (n) => (typeof n !== "number" ? "n/a" : (n < 0 ? "-" : "+") + "$" + compact(n));
const money = (n) => (typeof n !== "number" ? "n/a" : "$" + compact(n));
const pct = (n) => (typeof n !== "number" ? "n/a" : (n >= 0 ? "+" : "") + (n * 100).toFixed(1) + "%");

function signal(r) {
  if (r.net_flow_24h_usd > 0 && r.net_flow_7d_usd > 0) return { t: "Bullish", c: "#DDF33F", why: "Smart Traders were net buyers over both 24 hours and 7 days." };
  if (r.net_flow_24h_usd < 0 && r.net_flow_7d_usd < 0) return { t: "Bearish", c: "#ff8a8a", why: "Smart Traders were net sellers over both 24 hours and 7 days." };
  return { t: "Mixed", c: "#F7EBDD", why: "The 24 hour and 7 day flows point in different directions." };
}

function Bars({ rows }) {
  const v = rows.map((r) => Number(r.value_usd) || 0);
  if (v.length < 2) return <p className="muted">Not enough history for this token.</p>;
  const max = Math.max(...v), min = Math.min(...v), w = 300, h = 96, bw = w / v.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: "block" }}>
      {v.map((x, i) => {
        const bh = max === min ? h * 0.5 : 8 + ((x - min) / (max - min)) * (h - 14);
        return <rect key={i} x={i * bw + 2} y={h - bh} width={bw - 4} height={bh} rx="3" fill={i === v.length - 1 ? "#DDF33F" : "rgba(221,243,63,.35)"} />;
      })}
    </svg>
  );
}

export default function Research() {
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("buy");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [meta, setMeta] = useState(null);
  const [sr, setSr] = useState({ state: "idle", rows: [], err: "" });
  const [sel, setSel] = useState(null);
  const [hist, setHist] = useState({ state: "idle", rows: [], err: "", cached: false });
  useEffect(() => { const x = new URLSearchParams(window.location.search).get("q"); if (x) setQ(x); }, []);

  useEffect(() => {
    fetch("/api/nansen/netflow").then((r) => r.json()).then((j) => {
      if (j.error) setErr(j.error); else { setRows(j.data); setMeta({ cached: j.cached, stale: j.stale, at: j.fetchedAt }); }
    }).catch(() => setErr("Network error. Try again.")).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setSr({ state: "idle", rows: [], err: "" }); return; }
    let dead = false;
    setSr({ state: "loading", rows: [], err: "" });
    const h = setTimeout(() => {
      fetch("/api/nansen/netflow?q=" + encodeURIComponent(t)).then((r) => r.json()).then((j) => {
        if (dead) return;
        setSr(j.error ? { state: "error", rows: [], err: j.error } : { state: "ok", rows: j.data || [], err: "" });
      }).catch(() => { if (!dead) setSr({ state: "error", rows: [], err: "Network error" }); });
    }, 600);
    return () => { dead = true; clearTimeout(h); };
  }, [q]);

  function open(r) {
    setSel(r);
    setHist({ state: "loading", rows: [], err: "", cached: false });
    fetch("/api/nansen/history?address=" + encodeURIComponent(r.token_address) + "&chain=" + encodeURIComponent(r.chain || "solana")).then((x) => x.json()).then((j) =>
      j.error ? setHist({ state: "error", rows: [], err: j.error, cached: false }) : setHist({ state: "ok", rows: j.data || [], err: "", cached: j.cached })
    ).catch(() => setHist({ state: "error", rows: [], err: "Network error", cached: false }));
  }

  const term = q.trim();
  const searching = term.length >= 2;
  const list = rows
    .filter((r) => (tab === "buy" ? r.net_flow_24h_usd > 0 : r.net_flow_24h_usd < 0))
    .sort((a, b) => (tab === "buy" ? b.net_flow_24h_usd - a.net_flow_24h_usd : a.net_flow_24h_usd - b.net_flow_24h_usd));
  const shown = searching ? [...sr.rows].sort((a, b) => b.net_flow_24h_usd - a.net_flow_24h_usd) : list;

  const on = (b) => (b ? { background: "#DDF33F", color: "#180C10" } : {});
  const hr = hist.rows;
  const first = hr[0], last = hr[hr.length - 1];
  const chg = first && last && first.value_usd ? (last.value_usd - first.value_usd) / first.value_usd : null;
  const s = sel ? signal(sel) : null;
  const sym = sel ? String(sel.token_symbol).toUpperCase() : "";

  return (
    <div className="shell">
      <main className="wrap section">
        <span className="tag">Powered by Nansen</span>
        <h2 style={{ marginTop: 12 }}>Beacon Intelligence</h2>
        <p className="muted" style={{ marginTop: -8 }}>What Smart Traders are buying and selling. Search any token, or tap one for the full picture.</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any token (e.g. BONK, WIF, HYPE)" style={{ width: "100%", margin: "6px 0 12px", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 }} />
        {!searching && (
          <div className="row" style={{ marginTop: 0 }}>
            <button className="mini" style={on(tab === "buy")} onClick={() => setTab("buy")}>Buying</button>
            <button className="mini" style={on(tab === "sell")} onClick={() => setTab("sell")}>Selling</button>
          </div>
        )}
        {meta && !searching && <p className="muted" style={{ fontSize: 13 }}>{meta.cached ? (meta.stale ? "Cached (stale)" : "Cached") : "Live"} · updated {new Date(meta.at).toLocaleTimeString()}</p>}
        {!searching && <Alerts rows={rows} meta={meta} onOpen={open} />}
        {(loading && !searching) && <Loader />}
        {searching && sr.state === "loading" && <Loader />}
        {err && !searching && <div className="empty"><p style={{ color: "#ff8a8a" }}>{err}</p></div>}
        {searching && sr.state === "error" && <div className="empty"><p style={{ color: "#ff8a8a" }}>{sr.err}</p></div>}
        {searching && sr.state === "ok" && sr.rows.length === 0 && (
          <div className="empty">
            <h3 style={{ margin: "0 0 4px" }}>No Smart Money data for “{term}”</h3>
            <p className="muted">It may be too new, or Nansen may not track it. You can still predict on it if it has a price feed.</p>
            {SUPPORTED.some((x) => x.s === term.toUpperCase()) ? <Link className="btn btn-lime" href={"/create?asset=" + encodeURIComponent(term.toUpperCase())}>Predict on {term.toUpperCase()}</Link> : <p className="muted" style={{ fontSize: 13 }}>Automatic price results are not available for this token yet.</p>}
          </div>
        )}
        {!searching && !loading && !err && shown.length === 0 && <div className="empty"><p className="muted">Nothing to show.</p></div>}
        <div className="grid">
          {shown.map((r) => {
            const g = signal(r);
            return (
              <div className="card" key={r.chain + r.token_address} onClick={() => open(r)} style={{ cursor: "pointer" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0 }}>{r.token_symbol} {r.chain && r.chain !== "solana" && <span className="chip c-plan" style={{ marginLeft: 6 }}>{r.chain}</span>}</h3>
                  <span style={{ color: g.c, fontWeight: 800, fontSize: 14 }}>{g.t}</span>
                </div>
                <p className="muted" style={{ fontSize: 14, margin: "10px 0" }}>24h {signed(r.net_flow_24h_usd)} · 7d {signed(r.net_flow_7d_usd)} · 30d {signed(r.net_flow_30d_usd)}<br />{r.trader_count} Smart Traders</p>
                <span style={{ color: "#DDF33F", fontWeight: 700, fontSize: 14 }}>View details →</span>
              </div>
            );
          })}
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 20 }}>Source: Nansen Smart Money (Smart Trader label). Only tokens Nansen lists with a price and market cap appear. Signal is derived from net flow only. Not financial advice.</p>
      </main>
      <BottomNav active="Research" />

      {sel && (
        <div className="fs-sheet">
          <div className="fs-top">
            <button className="mini" onClick={() => setSel(null)}>← Back</button>
            <b style={{ fontSize: 18 }}>{sel.token_symbol}</b>
            {sel.chain && sel.chain !== "solana" && <span className="chip c-plan">{sel.chain}</span>}
            <span style={{ marginLeft: "auto", color: s.c, fontWeight: 800 }}>{s.t}</span>
          </div>
          <div className="wrap" style={{ paddingTop: 16 }}>
            <p className="muted" style={{ marginTop: 0 }}>{s.why}</p>
            <div className="tiles">
              <div className="tile"><b>{signed(sel.net_flow_24h_usd)}</b><span>24h net flow</span></div>
              <div className="tile"><b>{signed(sel.net_flow_7d_usd)}</b><span>7d net flow</span></div>
              <div className="tile"><b>{signed(sel.net_flow_30d_usd)}</b><span>30d net flow</span></div>
              <div className="tile"><b>{sel.trader_count}</b><span>Smart Traders</span></div>
              <div className="tile"><b>{money(sel.market_cap_usd)}</b><span>Market cap</span></div>
              {typeof sel.net_flow_1h_usd === "number" && <div className="tile"><b>{signed(sel.net_flow_1h_usd)}</b><span>1h net flow</span></div>}
            </div>

            <h3 style={{ margin: "22px 0 4px" }}>Smart Money holdings</h3>
            <p className="muted" style={{ margin: "0 0 10px", fontSize: 13 }}>Value held by Smart Traders, daily, last 14 days</p>
            {hist.state === "loading" && <Loader />}
            {hist.state === "error" && <div className="empty"><p style={{ color: "#ff8a8a", margin: 0 }}>{hist.err}</p></div>}
            {hist.state === "ok" && (
              <div className="card">
                <Bars rows={hr} />
                {last && (
                  <div className="tiles" style={{ marginTop: 14 }}>
                    <div className="tile"><b>{money(last.value_usd)}</b><span>Held now</span></div>
                    <div className="tile"><b style={{ color: chg === null ? "inherit" : chg >= 0 ? "#2ee59d" : "#ff5c6c" }}>{pct(chg)}</b><span>Change over period</span></div>
                    <div className="tile"><b>{last.holders_count}</b><span>Smart Money holders</span></div>
                    <div className="tile"><b>{typeof last.share_of_holdings_percent === "number" ? last.share_of_holdings_percent.toFixed(2) + "%" : "n/a"}</b><span>Share of Smart Money</span></div>
                  </div>
                )}
                {hr.length > 0 && (
                  <div style={{ marginTop: 14 }}>
                    {hr.slice(-7).reverse().map((d) => (
                      <div className="sig" key={d.date}><span>{d.date}</span><span>{money(d.value_usd)} · {d.holders_count} holders · {pct(d.balance_24h_percent_change)}</span></div>
                    ))}
                  </div>
                )}
                <p className="muted" style={{ fontSize: 12, margin: "12px 0 0" }}>{hist.cached ? "Cached" : "Live"} · daily snapshots from Nansen. The latest day can still change.</p>
              </div>
            )}
            {(!sel.chain || sel.chain === "solana") ? (
              <a className="muted" style={{ display: "block", marginTop: 16, fontSize: 13, textDecoration: "underline" }} target="_blank" href={"https://explorer.solana.com/address/" + sel.token_address}>Token address on Solana Explorer</a>
            ) : (
              <p className="muted" style={{ marginTop: 16, fontSize: 12, wordBreak: "break-all" }}>Token address ({sel.chain}): {sel.token_address}</p>
            )}
            <p className="muted" style={{ fontSize: 12 }}>Research aid only. Not financial advice.</p>
          </div>
          <div className="fs-bar">
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSel(null)}>Back</button>
            {SUPPORTED.some((x) => x.s === sym) ? <Link className="btn btn-lime" style={{ flex: 2, textAlign: "center" }} href={"/create?asset=" + encodeURIComponent(sym)}>Predict on this</Link> : <button className="btn btn-ghost" style={{ flex: 2 }} disabled>No automatic price results yet</button>}
          </div>
        </div>
      )}
    </div>
  );
}
