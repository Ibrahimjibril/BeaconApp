import { Logo } from "@/components/Logo";

const demo = [
  { q: "Will SOL reach $200 before Jan 20?", yes: 62, p: 14, s: "28 SOL" },
  { q: "Will BTC close above $100k this week?", yes: 48, p: 9, s: "11 SOL" },
  { q: "Will JUP outperform BONK this month?", yes: 55, p: 21, s: "40 SOL" },
];
const steps = [
  ["01", "Research", "See Smart Money activity before you predict."],
  ["02", "Create", "Write a clear YES/NO prediction and stake SOL."],
  ["03", "Challenge", "Share the link on WhatsApp or Telegram."],
  ["04", "Resolve", "Funds sit in on-chain escrow until the result."],
  ["05", "Earn", "Winners claim. No opponent? Claim your refund."],
];
const faq = [
  ["What is BeaconApp?", "A social prediction network on Solana where you challenge friends and back your view with SOL."],
  ["Do I need Phantom?", "No. You sign in with email and get an embedded wallet."],
  ["How do refunds work?", "If nobody joins or the minimum is not reached, you claim your full stake back on-chain."],
  ["What is Devnet?", "A Solana test network. Tokens have no real value. Safe for demos."],
];

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <nav className="nav">
          <Logo size={34} />
          <a className="btn btn-lime" href="/dashboard" style={{ padding: "10px 18px" }}>Get started</a>
        </nav>

        <section className="hero">
          <span className="tag">Solana Devnet</span>
          <h1 style={{ marginTop: 16 }}>Make Your <span>Prediction</span> Matter.</h1>
          <p>Challenge your friends, research with on-chain Smart Money data, and settle predictions on Solana.</p>
          <div className="row">
            <a className="btn btn-lime" href="/dashboard">Start Predicting</a>
            <a className="btn btn-ghost" href="#markets">Explore Markets</a>
          </div>
        </section>

        <section className="section" id="markets">
          <h2>Trending predictions</h2>
          <div className="grid">
            {demo.map((d) => (
              <div className="card" key={d.q}>
                <span className="tag">Illustrative demo</span>
                <h3 style={{ marginTop: 12 }}>{d.q}</h3>
                <div className="bar"><i style={{ width: d.yes + "%" }} /></div>
                <div className="muted" style={{ fontSize: 14 }}>
                  YES {d.yes}% · NO {100 - d.yes}% · {d.p} players · {d.s}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>How it works</h2>
          <div className="grid">
            {steps.map(([n, t, d]) => (
              <div className="card" key={n}>
                <div className="step">{n}</div>
                <h3>{t}</h3>
                <div className="muted">{d}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>Beacon Intelligence</h2>
          <div className="card">
            <p className="muted" style={{ margin: 0 }}>
              Powered by Nansen. See Smart Money netflows, whale moves and token activity
              before you create a prediction. Research first, predict smarter.
            </p>
          </div>
        </section>

        <section className="section">
          <h2>FAQ</h2>
          {faq.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p className="muted">{a}</p></details>
          ))}
        </section>

        <section className="section" id="start">
          <div className="cta">
            <h2>Your Prediction. Your People. Your Proof.</h2>
            <a className="btn btn-lime" href="#">Get started</a>
          </div>
        </section>

        <footer>
          <Logo size={28} />
          <p className="muted" style={{ fontSize: 14 }}>
            Built for the Solana Hackathon. Devnet only. Not financial advice.
          </p>
        </footer>
      </div>
    </main>
  );
}
