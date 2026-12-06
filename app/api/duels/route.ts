import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { readDuel } from "@/lib/escrow";

const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const question = String(b.question ?? "").trim();
  const wallet = String(b.wallet ?? "");
  const escrowId = String(b.escrowId ?? "");
  const sig = String(b.signature ?? "");
  if (question.length < 10 || question.length > 200) return NextResponse.json({ error: "Question must be 10 to 200 characters." }, { status: 400 });
  if (!WALLET.test(wallet) || !/^\d{1,18}$/.test(escrowId)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  let chain: any = null;
  for (let i = 0; i < 5 && !chain; i++) {
    chain = await readDuel(wallet, escrowId).catch(() => null);
    if (!chain) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!chain || chain.creator !== wallet) return NextResponse.json({ error: "Escrow account was not found on Solana Devnet." }, { status: 400 });

  try {
    const { data, error } = await getDb().from("duels").insert({
      question,
      creator_wallet: wallet,
      creator_side: chain.creatorYes ? "YES" : "NO",
      stake_lamports: chain.stake,
      join_deadline: new Date(chain.joinDeadline * 1000).toISOString(),
      resolution_deadline: new Date(chain.resolutionDeadline * 1000).toISOString(),
      resolver_wallet: chain.resolver,
      escrow_id: escrowId,
      pda: chain.pda,
      create_sig: sig,
      is_public: b.isPublic !== false,
    }).select("id").single();
    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not save duel. " + (e.message ?? "") }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const w = new URL(req.url).searchParams.get("wallet") ?? "";
  if (!WALLET.test(w)) return NextResponse.json({ duels: [] });
  const { data } = await getDb()
    .from("duels")
    .select("id,question,creator_wallet,opponent_wallet,creator_side,stake_lamports,status,outcome,created_at")
    .or(`creator_wallet.eq.${w},opponent_wallet.eq.${w}`)
    .order("created_at", { ascending: false })
    .limit(50);
  return NextResponse.json({ duels: data ?? [] });
}
