// @ts-nocheck
import { address, getAddressEncoder, getAddressDecoder, getProgramDerivedAddress, createSolanaRpc } from "@solana/kit";
import { RPC_URL, SYS } from "@/lib/escrow";

export const POOL_ID = "FP69EmfDy2YPZrwsWsZm49DKfMxM2CsUz1AsBBZNSELA";
const enc = new TextEncoder();
const rpc = () => createSolanaRpc(RPC_URL);
const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const u64 = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n), true); return b; };
const i64 = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigInt64(0, BigInt(n), true); return b; };
const u16 = (n) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, Number(n), true); return b; };
async function disc(name) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode("global:" + name));
  return new Uint8Array(h).slice(0, 8);
}

export async function marketPda(creator, id) {
  const [a] = await getProgramDerivedAddress({ programAddress: address(POOL_ID), seeds: [enc.encode("market"), getAddressEncoder().encode(address(creator)), u64(id)] });
  return a;
}
export async function partPda(market, user) {
  const [a] = await getProgramDerivedAddress({ programAddress: address(POOL_ID), seeds: [enc.encode("part"), getAddressEncoder().encode(address(market)), getAddressEncoder().encode(address(user))] });
  return a;
}

async function fetchAcc(addr) {
  const r = await rpc().getAccountInfo(addr, { encoding: "base64" }).send();
  if (!r.value || r.value.owner !== POOL_ID) return null;
  return Uint8Array.from(atob(r.value.data[0]), (c) => c.charCodeAt(0));
}

export async function readMarket(creator, id) {
  const pda = await marketPda(creator, BigInt(id));
  const d = await fetchAcc(pda);
  if (!d) return null;
  const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const dec = getAddressDecoder();
  let o = 8;
  const pk = () => { const a = dec.decode(d.slice(o, o + 32)); o += 32; return a; };
  const cr = pk(), resolver = pk();
  const mid = dv.getBigUint64(o, true); o += 8;
  const stake = Number(dv.getBigUint64(o, true)); o += 8;
  const min = dv.getUint16(o, true); o += 2;
  const max = dv.getUint16(o, true); o += 2;
  const joinDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const resolutionDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const status = d[o++];
  const outcomeYes = d[o++] === 1;
  const yes = dv.getUint16(o, true); o += 2;
  const no = dv.getUint16(o, true); o += 2;
  return { pda, creator: cr, resolver, id: mid.toString(), stake, min, max, joinDeadline, resolutionDeadline, status, outcomeYes, yes, no };
}

export async function readPart(market, user) {
  const pda = await partPda(market, user);
  const d = await fetchAcc(pda);
  if (!d) return null;
  return { yes: d[8 + 64] === 1, claimed: d[8 + 65] === 1 };
}

async function ixBase(name, accounts, extra) {
  return { programAddress: address(POOL_ID), accounts: accounts.map(([a, role]) => ({ address: address(a), role })), data: concat(await disc(name), extra || new Uint8Array(0)) };
}

export async function poolIxCreate({ creator, id, stake, minPlayers, maxPlayers, creatorYes, joinDeadline, resolutionDeadline, resolver }) {
  const market = await marketPda(creator, id);
  const part = await partPda(market, creator);
  const extra = concat(u64(id), u64(stake), u16(minPlayers), u16(maxPlayers), new Uint8Array([creatorYes ? 1 : 0]), i64(joinDeadline), i64(resolutionDeadline), getAddressEncoder().encode(address(resolver)));
  return ixBase("create_market", [[creator, 3], [market, 1], [part, 1], [SYS, 0]], extra);
}
export async function poolIxJoin(user, creator, id, yes) {
  const market = await marketPda(creator, BigInt(id));
  const part = await partPda(market, user);
  return ixBase("join_market", [[user, 3], [market, 1], [part, 1], [SYS, 0]], new Uint8Array([yes ? 1 : 0]));
}
export async function poolIxResolve(resolver, creator, id, yes) {
  const market = await marketPda(creator, BigInt(id));
  return ixBase("resolve_market", [[resolver, 2], [market, 1]], new Uint8Array([yes ? 1 : 0]));
}
export async function poolIxClaim(user, creator, id) {
  const market = await marketPda(creator, BigInt(id));
  const part = await partPda(market, user);
  return ixBase("claim_winnings", [[user, 3], [market, 1], [part, 1]]);
}
export async function poolIxRefund(user, creator, id) {
  const market = await marketPda(creator, BigInt(id));
  const part = await partPda(market, user);
  return ixBase("claim_refund", [[user, 3], [market, 1], [part, 1]]);
}

export function decodeMarket(d) {
  const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const dec = getAddressDecoder();
  let o = 8;
  const pk = () => { const a = dec.decode(d.slice(o, o + 32)); o += 32; return a; };
  const creator = pk(), resolver = pk();
  const id = dv.getBigUint64(o, true); o += 8;
  const stake = Number(dv.getBigUint64(o, true)); o += 8;
  const min = dv.getUint16(o, true); o += 2;
  const max = dv.getUint16(o, true); o += 2;
  const joinDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const resolutionDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const status = d[o++];
  const outcomeYes = d[o++] === 1;
  const yes = dv.getUint16(o, true); o += 2;
  const no = dv.getUint16(o, true); o += 2;
  return { creator, resolver, id: id.toString(), stake, min, max, joinDeadline, resolutionDeadline, status, outcomeYes, yes, no };
}

export function decodePart(d) {
  const dec = getAddressDecoder();
  return { market: dec.decode(d.slice(8, 40)), user: dec.decode(d.slice(40, 72)), yes: d[72] === 1, claimed: d[73] === 1 };
}
