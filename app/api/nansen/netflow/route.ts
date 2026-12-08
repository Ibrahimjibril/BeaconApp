import { NextResponse } from "next/server";

const URL_ = "https://api.nansen.ai/api/v1/smart-money/netflow";
const TTL = 10 * 60 * 1000;
let cache: { t: number; data: any[] } | null = null;
let dir: { t: number; data: any[] } | null = null;
const acache = new Map<string, { t: number; data: any[] }>();
const ADDR = /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;

async function call(key: string, body: any) {
  const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify(body), cache: "no-store" });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.message || "Nansen " + r.status); }
  const j = await r.json();
  return (j.data ?? []) as any[];
}
const top = (dirn: string) => ({
  chains: ["solana"],
  filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true },
  pagination: { page: 1, per_page: 25 },
  order_by: [{ field: "net_flow_24h_usd", direction: dirn }],
});
const big = (chains: string[]) => ({
  chains,
  filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true, include_stablecoins: true },
  pagination: { page: 1, per_page: 500 },
  order_by: [{ field: "market_cap_usd", direction: "DESC" }],
});

async function directory(key: string) {
  if (dir && Date.now() - dir.t < TTL) return dir;
  try {
    const [a, b] = await Promise.all([call(key, big(["solana"])), call(key, big(["all"]))]);
    const seen = new Set<string>();
    const data: any[] = [];
    for (const x of [...a, ...b]) { const k = (x.chain || "") + ":" + x.token_address; if (seen.has(k)) continue; seen.add(k); data.push(x); }
    dir = { t: Date.now(), data };
    return dir;
  } catch (e) { if (dir) return dir; throw e; }
}

export async function GET(req: Request) {
  const key = process.env.NANSEN_API_KEY;
  if (!key) return NextResponse.json({ error: "NANSEN_API_KEY is not set on the server." }, { status: 500 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();

  if (q) {
    try {
      if (ADDR.test(q)) {
        const hit = acache.get(q);
        if (hit && Date.now() - hit.t < TTL) return NextResponse.json({ data: hit.data, cached: true, fetchedAt: hit.t });
        const data = await call(key, { chains: ["all"], filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true, include_stablecoins: true, token_address: q }, pagination: { page: 1, per_page: 25 }, order_by: [{ field: "market_cap_usd", direction: "DESC" }] });
        if (acache.size > 100) acache.clear();
        acache.set(q, { t: Date.now(), data });
        return NextResponse.json({ data, cached: false, fetchedAt: Date.now() });
      }
      if (!/^[A-Za-z0-9.$_-]{2,20}$/.test(q)) return NextResponse.json({ error: "Enter a token symbol or address." }, { status: 400 });
      const d = await directory(key);
      const t = q.toUpperCase();
      const exact = (x: any) => (String(x.token_symbol).toUpperCase() === t ? 1 : 0);
      const data = d.data
        .filter((x) => String(x.token_symbol).toUpperCase().includes(t))
        .sort((a, b) => exact(b) - exact(a) || (b.market_cap_usd || 0) - (a.market_cap_usd || 0))
        .slice(0, 25);
      return NextResponse.json({ data, cached: Date.now() - d.t > 5000, fetchedAt: d.t });
    } catch (e: any) {
      return NextResponse.json({ error: String(e.message || "Nansen request failed").slice(0, 160) }, { status: 502 });
    }
  }

  if (cache && Date.now() - cache.t < TTL) return NextResponse.json({ data: cache.data, cached: true, fetchedAt: cache.t });
  try {
    const [buy, sell] = await Promise.all([call(key, top("DESC")), call(key, top("ASC"))]);
    const seen = new Set<string>();
    const data = [...buy, ...sell].filter((x) => { if (seen.has(x.token_address)) return false; seen.add(x.token_address); return true; });
    cache = { t: Date.now(), data };
    return NextResponse.json({ data, cached: false, fetchedAt: cache.t });
  } catch (e: any) {
    if (cache) return NextResponse.json({ data: cache.data, cached: true, stale: true, fetchedAt: cache.t });
    return NextResponse.json({ error: String(e.message || "Nansen request failed").slice(0, 160) }, { status: 502 });
  }
}
