// @ts-nocheck
"use client";
import { useState } from "react";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import { SUPPORTED } from "@/lib/assets";

const fmtP = (p: number) => "$" + (p >= 1000 ? p.toLocaleString("en-US", { maximumFractionDigits: 0 }) : p >= 1 ? p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : p.toLocaleString("en-US", { maximumSignificantDigits: 4 }));

export default function Markets() {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<any>(null);
  const [px, setPx] = useState<any>({ state: "idle" });

  async function open(it: any) {
    setSel(it);
    setPx({ state: "loading" });
    try {
      const j = await (await fetch("/api/price?asset=" + it.s)).json();
      if (j.error) throw new Error(j.error);
      let ch: number | null = null;
      try {
        const at = Math.floor((Date.now() / 1000 - 86400) / 300) * 300;
        const o = await (await fetch("/api/price?asset=" + it.s + "&at=" + at)).json();
        if (typeof o.price === "number") ch = ((j.price - o.price) / o.price) * 100;
      } catch {}
      setPx({ state: "ok", price: j.price, ch, at: j.publishTime });
    } catch (e: any) {
      setPx({ state: "error", err: String(e.message || "Price unavailable") });
    }
  }

  const term = q.trim().toUpperCase();
  const shown = SUPPORTED.filter((x) => !term || x.s.includes(term) || x.n.toUpperCase().includes(term));
  const cls = typeof px.ch !== "number" ? "flat" : px.ch > 0 ? "up" : px.ch < 0 ? "dn" : "flat";

  return (
    <div className="shell">
      <main className="wrap section">
        <Link href="/explore" className="muted" style={{ fontSize: 14 }}>← Explore</Link>
        <h2 style={{ margin: "8px 0 4px" }}>Markets</h2>
        <p className="muted" style={{ margin: "0 0 12px" }}>The {SUPPORTED.length} crypto assets you can predict on. Results are decided automatically from the Pyth price. Tap one to see its price.</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search (e.g. SUI, Solana)" style={{ width: "100%", margin: "0 0 12px", padding: 14, borderRadius: 14, border: "1px solid var(--line)", background: "var(--card)", color: "var(--cream)", fontSize: 16 }} />
        {shown.length === 0 && <div className="empty"><p className="muted">No supported token matches “{q.trim()}”.</p></div>}
        {shown.map((x: any) => (
          <div className="item" key={x.s} onClick={() => open(x)} style={{ cursor: "pointer" }}>
            <div><b>{x.s}</b><span className="muted" style={{ fontSize: 13 }}>{x.n}</span></div>
            <span style={{ color: "#DDF33F", fontWeight: 700, fontSize: 14 }}>View →</span>
          </div>
        ))}
        <p className="muted" style={{ fontSize: 12, marginTop: 16 }}>Prices by Pyth Network. Stocks, metals and currencies are not offered because their markets close. Not financial advice.</p>
      </main>
      <BottomNav active="Explore" />

      {sel && (
        <div className="fs-sheet">
          <div className="fs-top">
            <button className="mini" onClick={() => setSel(null)}>← Back</button>
            <b style={{ fontSize: 18 }}>{sel.s}</b>
            <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>{sel.n}</span>
          </div>
          <div className="wrap" style={{ paddingTop: 20 }}>
            {px.state === "loading" && <Loader />}
            {px.state === "error" && <div className="empty"><p style={{ color: "#ff8a8a" }}>{px.err}</p></div>}
            {px.state === "ok" && (
              <>
                <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{fmtP(px.price)}</div>
                <div style={{ margin: "8px 0" }}>
                  <span className={"chip " + cls}>{typeof px.ch === "number" ? (px.ch > 0 ? "▲ +" : px.ch < 0 ? "▼ " : "") + px.ch.toFixed(2) + "%" : "—"}</span>
                  <span className="muted" style={{ fontSize: 13, marginLeft: 8 }}>24h</span>
                </div>
                <p className="muted" style={{ fontSize: 13 }}>Updated {new Date(px.at * 1000).toLocaleTimeString()} · Price by Pyth Network</p>
              </>
            )}
            <div className="row">
              <Link className="btn btn-ghost" href={"/intelligence?q=" + encodeURIComponent(sel.s)}>Smart Money data</Link>
            </div>
            <p className="muted" style={{ fontSize: 12 }}>Smart Money data is shown only for tokens Nansen tracks. Predictions on this token settle automatically from the Pyth price. Not financial advice.</p>
          </div>
          <div className="fs-bar">
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSel(null)}>Back</button>
            <Link className="btn btn-lime" style={{ flex: 2, textAlign: "center" }} href={"/create?asset=" + encodeURIComponent(sel.s)}>Predict on this</Link>
          </div>
        </div>
      )}
    </div>
  );
}
