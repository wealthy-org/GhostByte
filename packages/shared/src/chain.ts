import { createPublicClient, defineChain, http, isAddress, type Address } from "viem";
import deployment from "../../../contracts/deployments/4663.json";

/**
 * Robinhood Chain mainnet. Every value here was checked against
 * https://docs.robinhood.com/chain/connecting and against the chain itself:
 * eth_chainId on the public RPC answers 0x1237, and Multicall3 has code at the
 * address below. This app runs on mainnet only.
 */
export const robinhood = defineChain({
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  // The override exists so end-to-end tests can point the app at a local chain.
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.mainnet.chain.robinhood.com"] } },
  blockExplorers: { default: { name: "Blockscout", url: "https://robinhoodchain.blockscout.com" } },
  contracts: { multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11" } },
});

export const CHAIN_ID = robinhood.id;
export const CHAIN_NAME = robinhood.name;
/** 0x1237. What wallet_addEthereumChain and wallet_switchEthereumChain expect. */
export const CHAIN_HEX = `0x${robinhood.id.toString(16)}`;
export const IS_TESTNET = false;

/** Name of the network as it appears in sentences and share text. */
export const NETWORK_LABEL = "Robinhood Chain";
/** "mainnet" here. Used in small status chips. */
export const NETWORK_KIND = "Mainnet";

export const EXPLORER = robinhood.blockExplorers.default.url;

/**
 * Base URL for server-side explorer calls (holders, verified source, event logs, token lists).
 * Defaults to the public Blockscout API. That host sits behind a Cloudflare challenge and answers
 * 403 to plain server-side requests, so set EXPLORER_API_URL to a keyed or unchallenged Blockscout
 * endpoint (for example a Blockscout PRO instance or your own proxy) if those features fail.
 */
export const EXPLORER_API = (process.env.EXPLORER_API_URL || `${EXPLORER}/api/v2`).replace(/\/+$/, "");

/**
 * Optional key for the explorer API. Blockscout's own multichain endpoint
 * (https://api.blockscout.com/4663/api/v2) serves chain 4663 and needs one; the key is sent as
 * the `apikey` query parameter.
 */
export const EXPLORER_API_KEY = process.env.EXPLORER_API_KEY || "";

/** Builds an explorer API URL, adding the key when one is configured. */
export const explorerApiUrl = (path: string) => {
  const url = `${EXPLORER_API}${path}`;
  if (!EXPLORER_API_KEY) return url;
  return `${url}${url.includes("?") ? "&" : "?"}apikey=${encodeURIComponent(EXPLORER_API_KEY)}`;
};

const factory = process.env.NEXT_PUBLIC_FACTORY_ADDRESS || deployment.tokenFactory || "";
export const FACTORY_ADDRESS: Address | null = isAddress(factory) ? factory : null;

export const FACTORY_DEPLOY_BLOCK = BigInt(process.env.FACTORY_DEPLOY_BLOCK || deployment.deployBlock || 0);

/** True once the factory exists on chain and its deploy block is known. */
export const FACTORY_READY = FACTORY_ADDRESS !== null && FACTORY_DEPLOY_BLOCK > 0n;

export const publicClient = () =>
  createPublicClient({ chain: robinhood, transport: http(undefined, { timeout: 12_000, retryCount: 2 }) });

export const short = (value: string, size = 4) => `${value.slice(0, size + 2)}...${value.slice(-size)}`;

// Optional modules. Each stays hidden until its address is set.
const optional = (value: string | undefined): Address | null => (value && isAddress(value) ? value : null);
const modules = deployment as { vestingVault?: string; logoRegistry?: string; communityFactory?: string };
export const VAULT_ADDRESS = optional(process.env.NEXT_PUBLIC_VAULT_ADDRESS || modules.vestingVault);
export const LOGOS_ADDRESS = optional(process.env.NEXT_PUBLIC_LOGOS_ADDRESS || modules.logoRegistry);
export const COMMUNITY_ADDRESS = optional(process.env.NEXT_PUBLIC_COMMUNITY_ADDRESS || modules.communityFactory);

/**
 * A fee ceiling with room for the base fee to rise between estimating and sending. Gas is very
 * cheap here and only the real base fee is charged, so the margin costs nothing when unused.
 */
export async function feeCeiling(reader: { getBlock(): Promise<{ baseFeePerGas: bigint | null }>; getGasPrice(): Promise<bigint> }) {
  const base = (await reader.getBlock()).baseFeePerGas ?? (await reader.getGasPrice());
  const maxPriorityFeePerGas = base / 10n;
  return { maxFeePerGas: base * 2n + maxPriorityFeePerGas, maxPriorityFeePerGas };
}
