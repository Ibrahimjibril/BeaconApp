import { Logo } from "@/components/Logo";
import Reveal from "@/components/Reveal";
import Tilt from "@/components/Tilt";

// Set READY to true only after one full duel works on the live site
const READY = true;
const S = READY ? "Live" : "In testing";

const D = {
  wallet: "M3 7h15a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7Zm0 0V6a2 2 0 0 1 2-2h11M17 14h2",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  link: "M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  scale: "M12 3v18M5 21h14M5 7h14M5 7 2 14a3 3 0 0 0 6 0L5 7ZM19 7l-3 7a3 3 0 0 0 6 0l-3-7Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  key: "M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8Zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3",
};
const Ico = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const chip = (s: string) => (s === "Live" ? "chip c-live" : s === "Soon" ? "chip c-plan" : "chip c-dev");

const steps = [
  ["01", "Research", "See what Smart Traders are buying and selling before you commit to a view.", "Live"],
  ["02", "Predict", "Pick an asset and a price condition, choose your side and lock your stake.", S],
  ["03", "Challenge", "Share a link on WhatsApp or Telegram. Friends join with just an email.", S],
  ["04", "Settle", "The result is decided automatically from the price at the end time and the winner claims the pot.", S],
  ["05", "Prove", "Your record of wins and losses is built from settled duels.", S],
];

const features = [
  ["Wallets without friction", "Sign in with email. A Solana wallet is created for you. No extension, no seed phrase.", D.wallet, "Live"],
  ["Beacon Intelligence", "Smart Money netflow for Solana tokens with a plain Bullish, Bearish or Mixed read.", D.chart, "Live"],
  ["Challenge links", "Every prediction gets a link built for group chats. Friends accept in a few taps.", D.link, "Live"],
  ["On-chain escrow", "Both stakes are locked in a Solana program with refunds and no double claims.", D.lock, S],
  ["Automatic price results", "Predictions on SOL, BTC, ETH and any token with a Pyth price feed are decided from the price at the end time. No one decides by hand.", D.scale, S],
  ["Win record", "Your wins, losses and win rate are counted from duels settled on Solana.", D.trophy, S],
  ["Group predictions", "Pools with many players, a minimum and a maximum, where the winners split the pool equally.", D.link, S],
  ["On-chain oracle verification", "Prices checked directly by the escrow program instead of by our resolver.", D.chart, "Soon"],
  ["Invite-only access", "Predictions restricted to the people you invite.", D.lock, "Soon"],
];

const trust = [
  ["Escrow program", "Stakes are held by a Solana program, not by BeaconApp servers. Payouts follow rules written in code.", D.lock, S],
  ["Verifiable on Explorer", "Every duel has an escrow account and every action a transaction you can inspect.", D.eye, S],
  ["Objective results", "Predictions are price conditions fixed up front. The price used and its time are shown on the duel page.", D.scale, S],
  ["Keys stay private", "Data provider keys live on the server. Your wallet signs only what you approve.", D.key, "Live"],
  ["Honest limits", "Devnet release. The escrow is unaudited, test funds have no value, and results are submitted by the BeaconApp resolver from Pyth prices.", D.shield, "Devnet"],
];

const faq = [
  ["What is BeaconApp?", "A social prediction app on Solana. You research a token, write a YES/NO prediction, and challenge friends with a shareable link."],
  ["Do I need Phantom or any wallet?", "No. You sign in with your email and BeaconApp creates an embedded Solana wallet for you."],
  ["Is real money involved?", "No. BeaconApp runs on Solana Devnet, a test network. Test SOL has no monetary value."],
  ["How do escrow and refunds work?", "Both stakes are locked in a program-controlled account on Solana Devnet. If nobody joins before the deadline, the creator can claim a full refund. If no result is recorded in time, both sides can reclaim their stake. The winner claims the pot after the result is recorded automatically from the Pyth price."],
  ["Which tokens can I use?", "SOL today. USDC and USDT support is coming soon."],
  ["Can I make group predictions?", "Yes. Choose Group when you create a prediction, set a minimum and a maximum number of players, and everyone stakes the same amount on YES or NO. If the minimum is not reached, or everyone picks the same side, everyone can claim a full refund."],
  ["Which tokens can I predict on?", "Any token that has a Pyth price feed, including SOL, BTC and ETH. Results are decided automatically from the price at the end time. Invite-only predictions and on-chain oracle verification are coming soon."],
  ["Where does the research data come from?", "Smart Money flow data comes from the Nansen API and is fetched on the server. Signals are derived only from that data and are not financial advice."],
  ["What is Devnet?", "A public Solana test network used to try apps safely before real funds are involved."],
];

