import { ogCard } from "@/lib/og";

export const alt = "BeaconApp: Make Your Prediction Matter";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    label: "Social predictions on Solana",
    title: "Make Your Prediction Matter.",
    chips: [{ t: "Smart Money research" }, { t: "On-chain escrow" }, { t: "Pyth prices" }],
    cta: "Challenge your friends with one link.",
  });
}
