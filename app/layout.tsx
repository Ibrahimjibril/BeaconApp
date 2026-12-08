import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";

const TITLE = "BeaconApp: Make Your Prediction Matter";
const DESC = "Research with Smart Money data, challenge friends with one link, settle on Solana.";

export const metadata: Metadata = {
  metadataBase: new URL("https://beacon-nu-ivory.vercel.app"),
  title: TITLE,
  description: DESC,
  openGraph: { title: TITLE, description: DESC, siteName: "BeaconApp", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
