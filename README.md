<p align="center">
  <img src="public/brand/beacon-icon.svg" width="96" alt="BeaconApp logo" />
</p>

<h1 align="center">BeaconApp</h1>
<p align="center"><b>Make Your Prediction Matter.</b><br/>Research with Smart Money data, challenge a friend with one link, settle on Solana.</p>

<p align="center">
  <a href="https://beacon-nu-ivory.vercel.app">Live app</a> ·
  <a href="https://explorer.solana.com/address/DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr?cluster=devnet">Escrow program on Explorer</a>
</p>

<p align="center">
  <img alt="Network" src="https://img.shields.io/badge/network-Solana%20Devnet-DDF33F?labelColor=650F25" />
  <img alt="Escrow" src="https://img.shields.io/badge/escrow-Anchor%20program-DDF33F?labelColor=650F25" />
  <img alt="Status" src="https://img.shields.io/badge/status-unaudited%20test%20release-DDF33F?labelColor=650F25" />
</p>

## What is BeaconApp?

BeaconApp is a social prediction app on Solana. You research a token with Smart Money data, write a clear YES/NO prediction, lock a stake in an on-chain escrow, and send a challenge link to a friend on WhatsApp, Telegram or X.

Your friend signs in with just an email (no wallet extension, no seed phrase), takes the other side, and a neutral referee reports the result. The winner claims the pot.

BeaconApp runs on **Solana Devnet**, a test network. Test SOL has no monetary value.

## How it works

1. **Research.** Open a token in Beacon Intelligence and see what Smart Traders are buying and selling.
2. **Predict.** Write a YES/NO question, choose your side, set your stake, name a referee, and choose Public or Private.
3. **Lock.** Your stake moves into the escrow program. BeaconApp servers never hold it.
4. **Challenge.** Share the link. Your friend signs in and locks an equal stake on the opposite side.
5. **Settle.** The referee reports YES or NO before the deadline. The winner claims the whole pot.
6. **Refund.** If nobody joins in time, or the referee does not report in time, stakes can be reclaimed.

## Status at a glance

| Area | State |
| --- | --- |
| Email login and embedded Solana wallet (Privy) | Live |
| Wallet balance, Send and Receive (Devnet) | Live |
| Beacon Intelligence (Nansen Smart Money data) | Live |
| Create, join and cancel duels with escrow | Deployed on Devnet |
| Referee result, claim winnings, claim refund | Deployed on Devnet |
| Public Explore and unlisted links | Live |
| Beacon Pulse (live counts and trending open duels) | Live |
| Smart Money alerts (derived from Nansen net flow) | Live |
| AI explanation (needs `ANTHROPIC_API_KEY` on the server) | Live when configured |
| Wallet: escrow summary and transaction history | Live |
| Group predictions | Soon |
| Invite-only predictions | Soon |
| Automatic price resolution (Pyth) | Soon |
| Win record on Profile | Live |
| USDC and USDT stakes | Soon |
| Mainnet | Soon |
| Independent security audit | Not done |

## Features

- **Email sign-in with an embedded Solana wallet** (Privy). No extension and no seed phrase.
- **Wallet:** balance, Send, Receive and copy address on Solana Devnet.
- **Beacon Intelligence:** Smart Money net flows and a 14-day holdings history for Solana tokens, with a plain Bullish, Bearish or Mixed read.
- **Create a prediction:** question, side, stake, Public or Private, referee and timing.
- **Share:** one tap to X, WhatsApp, Telegram, or copy the link.
- **Duel page:** join, report the result (referee), claim winnings, claim refund, cancel. Every action links to a transaction on Solana Explorer.
- **Explore:** open public duels that anyone can join.
- **Profile:** settled, won, lost and win rate, counted from duels settled on Solana.
- **Stake token:** SOL today. USDC and USDT are marked Soon.

## Architecture

