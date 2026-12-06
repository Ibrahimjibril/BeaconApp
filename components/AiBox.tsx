// @ts-nocheck
"use client";
import { useState } from "react";
import Loader from "@/components/Loader";

export default function AiBox({ address }: { address: string }) {
  const [s, setS] = useState({ state: "idle", text: "", err: "" });
  function explain() {
    setS({ state: "loading", text: "", err: "" });
    fetch("/api/ai/explain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address }) })
      .then((r) => r.json())
      .then((j) => (j.error ? setS({ state: "error", text: "", err: j.error }) : setS({ state: "ok", text: j.text, err: "" })))
      .catch(() => setS({ state: "error", text: "", err: "Network error" }));
  }
  return (
    <div className="card" style={{ marginTop: 16, borderStyle: "dashed" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0 }}>AI explanation</h3><span className="chip c-plan">AI-generated</span>
      </div>
      {s.state === "idle" && (<>
        <p className="muted" style={{ fontSize: 14 }}>A plain-English explanation of the data above, written by AI from this data only.</p>
        <button className="btn btn-ghost" onClick={explain}>Explain with AI</button>
      </>)}
      {s.state === "loading" && <Loader />}
      {s.state === "error" && <p style={{ color: "#ff8a8a" }}>{s.err}</p>}
      {s.state === "ok" && <p style={{ whiteSpace: "pre-wrap", margin: "12px 0 0" }}>{s.text}</p>}
    </div>
  );
}
