import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { readDuel } from "@/lib/escrow";
import { priceAt } from "@/lib/pyth";
import { botResolve } from "@/lib/bot";

const UUID = /^[0-9a-f-]{36}$/i;

// Anyone may call this. The outcome is computed from the Pyth price, never from user input.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();
  const { data: d } = await db.from("duels").select("*").eq("id", id).maybeSingle();
  if (!d || !d.asset || !d.escrow_id || !d.end_at) return NextResponse.json({ error: "This is not an automatic price duel." }, { status: 400 });
  const c: any = await readDuel(d.creator_wallet, d.escrow_id).catch(() => null);
  if (!c) return NextResponse.json({ error: "Could not read Solana state." }, { status: 502 });
  if (c.status === 2) return NextResponse.json({ done: true, outcome: c.outcomeYes ? "YES" : "NO", price: d.resolved_price });
  if (c.status !== 1) return NextResponse.json({ error: "This duel is not active." }, { status: 409 });
  const now = Math.floor(Date.now() / 1000);
  const endAt = Math.floor(new Date(d.end_at).getTime() / 1000);
  if (now < endAt + 15) return NextResponse.json({ error: "Too early. The price is checked at " + new Date(endAt * 1000).toUTCString() + "." }, { status: 409 });
  if (now > c.resolutionDeadline) return NextResponse.json({ error: "The result window has passed. Refunds are available." }, { status: 410 });
  try {
    const p = await priceAt(d.asset, endAt);
    const yes = d.direction === "above" ? p.price > d.target_price : p.price < d.target_price;
    const sig = await botResolve(d.creator_wallet, d.escrow_id, yes);
    await db.from("duels").update({
      status: "resolved", outcome: yes ? "YES" : "NO", resolved_price: p.price,
      resolved_at: new Date(p.publishTime * 1000).toISOString(), resolve_sig: sig,
    }).eq("id", id);
    return NextResponse.json({ done: true, outcome: yes ? "YES" : "NO", price: p.price, sig });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || "Could not resolve").slice(0, 180) }, { status: 502 });
  }
}
