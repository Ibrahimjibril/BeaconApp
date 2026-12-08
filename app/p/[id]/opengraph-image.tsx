import { getDb } from "@/lib/supabase";
import { ogCard } from "@/lib/og";

export const alt = "BeaconApp group prediction";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let row: any = null;
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    try {
      const r = await getDb().from("pools").select("question,creator_side,stake_lamports,min_players,max_players").eq("id", id).maybeSingle();
      row = r.data;
    } catch {}
  }
  if (!row) return ogCard({ label: "Group prediction", title: "Make Your Prediction Matter.", chips: [], cta: "Challenge your friends with one link." });
  return ogCard({
    label: "Group prediction",
    title: row.question,
    chips: [
      { t: row.stake_lamports / 1e9 + " SOL per player" },
      { t: "Min " + row.min_players + (row.max_players ? " · Max " + row.max_players : " · No limit") },
    ],
    cta: "Pick YES or NO and join the pool.",
  });
}
