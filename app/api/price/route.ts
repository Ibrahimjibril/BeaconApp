import { NextResponse } from "next/server";
import { latestPrice, FEEDS } from "@/lib/pyth";

export async function GET(req: Request) {
  const a = (new URL(req.url).searchParams.get("asset") ?? "").toUpperCase();
  if (!FEEDS[a]) return NextResponse.json({ error: "Unsupported asset" }, { status: 400 });
  try {
    const p = await latestPrice(a);
    return NextResponse.json({ asset: a, price: p.price, publishTime: p.publishTime });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || "Price source unavailable").slice(0, 120) }, { status: 502 });
  }
}
