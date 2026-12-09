import { getDb } from "@/lib/supabase";

const SITE = "https://beacon-nu-ivory.vercel.app";
const UUID = /^[0-9a-f-]{36}$/i;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  new URL(req.url);
  const k = kind === "p" ? "p" : "d";
  let row: any = null;
  if (UUID.test(id)) {
    try {
      const r = await getDb().from(k === "p" ? "pools" : "duels").select("question,creator_side,stake_lamports").eq("id", id).maybeSingle();
      row = r.data;
    } catch {}
  }
  const share = SITE + "/s/" + k + "/" + id;
  const target = SITE + "/" + k + "/" + id;
  const stake = row ? row.stake_lamports / 1e9 : 0;
  const title = row ? row.question : "BeaconApp: Make Your Prediction Matter";
  const desc = row
    ? k === "p"
      ? "Group prediction on BeaconApp. " + stake + " SOL per player. Pick YES or NO."
      : "Creator picked " + row.creator_side + " with " + stake + " SOL. Take the other side on BeaconApp."
    : "Research, predict and challenge your friends on BeaconApp.";
  const img = SITE + "/api/og?k=" + k + "&id=" + encodeURIComponent(id);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="BeaconApp">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${share}"><meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}">
<meta http-equiv="refresh" content="0;url=${target}"></head>
<body style="background:#180C10;color:#F7EBDD;font-family:sans-serif"><p>Opening BeaconApp... <a style="color:#DDF33F" href="${target}">Open prediction</a></p>
<script>location.replace(${JSON.stringify(target)})</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=300" } });
}
