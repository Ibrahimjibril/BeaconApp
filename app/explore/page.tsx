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
    fetch("/api/explore").then((r) => r.json()).then((j) => setList(j.duels || [])).catch(() => setList([]));
  }, []);
  return (
    <div className="shell">
      <main className="wrap section">
        <h2 style={{ margin: "0 0 4px" }}>Explore</h2>
        <Pulse />
        <h3 style={{ margin: "0 0 4px" }}>Open predictions</h3>
        <p className="muted" style={{ margin: "0 0 12px" }}>Public predictions you can join.</p>
        {list === null && <Loader />}
        {list && list.length === 0 && (
          <div className="empty"><h3 style={{ margin: "0 0 4px" }}>Nothing open right now</h3><p className="muted">Be the first to create one.</p><Link href="/create" className="btn btn-lime">Create</Link></div>
        )}
        {list && list.map((d) => (
          <Link href={"/d/" + d.id} className="item" key={d.id}>
            <div><b>{d.question}</b><span className="muted" style={{ fontSize: 13 }}>Creator picked {d.creator_side} · {d.stake_lamports / 1e9} SOL</span></div>
            <span className="chip c-live">{left(d.join_deadline)}</span>
          </Link>
        ))}
      </main>
      <BottomNav active="Explore" />
    </div>
  );
}
