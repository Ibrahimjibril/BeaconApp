import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { readDuel } from "@/lib/escrow";

const UUID = /^[0-9a-f-]{36}$/i;
const NAMES = ["open", "active", "resolved", "cancelled"];

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();
  const { data: row } = await db.from("duels").select("*").eq("id", id).maybeSingle();
  if (!row || !row.escrow_id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const c: any = await readDuel(row.creator_wallet, row.escrow_id).catch(() => null);
  if (!c) return NextResponse.json({ error: "Chain read failed" }, { status: 502 });
  const patch: any = { status: NAMES[c.status] ?? row.status };
  if (c.hasOpponent) patch.opponent_wallet = c.opponent;
  if (c.status === 2) patch.outcome = c.outcomeYes ? "YES" : "NO";
  await db.from("duels").update(patch).eq("id", id);
  return NextResponse.json({ ok: true });
}
