// @ts-nocheck
import {
  address, getAddressEncoder, getAddressDecoder, getProgramDerivedAddress, createSolanaRpc,
  pipe, createTransactionMessage, setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions,
  compileTransaction, getTransactionEncoder,
} from "@solana/kit";

export const PROGRAM_ID = "DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr";
export const RPC_URL = "https://api.devnet.solana.com";
export const SYS = "11111111111111111111111111111111";
const enc = new TextEncoder();
const rpc = () => createSolanaRpc(RPC_URL);

export const explorerAddr = (a: string) => `https://explorer.solana.com/address/${a}?cluster=devnet`;
export const explorerTx = (s: string) => `https://explorer.solana.com/tx/${s}?cluster=devnet`;

const concat = (...a) => {
  const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of a) { o.set(x, p); p += x.length; }
  return o;
};
const u64 = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n), true); return b; };
const i64 = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigInt64(0, BigInt(n), true); return b; };
async function disc(name) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode("global:" + name));
  return new Uint8Array(h).slice(0, 8);
}

export async function duelPda(creator, id) {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(PROGRAM_ID),
    seeds: [enc.encode("duel"), getAddressEncoder().encode(address(creator)), u64(id)],
  });
  return pda;
}

export function decodeDuel(d) {
  const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const dec = getAddressDecoder();
  let o = 8;
  const pk = () => { const a = dec.decode(d.slice(o, o + 32)); o += 32; return a; };
  const creator = pk(), opponent = pk(), resolver = pk();
  const id = dv.getBigUint64(o, true); o += 8;
  const stake = dv.getBigUint64(o, true); o += 8;
  const creatorYes = d[o++] === 1;
  const joinDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const resolutionDeadline = Number(dv.getBigInt64(o, true)); o += 8;
  const status = d[o++];
  const outcomeYes = d[o++] === 1;
  const paid = d[o++] === 1;
  const creatorClaimed = d[o++] === 1;
  const opponentClaimed = d[o++] === 1;
  return { creator, opponent, resolver, id: id.toString(), stake: Number(stake), creatorYes,
    joinDeadline, resolutionDeadline, status, outcomeYes, paid, creatorClaimed, opponentClaimed,
    hasOpponent: opponent !== SYS };
}

export async function readDuel(creator, id) {
  const pda = await duelPda(creator, BigInt(id));
  const r = await rpc().getAccountInfo(pda, { encoding: "base64" }).send();
  if (!r.value || r.value.owner !== PROGRAM_ID) return null;
  const bytes = Uint8Array.from(atob(r.value.data[0]), (c) => c.charCodeAt(0));
  return { pda, ...decodeDuel(bytes) };
}

async function ixBase(name, accounts, extra) {
  return {
    programAddress: address(PROGRAM_ID),
    accounts: accounts.map(([a, role]) => ({ address: address(a), role })),
    data: concat(await disc(name), extra || new Uint8Array(0)),
  };
}

export async function ixCreate({ creator, id, stake, creatorYes, joinDeadline, resolutionDeadline, resolver }) {
  const pda = await duelPda(creator, id);
  const extra = concat(u64(id), u64(stake), new Uint8Array([creatorYes ? 1 : 0]),
    i64(joinDeadline), i64(resolutionDeadline), getAddressEncoder().encode(address(resolver)));
  return ixBase("create_duel", [[creator, 3], [pda, 1], [SYS, 0]], extra);
}
export async function ixJoin(joiner, creator, id) {
  const pda = await duelPda(creator, BigInt(id));
  return ixBase("join_duel", [[joiner, 3], [pda, 1], [SYS, 0]]);
}
export async function ixCancel(creator, id) {
  const pda = await duelPda(creator, BigInt(id));
  return ixBase("cancel_duel", [[creator, 2], [pda, 1]]);
}
export async function ixResolve(resolver, creator, id, yes) {
  const pda = await duelPda(creator, BigInt(id));
  return ixBase("resolve_duel", [[resolver, 2], [pda, 1]], new Uint8Array([yes ? 1 : 0]));
}
export async function ixClaimWinnings(winner, creator, id) {
  const pda = await duelPda(creator, BigInt(id));
  return ixBase("claim_winnings", [[winner, 3], [pda, 1]]);
}
export async function ixClaimRefund(owner, creator, id) {
  const pda = await duelPda(creator, BigInt(id));
  return ixBase("claim_refund", [[owner, 3], [owner, 1], [pda, 1]]);
}

export async function buildTx(feePayer, instructions) {
  const { value: bh } = await rpc().getLatestBlockhash().send();
  return pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(address(feePayer), tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(bh, tx),
    (tx) => appendTransactionMessageInstructions(instructions, tx),
    (tx) => compileTransaction(tx),
    (tx) => new Uint8Array(getTransactionEncoder().encode(tx))
  );
}

export async function ixTransfer(from, to, lamports) {
  return {
    programAddress: address(SYS),
    accounts: [{ address: address(from), role: 3 }, { address: address(to), role: 1 }],
    data: concat(new Uint8Array([2, 0, 0, 0]), u64(lamports)),
  };
}
