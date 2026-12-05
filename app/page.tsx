import { Logo } from "@/components/Logo";

const steps = [
  ["01", "Research", "See what Smart Traders are buying and selling before you commit to a view.", "Live"],
  ["02", "Predict", "Write a clear YES/NO question, pick your side and set the terms.", "Live"],
  ["03", "Challenge", "Share a link on WhatsApp or Telegram. Friends join with just an email.", "Live"],
  ["04", "Settle", "A neutral resolver reports the result and funds move on-chain.", "In development"],
  ["05", "Prove", "Your record of right and wrong calls stays attached to you.", "Planned"],
];

const features = [
  ["Wallets without the friction", "Sign in with email. A Solana wallet is created for you. No extension, no seed phrase.", "Live"],
  ["Beacon Intelligence", "Smart Money netflow for Solana tokens with a plain Bullish, Bearish or Mixed read, labelled Live or Cached.", "Live"],
  ["Challenge links", "Every prediction gets a link built for group chats. Friends accept in a few taps.", "Live"],
  ["Server-side validation", "Stakes, deadlines and wallets are checked on the server. API keys never reach your browser.", "Live"],
  ["On-chain escrow", "An Anchor program with PDA custody, refunds and no double claims. Written and building, deployment pending.", "In development"],
  ["Oracle resolution", "Price-based predictions resolved from a verifiable source such as Pyth.", "Planned"],
];

const faq = [
  ["What is BeaconApp?", "A social prediction app on Solana. You research a token, write a YES/NO prediction, and challenge friends with a shareable link."],
  ["Do I need Phantom or any wallet?", "No. You sign in with your email and BeaconApp creates an embedded Solana wallet for you."],
  ["Is real money involved?", "No. BeaconApp runs on Solana Devnet, a test network. Test SOL has no monetary value."],
  ["How will escrow and refunds work?", "The escrow program is designed so both stakes sit in a program-controlled account. If nobody joins before the deadline, the creator can claim a full refund. If no result is reported in time, both sides can reclaim their stake. Today duels are challenge records and no funds are locked."],
  ["Where does the research data come from?", "Smart Money flow data comes from the Nansen API and is fetched on the server. Signals are derived only from that data and are not financial advice."],
  ["What is Devnet?", "A public Solana test network used to try apps safely before real funds are involved."],
];

const chip = (s: string) => (s === "Live" ? "chip c-live" : s === "Planned" ? "chip c-plan" : "chip c-dev");

