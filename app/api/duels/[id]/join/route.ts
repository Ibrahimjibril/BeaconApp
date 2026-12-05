import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;
const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const wallet = String(b.wallet ?? "");
  if (!UUID.test(id) || !WALLET.test(wallet)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const db = getDb();
  const { data: d } = await db.from("duels").select("*").eq("id", id).maybeSingle();
  if (!d) return NextResponse.json({ error: "Duel not found" }, { status: 404 });
  if (d.status !== "open") return NextResponse.json({ error: "This duel already has an opponent." }, { status: 409 });
  if (new Date(d.join_deadline) < new Date()) return NextResponse.json({ error: "Joining has closed." }, { status: 409 });
  if (d.creator_wallet === wallet) return NextResponse.json({ error: "You cannot join your own duel." }, { status: 400 });

  const { data, error } = await db
    .from("duels")
    .update({ opponent_wallet: wallet, status: "accepted" })
    .eq("id", id)
    .eq("status", "open")
    .select("id");
  if (error) return NextResponse.json({ error: "Could not save." }, { status: 500 });
  if (!data || data.length === 0) return NextResponse.json({ error: "Someone else just joined." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
