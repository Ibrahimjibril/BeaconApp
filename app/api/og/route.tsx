import { getDb } from "@/lib/supabase";
import { ogCard } from "@/lib/og";

const UUID = /^[0-9a-f-]{36}$/i;
const price = (n: number) => "$" + n.toLocaleString("en-US", { maximumSignificantDigits: 6 });

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("k") === "p" ? "p" : "d";
  const id = sp.get("id") ?? "";
  let row: any = null;
  if (UUID.test(id)) {
    try {
      const cols = kind === "p" ? "question,stake_lamports,start_price,min_players,max_players" : "question,creator_side,stake_lamports,start_price";
      const r = await getDb().from(kind === "p" ? "pools" : "duels").select(cols).eq("id", id).maybeSingle();
      row = r.data;
    } catch {}
  }
  if (!row) return ogCard({ label: "Prediction", title: "Make Your Prediction Matter.", stats: [], cta: "Challenge your friends with one link." });
  const stats: { label: string; value: string; c?: string }[] = [];
  if (typeof row.start_price === "number") stats.push({ label: "Entry price", value: price(row.start_price) });
  stats.push({ label: kind === "p" ? "Stake per player" : "Stake", value: row.stake_lamports / 1e9 + " SOL" });
  if (kind === "p") stats.push({ label: "Players", value: "Min " + row.min_players + (row.max_players ? " · Max " + row.max_players : "") });
  else stats.push({ label: "Creator picked", value: row.creator_side, c: row.creator_side === "YES" ? "#DDF33F" : "#ff5c6c" });
  return ogCard({
    label: kind === "p" ? "Group prediction" : "Head-to-head prediction",
    title: row.question,
    stats,
    cta: kind === "p" ? "Pick YES or NO and join the pool." : "Think they are wrong? Take the other side.",
  });
}
