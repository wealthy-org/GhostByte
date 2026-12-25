import type { Address } from "viem";
import { CANONICAL_ADDRESSES } from "@ghostbyte/shared/tokens";

/** Official Robinhood Chain mainnet contracts. Anything else using these tickers borrowed them. */
const KNOWN = CANONICAL_ADDRESSES;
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
  if (!KNOWN.has(address.toLowerCase()) && FAMOUS.test(`${name ?? ""} ${symbol ?? ""}`)) out.push("The name or symbol matches a well-known asset. Anyone can deploy a token with any name on this network, so check the contract address.");
  return out;
}
