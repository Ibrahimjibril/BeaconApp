import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const URL_ = "https://api.nansen.ai/api/v1/smart-money/historical-holdings";
const TTL = 10 * 60 * 1000;
const cache = new Map<string, { t: number; data: any[] }>();
const ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function GET(req: Request) {
  const key = process.env.NANSEN_API_KEY;
  if (!key) return NextResponse.json({ error: "NANSEN_API_KEY is not set on the server." }, { status: 500 });
  const a = new URL(req.url).searchParams.get("address") ?? "";
  if (!ADDR.test(a)) return NextResponse.json({ error: "Invalid token address" }, { status: 400 });
  const hit = cache.get(a);
  if (hit && Date.now() - hit.t < TTL) return NextResponse.json({ data: hit.data, cached: true, fetchedAt: hit.t });
  try {
    const r = await fetch(URL_, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key },
      body: JSON.stringify({
        date_range: { from: day(Date.now() - 13 * 864e5), to: day(Date.now()) },
        chains: ["solana"],
        filters: { include_smart_money_labels: ["Smart Trader"], include_native_tokens: true, token_address: a },
        pagination: { page: 1, per_page: 30 },
        order_by: [{ field: "date", direction: "ASC" }],
      }),
      cache: "no-store",
    });
    if (!r.ok) { const t = await r.json().catch(() => ({})); throw new Error(t.message || "Nansen " + r.status); }
    const j = await r.json();
    const data = j.data ?? [];
    cache.set(a, { t: Date.now(), data });
    return NextResponse.json({ data, cached: false, fetchedAt: Date.now() });
  } catch (e: any) {
    if (hit) return NextResponse.json({ data: hit.data, cached: true, stale: true, fetchedAt: hit.t });
    return NextResponse.json({ error: String(e.message || "Nansen request failed").slice(0, 160) }, { status: 502 });
  }
}
