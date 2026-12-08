import { ImageResponse } from "next/og";

type Chip = { t: string; c?: string };

export function ogCard(o: { label: string; title: string; chips: Chip[]; cta: string }) {
  const title = o.title.length > 118 ? o.title.slice(0, 115) + "..." : o.title;
  const big = title.length > 70 ? 54 : 64;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#180C10", padding: 56, color: "#F7EBDD" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 48 48">
              <rect width="48" height="48" rx="14" fill="#650F25" />
              <path d="M24 9a10 10 0 0 0-5.5 18.3c.9.7 1.5 1.7 1.5 2.7v1h8v-1c0-1 .6-2 1.5-2.7A10 10 0 0 0 24 9Z" fill="#DDF33F" />
              <rect x="20" y="33" width="8" height="2.6" rx="1.3" fill="#F7EBDD" />
              <rect x="21.5" y="37" width="5" height="2.6" rx="1.3" fill="#F7EBDD" />
            </svg>
            <div style={{ display: "flex", marginLeft: 18, fontSize: 40, fontWeight: 700 }}>
              <span>Beacon</span>
              <span style={{ color: "#DDF33F" }}>App</span>
            </div>
          </div>
          <div style={{ display: "flex", padding: "10px 22px", borderRadius: 99, background: "#650F25", fontSize: 24 }}>Solana Devnet</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", color: "#DDF33F", fontSize: 26, letterSpacing: 4, textTransform: "uppercase", marginBottom: 18 }}>{o.label}</div>
          <div style={{ display: "flex", fontSize: big, fontWeight: 700, lineHeight: 1.12 }}>{title}</div>
          <div style={{ display: "flex", marginTop: 28 }}>
            {o.chips.map((c) => (
              <div key={c.t} style={{ display: "flex", padding: "10px 22px", borderRadius: 99, border: "2px solid " + (c.c || "rgba(247,235,221,0.35)"), color: c.c || "#F7EBDD", fontSize: 28, marginRight: 14 }}>{c.t}</div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ display: "flex", color: "rgba(247,235,221,0.75)" }}>{o.cta}</div>
          <div style={{ display: "flex", color: "#DDF33F" }}>beacon-nu-ivory.vercel.app</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
