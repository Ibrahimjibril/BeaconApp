import { NextResponse } from "next/server";

const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const w = sp.get("wallet") ?? "";
  if (!WALLET.test(w)) return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 12));
  const url = process.env.DEVNET_RPC_URL || "https://api.devnet.solana.com";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSignaturesForAddress", params: [w, { limit }] }),
      cache: "no-store",
    });
    const j = await r.json();
    if (j.error || !Array.isArray(j.result)) throw new Error("rpc");
    return NextResponse.json({ items: j.result.map((x: any) => ({ sig: x.signature, time: x.blockTime, ok: !x.err, status: x.confirmationStatus })) });
  } catch {
    return NextResponse.json({ error: "Network busy. Try again." }, { status: 502 });
  }
}
