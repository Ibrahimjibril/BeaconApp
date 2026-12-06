import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(req: Request) {
  const w = new URL(req.url).searchParams.get("wallet") ?? "";
  if (!WALLET.test(w)) return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  const url = process.env.DEVNET_RPC_URL || "https://api.devnet.solana.com";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [w, { commitment: "confirmed" }] }),
      cache: "no-store",
    });
    const j = await r.json();
    if (j.error || typeof j.result?.value !== "number") throw new Error("rpc");
    return NextResponse.json({ sol: j.result.value / 1e9, at: Date.now() });
  } catch {
    return NextResponse.json({ error: "Network busy. Try again." }, { status: 502 });
  }
}
