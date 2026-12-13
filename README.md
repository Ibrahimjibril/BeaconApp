<p align="center">
  <img src="public/brand/beacon-icon.svg" width="96" alt="BeaconApp logo" />
</p>

<h1 align="center">BeaconApp</h1>
<p align="center"><b>Make Your Prediction Matter.</b><br/>Research with Smart Money data, challenge friends with one link, settle on Solana.</p>

<p align="center">
  <a href="https://beacon-nu-ivory.vercel.app">Live app</a> ·
  <a href="https://explorer.solana.com/address/DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr?cluster=devnet">Duel program</a> ·
  <a href="https://explorer.solana.com/address/FP69EmfDy2YPZrwsWsZm49DKfMxM2CsUz1AsBBZNSELA?cluster=devnet">Pool program</a>
</p>

<p align="center">
  <img alt="Network" src="https://img.shields.io/badge/network-Solana%20Devnet-DDF33F?labelColor=650F25" />
  <img alt="Programs" src="https://img.shields.io/badge/escrow-Anchor%20programs-DDF33F?labelColor=650F25" />
  <img alt="Status" src="https://img.shields.io/badge/status-unaudited%20test%20release-DDF33F?labelColor=650F25" />
</p>

## What is BeaconApp?

BeaconApp is a social prediction app on Solana. You research a token with Nansen Smart Money data, make a clear price call, lock a stake in an on-chain escrow, and share a link on X, WhatsApp or Telegram. Friends sign in with just an email: no wallet extension and no seed phrase.

When the end time arrives, the result is decided automatically from the Pyth price, and winners claim from the escrow. If a prediction cannot be settled, everyone can claim a full refund.

BeaconApp runs on **Solana Devnet**, a test network. Test SOL has no monetary value.

## What you can do

- **Sign in with email.** Privy creates an embedded Solana wallet. See your balance, send and receive SOL, and see every transaction on the Activity page.
- **Research.** Smart Money alerts (accumulation, distribution, reversal), search any token Nansen lists, and a 14-day Smart Money holdings history for each token.
- **Predict on a price.** 14 major crypto assets (SOL, BTC, ETH, BNB, XRP, DOGE, SUI, HYPE, PYTH, JITOSOL, STETH, WBTC, USDC, USDT): "Will X be above $Y at time T?"
- **Head-to-head or Group.** Head-to-head: the winner takes both stakes. Group: the creator sets a minimum and a maximum number of players, everyone stakes the same amount on YES or NO, and the winners split the pool equally.
- **Public or Unlisted.** Public predictions appear in Explore. Unlisted predictions are reachable only through their link.
- **Share.** One tap to X, WhatsApp, Telegram or copy link, with a preview card.
- **Claim.** A Ready to claim list on the Dashboard and Activity page shows your winnings and refunds, read directly from the programs on Solana.
- **Explore and Beacon Pulse.** Open public predictions with live counts.
- **Markets.** Browse every token with a Pyth price feed, see its price and 24h change, and start a prediction on it.
- **Profile.** Your wins, losses and win rate from settled head-to-head duels.

## How a prediction works

1. **Research** a token, or pick SOL, BTC or ETH.
2. **Create** a price condition (above or below a target at an end time), choose your side and stake, and choose Head-to-head or Group.
3. **Lock.** Your stake moves into the escrow program. BeaconApp servers never hold it.
4. **Invite.** Share the link. Others join on YES or NO with the same stake.
5. **Settle.** After the end time, the BeaconApp resolver reads the Pyth price for that time and records YES or NO on-chain. The result is recorded when someone opens the prediction after the end time.
6. **Claim.** Winners claim their share. Refunds are available when a refund condition is met.

## Status at a glance

