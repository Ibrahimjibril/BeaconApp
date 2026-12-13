// Crypto assets the Pyth API key can read. FX, metals and equities are excluded
// because their markets close, which would block automatic results.
export const SUPPORTED = [
  { s: "SOL", n: "Solana" },
  { s: "BTC", n: "Bitcoin" },
  { s: "ETH", n: "Ethereum" },
  { s: "BNB", n: "BNB" },
  { s: "XRP", n: "XRP" },
  { s: "DOGE", n: "Dogecoin" },
  { s: "SUI", n: "Sui" },
  { s: "HYPE", n: "Hyperliquid" },
  { s: "PYTH", n: "Pyth Network" },
  { s: "JITOSOL", n: "Jito Staked SOL" },
  { s: "STETH", n: "Lido Staked ETH" },
  { s: "WBTC", n: "Wrapped Bitcoin" },
  { s: "USDC", n: "USD Coin (stablecoin)" },
  { s: "USDT", n: "Tether (stablecoin)" },
];
