"use client";
import { useState } from "react";

export default function NetworkSwitch() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button className="netbtn" onClick={() => setOpen(!open)}>
        <span className="dot" /> Solana Devnet
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="netmenu">
          <button className="netitem" onClick={() => setOpen(false)}>
            <span>Solana Devnet</span><span className="chip c-live">Active</span>
          </button>
          <button className="netitem" style={{ opacity: 0.6, cursor: "not-allowed" }} onClick={() => setOpen(false)}>
            <span>Solana Mainnet</span><span className="chip c-plan">Soon</span>
          </button>
        </div>
      )}
    </div>
  );
}
