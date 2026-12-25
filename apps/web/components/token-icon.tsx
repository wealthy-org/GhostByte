"use client";
import { faAmazon } from "@fortawesome/free-brands-svg-icons";
import { TokenETH } from "@web3icons/react";
import { Coins } from "lucide-react";
import { siAmd, siNetflix, siNvidia, siPalantir, siTesla } from "simple-icons";
import { STOCK_TOKENS, WETH } from "@ghostbyte/shared/tokens";

type Mark = { brand: string; viewBox: string; path: string; color: string };

const mark = (brand: string, path: string, color: string, viewBox = "0 0 24 24"): Mark => ({ brand, path, color, viewBox });
const [width, height, , , amazonPath] = faAmazon.icon;

/**
 * Logos are matched by contract address, never by name or symbol: anyone can deploy a token called
 * "Tesla" on this network. These are the official Robinhood Stock Tokens on mainnet, listed in the
 * Robinhood Chain documentation and confirmed on chain by their name() and symbol().
 */
const BRAND_ART: Record<string, Mark> = {
  AMZN: mark("Amazon", amazonPath as string, "#000000", `0 0 ${width} ${height}`),
  TSLA: mark("Tesla", siTesla.path, "#CC0000"),
  AMD: mark("AMD", siAmd.path, "#000000"),
  PLTR: mark("Palantir", siPalantir.path, "#101113"),
  NFLX: mark("Netflix", siNetflix.path, "#E50914"),
  NVDA: mark("NVIDIA", siNvidia.path, "#76B900"),
};
const STOCKS: Record<string, Mark> = Object.fromEntries(
  STOCK_TOKENS.flatMap((t) => (BRAND_ART[t.symbol] ? [[t.address.toLowerCase(), BRAND_ART[t.symbol]!]] : [])),
);

export function TokenIcon({ address, image }: { address: string; image?: string }) {
  const key = address.toLowerCase();
  const logo = STOCKS[key];
  if (logo) {
    return (
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white" title={`${logo.brand}: official Robinhood Stock Token`}>
        <svg viewBox={logo.viewBox} className="size-5" fill={logo.color} role="img" aria-label={`${logo.brand} logo`}><path d={logo.path} /></svg>
      </span>
    );
  }
  // Set on-chain by the token's launcher. It is their picture, not a verification.
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt="" title="Logo set by the token's launcher" className="size-9 shrink-0 rounded-full object-cover" />;
  if (key === WETH.toLowerCase()) return <span className="grid size-9 shrink-0 place-items-center" title="Wrapped Ether: canonical contract on Robinhood Chain"><TokenETH variant="background" size={36} className="rounded-full" /></span>;
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-line/60 text-mute" title="No official logo for this contract address">
      <Coins className="size-4" aria-hidden />
    </span>
  );
}
