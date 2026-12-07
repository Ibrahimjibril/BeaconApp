// @ts-nocheck
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";
import BottomNav from "@/components/BottomNav";
import Loader from "@/components/Loader";
import WalletExtras from "@/components/WalletExtras";
import TxList from "@/components/TxList";
import { duelsUrl } from "@/lib/mine";

export default function Activity() {
  const { ready, authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const sw = wallets.find((w) => w.standardWallet?.name === "Privy") ?? wallets[0];
  const address = sw?.address;
  const [duels, setDuels] = useState<any[]>([]);

  useEffect(() => {
    if (address) fetch(duelsUrl(address)).then((r) => r.json()).then((j) => setDuels(j.duels || [])).catch(() => {});
  }, [address]);

  const shell = (c: any) => (<div className="shell"><main className="wrap section">{c}</main><BottomNav active="Home" /></div>);
  if (!ready) return shell(<Loader />);
  if (!authenticated) return shell(<div className="empty"><p className="muted">Sign in to see your activity.</p><button className="btn btn-lime" onClick={login}>Sign in</button></div>);

  return shell(<>
    <Link href="/dashboard" className="muted" style={{ fontSize: 14 }}>← Home</Link>
    <h2 style={{ margin: "8px 0 12px" }}>Activity</h2>
    <h3 style={{ margin: "0 0 8px" }}>Needs your attention</h3>
    <WalletExtras address={address} duels={duels} />
    <h3 style={{ margin: "0 0 4px" }}>Your duels</h3>
    {duels.length === 0 ? <p className="muted">No duels yet.</p> : duels.slice(0, 10).map((d) => (
      <Link href={"/d/" + d.id} className="item" key={d.id}>
        <div><b>{d.question}</b><span className="muted" style={{ fontSize: 13 }}>{d.creator_wallet === address ? "You picked " + d.creator_side : "You took " + (d.creator_side === "YES" ? "NO" : "YES")} · {d.stake_lamports / 1e9} SOL</span></div>
        <span className="chip c-dev">{d.status}</span>
      </Link>
    ))}
    <h3 style={{ margin: "20px 0 4px" }}>All transactions</h3>
    <p className="muted" style={{ fontSize: 13, margin: "0 0 6px" }}>Every transaction of your wallet on Solana Devnet. Tap one to verify it on Explorer.</p>
    <TxList address={address} limit={30} />
  </>);
}
