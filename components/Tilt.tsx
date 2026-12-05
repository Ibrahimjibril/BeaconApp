"use client";
import { useRef } from "react";

export default function Tilt({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(e: React.PointerEvent) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", -14 + x * 20 + "deg");
    el.style.setProperty("--rx", 8 - y * 16 + "deg");
  }
  function leave() {
    const el = ref.current;
    if (!el) return;
    el.style.removeProperty("--ry");
    el.style.removeProperty("--rx");
  }
  return <div ref={ref} className="lp-tilt" onPointerMove={move} onPointerLeave={leave}>{children}</div>;
}
