import { NextResponse } from "next/server";
import { listFeeds, FEEDS } from "@/lib/pyth";

export async function GET(req: Request) {
  new URL(req.url);
  try {
    const items = await listFeeds();
    if (!items.length) throw new Error("empty");
    return NextResponse.json({ count: items.length, items });
  } catch {
    return NextResponse.json({ count: 3, partial: true, items: Object.keys(FEEDS).map((s) => ({ s, n: s })) });
  }
}