| Area | State |
| --- | --- |
| Email login and embedded Solana wallet (Privy) | Live |
| Wallet balance, send, receive and Activity (all transactions) | Live |
| Beacon Intelligence: alerts, token search, 14-day history (Nansen) | Live |
| Head-to-head predictions with on-chain escrow | Live on Devnet |
| Group predictions with minimum and maximum players | Live on Devnet |
| Predictions on 14 major crypto assets with Pyth prices | Live |
| Markets: browse all tokens with a Pyth feed | Live |
| Automatic results from Pyth prices | Live |
| Ready to claim: winnings and refunds | Live |
| Public and unlisted predictions, Explore and Beacon Pulse | Live |
| Share to X, WhatsApp and Telegram with a preview card | Live |
| USDC and USDT stakes, invite-only predictions, mainnet | Not available yet |
| On-chain oracle verification | Not available yet |
| Independent security audit | Not done |

## Architecture

```mermaid
flowchart LR
  U[User on phone or web] --> N[Next.js app on Vercel]
  N --> P[Privy: email login and embedded wallet]
  N --> A[API routes]
  A --> S[(Supabase: question text and metadata)]
  A --> NA[Nansen API: Smart Money data]
  A --> PY[Pyth Network: prices]
  P -- signs --> E[Duel and pool programs on Solana Devnet]
  A -- reads and verifies --> E
  R[Resolver bot] -- records the result --> E
  PY --> R
```

- **The chain is the source of truth** for stakes, deadlines, player counts, results and payouts.
- **The database stores what the chain cannot:** the question text, the price condition, and whether a prediction is public or unlisted.
- **The server verifies before it saves.** A prediction is stored only after its escrow account is found on Devnet and matches the creator and the resolver.
- **Secrets stay on the server:** the Nansen key, the Pyth key, the database key and the resolver key.

## Escrow programs

| Program | Address (Solana Devnet) | Source |
| --- | --- | --- |
| Duel (head-to-head) | `DSLDZCmNDARWQGJLTSVzu4cUfWyqdUuMTqKgR3miUFHr` | [escrow/src/lib.rs](escrow/src/lib.rs) |
| Pool (group) | `FP69EmfDy2YPZrwsWsZm49DKfMxM2CsUz1AsBBZNSELA` | [pool/src/lib.rs](pool/src/lib.rs) |

Both are written with Anchor, built for sBPF v3, and charge no fees.

**Duel program**

| Instruction | Who calls it | What it does |
| --- | --- | --- |
| `create_duel` | Creator | Creates the duel and locks the creator's stake. The resolver cannot be the creator. |
| `join_duel` | Opponent | Locks an equal stake before the join deadline. The creator and the resolver cannot join. One opponent only. |
| `cancel_duel` | Creator | Cancels while nobody has joined. |
| `resolve_duel` | Resolver | Records YES or NO while the duel is active and before the result deadline. |
| `claim_winnings` | Winner | Pays the whole pot to the winner, once. |
| `claim_refund` | Creator or opponent | Returns your own stake when a refund condition is met. |

**Pool program**

| Instruction | Who calls it | What it does |
| --- | --- | --- |
| `create_market` | Creator | Creates the pool, sets the stake, a minimum (at least 2) and an optional maximum number of players, and locks the creator's stake on their side. |
| `join_market` | Player | Locks the same stake on YES or NO before the join deadline. One entry per wallet. Blocked when the maximum is reached. The resolver cannot join. |
| `resolve_market` | Resolver | After joining closes and before the result deadline, records YES or NO, but only if the minimum is reached and both sides have players. |
| `claim_winnings` | Winner | Pays the winner an equal share of the whole pool, once. Rounding leftovers stay in the pool account. |
| `claim_refund` | Player | Returns your own stake when a refund condition is met. |

**Refund conditions**

- Head-to-head: nobody joined and the join deadline passed, the creator cancelled, or no result was recorded before the result deadline.
- Group: fewer than the minimum joined, everyone picked the same side, or no result was recorded before the result deadline.

The result deadline is 24 hours after the end time.

## Results and trust

