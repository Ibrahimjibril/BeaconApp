"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";

export default function DuelPage() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/duels/" + id)
      .then((r) => r.json())
      .then((j) => (j.duel ? setD(j.duel) : setErr(j.error || "Not found")))
      .catch(() => setErr("Network error"));
  }, [id]);

  const link = typeof window !== "undefined" ? window.location.href : "";
  const text = d ? `I predict ${d.creator_side}: "${d.question}" Think I'm wrong? Challenge me on BeaconApp.` : "";
  const other = d?.creator_side === "YES" ? "NO" : "YES";

  function copy() {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="shell">
      <main className="wrap section">
        {err && <div className="empty"><div className="ico">⚠️</div><p style={{ color: "#ff8a8a" }}>{err}</p><Link className="btn btn-ghost" href="/dashboard">Home</Link></div>}
        {!d && !err && <p className="muted">Loading…</p>}
        {d && (
          <>
            <span className="tag">Duel · {d.status}</span>
            <h2 style={{ marginTop: 12 }}>{d.question}</h2>
            <div className="card">
              <p style={{ margin: 0 }}>Creator picked <b style={{ color: "#DDF33F" }}>{d.creator_side}</b> with <b>{d.stake_lamports / 1e9} SOL</b></p>
              <p className="muted" style={{ fontSize: 14 }}>
                Joining closes: {new Date(d.join_deadline).toLocaleString()}<br />
                Result by: {new Date(d.resolution_deadline).toLocaleString()}
              </p>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                Escrow is not live yet. This is a challenge record; no SOL is locked.
              </p>
            </div>

            <button className="btn btn-lime" disabled style={{ marginTop: 16, opacity: 0.5 }}>Join with {other} (escrow coming next)</button>

            <h3 style={{ marginTop: 24 }}>Challenge a friend</h3>
            <div className="row" style={{ marginTop: 8 }}>
              <a className="btn btn-ghost" target="_blank" href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}>WhatsApp</a>
              <a className="btn btn-ghost" target="_blank" href={"https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text)}>Telegram</a>
              <button className="btn btn-ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
          </>
        )}
      </main>
      <BottomNav active="Create" />
    </div>
  );
}
