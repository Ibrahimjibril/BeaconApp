<p align="center">
  <img src="public/brand/beacon-icon.svg" width="96" alt="BeaconApp logo" />
</p>

<h1 align="center">BeaconApp</h1>
<p align="center"><b>Make Your Prediction Matter.</b><br/>Research with Nansen Smart Money data, challenge friends, settle on Solana.</p>

## What it is

BeaconApp is a social prediction app on Solana Devnet. You research a token with Nansen Smart Money flow data, write a clear YES/NO prediction, and send a challenge link to a friend on WhatsApp or Telegram. Friends sign in with just an email, with no wallet extension or seed phrase.

## What works today

- Email sign-in with an embedded Solana wallet (Privy) and live Devnet SOL balance
- Beacon Intelligence: Nansen Smart Money netflow for Solana tokens (24h, 7d, 30d), a Bullish, Bearish or Mixed read derived only from that data, and a Live or Cached label. The API key stays server-side and responses are cached for 10 minutes
- Predict on this: one tap from a token to a pre-filled prediction
- Create a duel: question, side, stake, join deadline and resolution window, validated on the server and stored in Supabase
- Share and accept: shareable duel link (WhatsApp, Telegram, copy) and an opponent can sign in and accept

## Not live yet

- **On-chain escrow.** An Anchor program is written (create, join, cancel, resolve, claim winnings, claim refund, PDA custody, deadline checks, double-claim protection) and builds, but Devnet deployment is blocked by an sBPF version mismatch. No SOL is locked or paid out. Duels are challenge records, and the UI says so.
- Oracle-based resolution (planned: Pyth)
- Group pools, profiles, leaderboards

## Tech stack

Next.js (App Router, TypeScript), Privy, Supabase (PostgreSQL), Nansen API, Anchor (Rust), Vercel.

## Run locally

    git clone https://github.com/Ibrahimjibril/BeaconApp.git
    cd BeaconApp
    npm install
    npm run dev

Create a .env.local file with these variables:

    NEXT_PUBLIC_PRIVY_APP_ID=
    NANSEN_API_KEY=
    SUPABASE_URL=
    SUPABASE_SERVICE_ROLE_KEY=

Never commit keys. Server secrets are used only in API routes.

## Data attribution

Smart Money data is provided by the Nansen API (Powered by Nansen API). Signals are research aids, not financial advice.

## Roadmap

1. Deploy the escrow to Devnet with an sBPF-compatible toolchain
2. Oracle-based resolution (Pyth)
3. Group pools and public market discovery
4. Profiles, reputation and leaderboards

Devnet only. Not financial advice.
