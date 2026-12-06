// @ts-nocheck
"use client";

const compact = (n) => { const a = Math.abs(n); return a >= 1e9 ? (a / 1e9).toFixed(2) + "B" : a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "K" : a.toFixed(0); };
const signed = (n) => (n < 0 ? "-" : "+") + "$" + compact(n);

export default function Alerts({ rows, meta, onOpen }) {
  if (!rows.length || !meta) return null;
  const alerts = [];
  const acc = [...rows].sort((a, b) => b.net_flow_24h_usd - a.net_flow_24h_usd)[0];
  const dis = [...rows].sort((a, b) => a.net_flow_24h_usd - b.net_flow_24h_usd)[0];
  const rev = rows.filter((r) => r.net_flow_24h_usd * r.net_flow_7d_usd < 0)
    .sort((a, b) => Math.abs(b.net_flow_24h_usd) - Math.abs(a.net_flow_24h_usd))[0];
  if (acc && acc.net_flow_24h_usd > 0) alerts.push({ k: "Accumulation", c: "#DDF33F", r: acc, t: "Largest 24h Smart Money net buying: " + signed(acc.net_flow_24h_usd) + " (7d " + signed(acc.net_flow_7d_usd) + ")." });
  if (dis && dis.net_flow_24h_usd < 0) alerts.push({ k: "Distribution", c: "#ff8a8a", r: dis, t: "Largest 24h Smart Money net selling: " + signed(dis.net_flow_24h_usd) + " (7d " + signed(dis.net_flow_7d_usd) + ")." });
  if (rev) alerts.push({ k: "Reversal watch", c: "#F7EBDD", r: rev, t: "24h flow " + signed(rev.net_flow_24h_usd) + " and 7d flow " + signed(rev.net_flow_7d_usd) + " point in opposite directions." });
  if (!alerts.length) return null;
  return (
    <div style={{ margin: "6px 0 16px" }}>
      <h3 style={{ margin: "0 0 4px" }}>Smart Money alerts</h3>
      <p className="muted" style={{ fontSize: 13, margin: "0 0 10px" }}>
        Derived from Nansen net flow · data as of {new Date(meta.at).toLocaleTimeString()} · {meta.cached ? "Cached" : "Live"}
      </p>
      {alerts.map((a) => (
        <div className="card" key={a.k} onClick={() => onOpen(a.r)} style={{ cursor: "pointer", marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><b>{a.r.token_symbol}</b><span style={{ color: a.c, fontWeight: 800, fontSize: 14 }}>{a.k}</span></div>
          <p className="muted" style={{ fontSize: 14, margin: "6px 0 0" }}>{a.t}</p>
        </div>
      ))}
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>Wallet-level movements are not shown yet.</p>
    </div>
  );
}
