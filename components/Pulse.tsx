// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const sol = (l: number) => (l / 1e9).toFixed(2);

export default function Pulse() {
  const [p, setP] = useState<any>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { fetch("/api/pulse").then((r) => r.json()).then(setP).catch(() => setErr(true)); }, []);
  if (err) return null;
  return (
    <div style={{ margin: "0 0 18px" }}>
      <h3 style={{ margin: "0 0 10px" }}>Beacon Pulse</h3>
      <div className="tiles">
        <div className="tile"><b>{p ? p.open : "…"}</b><span>Open to join</span></div>
        <div className="tile"><b>{p ? p.active : "…"}</b><span>Active duels</span></div>
        <div className="tile"><b>{p ? sol(p.lockedLamports) : "…"}</b><span>SOL locked now</span></div>
        <div className="tile"><b>{p ? p.total : "…"}</b><span>Duels created</span></div>
      </div>
      {p && p.trending.length > 0 && (
        <>
          <div className="muted" style={{ fontSize: 13, margin: "14px 0 0" }}>Trending: largest open public duels</div>
          {p.trending.map((d) => (
            <Link href={"/d/" + d.id} className="item" key={d.id}>
              <div><b>{d.question}</b><span className="muted" style={{ fontSize: 13 }}>Creator picked {d.creator_side} · {sol(d.stake_lamports)} SOL</span></div>
              <span className="chip c-live">Join</span>
            </Link>
          ))}
        </>
      )}
      <p className="muted" style={{ fontSize: 12 }}>Counts come from BeaconApp records and are refreshed when duels are opened.</p>
    </div>
  );
}
