import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { decodeDuel, PROGRAM_ID } from "@/lib/escrow";
import { decodeMarket, decodePart, POOL_ID } from "@/lib/pool";

const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const bytes = (b64: string) => Uint8Array.from(Buffer.from(b64, "base64"));

async function rpc(method: string, params: any[]) {
  const url = process.env.DEVNET_RPC_URL || "https://api.devnet.solana.com";
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), cache: "no-store" });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || "rpc");
  return j.result;
}
const gpa = (program: string, filters: any[]) => rpc("getProgramAccounts", [program, { encoding: "base64", filters }]);

export async function GET(req: Request) {
  const w = new URL(req.url).searchParams.get("wallet") ?? "";
  if (!WALLET.test(w)) return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  const now = Math.floor(Date.now() / 1000);
  const items: any[] = [];
  const cands: any[] = [];
  let locked = 0, winnings = 0, refunds = 0;
  try {
    const [dc, dop, parts] = await Promise.all([
      gpa(PROGRAM_ID, [{ dataSize: 143 }, { memcmp: { offset: 8, bytes: w } }]),
      gpa(PROGRAM_ID, [{ dataSize: 143 }, { memcmp: { offset: 40, bytes: w } }]),
      gpa(POOL_ID, [{ dataSize: 75 }, { memcmp: { offset: 40, bytes: w } }]),
    ]);

    const seen = new Set<string>();
    for (const a of [...dc, ...dop]) {
      if (seen.has(a.pubkey)) continue;
      seen.add(a.pubkey);
      const c: any = decodeDuel(bytes(a.account.data[0]));
      const isC = c.creator === w, isO = c.hasOpponent && c.opponent === w;
      if (!isC && !isO) continue;
      const claimed = isC ? c.creatorClaimed : c.opponentClaimed;
      const creatorWins = c.creatorYes === c.outcomeYes;
      let action = "", lamports = 0;
      if (c.status === 2) {
        if (((creatorWins && isC) || (!creatorWins && isO)) && !c.paid) { action = "win"; lamports = 2 * c.stake; }
      } else if (c.status === 0) {
        if (isC && !c.creatorClaimed) { if (now > c.joinDeadline) { action = "refund"; lamports = c.stake; } else locked += c.stake; }
      } else if (c.status === 3) {
        if (isC && !c.creatorClaimed) { action = "refund"; lamports = c.stake; }
      } else if (c.status === 1) {
        if (!claimed) { if (now > c.resolutionDeadline) { action = "refund"; lamports = c.stake; } else locked += c.stake; }
        if (now <= c.resolutionDeadline) cands.push({ kind: "duel", id: c.id, creator: c.creator });
      }
      if (action) items.push({ kind: "duel", action, lamports, creator: c.creator, id: c.id, key: "d" + a.pubkey });
    }

    const parsed = parts.map((p: any) => ({ pubkey: p.pubkey, part: decodePart(bytes(p.account.data[0])) }));
    const keys = [...new Set(parsed.map((p: any) => p.part.market))].slice(0, 100) as string[];
    if (keys.length) {
      const res = await rpc("getMultipleAccounts", [keys, { encoding: "base64" }]);
      const markets: Record<string, any> = {};
      keys.forEach((k, i) => { const v = res.value[i]; if (v && v.owner === POOL_ID) markets[k] = decodeMarket(bytes(v.data[0])); });
      for (const p of parsed) {
        const m = markets[p.part.market];
        if (!m || p.part.claimed) continue;
        const total = m.yes + m.no;
        const valid = total >= m.min && m.yes > 0 && m.no > 0;
        let action = "", lamports = 0;
        if (m.status === 1) {
          if (p.part.yes === m.outcomeYes) { const winners = m.outcomeYes ? m.yes : m.no; action = "win"; lamports = Math.floor((m.stake * total) / winners); }
        } else if (m.status === 0) {
          if ((now > m.joinDeadline && !valid) || now > m.resolutionDeadline) { action = "refund"; lamports = m.stake; } else locked += m.stake;
          if (valid && now > m.joinDeadline && now <= m.resolutionDeadline) cands.push({ kind: "pool", id: m.id, creator: m.creator });
        }
        if (action) items.push({ kind: "pool", action, lamports, creator: m.creator, id: m.id, key: "p" + p.pubkey });
      }
    }

    for (const it of items) { if (it.action === "win") winnings += it.lamports; else refunds += it.lamports; }

    const ids = [...new Set([...items, ...cands].map((i) => i.id))];
    const due: any[] = [];
    if (ids.length) {
      const db = getDb();
      const [a, b] = await Promise.all([
        db.from("duels").select("id,question,creator_wallet,escrow_id,end_at").in("escrow_id", ids),
        db.from("pools").select("id,question,creator_wallet,escrow_id,end_at").in("escrow_id", ids),
      ]);
      const rowOf = (kind: string, it: any) => ((kind === "duel" ? a.data : b.data) ?? []).find((r: any) => r.escrow_id === it.id && r.creator_wallet === it.creator);
      for (const it of items) {
        const row = rowOf(it.kind, it);
        it.question = row ? row.question : "Prediction that was not saved in the app";
        it.href = row ? (it.kind === "duel" ? "/d/" : "/p/") + row.id : null;
      }
      const sd = new Set<string>();
      for (const c of cands) {
        const r = rowOf(c.kind, c);
        if (r?.end_at && now >= Math.floor(new Date(r.end_at).getTime() / 1000) + 15 && !sd.has(c.kind + r.id)) { sd.add(c.kind + r.id); due.push({ kind: c.kind, id: r.id }); }
      }
    }
    return NextResponse.json({ items, due, locked, winnings, refunds, at: Date.now() });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not read Solana right now. Try again." }, { status: 502 });
  }
}