export default function Home() {
  return (
    <main className="lp">
      <header className="lp-nav">
        <div className="in">
          <Logo size={32} />
          <nav className="links">
            <a href="#how">How it works</a>
            <a href="#intel">Intelligence</a>
            <a href="#trust">Security</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="lp-pill" href="/dashboard">Open app</a>
        </div>
      </header>

      <div className="wrap">
        <section className="lp-hero">
          <div>
            <span className="chip c-live"><span className="lp-dot" />Live on Solana Devnet</span>
            <h1 className="lp-h1">Make Your <em>Prediction</em> Matter.</h1>
            <p className="lead">Research what Smart Money is doing, make a clear call, and challenge your friends with a single link. Sign in with an email and settle it on Solana.</p>
            <div className="row">
              <a className="btn btn-lime lp-glow" href="/dashboard">Open the app</a>
              <a className="btn btn-ghost" href="#how">How it works</a>
            </div>
          </div>

          <div className="lp-stage">
            <div className="lp-orb a" /><div className="lp-orb b" />
            <Tilt>
              <div className="lp-bob">
                <div className="lp-card3d">
                  <div className="lp-main">
                    <span className="chip c-plan">Illustrative preview</span>
                    <h3 style={{ margin: "12px 0 4px" }}>Will SOL trade higher in 7 days than today?</h3>
                    <p className="muted" style={{ fontSize: 14, margin: "0 0 10px" }}>Research read, then your call</p>
                    <div className="sig"><span>SOL</span><b style={{ color: "#DDF33F" }}>Bullish</b></div>
                    <div className="sig"><span>JUP</span><b>Mixed</b></div>
                    <div className="sig"><span>BONK</span><b style={{ color: "#ff8a8a" }}>Bearish</b></div>
                    <div className="row" style={{ marginTop: 16 }}>
                      <span className="btn btn-lime" style={{ padding: "10px 18px", fontSize: 14 }}>Predict YES</span>
                      <span className="btn btn-ghost" style={{ padding: "10px 18px", fontSize: 14 }}>Predict NO</span>
                    </div>
                  </div>
                  <div className="lp-float f1"><span className="lp-dot" />Stake locked on-chain</div>
                  <div className="lp-float f2">Verified on Solana Devnet</div>
                </div>
              </div>
            </Tilt>
          </div>
        </section>

        <p className="lp-cap">Built on</p>
        <div className="lp-marq">
          <div className="lp-track">
            {[0, 1].map((k) => ["Solana", "Anchor", "Pyth", "Nansen", "Privy", "Supabase", "Vercel"].map((n) => <span key={k + n}>{n}</span>))}
          </div>
        </div>

        <section className="lp-sec" id="how">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">How it works</span>
              <h2 className="lp-title">From research to a <em>settled call</em> in five steps.</h2>
            </div>
          </Reveal>
          <div className="lp-grid">
            {steps.map(([n, t, d, s], i) => (
              <Reveal key={n} delay={i * 70}>
                <div className="lp-glass" style={{ height: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span className="step">{n}</span><span className={chip(s)}>{s}</span></div>
                  <h3 style={{ margin: "10px 0 6px" }}>{t}</h3>
                  <div className="muted">{d}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-sec split" id="intel">
          <Reveal>
            <div>
              <span className="eyebrow">Beacon Intelligence</span>
              <h2 className="lp-title">Know what <em>Smart Money</em> is doing before you call it.</h2>
              <p className="lead">Pick a Solana token and see net flows over 24 hours, 7 days and 30 days from wallets with a proven record. We turn that into a plain Bullish, Bearish or Mixed read, and tell you whether the data is live or cached.</p>
              <p className="muted" style={{ fontSize: 14 }}>Powered by Nansen API. The signal uses net flow only. It is a research aid, not financial advice.</p>
              <a className="btn btn-ghost" href="/intelligence">Open Research</a>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="lp-glass">
              <h3 style={{ marginTop: 0 }}>What you get</h3>
              <div className="sig"><span>Net flow windows</span><b>24h / 7d / 30d</b></div>
              <div className="sig"><span>Buying and selling views</span><b>Both</b></div>
              <div className="sig"><span>Data freshness label</span><b>Live or Cached</b></div>
              <div className="sig" style={{ borderBottom: 0 }}><span>One tap to a prediction</span><b>Pre-filled</b></div>
            </div>
          </Reveal>
        </section>

        <section className="lp-sec">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">Features</span>
              <h2 className="lp-title">Everything you need to <em>back your call.</em></h2>
            </div>
          </Reveal>
          <div className="lp-grid">
            {features.map(([t, d, ic, s], i) => (
              <Reveal key={t} delay={i * 70}>
                <div className="lp-glass" style={{ height: "100%" }}>
                  <div className="lp-itile"><Ico d={ic} /></div>
                  <span className={chip(s)}>{s}</span>
                  <h3 style={{ margin: "10px 0 6px" }}>{t}</h3>
                  <div className="muted">{d}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">Pay with</span>
              <h2 className="lp-title">Stake in the <em>asset you prefer.</em></h2>
              <p>SOL works today on Devnet. USDC and USDT support is coming next.</p>
            </div>
          </Reveal>
          <div className="lp-grid">
            {[["SOL", "Solana", "Live"], ["USDC", "USD Coin", "Soon"], ["USDT", "Tether", "Soon"]].map(([a, n, s], i) => (
              <Reveal key={a} delay={i * 80}>
                <div className="lp-glass lp-tok">
                  <div className="lp-av">{a.charAt(0)}</div>
                  <div style={{ flex: 1 }}><b>{a}</b><div className="muted" style={{ fontSize: 14 }}>{n}</div></div>
                  <span className={chip(s)}>{s}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-sec" id="trust">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">Security and trust</span>
              <h2 className="lp-title">Built to be <em>checked,</em> not just trusted.</h2>
              <p>You can verify what happens to your stake instead of taking our word for it.</p>
            </div>
          </Reveal>
          <div className="lp-grid">
            {trust.map(([t, d, ic, s], i) => (
              <Reveal key={t} delay={i * 70}>
                <div className="lp-glass" style={{ height: "100%" }}>
                  <div className="lp-itile"><Ico d={ic} /></div>
                  <span className={chip(s)}>{s}</span>
                  <h3 style={{ margin: "10px 0 6px" }}>{t}</h3>
                  <div className="muted">{d}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">Why BeaconApp</span>
              <h2 className="lp-title">Predictions already happen in <em>group chats.</em></h2>
              <p>They have no proof and no research. We add both, without the wallet setup.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="cmp">
              <div className="h">Typical prediction markets</div><div className="h">BeaconApp</div>
              <div>Wallet setup before you start</div><div>Email sign-in, wallet created for you</div>
              <div>Research happens in other tools</div><div>Research built in, one tap to predict</div>
              <div>Discovery through public market lists</div><div>Distribution through the chats you already use</div>
            </div>
          </Reveal>
        </section>

        <section className="lp-sec" id="faq">
          <Reveal>
            <div className="lp-center">
              <span className="eyebrow">FAQ</span>
              <h2 className="lp-title">Questions, <em>answered.</em></h2>
            </div>
          </Reveal>
          {faq.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p className="muted">{a}</p></details>
          ))}
        </section>

        <section className="lp-sec">
          <Reveal>
            <div className="cta" style={{ boxShadow: "0 0 80px rgba(101,15,37,.7)" }}>
              <h2 className="lp-title" style={{ marginBottom: 12 }}>Your Prediction. Your People. Your Proof.</h2>
              <p style={{ color: "rgba(247,235,221,.8)", marginTop: 0 }}>Sign in with your email and make your first call in minutes.</p>
              <a className="btn btn-lime lp-glow" href="/dashboard">Open the app</a>
            </div>
          </Reveal>
        </section>

        <footer>
          <Logo size={28} />
          <div className="links-f">
            <a href="#how">How it works</a>
            <a href="#intel">Intelligence</a>
            <a href="#trust">Security</a>
            <a href="#faq">FAQ</a>
            <a href="https://github.com/Ibrahimjibril/BeaconApp" target="_blank">GitHub</a>
          </div>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>
            BeaconApp runs on Solana Devnet. Test tokens have no monetary value. Nothing here is financial advice. Blockchain analytics powered by Nansen API. Prices from Pyth Network.
          </p>
        </footer>
      </div>
    </main>
  );
}
