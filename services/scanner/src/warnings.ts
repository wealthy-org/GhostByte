import type { Address } from "viem";

/** Token addresses known from the Robinhood testnet faucet and chain docs. */
const KNOWN = new Set([
  "0x5884ad2f920c162cfbbacc88c9c51aa75ec09e02", "0xc9f9c86933092bbbfff3ccb4b105a4a94bf3bd4e", "0x71178bac73cbeb415514eb542a8995b82669778d",
  "0x1fbe1a0e43594b3455993b5de5fd0a7a266298d0", "0x3b8262a63d25f0477c4dde23f83cfe22cb768c93", "0x7943e237c7f95da44e0301572d358911207852fa", "0x33e4191705c386532ba27cbf171db86919200b94",
]);
const FAMOUS = /\b(usdc|usdt|usdg|weth|wbtc|robinhood|tesla|tsla|amazon|amzn|netflix|nflx|palantir|pltr|amd)\b/i;

type Input = {
  address: Address; name: string | null; symbol: string | null;
  topHolders: { address: string; share: number }[];
  pooledWeth: number | null;
};

/** Things worth seeing next to the score. They are not rule findings and do not change it. */
export function warningsFor({ address, name, symbol, topHolders, pooledWeth }: Input) {
  const out: string[] = [];
  const top = topHolders.find((h) => !/^0x0{36}(0000|dead)$/i.test(h.address));
  if (top && top.share > 50) out.push(`One address holds ${top.share}% of the supply.`);
  if (pooledWeth === 0) out.push("No trading pool was found on the exchanges we checked, so you may not be able to sell.");
  if (!KNOWN.has(address.toLowerCase()) && FAMOUS.test(`${name ?? ""} ${symbol ?? ""}`)) out.push("The name or symbol matches a well-known asset. Anyone can choose any name, so check the address.");
  return out;
}
