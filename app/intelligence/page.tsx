"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";

type Row = {
  token_address: string;
  token_symbol: string;
  net_flow_24h_usd: number;
  net_flow_7d_usd: number;
  net_flow_30d_usd: number;
  trader_count: number;
  market_cap_usd?: number | null;
};

const fmt = (n: number) => {
  const a = Math.abs(n);
  const s = a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "K" : a.toFixed(0);
  return (n < 0 ? "-" : "+") + "$" + s;
};

function signal(r: Row) {
  if (r.net_flow_24h_usd > 0 && r.net_flow_7d_usd > 0) return { t: "Bullish", c: "#DDF33F" };
  if (r.net_flow_24h_usd < 0 && r.net_flow_7d_usd < 0) return { t: "Bearish", c: "#ff8a8a" };
  return { t: "Mixed", c: "#F7EBDD" };
}

export default function Intelligence() {
  const [rows, setRows] = useState<Row[]>([]);
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [meta, setMeta] = useState<{ cached: boolean; stale?: boolean; at: number } | null>(null);

  useEffect(() => {
    fetch("/api/nansen/netflow")
      .then((r) => r.json())
      .then((j) => {
        if (j.error) setErr(j.error);
        else {
          setRows(j.data);
          setMeta({ cached: j.cached, stale: j.stale, at: j.fetchedAt });
        }
      })
      .catch(() => setErr("Network error. Try again."))
      .finally(() => setLoading(false));
  }, []);

  const list = rows
    .filter((r) => (tab === "buy" ? r.net_flow_24h_usd > 0 : r.net_flow_24h_usd < 0))
    .filter((r) => r.token_symbol.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (tab === "buy" ? b.net_flow_24h_usd - a.net_flow_24h_usd : a.net_flow_24h_usd - b.net_flow_24h_usd));

  return (
    <div className="shell">
      <main className="wrap section">
        <span className="tag">Powered by Nansen · Solana</span>
        <h2 style={{ marginTop: 12 }}>Beacon Intelligence</h2>
        <p className="muted" style={{ marginTop: -8 }}>What Smart Traders are buying and selling. Research first, then predict.</p>

        <div className="row" style={{ marginTop: 8 }}>
          <button className={"mini"} style={tab === "buy" ? { background: "#DDF33F", color: "#180C10" } : {}} onClick={() => setTab("buy")}>Buying</button>
          <button className={"mini"} style={tab === "sell" ? { background: "#DDF33F", color: "#180C10" } : {}} onClick={() => setTab("sell")}>Selling</button>
        </div>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search token (e.g. JUP)"
          style={{ width: "100%", margin: "14px 0", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 }}
        />

        {meta && (
          <p className="muted" style={{ fontSize: 13 }}>
            {meta.cached ? (meta.stale ? "Cached (stale, Nansen unavailable)" : "Cached") : "Live"} · updated {new Date(meta.at).toLocaleTimeString()}
          </p>
        )}

        {loading && <div className="empty"><p className="muted">Loading Smart Money data…</p></div>}
        {err && <div className="empty"><div className="ico">⚠️</div><p style={{ color: "#ff8a8a" }}>{err}</p></div>}
        {!loading && !err && list.length === 0 && <div className="empty"><p className="muted">No tokens match.</p></div>}

        <div className="grid">
          {list.map((r) => {
            const s = signal(r);
            const question = `Will ${r.token_symbol} trade higher in 7 days than it does today?`;
            return (
              <div className="card" key={r.token_address}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0 }}>{r.token_symbol}</h3>
                  <span style={{ color: s.c, fontWeight: 800, fontSize: 14 }}>{s.t}</span>
                </div>
                <p className="muted" style={{ fontSize: 14, margin: "10px 0" }}>
                  24h {fmt(r.net_flow_24h_usd)} · 7d {fmt(r.net_flow_7d_usd)} · 30d {fmt(r.net_flow_30d_usd)}<br />
                  {r.trader_count} Smart Traders
                </p>
                <Link className="btn btn-lime" style={{ padding: "10px 16px", fontSize: 14 }} href={"/create?q=" + encodeURIComponent(question)}>Predict on this</Link>
              </div>
            );
          })}
        </div>

        <p className="muted" style={{ fontSize: 12, marginTop: 20 }}>
          Source: Nansen Smart Money netflow (Smart Trader label). Signal is derived from 24h and 7d net flow only. Not financial advice.
        </p>
      </main>
      <BottomNav active="Research" />
    </div>
  );
}
