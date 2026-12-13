export const FEEDS: Record<string, string> = {
  SOL: "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  BTC: "e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
  ETH: "ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
};
const lookup = new Map<string, string>();

function base() { return (process.env.PYTH_BASE_URL || "https://hermes.pyth.network").trim().replace(/\/+$/, ""); }
function hdr(): Record<string, string> {
  const k = (process.env.PYTH_API_KEY || "").trim().replace(/^Bearer\s+/i, "");
  if (!k) return {};
  if (/\s/.test(k)) throw new Error("PYTH_API_KEY must contain only the key, not a command");
  return { Authorization: "Bearer " + k };
}

async function api(path: string) {
  const r = await fetch(base() + path, { headers: hdr(), cache: "no-store" });
  if (!r.ok) throw new Error("Price source returned " + r.status);
  return r.json();
}

export async function feedFor(asset: string): Promise<string> {
  const a = asset.toUpperCase();
  if (!/^[A-Z0-9]{1,12}$/.test(a)) throw new Error("Invalid token symbol");
  if (FEEDS[a]) return FEEDS[a];
  const hit = lookup.get(a);
  if (hit) return hit;
  const list = await api("/v2/price_feeds?asset_type=crypto&query=" + encodeURIComponent(a));
  const arr: any[] = Array.isArray(list) ? list : [];
  const ok = arr.filter((x) => x?.attributes?.quote_currency === "USD" && String(x.attributes.base).toUpperCase() === a && String(x.attributes.symbol || "").startsWith("Crypto."));
  const pick = ok.find((x) => x.attributes.symbol === "Crypto." + a + "/USD") || ok[0];
  if (!pick?.id) throw new Error("No Pyth price feed for " + a);
  const id = String(pick.id).replace(/^0x/, "");
  lookup.set(a, id);
  return id;
}

function pick(j: any, id: string) {
  const p = (j?.parsed ?? []).find((x: any) => String(x.id).replace(/^0x/, "") === id);
  if (!p?.price) throw new Error("Price not available for this time");
  return { price: Number(p.price.price) * Math.pow(10, Number(p.price.expo)), publishTime: Number(p.price.publish_time) };
}

export async function latestPrice(asset: string) {
  const id = await feedFor(asset);
  const p = pick(await api("/v2/updates/price/latest?ids%5B%5D=" + id + "&parsed=true"), id);
  if (Math.floor(Date.now() / 1000) - p.publishTime > 90) throw new Error("Price is stale");
  return p;
}

export async function priceAt(asset: string, ts: number) {
  const id = await feedFor(asset);
  const p = pick(await api("/v2/updates/price/" + ts + "?ids%5B%5D=" + id + "&parsed=true"), id);
  if (p.publishTime < ts || p.publishTime - ts > 120) throw new Error("No fresh price near the end time");
  return p;
}

let feedList: { t: number; data: { s: string; n: string }[] } | null = null;

export async function listFeeds() {
  if (feedList && Date.now() - feedList.t < 6 * 3600 * 1000) return feedList.data;
  const list = await api("/v2/price_feeds?asset_type=crypto");
  const best = new Map<string, { s: string; n: string; id: string; exact: boolean }>();
  for (const x of Array.isArray(list) ? list : []) {
    const a = x?.attributes;
    if (!a || a.quote_currency !== "USD" || !String(a.symbol || "").startsWith("Crypto.")) continue;
    const base = String(a.base || "").toUpperCase();
    if (!/^[A-Z0-9]{1,12}$/.test(base) || !x.id) continue;
    const exact = a.symbol === "Crypto." + base + "/USD";
    const cur = best.get(base);
    if (!cur || (exact && !cur.exact)) {
      best.set(base, { s: base, n: String(a.description || base).replace(/\s*\/\s*US DOLLAR\s*$/i, ""), id: String(x.id).replace(/^0x/, ""), exact });
    }
  }
  const data = [...best.values()].sort((p, q) => p.s.localeCompare(q.s));
  data.forEach((d) => { if (!lookup.has(d.s)) lookup.set(d.s, d.id); });
  const out = data.map((d) => ({ s: d.s, n: d.n }));
  feedList = { t: Date.now(), data: out };
  return out;
}