| What the chain enforces | What you trust |
| --- | --- |
| Funds sit in program-derived accounts and move only through the program's instructions. | The BeaconApp resolver reads the Pyth price and submits YES or NO. The programs do not verify the oracle themselves. |
| The resolver can never be the creator, and cannot join. It cannot withdraw funds. | The program authority (the deployer wallet) can upgrade the programs. They are unaudited Devnet test releases. |
| Deadlines, player limits, one entry per wallet and single-use claims. | Nansen and Pyth data is shown as provided. |
| Refunds when the conditions above are met, even if the resolver never acts. | |

For every settled prediction, the page shows the Pyth price and time used for the result. On-chain oracle verification is the planned next upgrade.

## Beacon Intelligence

Beacon Intelligence uses two Nansen API endpoints, filtered to the Smart Trader label:

- **Smart Money Netflows** (`/api/v1/smart-money/netflow`): net flow per token over 24 hours, 7 days and 30 days, and the number of Smart Traders. Used for the default Solana list, the alerts, and token search.
- **Smart Money Historical Holdings** (`/api/v1/smart-money/historical-holdings`): daily snapshots of what Smart Traders hold, for the last 14 days.

The signal is **Bullish** when both the 24 hour and 7 day net flows are positive, **Bearish** when both are negative, and **Mixed** otherwise. Alerts pick the largest 24 hour buying, the largest 24 hour selling, and tokens whose 24 hour and 7 day flows disagree.

Search looks through the largest tokens Nansen lists (on Solana and across all chains) and also accepts a token address. Only tokens Nansen lists with a price and market cap appear. Responses are cached on the server for 10 minutes and labelled Live or Cached. The API key never reaches the browser, and Research requires sign-in. Powered by the Nansen API. This is a research aid, not financial advice.

## Try it

