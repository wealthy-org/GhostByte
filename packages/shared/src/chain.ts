import { createPublicClient, defineChain, http, isAddress, type Address } from "viem";
import deployment from "../../../contracts/deployments/46630.json";

export const robinhoodTestnet = defineChain({
  id: 46630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  // The override exists so end-to-end tests can point the app at a local chain.
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.testnet.chain.robinhood.com"] } },
  blockExplorers: { default: { name: "Blockscout", url: "https://explorer.testnet.chain.robinhood.com" } },
  contracts: { multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11" } },
  testnet: true,
});

export const EXPLORER = robinhoodTestnet.blockExplorers.default.url;
export const FAUCET = "https://faucet.testnet.chain.robinhood.com";

const factory = process.env.NEXT_PUBLIC_FACTORY_ADDRESS || deployment.tokenFactory || "";
export const FACTORY_ADDRESS: Address | null = isAddress(factory) ? factory : null;

export const FACTORY_DEPLOY_BLOCK = BigInt(process.env.FACTORY_DEPLOY_BLOCK || deployment.deployBlock || 0);

export const publicClient = () =>
  createPublicClient({ chain: robinhoodTestnet, transport: http(undefined, { timeout: 12_000, retryCount: 2 }) });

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
