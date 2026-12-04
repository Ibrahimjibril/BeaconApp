import Link from "next/link";

const items = [
  { href: "/dashboard", i: "🏠", t: "Home" },
  { href: "/explore", i: "🔎", t: "Explore" },
  { href: "/create", i: "＋", t: "Create", plus: true },
  { href: "/intelligence", i: "📊", t: "Research" },
  { href: "/dashboard", i: "👤", t: "Profile" },
];

export default function BottomNav({ active = "Home" }: { active?: string }) {
  return (
    <nav className="bottomnav">
      {items.map((x) => (
        <Link
          key={x.t}
          href={x.href}
          className={(x.plus ? "plus " : "") + (active === x.t ? "on" : "")}
        >
          <span className="i">{x.i}</span>
          {x.t}
        </Link>
      ))}
    </nav>
  );
}