export default function Home() {
  return (
    <main>
      <header className="nav2">
        <div className="in" style={{ maxWidth: 1080, margin: "0 auto" }}>
          <Logo size={32} />
          <nav className="links">
            <a href="#how">How it works</a>
            <a href="#intel">Intelligence</a>
            <a href="#why">Why BeaconApp</a>
            <a href="#status">Roadmap</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="btn btn-lime" style={{ padding: "10px 18px" }} href="/dashboard">Get started</a>
        </div>
      </header>

      <div className="wrap">
        <section className="hero split">
          <div>
            <span className="tag">Solana Devnet</span>
            <h1 style={{ marginTop: 16 }}>Make Your <span>Prediction</span> Matter.</h1>
            <p className="lead">Research what Smart Money is doing, make a clear call, and challenge your friends with a single link. No wallet setup, no seed phrase.</p>
            <div className="row">
              <a className="btn btn-lime" href="/dashboard">Start Predicting</a>
              <a className="btn btn-ghost" href="#how">See how it works</a>
            </div>
            <div className="trust">
              <span>Powered by Nansen API</span>
              <span>Auth by Privy</span>
              <span>Built on Solana</span>
            </div>
          </div>

          <div className="phone">
            <span className="chip c-plan">Illustrative preview</span>
            <h3 style={{ margin: "12px 0 4px" }}>Will SOL trade higher in 7 days than today?</h3>
            <p className="muted" style={{ fontSize: 14, margin: "0 0 10px" }}>Example of the research read you see before you predict</p>
            <div className="sig"><span>SOL</span><b style={{ color: "#DDF33F" }}>Bullish</b></div>
            <div className="sig"><span>JUP</span><b>Mixed</b></div>
            <div className="sig"><span>BONK</span><b style={{ color: "#ff8a8a" }}>Bearish</b></div>
            <div className="row" style={{ marginTop: 16 }}>
              <span className="btn btn-lime" style={{ padding: "10px 18px", fontSize: 14 }}>Predict YES</span>
              <span className="btn btn-ghost" style={{ padding: "10px 18px", fontSize: 14 }}>Predict NO</span>
            </div>
          </div>
        </section>

        <section className="section" id="how">
          <span className="eyebrow">How it works</span>
          <h2 className="big">From research to a settled call in five steps.</h2>
          <div className="grid">
            {steps.map(([n, t, d, s]) => (
              <div className="card" key={n}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span className="step">{n}</span><span className={chip(s)}>{s}</span>
                </div>
                <h3 style={{ marginTop: 10 }}>{t}</h3>
                <div className="muted">{d}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="section split" id="intel">
          <div>
            <span className="eyebrow">Beacon Intelligence</span>
            <h2 className="big">Know what Smart Money is doing before you call it.</h2>
            <p className="lead">Pick a Solana token and see net flows over 24 hours, 7 days and 30 days from wallets with a proven record. We turn that into a plain Bullish, Bearish or Mixed read, and tell you whether the data is live or cached.</p>
            <p className="muted" style={{ fontSize: 14 }}>Powered by Nansen API. The signal uses net flow only. It is a research aid, not financial advice.</p>
            <a className="btn btn-ghost" href="/intelligence">Open Research</a>
          </div>
          <div className="card">
            <h3>What you get</h3>
            <div className="sig"><span>Net flow windows</span><b>24h / 7d / 30d</b></div>
            <div className="sig"><span>Buying and selling views</span><b>Both</b></div>
            <div className="sig"><span>Data freshness label</span><b>Live or Cached</b></div>
            <div className="sig" style={{ borderBottom: 0 }}><span>One tap to a prediction</span><b>Pre-filled</b></div>
          </div>
        </section>

        <section className="section" id="why">
          <span className="eyebrow">Why BeaconApp</span>
          <h2 className="big">Predictions already happen in group chats. They have no proof and no research.</h2>
          <div className="grid" style={{ marginBottom: 20 }}>
            <div className="card"><h3>The problem</h3><div className="muted">Friends argue about price calls in chats all the time, but nothing is tracked, nothing is verified, and joining a typical prediction market means setting up a crypto wallet first.</div></div>
            <div className="card"><h3>Our approach</h3><div className="muted">Start where people already talk. A challenge is a link. Sign-in is an email. Research sits one tap before the prediction, so the call is informed.</div></div>
            <div className="card"><h3>Who it is for</h3><div className="muted">People who follow crypto, enjoy friendly competition, and want a record of how often they are right, without learning wallet tooling first.</div></div>
          </div>
          <div className="cmp">
            <div className="h">Typical prediction markets</div><div className="h">BeaconApp</div>
            <div>Wallet setup before you start</div><div>Email sign-in, wallet created for you</div>
            <div>Research happens in other tools</div><div>Research built in, one tap to predict</div>
            <div>Discovery through public market lists</div><div>Distribution through the chats you already use</div>
          </div>
        </section>

        <section className="section">
          <span className="eyebrow">Features</span>
          <h2 className="big">What is built, and what is next.</h2>
          <div className="grid">
            {features.map(([t, d, s]) => (
              <div className="card" key={t}>
                <span className={chip(s)}>{s}</span>
                <h3 style={{ marginTop: 10 }}>{t}</h3>
                <div className="muted">{d}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="status">
          <span className="eyebrow">Roadmap</span>
          <h2 className="big">Honest about where we are.</h2>
          <div className="card">
            <div className="sig"><span>Email login and embedded wallet</span><span className="chip c-live">Live</span></div>
            <div className="sig"><span>Nansen research and signals</span><span className="chip c-live">Live</span></div>
            <div className="sig"><span>Create, share and accept duels</span><span className="chip c-live">Live</span></div>
            <div className="sig"><span>On-chain escrow and refunds</span><span className="chip c-dev">In development</span></div>
            <div className="sig"><span>Oracle-based resolution</span><span className="chip c-plan">Planned</span></div>
            <div className="sig" style={{ borderBottom: 0 }}><span>Group pools, profiles, leaderboards</span><span className="chip c-plan">Planned</span></div>
          </div>
        </section>

        <section className="section" id="faq">
          <span className="eyebrow">FAQ</span>
          <h2 className="big">Questions, answered.</h2>
          {faq.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p className="muted">{a}</p></details>
          ))}
        </section>

        <section className="section">
          <div className="cta">
            <h2 className="big" style={{ marginBottom: 12 }}>Your Prediction. Your People. Your Proof.</h2>
            <p style={{ color: "rgba(247,235,221,.8)", marginTop: 0 }}>Sign in with your email and make your first call in minutes.</p>
            <a className="btn btn-lime" href="/dashboard">Start Predicting</a>
          </div>
        </section>

        <footer>
          <Logo size={28} />
          <div className="links-f">
            <a href="#how">How it works</a>
            <a href="#intel">Intelligence</a>
            <a href="#status">Roadmap</a>
            <a href="#faq">FAQ</a>
            <a href="https://github.com/Ibrahimjibril/BeaconApp" target="_blank">GitHub</a>
          </div>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>
            BeaconApp runs on Solana Devnet. Test tokens have no monetary value. Nothing here is financial advice. Blockchain analytics powered by Nansen API.
          </p>
        </footer>
      </div>
    </main>
  );
}
