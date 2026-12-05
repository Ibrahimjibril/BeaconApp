// @ts-nocheck
"use client";
import { PrivyProvider } from "@privy-io/react-auth";
import { createSolanaRpc, createSolanaRpcSubscriptions } from "@solana/kit";

const rpcs = {
  "solana:devnet": {
    rpc: createSolanaRpc("https://api.devnet.solana.com"),
    rpcSubscriptions: createSolanaRpcSubscriptions("wss://api.devnet.solana.com"),
  },
};

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      config={{
        loginMethods: ["email", "google"],
        appearance: { theme: "dark", accentColor: "#DDF33F" },
        embeddedWallets: { solana: { createOnLogin: "users-without-wallets" } },
        solana: { rpcs },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
