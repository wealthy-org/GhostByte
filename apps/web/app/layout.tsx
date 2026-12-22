import type { Metadata } from "next";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Backdrop } from "@ghostbyte/ui/backdrop";
import { Loader } from "@ghostbyte/ui/loader";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "GHOSTBYTE | Launch and analyze tokens", template: "%s | GHOSTBYTE" },
  description: "Non-custodial token launch and on-chain risk analysis on Robinhood Chain Testnet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased"><Loader /><Backdrop /><Providers>{children}</Providers></body>
    </html>
  );
}
