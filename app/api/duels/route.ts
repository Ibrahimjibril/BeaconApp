import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }

  const question = String(b.question ?? "").trim();
  const side = b.side;
  const wallet = String(b.wallet ?? "");
  const stake = Number(b.stakeSol);
  const joinHours = Number(b.joinHours);
  const resDays = Number(b.resolutionDays);

  if (question.length < 10 || question.length > 200) return NextResponse.json({ error: "Question must be 10 to 200 characters." }, { status: 400 });
  if (side !== "YES" && side !== "NO") return NextResponse.json({ error: "Choose YES or NO." }, { status: 400 });
  if (!WALLET.test(wallet)) return NextResponse.json({ error: "Invalid wallet." }, { status: 400 });
  if (!(stake >= 0.01 && stake <= 5)) return NextResponse.json({ error: "Stake must be 0.01 to 5 SOL." }, { status: 400 });
  if (![1, 6, 24, 48].includes(joinHours)) return NextResponse.json({ error: "Invalid join deadline." }, { status: 400 });
  if (![1, 3, 7].includes(resDays)) return NextResponse.json({ error: "Invalid resolution deadline." }, { status: 400 });

  const join = new Date(Date.now() + joinHours * 3600_000);
  const resolve = new Date(join.getTime() + resDays * 86400_000);

  try {
    const { data, error } = await getDb()
      .from("duels")
      .insert({
        question,
        creator_wallet: wallet,
        creator_side: side,
        stake_lamports: Math.round(stake * 1_000_000_000),
        join_deadline: join.toISOString(),
        resolution_deadline: resolve.toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not save duel. " + (e.message ?? "") }, { status: 500 });
  }
}
