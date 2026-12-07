import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export async function GET(req: Request) {
  new URL(req.url);
  const { data } = await getDb()
    .from("duels")
    .select("id,question,creator_side,stake_lamports,status,is_public,join_deadline,created_at,asset")
    .order("created_at", { ascending: false })
    .limit(500);
  const rows: any[] = (data ?? []).filter((r: any) => r.asset);
  const now = Date.now();
  const open = rows.filter((r) => r.status === "open" && new Date(r.join_deadline).getTime() > now);
  const active = rows.filter((r) => r.status === "active");
  const lockedLamports = open.reduce((s, r) => s + r.stake_lamports, 0) + active.reduce((s, r) => s + 2 * r.stake_lamports, 0);
  const trending = open
    .filter((r) => r.is_public)
    .sort((a, b) => b.stake_lamports - a.stake_lamports)
    .slice(0, 5)
    .map((r) => ({ id: r.id, question: r.question, creator_side: r.creator_side, stake_lamports: r.stake_lamports, join_deadline: r.join_deadline }));
  return NextResponse.json({ total: rows.length, open: open.length, active: active.length, lockedLamports, trending });
}
