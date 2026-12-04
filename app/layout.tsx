import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BeaconApp: Make Your Prediction Matter",
  description: "Research with Nansen, challenge friends, settle on Solana.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
