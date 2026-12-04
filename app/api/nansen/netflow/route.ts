import { NextResponse } from "next/server";

const URL_ = "https://api.nansen.ai/api/v1/smart-money/netflow";
const TTL = 10 * 60 * 1000;
let cache: { t: number; data: any[] } | null = null;

async function call(key: string, direction: "ASC" | "DESC") {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify({
      chains: ["solana"],
      filters: {
        include_smart_money_labels: ["Smart Trader"],
        include_native_tokens: true,
      },
      pagination: { page: 1, per_page: 25 },
      order_by: [{ field: "net_flow_24h_usd", direction }],
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error("Nansen " + r.status);
  const j = await r.json();
  return j.data as any[];
}

export async function GET() {
  const key = process.env.NANSEN_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "NANSEN_API_KEY is not set on the server." }, { status: 500 });
  }
  if (cache && Date.now() - cache.t < TTL) {
    return NextResponse.json({ data: cache.data, cached: true, fetchedAt: cache.t });
  }
  try {
    const [buy, sell] = await Promise.all([call(key, "DESC"), call(key, "ASC")]);
    const seen = new Set<string>();
    const data = [...buy, ...sell].filter((x) => {
      if (seen.has(x.token_address)) return false;
      seen.add(x.token_address);
      return true;
    });
    cache = { t: Date.now(), data };
    return NextResponse.json({ data, cached: false, fetchedAt: cache.t });
  } catch (e: any) {
    if (cache) {
      return NextResponse.json({ data: cache.data, cached: true, stale: true, fetchedAt: cache.t });
    }
    return NextResponse.json({ error: e.message || "Nansen request failed" }, { status: 502 });
  }
}
