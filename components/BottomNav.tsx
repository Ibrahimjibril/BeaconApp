import Link from "next/link";

const P = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const icons: Record<string, React.ReactNode> = {
  Home: <svg {...P}><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>,
  Explore: <svg {...P}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>,
  Create: <svg {...P} strokeWidth={2.4}><path d="M12 5v14M5 12h14" /></svg>,
  Research: <svg {...P}><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>,
  Profile: <svg {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
};

const items = [
  { href: "/dashboard", t: "Home" },
  { href: "/explore", t: "Explore" },
  { href: "/create", t: "Create", plus: true },
  { href: "/intelligence", t: "Research" },
  { href: "/dashboard", t: "Profile" },
];

export default function BottomNav({ active = "Home" }: { active?: string }) {
  return (
    <nav className="bottomnav">
      {items.map((x) => (
        <Link key={x.t} href={x.href} className={(x.plus ? "plus " : "") + (active === x.t ? "on" : "")}>
          <span className="i">{icons[x.t]}</span>
          {x.t}
        </Link>
      ))}
    </nav>
  );
}
