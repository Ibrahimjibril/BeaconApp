"use client";
import { useEffect, useState } from "react";

const fmtP = (p: number) => "$" + p.toLocaleString("en-US", { minimumFractionDigits: p >= 1000 ? 0 : 2, maximumFractionDigits: p >= 1000 ? 0 : 2 });

export default function PriceBoard({ active, onPick }: { active?: string; onPick?: (a: string) => void }) {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let off = false;
    const load = () => fetch("/api/prices").then((r) => r.json()).then((j) => { if (!off) { setD(j); setErr(false); } }).catch(() => { if (!off) setErr(true); });
    load();
    const t = setInterval(load, 60000);
    return () => { off = true; clearInterval(t); };
  }, []);
  if (err && !d) return null;
  const items: any[] = d?.items ?? ["SOL", "BTC", "ETH"].map((a) => ({ asset: a, loading: true }));
  return (
    <div>
      <div className="pb">
        {items.map((x) => {
          const ch = x.change24h;
          const cls = typeof ch !== "number" ? "flat" : ch > 0 ? "up" : ch < 0 ? "dn" : "flat";
          return (
            <button key={x.asset} className={"pc " + (active === x.asset ? "act" : "")} onClick={() => onPick && onPick(x.asset)}>
              <div className="sym">{x.asset}</div>
              <div className="px">{x.loading ? "…" : x.error ? "n/a" : fmtP(x.price)}</div>
              <span className={"ch " + cls}>
                {typeof ch === "number" ? (ch > 0 ? "▲ +" : ch < 0 ? "▼ " : "") + ch.toFixed(2) + "%" : "—"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="muted" style={{ fontSize: 11, margin: "0 0 12px" }}>Prices by Pyth Network · 24h change{d ? " · updated " + new Date(d.fetchedAt).toLocaleTimeString() : ""}</div>
    </div>
  );
}
