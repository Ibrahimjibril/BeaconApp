import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { readMarket } from "@/lib/pool";
import { feedFor, latestPrice } from "@/lib/pyth";

const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const fmt = (n: number) => n.toLocaleString("en-US", { maximumSignificantDigits: 6 });

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const wallet = String(b.wallet ?? "");
  const escrowId = String(b.escrowId ?? "");
  const asset = String(b.asset ?? "");
  const dir = String(b.direction ?? "");
  const target = Number(b.targetPrice);
  const endAt = Number(b.endAt);
  const RES = process.env.NEXT_PUBLIC_RESOLVER_ADDRESS;
  if (!RES) return NextResponse.json({ error: "Resolver is not configured." }, { status: 500 });
  if (!WALLET.test(wallet) || !/^\d{1,18}$/.test(escrowId)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!(await feedFor(asset).catch(() => null)) || (dir !== "above" && dir !== "below") || !(target > 0) || !Number.isInteger(endAt)) return NextResponse.json({ error: "Invalid price condition." }, { status: 400 });

  let m: any = null;
  for (let i = 0; i < 5 && !m; i++) {
    m = await readMarket(wallet, escrowId).catch(() => null);
    if (!m) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!m || m.creator !== wallet) return NextResponse.json({ error: "Pool was not found on Solana Devnet." }, { status: 400 });
  if (m.resolver !== RES) return NextResponse.json({ error: "Invalid resolver for this pool." }, { status: 400 });
  if (endAt <= m.joinDeadline || m.resolutionDeadline < endAt + 3600) return NextResponse.json({ error: "Invalid timing." }, { status: 400 });

  const question = `Will ${asset} be ${dir} $${fmt(target)} at ${new Date(endAt * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC?`;
  let start: number | null = null;
  try { start = (await latestPrice(asset)).price; } catch {}
  try {
    const { data, error } = await getDb().from("pools").insert({
      question, creator_wallet: wallet, creator_side: m.yes > 0 ? "YES" : "NO", stake_lamports: m.stake,
      min_players: m.min, max_players: m.max,
      join_deadline: new Date(m.joinDeadline * 1000).toISOString(),
      resolution_deadline: new Date(m.resolutionDeadline * 1000).toISOString(),
      end_at: new Date(endAt * 1000).toISOString(),
      asset, direction: dir, target_price: target, start_price: start, escrow_id: escrowId, pda: m.pda,
      create_sig: String(b.signature ?? ""), is_public: b.isPublic !== false,
    }).select("id").single();
    if (error) throw error;
    return NextResponse.json({ id: data.id, question });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not save pool. " + (e.message ?? "") }, { status: 500 });
  }
}

export async function GET(req: Request) {
  new URL(req.url);
  const { data } = await getDb().from("pools")
    .select("id,question,creator_side,stake_lamports,min_players,max_players,join_deadline,created_at")
    .eq("is_public", true).gt("join_deadline", new Date().toISOString())
    .order("created_at", { ascending: false }).limit(30);
  return NextResponse.json({ pools: data ?? [] });
}
