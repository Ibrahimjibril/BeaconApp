import { NextResponse } from "next/server";
import { latestPrice, priceAt, FEEDS } from "@/lib/pyth";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const a = (sp.get("asset") ?? "").toUpperCase();
  if (!FEEDS[a]) return NextResponse.json({ error: "Unsupported asset" }, { status: 400 });
  const at = Number(sp.get("at") ?? 0);
  try {
    const p = at > 0 ? await priceAt(a, at) : await latestPrice(a);
    return NextResponse.json({ asset: a, price: p.price, publishTime: p.publishTime });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || "Price source unavailable").slice(0, 120) }, { status: 502 });
  }
}
