export function LogoIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="BeaconApp">
      <rect width="48" height="48" rx="14" fill="#650F25" />
      <path d="M24 9a10 10 0 0 0-5.5 18.3c.9.7 1.5 1.7 1.5 2.7v1h8v-1c0-1 .6-2 1.5-2.7A10 10 0 0 0 24 9Z" fill="#DDF33F" />
      <rect x="20" y="33" width="8" height="2.6" rx="1.3" fill="#F7EBDD" />
      <rect x="21.5" y="37" width="5" height="2.6" rx="1.3" fill="#F7EBDD" />
      <path d="M24 14v6m-4 0 4 4 4-4" stroke="#650F25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <LogoIcon size={size} />
      <span style={{ fontWeight: 800, fontSize: size * 0.6, letterSpacing: "-0.02em" }}>
        Beacon<span style={{ color: "#DDF33F" }}>App</span>
      </span>
    </span>
  );
}
