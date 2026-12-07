import { NextResponse } from "next/server";

const URL_ = "https://api.nansen.ai/api/v1/smart-money/netflow";
const TTL = 10 * 60 * 1000;
let cache: { t: number; data: any[] } | null = null;
const qcache = new Map<string, { t: number; data: any[] }>();

async function call(key: string, body: any) {
  const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify(body), cache: "no-store" });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.message || "Nansen " + r.status); }
  const j = await r.json();
  return (j.data ?? []) as any[];
}
const top = (dir: string) => ({
  chains: ["solana"],
  filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true },
  pagination: { page: 1, per_page: 25 },
  order_by: [{ field: "net_flow_24h_usd", direction: dir }],
});

export async function GET(req: Request) {
  const key = process.env.NANSEN_API_KEY;
  if (!key) return NextResponse.json({ error: "NANSEN_API_KEY is not set on the server." }, { status: 500 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();

  if (q) {
    if (!/^([A-Za-z0-9]{1,44}|0x[0-9a-fA-F]{40})$/.test(q)) return NextResponse.json({ error: "Enter a token symbol or address." }, { status: 400 });
    const term = q.length > 20 ? q : q.toUpperCase();
    const hit = qcache.get(term);
    if (hit && Date.now() - hit.t < TTL) return NextResponse.json({ data: hit.data, cached: true, fetchedAt: hit.t });
    try {
      const data = await call(key, {
        chains: ["all"],
        filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true, include_stablecoins: true, token_address: term },
        pagination: { page: 1, per_page: 25 },
        order_by: [{ field: "market_cap_usd", direction: "DESC" }],
      });
      if (qcache.size > 100) qcache.clear();
      qcache.set(term, { t: Date.now(), data });
      return NextResponse.json({ data, cached: false, fetchedAt: Date.now() });
    } catch (e: any) {
      if (hit) return NextResponse.json({ data: hit.data, cached: true, stale: true, fetchedAt: hit.t });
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
