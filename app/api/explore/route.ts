import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data } = await getDb()
    .from("duels")
    .select("id,question,creator_side,stake_lamports,join_deadline,created_at")
    .eq("is_public", true)
    .eq("status", "open")
    .gt("join_deadline", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(30);
  return NextResponse.json({ duels: data ?? [] });
}
