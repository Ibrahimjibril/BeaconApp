// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Loader from "@/components/Loader";
import { explorerTx } from "@/lib/escrow";

const ago = (t: number) => { const s = Math.floor(Date.now() / 1000) - t; return s < 60 ? s + "s ago" : s < 3600 ? Math.floor(s / 60) + "m ago" : s < 86400 ? Math.floor(s / 3600) + "h ago" : Math.floor(s / 86400) + "d ago"; };

export default function TxList({ address, limit = 30 }) {
  const [tx, setTx] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!address) return;
    fetch("/api/history?wallet=" + address + "&limit=" + limit).then((r) => r.json())
      .then((j) => (j.error ? setErr(j.error) : setTx(j.items || []))).catch(() => setErr("Network busy. Try again."));
  }, [address, limit]);
  if (err) return <p style={{ color: "#ff8a8a" }}>{err}</p>;
  if (tx === null) return <Loader />;
  if (tx.length === 0) return <p className="muted">No transactions yet.</p>;
  return (
    <div>
      {tx.map((t) => (
        <a className="item" key={t.sig} href={explorerTx(t.sig)} target="_blank">
          <div><b>{t.sig.slice(0, 8)}…{t.sig.slice(-6)}</b><span className="muted" style={{ fontSize: 13 }}>{t.time ? ago(t.time) : "pending"}</span></div>
          <span className={t.ok ? "chip c-live" : "chip c-dev"}>{t.ok ? "Success" : "Failed"}</span>
        </a>
      ))}
    </div>
  );
}
