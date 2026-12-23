import type { Metadata } from "next";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Backdrop } from "@ghostbyte/ui/backdrop";
import { BOOT_SCRIPT, Loader } from "@ghostbyte/ui/loader";
import { Providers } from "@/components/providers";
import { SITE_URL } from "@/components/site";

const title = "GHOSTBYTE | Launch and analyze tokens";
const description = "Non-custodial token launch and on-chain risk analysis on Robinhood Chain Testnet.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { title, description, siteName: "GHOSTBYTE", type: "website", url: "/" },
  twitter: { card: "summary_large_image", title, description },
  title: { default: title, template: "%s | GHOSTBYTE" },
  description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased"><script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} /><Loader /><Backdrop /><Providers>{children}</Providers></body>
    </html>
  );
}
