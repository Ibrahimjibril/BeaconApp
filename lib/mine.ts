const K = "beacon_mine";

export function getMine(): string[] {
  try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; }
}
export function remember(id: string) {
  try {
    const l = getMine();
    if (!l.includes(id)) { l.unshift(id); localStorage.setItem(K, JSON.stringify(l.slice(0, 50))); }
  } catch {}
}
export function duelsUrl(w: string) {
  return "/api/duels?wallet=" + w + "&ids=" + getMine().join(",");
}
