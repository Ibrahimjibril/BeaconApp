// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import Alerts from "@/components/Alerts";
import AiBox from "@/components/AiBox";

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
  const [sel, setSel] = useState(null);
  const [hist, setHist] = useState({ state: "idle", rows: [], err: "", cached: false });

  useEffect(() => {
    fetch("/api/nansen/netflow").then((r) => r.json()).then((j) => {
      if (j.error) setErr(j.error); else { setRows(j.data); setMeta({ cached: j.cached, stale: j.stale, at: j.fetchedAt }); }
    }).catch(() => setErr("Network error. Try again.")).finally(() => setLoading(false));
  }, []);

  function open(r) {
    setSel(r);
    setHist({ state: "loading", rows: [], err: "", cached: false });
    fetch("/api/nansen/history?address=" + encodeURIComponent(r.token_address)).then((x) => x.json()).then((j) =>
      j.error ? setHist({ state: "error", rows: [], err: j.error, cached: false }) : setHist({ state: "ok", rows: j.data || [], err: "", cached: j.cached })
    ).catch(() => setHist({ state: "error", rows: [], err: "Network error", cached: false }));
  }

  const list = rows
    .filter((r) => (tab === "buy" ? r.net_flow_24h_usd > 0 : r.net_flow_24h_usd < 0))
    .filter((r) => r.token_symbol.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (tab === "buy" ? b.net_flow_24h_usd - a.net_flow_24h_usd : a.net_flow_24h_usd - b.net_flow_24h_usd));

  const on = (b) => (b ? { background: "#DDF33F", color: "#180C10" } : {});
  const hr = hist.rows;
  const first = hr[0], last = hr[hr.length - 1];
  const chg = first && last && first.value_usd ? (last.value_usd - first.value_usd) / first.value_usd : null;
  const s = sel ? signal(sel) : null;
  const question = sel ? `Will ${sel.token_symbol} trade higher in 7 days than it does today?` : "";

  return (
    <div className="shell">
      <main className="wrap section">
        <span className="tag">Powered by Nansen · Solana</span>
        <h2 style={{ marginTop: 12 }}>Beacon Intelligence</h2>
        <p className="muted" style={{ marginTop: -8 }}>What Smart Traders are buying and selling. Tap a token for the full picture.</p>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="mini" style={on(tab === "buy")} onClick={() => setTab("buy")}>Buying</button>
          <button className="mini" style={on(tab === "sell")} onClick={() => setTab("sell")}>Selling</button>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search token (e.g. JUP)" style={{ width: "100%", margin: "14px 0", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 }} />
        {meta && <p className="muted" style={{ fontSize: 13 }}>{meta.cached ? (meta.stale ? "Cached (stale)" : "Cached") : "Live"} · updated {new Date(meta.at).toLocaleTimeString()}</p>}
        <Alerts rows={rows} meta={meta} onOpen={open} />
        {loading && <Loader />}
        {err && <div className="empty"><p style={{ color: "#ff8a8a" }}>{err}</p></div>}
        {!loading && !err && list.length === 0 && <div className="empty"><p className="muted">No tokens match.</p></div>}
        <div className="grid">
          {list.map((r) => {
            const g = signal(r);
            return (
              <div className="card" key={r.token_address} onClick={() => open(r)} style={{ cursor: "pointer" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0 }}>{r.token_symbol}</h3><span style={{ color: g.c, fontWeight: 800, fontSize: 14 }}>{g.t}</span>
                </div>
                <p className="muted" style={{ fontSize: 14, margin: "10px 0" }}>24h {signed(r.net_flow_24h_usd)} · 7d {signed(r.net_flow_7d_usd)} · 30d {signed(r.net_flow_30d_usd)}<br />{r.trader_count} Smart Traders</p>
                <span style={{ color: "#DDF33F", fontWeight: 700, fontSize: 14 }}>View details →</span>
              </div>
            );
          })}
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 20 }}>Source: Nansen Smart Money (Smart Trader label). Signal is derived from net flow only. Not financial advice.</p>
      </main>
      <BottomNav active="Research" />

      {sel && (
        <div className="fs-sheet">
          <div className="fs-top">
            <button className="mini" onClick={() => setSel(null)}>← Back</button>
            <b style={{ fontSize: 18 }}>{sel.token_symbol}</b>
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
                    <div className="tile"><b style={{ color: chg === null ? "inherit" : chg >= 0 ? "#DDF33F" : "#ff8a8a" }}>{pct(chg)}</b><span>Change over period</span></div>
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
            <AiBox key={sel.token_address} address={sel.token_address} />
            <a className="muted" style={{ display: "block", marginTop: 16, fontSize: 13, textDecoration: "underline" }} target="_blank" href={"https://explorer.solana.com/address/" + sel.token_address}>Token address on Solana Explorer</a>
            <p className="muted" style={{ fontSize: 12 }}>Research aid only. Not financial advice.</p>
          </div>
          <div className="fs-bar">
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSel(null)}>Back</button>
            <Link className="btn btn-lime" style={{ flex: 2, textAlign: "center" }} href={"/create?q=" + encodeURIComponent(question)}>Predict on this</Link>
          </div>
        </div>
      )}
    </div>
  );
}
