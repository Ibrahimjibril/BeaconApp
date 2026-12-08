"use client";
import { useEffect, useState } from "react";

const BASE = ["SOL", "BTC", "ETH"];
const fmtP = (p: number) => "$" + (p >= 1000 ? p.toLocaleString("en-US", { maximumFractionDigits: 0 }) : p >= 1 ? p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : p.toLocaleString("en-US", { maximumSignificantDigits: 4 }));

export default function PriceBoard({ active, onPick }: { active?: string; onPick?: (a: string) => void }) {
  const assets = active && !BASE.includes(active) ? [...BASE, active] : BASE;
  const [d, setD] = useState<Record<string, any>>({});
  const key = assets.join(",");

  useEffect(() => {
    let off = false;
    async function one(a: string) {
      try {
        const j = await (await fetch("/api/price?asset=" + a)).json();
        if (j.error) throw new Error(j.error);
        let ch: number | null = null;
        try {
          const at = Math.floor((Date.now() / 1000 - 86400) / 300) * 300;
          const o = await (await fetch("/api/price?asset=" + a + "&at=" + at)).json();
          if (typeof o.price === "number") ch = ((j.price - o.price) / o.price) * 100;
        } catch {}
        if (!off) setD((x) => ({ ...x, [a]: { price: j.price, ch } }));
      } catch (e: any) {
        if (!off) setD((x) => ({ ...x, [a]: { error: String(e.message || "n/a") } }));
      }
    }
    const load = () => key.split(",").forEach(one);
    load();
    const t = setInterval(load, 60000);
    return () => { off = true; clearInterval(t); };
  }, [key]);

  return (
    <div>
      <div className="pb" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))" }}>
        {assets.map((a) => {
          const x = d[a];
          const ch = x?.ch;
          const cls = typeof ch !== "number" ? "flat" : ch > 0 ? "up" : ch < 0 ? "dn" : "flat";
          return (
            <button key={a} className={"pc " + (active === a ? "sel" : "")} onClick={() => onPick && onPick(a)}>
              <div className="sym">{a}</div>
              <div className="px">{!x ? "…" : x.error ? "n/a" : fmtP(x.price)}</div>
              <span className={"ch " + cls}>{typeof ch === "number" ? (ch > 0 ? "▲ +" : ch < 0 ? "▼ " : "") + ch.toFixed(2) + "%" : "—"}</span>
            </button>
          );
        })}
      </div>
      <div className="muted" style={{ fontSize: 11, margin: "0 0 12px" }}>Prices by Pyth Network · 24h change</div>
    </div>
  );
}