You need two or three accounts (emails) and some Devnet SOL from [faucet.solana.com](https://faucet.solana.com) (choose Devnet).

**Head-to-head**

1. As **A**, open Create, pick SOL, set a target, the 5 minute join window and the 10 minute check time, and lock a stake.
2. As **B**, open A's link and join the other side.
3. After the check time, open the prediction. The result is recorded automatically. The winner taps **Claim**.

**Group**

1. As **A**, choose Group, set a minimum of 2 and a maximum of 3, and create it.
2. As **B** and **C**, join. A fourth account sees "This pool is full".
3. After the check time, the result is recorded and the winners claim. If you set the minimum to 3 and only two join, everyone taps **Claim** (refund) after the join window.

## Run locally

Requirements: Node.js 20 or newer, a Privy app, a Supabase project, a Nansen API key, a Pyth API key and a funded Devnet resolver wallet.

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
| `SUPABASE_URL` | Supabase project URL, like `https://xxxx.supabase.co`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service key (server only). |
| `NEXT_PUBLIC_RESOLVER_ADDRESS` | Public address of the resolver wallet. |
| `RESOLVER_SECRET_KEY` | Resolver wallet secret key as a JSON array (server only). Fund the wallet with a little Devnet SOL. |
| `PYTH_API_KEY` | Pyth API key (server only). Pyth price access requires a key. |
| `PYTH_BASE_URL` | Pyth Hermes base URL, for example `https://pyth.dourolabs.app/hermes`. |
| `DEVNET_RPC_URL` | Optional. A Devnet RPC URL to avoid public rate limits. |

In the Privy dashboard, enable email login and Solana embedded wallets, and add your app's domain to the allowed origins.

Create the tables in the Supabase SQL editor:

```sql
create table duels (id uuid primary key default gen_random_uuid(), question text not null, creator_wallet text not null, creator_side text not null check (creator_side in ('YES','NO')), stake_lamports bigint not null check (stake_lamports > 0), join_deadline timestamptz not null, resolution_deadline timestamptz not null, status text not null default 'open', opponent_wallet text, escrow_id text, resolver_wallet text, pda text, create_sig text, is_public boolean not null default true, outcome text, asset text, direction text, target_price double precision, end_at timestamptz, start_price double precision, resolved_price double precision, resolved_at timestamptz, resolve_sig text, created_at timestamptz not null default now());
alter table duels enable row level security;
create unique index duels_escrow_uq on duels (creator_wallet, escrow_id);
```

```sql
create table pools (id uuid primary key default gen_random_uuid(), question text not null, creator_wallet text not null, creator_side text not null, stake_lamports bigint not null, min_players int not null, max_players int not null, join_deadline timestamptz not null, resolution_deadline timestamptz not null, end_at timestamptz not null, asset text not null, direction text not null, target_price double precision not null, escrow_id text not null, pda text not null, create_sig text, is_public boolean not null default true, resolved_price double precision, resolved_at timestamptz, outcome text, status text not null default 'open', created_at timestamptz not null default now());
alter table pools enable row level security;
create unique index pools_uq on pools (creator_wallet, escrow_id);
```

Row Level Security is on with no public policies. All reads and writes go through the server.

## Deploy

**The app (Vercel).** Import the repository, add the environment variables above, then add the deployed domain to Privy's allowed origins. Redeploy after changing variables.

**The programs (GitHub Actions).** The workflows `Deploy escrow to Devnet` and `Deploy pool to Devnet` build with `cargo build-sbf --arch v3` (Agave 4.3.0), create a new program ID and deploy with a Devnet wallet.

- Repository secrets: `DEVNET_DEPLOYER_KEYPAIR` (a Devnet wallet holding a few SOL) and optionally `DEVNET_RPC_URL`.
- Each run creates a **new** program ID. After deploying, update `PROGRAM_ID` in `lib/escrow.ts` or `POOL_ID` in `lib/pool.ts`. Do not re-run a deploy workflow for a program that is in use.

## Security

- No secrets are committed to this repository.
- The Nansen, Pyth, database and resolver keys are used only in server routes.
- The database has Row Level Security enabled with no public policies.
- The server checks the escrow account on Solana, including the creator and the resolver, before saving a prediction.
- **Unlisted** predictions are never returned by listing endpoints (Explore, Pulse, wallet lookups). They open only through their random link. Anyone who has the link can open the page, and the programs cannot restrict who joins, so Unlisted is not private.
- If you find a security issue, please contact the maintainer through GitHub before disclosing it publicly.

## Known limitations

- Devnet only. Test funds have no value.
- SOL only. USDC, USDT, invite-only predictions and mainnet are not available yet.
- The programs are unaudited and upgradeable. Results are submitted by the BeaconApp resolver from Pyth prices. On-chain oracle verification is not available yet.
- A result is recorded when someone opens the prediction after the end time. If it is not recorded within 24 hours, refunds open.
- Predictions cover the 14 crypto assets the Pyth API key can read. Stocks, metals and currencies are not offered because their markets close. Pyth price access needs an API key, so prices and new predictions stop if the key's plan ends.
- Every account created by a prediction keeps a small rent deposit (about 0.002 SOL). Group players also pay rent for their entry account.
- Nansen data is cached for up to 10 minutes and only covers tokens Nansen lists.
- Beacon Pulse and the win record count head-to-head duels. Group pools appear in Explore and in Ready to claim.
- The free public Devnet RPC can be rate limited. If Refresh fails, try again.

## Project structure

```
app/
  page.tsx            landing page
  dashboard/          wallet, ready to claim, prices
  activity/           claims, your duels, all transactions
  create/             create a head-to-head or group prediction
  d/[id]/             duel page and share card
  p/[id]/             group pool page and share card
  explore/            public predictions
  intelligence/       Nansen research
  profile/            profile and record
  api/                server routes: duels, pools, claims, price, balance, nansen
components/           shared UI
lib/                  escrow and pool clients, Pyth, resolver bot, share card
escrow/               duel program (Rust, Anchor)
pool/                 group pool program (Rust, Anchor)
.github/workflows/    program build and deploy
```

## Built with

Solana, Anchor, Next.js, Privy, Supabase, Nansen API, Pyth Network and Vercel.

BeaconApp is a test release on Solana Devnet. Nothing in it is financial advice.
