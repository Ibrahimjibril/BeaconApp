import { NextResponse } from "next/server";

const TTL = 10 * 60 * 1000;
const cache = new Map<string, { t: number; text: string }>();
let calls: number[] = [];
const ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const SYSTEM = "You explain on-chain Smart Money data for a crypto prediction app. Use ONLY the data in the user message. Never invent numbers, prices, news or events. If something is missing, say so. Never promise profit and never say what will happen; describe what the data shows. Structure: one sentence summary, then bullish signals, bearish signals, and uncertainties, then suggest one objective YES/NO prediction question with a clear date. Plain English, under 180 words, no headings. End with: This is AI-generated analysis of the data shown, not financial advice.";

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "AI explanations are not configured on this server." }, { status: 503 });
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const a = String(b.address ?? "");
  if (!ADDR.test(a)) return NextResponse.json({ error: "Invalid token address" }, { status: 400 });

  const hit = cache.get(a);
  if (hit && Date.now() - hit.t < TTL) return NextResponse.json({ text: hit.text, cached: true, at: hit.t });
  const now = Date.now();
  calls = calls.filter((t) => now - t < TTL);
  if (calls.length >= 30) return NextResponse.json({ error: "AI is busy. Try again in a few minutes." }, { status: 429 });

  const origin = new URL(req.url).origin;
  const [nf, hh]: any[] = await Promise.all([
    fetch(origin + "/api/nansen/netflow").then((r) => r.json()).catch(() => null),
    fetch(origin + "/api/nansen/history?address=" + a).then((r) => r.json()).catch(() => null),
  ]);
  const row = nf?.data?.find((x: any) => x.token_address === a);
  if (!row) return NextResponse.json({ error: "No Smart Money data is available for this token right now." }, { status: 404 });
  const hist = (hh?.data ?? []).map((d: any) => ({ date: d.date, value_usd: d.value_usd, holders: d.holders_count, change_24h: d.balance_24h_percent_change }));
  const context = JSON.stringify({
    token: row.token_symbol,
    net_flow_usd: { "24h": row.net_flow_24h_usd, "7d": row.net_flow_7d_usd, "30d": row.net_flow_30d_usd },
    smart_traders: row.trader_count,
    market_cap_usd: row.market_cap_usd ?? null,
    holdings_history_14d: hist,
    data_time: new Date(nf.fetchedAt).toISOString(),
  });

  calls.push(now);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.AI_MODEL || "claude-sonnet-5-5", max_tokens: 450, system: SYSTEM, messages: [{ role: "user", content: "Data:\n" + context }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message || "AI error " + r.status);
    const text = (j.content ?? []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("\n").trim();
    if (!text) throw new Error("Empty AI response");
    cache.set(a, { t: Date.now(), text });
    return NextResponse.json({ text, cached: false, at: Date.now() });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || "AI request failed").slice(0, 160) }, { status: 502 });
  }
}
