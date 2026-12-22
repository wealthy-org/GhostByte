"use client";
import { faAmazon } from "@fortawesome/free-brands-svg-icons";
import { TokenETH } from "@web3icons/react";
import { Coins } from "lucide-react";
import { siAmd, siNetflix, siPalantir, siTesla } from "simple-icons";

type Mark = { brand: string; viewBox: string; path: string; color: string };

const mark = (brand: string, path: string, color: string, viewBox = "0 0 24 24"): Mark => ({ brand, path, color, viewBox });
const [width, height, , , amazonPath] = faAmazon.icon;

/**
 * Logos are matched by contract address, never by name or symbol: anyone can deploy a token called "Tesla".
 * Stock tokens are the ones sent by the Robinhood testnet faucet. WETH is listed in the Robinhood Chain docs.
 */
const STOCKS: Record<string, Mark> = {
  "0x5884ad2f920c162cfbbacc88c9c51aa75ec09e02": mark("Amazon", amazonPath as string, "#000000", `0 0 ${width} ${height}`),
  "0xc9f9c86933092bbbfff3ccb4b105a4a94bf3bd4e": mark("Tesla", siTesla.path, "#CC0000"),
  "0x71178bac73cbeb415514eb542a8995b82669778d": mark("AMD", siAmd.path, "#000000"),
  "0x1fbe1a0e43594b3455993b5de5fd0a7a266298d0": mark("Palantir", siPalantir.path, "#101113"),
  "0x3b8262a63d25f0477c4dde23f83cfe22cb768c93": mark("Netflix", siNetflix.path, "#E50914"),
};
const WETH = "0x7943e237c7f95da44e0301572d358911207852fa";

export function TokenIcon({ address, image }: { address: string; image?: string }) {
  const key = address.toLowerCase();
  const logo = STOCKS[key];
  if (logo) {
    return (
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white" title={`${logo.brand}: verified testnet address`}>
        <svg viewBox={logo.viewBox} className="size-5" fill={logo.color} role="img" aria-label={`${logo.brand} logo`}><path d={logo.path} /></svg>
      </span>
    );
  }
  // Set on-chain by the token's launcher. It is their picture, not a verification.
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt="" title="Logo set by the token's launcher" className="size-9 shrink-0 rounded-full object-cover" />;
  if (key === WETH) return <span className="grid size-9 shrink-0 place-items-center" title="Wrapped Ether: official testnet address"><TokenETH variant="background" size={36} className="rounded-full" /></span>;
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-line/60 text-mute" title="No official logo for this contract address">
      <Coins className="size-4" aria-hidden />
    </span>
  );
}
