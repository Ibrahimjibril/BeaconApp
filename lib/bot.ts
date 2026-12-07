// @ts-nocheck
import { createKeyPairFromBytes, getAddressFromPublicKey, getTransactionDecoder, signTransaction, getBase64EncodedWireTransaction, createSolanaRpc } from "@solana/kit";
import { buildTx, ixResolve, RPC_URL } from "@/lib/escrow";

export async function botResolve(creator: string, id: string, yes: boolean) {
  const raw = process.env.RESOLVER_SECRET_KEY;
  if (!raw) throw new Error("Resolver is not configured");
  const kp = await createKeyPairFromBytes(Uint8Array.from(JSON.parse(raw)));
  const me = await getAddressFromPublicKey(kp.publicKey);
  const bytes = await buildTx(me, [await ixResolve(me, creator, id, yes)]);
  const tx = getTransactionDecoder().decode(bytes);
  const signed = await signTransaction([kp], tx);
  const wire = getBase64EncodedWireTransaction(signed);
  return await createSolanaRpc(process.env.DEVNET_RPC_URL || RPC_URL).sendTransaction(wire, { encoding: "base64" }).send();
}

import { poolIxResolve } from "@/lib/pool";

export async function botResolvePool(creator: string, id: string, yes: boolean) {
  const raw = process.env.RESOLVER_SECRET_KEY;
  if (!raw) throw new Error("Resolver is not configured");
  const kp = await createKeyPairFromBytes(Uint8Array.from(JSON.parse(raw)));
  const me = await getAddressFromPublicKey(kp.publicKey);
  const bytes = await buildTx(me, [await poolIxResolve(me, creator, id, yes)]);
  const tx = getTransactionDecoder().decode(bytes);
  const signed = await signTransaction([kp], tx);
  const wire = getBase64EncodedWireTransaction(signed);
  return await createSolanaRpc(process.env.DEVNET_RPC_URL || RPC_URL).sendTransaction(wire, { encoding: "base64" }).send();
}
