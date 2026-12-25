import type { Address } from "viem";

/**
 * Canonical contracts on Robinhood Chain mainnet, copied from
 * https://docs.robinhood.com/chain/contracts/ and then checked against the chain:
 * each address below answers the name() and symbol() shown here.
 *
 * Always match these by contract address, never by name or symbol: anyone can deploy a token
 * that calls itself "Tesla".
 */
export const WETH: Address = "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73";
export const USDG: Address = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";

type KnownToken = { address: Address; symbol: string; name: string };

/** Robinhood Stock Tokens the app shows a logo for, and offers as scanner examples. */
export const STOCK_TOKENS: KnownToken[] = [
  { symbol: "TSLA", name: "Tesla", address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d" },
  { symbol: "AMZN", name: "Amazon", address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54" },
  { symbol: "NFLX", name: "Netflix", address: "0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8" },
  { symbol: "AMD", name: "AMD", address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC" },
  { symbol: "PLTR", name: "Palantir", address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A" },
  { symbol: "NVDA", name: "NVIDIA", address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC" },
];

/**
 * Addresses that are genuinely what their name says. Used to tell a real stock token apart from a
 * copy that borrowed the ticker, so it holds every official contract we know of, lowercased.
 */
export const CANONICAL_ADDRESSES = new Set<string>(
  [WETH, USDG, ...STOCK_TOKENS.map((t) => t.address)].map((a) => a.toLowerCase()),
);
