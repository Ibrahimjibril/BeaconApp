import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data } = await getDb().from("pools").select("*").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ pool: data });
}