```mermaid
flowchart LR
  U[User on phone or web] --> N[Next.js app on Vercel]
  N --> P[Privy: email login and embedded wallet]
  N --> A[API routes]
  A --> S[(Supabase: duel records)]
  A --> NA[Nansen API: Smart Money data]
  P -- signs --> E[Escrow program on Solana Devnet]
  A -- reads and verifies --> E
```

- **The chain is the source of truth.** Duel status, stakes, deadlines and payouts are read from the escrow account on Solana.
- **The database stores only what the chain cannot:** the question text and whether a duel is public or private.
- **The server verifies before it saves.** A new duel is stored only after its escrow account is found on Devnet and matches the creator.
- **Secrets stay on the server.** The Nansen key and the database key are never sent to the browser.

## Escrow program

- **Program ID:** `DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr` on Solana Devnet ([view on Explorer](https://explorer.solana.com/address/DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr?cluster=devnet))
- **Source:** [`escrow/src/lib.rs`](escrow/src/lib.rs), written with Anchor and built for sBPF v3.
- **Fees:** none. The whole pot goes to the winner.

| Instruction | Who calls it | What it does |
| --- | --- | --- |
| `create_duel` | Creator | Creates the duel account and locks the creator's stake. The referee must not be the creator. |
| `join_duel` | Opponent | Locks an equal stake before the join deadline. The creator and the referee cannot join. One opponent only. |
| `cancel_duel` | Creator | Cancels the duel while nobody has joined. |
| `resolve_duel` | Referee | Reports YES or NO while the duel is active and before the result deadline. |
| `claim_winnings` | Winner | Pays the whole pot to the winner, once. |
| `claim_refund` | Creator or opponent | Returns your own stake when a refund condition is met. |

**Refund conditions**

- Nobody joined and the join deadline has passed: the creator can claim a full refund.
- The creator cancelled while the duel was open: the creator can claim a full refund.
- The duel is active but the referee did not report before the result deadline: both sides can claim their own stake.

**Safety properties**

- Funds sit in a program-derived account (seeds: `duel`, creator, id). Only the program's instructions can move them.
- Every instruction checks who signed it.
- No double payouts: winnings and each refund have a claimed flag.
- Amounts use checked arithmetic.
- Deadlines are enforced on-chain by the Solana clock, not by the user interface.

**Know before you use it**

- The program is **unaudited** and **upgradeable** (the deployer wallet is the upgrade authority). It is a Devnet test release.
- The referee is **trusted to report honestly**. The program stops the referee from being a party and from taking funds, but it cannot check real-world outcomes.
- Each duel account keeps a small rent deposit (about 0.002 SOL) that is not reclaimed yet.
- The app limits stakes to 0.01 to 5 SOL. The program itself only requires a non-zero stake.

## Beacon Intelligence

Beacon Intelligence uses two Nansen API endpoints on Solana, filtered to the Smart Trader label:

- **Smart Money Netflows** (`/api/v1/smart-money/netflow`): net flow per token over 24 hours, 7 days and 30 days, and the number of Smart Traders.
- **Smart Money Historical Holdings** (`/api/v1/smart-money/historical-holdings`): daily snapshots of what Smart Traders hold, for the last 14 days.

How the signal works: **Bullish** when both the 24 hour and 7 day net flows are positive, **Bearish** when both are negative, **Mixed** otherwise. It uses net flow only.

Responses are cached on the server for 10 minutes and labelled **Live** or **Cached**. The API key never reaches the browser, and Research requires sign-in. Powered by the Nansen API. This is a research aid, not financial advice.

## Try it in 5 minutes

You need three accounts (three emails): **A** creator, **B** opponent, **C** referee.

1. Sign in as A, B and C. On each Dashboard, copy the wallet address.
2. Get Devnet SOL for A and B (and a little for C) from [faucet.solana.com](https://faucet.solana.com) (choose Devnet).
3. As **A**, open Create, paste C's address as referee, choose the 5 minute join window and the 10 minute result window, then lock the stake.
4. As **B**, open A's link and join.
5. As **C**, open the link and report YES or NO.
6. The winner taps **Claim winnings**.
7. Refund test: as A, create another duel and let nobody join. After the join window, tap **Claim refund**.

## Run locally

Requirements: Node.js 20 or newer, a Privy app, a Supabase project and a Nansen API key.

```bash
git clone https://github.com/Ibrahimjibril/BeaconApp.git
cd BeaconApp
npm install
npm run dev
```

Create a `.env.local` file:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Privy app ID (public). |
| `NANSEN_API_KEY` | Nansen API key (server only). |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service key (server only). |
| `DEVNET_RPC_URL` | Optional. A Devnet RPC URL to avoid public rate limits. |
| `ANTHROPIC_API_KEY` | Optional. Enables AI explanations (server only). |
| `AI_MODEL` | Optional. Overrides the default AI model. |

In the Privy dashboard, enable email login and Solana embedded wallets, and add your app's domain to the allowed origins.

Create the table in the Supabase SQL editor:

```sql
create table duels (id uuid primary key default gen_random_uuid(), question text not null, creator_wallet text not null, creator_side text not null check (creator_side in ('YES','NO')), stake_lamports bigint not null check (stake_lamports > 0), join_deadline timestamptz not null, resolution_deadline timestamptz not null, status text not null default 'open', opponent_wallet text, escrow_id text, resolver_wallet text, pda text, create_sig text, is_public boolean not null default true, outcome text, created_at timestamptz not null default now());
alter table duels enable row level security;
create unique index duels_escrow_uq on duels (creator_wallet, escrow_id);
```

Row Level Security is on with no public policies. All reads and writes go through the server.

## Deploy

**The app (Vercel).** Import the repository, add the environment variables above, then add the deployed domain to Privy's allowed origins. Redeploy after changing variables.

**The escrow (GitHub Actions).** The workflow `Deploy escrow to Devnet` builds the program with `cargo build-sbf --arch v3` (Agave 4.3.0), creates a new program ID, and deploys it with a Devnet wallet.

- Repository secrets: `DEVNET_DEPLOYER_KEYPAIR` (a Devnet wallet that holds a few SOL) and optionally `DEVNET_RPC_URL`.
- Each run creates a **new** program ID. After deploying, update `PROGRAM_ID` in `lib/escrow.ts`.

## Security

- No secrets are committed to this repository.
- The Nansen key and the Supabase service key are used only in server routes.
- The database has Row Level Security enabled with no public policies.
- The server checks the escrow account on Solana before saving a duel.
- **Unlisted** duels are never returned by listing endpoints (Explore, Pulse, wallet lookups). They can be opened only through their random link: anyone who has the link can open the page, and the escrow program cannot restrict who joins. Invite-only access is not available yet.
- If you find a security issue, please contact the maintainer through GitHub before disclosing it publicly.

## Known limitations

- Devnet only. Test funds have no value.
- SOL only. USDC and USDT are not available yet.
- Head-to-head duels only. Group predictions are not available yet.
- Results are reported by a referee. Automatic price resolution (Pyth) is not available yet.
- AI explanations are generated from the Nansen data shown and are not financial advice.
- The escrow program is unaudited and upgradeable.
- The referee is trusted to report honestly. There is no automatic price oracle yet.
- Nansen data is cached for up to 10 minutes.
- The free public Devnet RPC can be rate limited. If Refresh fails, try again.

## Project structure

```
app/
  page.tsx            landing page
  dashboard/          wallet, send and receive, your duels
  create/             create a prediction
  d/[id]/             duel page: join, resolve, claim, refund
  explore/            public predictions
  intelligence/       Smart Money research
  profile/            profile and record
  api/                server routes: duels, balance, explore, nansen
components/           shared UI
lib/escrow.ts         escrow client: addresses, instructions, decoding
lib/supabase.ts       server database client
escrow/               Anchor program (Rust)
.github/workflows/    escrow build and deploy
```

## Built with

Solana, Anchor, Next.js, Privy, Supabase, Nansen API and Vercel.

BeaconApp is a test release on Solana Devnet. Nothing in it is financial advice.
