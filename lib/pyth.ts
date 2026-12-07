export const FEEDS: Record<string, string> = {
  SOL: "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  BTC: "e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
  ETH: "ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
};

function base() { return (process.env.PYTH_BASE_URL || "https://hermes.pyth.network").trim().replace(/\/+$/, ""); }
function hdr(): Record<string, string> {
  const k = (process.env.PYTH_API_KEY || "").trim().replace(/^Bearer\s+/i, "");
  if (!k) return {};
  if (/\s/.test(k)) throw new Error("PYTH_API_KEY must contain only the key, not a command");
  return { Authorization: "Bearer " + k };
}

function pick(j: any, id: string) {
  const p = (j?.parsed ?? []).find((x: any) => String(x.id).replace(/^0x/, "") === id);
  if (!p?.price) throw new Error("Price not available for this time");
  return { price: Number(p.price.price) * Math.pow(10, Number(p.price.expo)), publishTime: Number(p.price.publish_time) };
}

async function get(path: string, id: string) {
  const r = await fetch(base() + path + "ids%5B%5D=" + id + "&parsed=true", { headers: hdr(), cache: "no-store" });
  if (!r.ok) throw new Error("Price source returned " + r.status);
  return pick(await r.json(), id);
}

export async function latestPrice(asset: string) {
  const id = FEEDS[asset];
  if (!id) throw new Error("Unsupported asset");
  const p = await get("/v2/updates/price/latest?", id);
  if (Math.floor(Date.now() / 1000) - p.publishTime > 90) throw new Error("Price is stale");
  return p;
}

export async function priceAt(asset: string, ts: number) {
  const id = FEEDS[asset];
  if (!id) throw new Error("Unsupported asset");
  const p = await get("/v2/updates/price/" + ts + "?", id);
  if (p.publishTime < ts || p.publishTime - ts > 120) throw new Error("No fresh price near the end time");
  return p;
}
