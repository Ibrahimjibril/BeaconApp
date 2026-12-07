import { NextResponse } from "next/server";
import { latestPrice, priceAt } from "@/lib/pyth";

const L = new Map<string, { t: number; v: any }>();
const H = new Map<string, any>();

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const a = (sp.get("asset") ?? "").toUpperCase();
  if (!/^[A-Z0-9]{1,12}$/.test(a)) return NextResponse.json({ error: "Invalid token symbol" }, { status: 400 });
  const at = Number(sp.get("at") ?? 0);
  try {
    let p: any;
    if (at > 0) {
      const k = a + ":" + at;
      p = H.get(k);
      if (!p) { p = await priceAt(a, at); if (H.size > 300) H.clear(); H.set(k, p); }
    } else {
      const hit = L.get(a);
      if (hit && Date.now() - hit.t < 30000) p = hit.v;
      else { p = await latestPrice(a); L.set(a, { t: Date.now(), v: p }); }
    }
    return NextResponse.json({ asset: a, price: p.price, publishTime: p.publishTime });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || "Price source unavailable").slice(0, 120) }, { status: 502 });
  }
}
