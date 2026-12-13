// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import Pulse from "@/components/Pulse";

const left = (t: string) => {
  const s = Math.max(0, Math.floor((new Date(t).getTime() - Date.now()) / 1000));
  return s >= 3600 ? Math.floor(s / 3600) + "h left" : s >= 60 ? Math.floor(s / 60) + "m left" : s + "s left";
};

export default function Explore() {
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => {
    Promise.all([
      fetch("/api/explore").then((r) => r.json()).catch(() => ({})),
      fetch("/api/pools").then((r) => r.json()).catch(() => ({})),
    ]).then(([a, b]) => {
      const all = [...(a.duels || []).map((d) => ({ ...d, kind: "d" })), ...(b.pools || []).map((d) => ({ ...d, kind: "p" }))];
      all.sort((x, y) => (y.created_at > x.created_at ? 1 : -1));
      setList(all);
    });
  }, []);
  return (
    <div className="shell">
      <main className="wrap section">
        <h2 style={{ margin: "0 0 10px" }}>Explore</h2>
        <Link href="/markets" className="card" style={{ display: "block", margin: "0 0 16px" }}>
          <b>Browse all tokens</b>
          <div className="muted" style={{ fontSize: 13 }}>Prices for every token with a Pyth feed. Tap one to predict on it.</div>
        </Link>
        <Pulse />
        <h3 style={{ margin: "0 0 4px" }}>Open predictions</h3>
        <p className="muted" style={{ margin: "0 0 12px" }}>Public predictions you can join.</p>
        {list === null && <Loader />}
        {list && list.length === 0 && (
          <div className="empty"><h3 style={{ margin: "0 0 4px" }}>Nothing open right now</h3><p className="muted">Be the first to create one.</p><Link href="/create" className="btn btn-lime">Create</Link></div>
        )}
        {list && list.map((d) => (
          <Link href={(d.kind === "p" ? "/p/" : "/d/") + d.id} className="item" key={d.kind + d.id}>
            <div>
              <b>{d.question}</b>
              <span className="muted" style={{ fontSize: 13 }}>
                {d.kind === "p" ? "Group · min " + d.min_players + (d.max_players ? " · max " + d.max_players : "") : "Head-to-head · creator picked " + d.creator_side} · {d.stake_lamports / 1e9} SOL
              </span>
            </div>
            <span className="chip c-live">{left(d.join_deadline)}</span>
          </Link>
        ))}
      </main>
      <BottomNav active="Explore" />
    </div>
  );
}
