// Usage: DEPLOYER_PRIVATE_KEY=0x... pnpm contracts:deploy
// Use a throwaway testnet key. Never commit it.
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY is required");

const source = readFileSync("lib/artifacts.ts", "utf8");
const block = source.slice(source.indexOf("export const tokenFactory"));
const abi = JSON.parse(block.match(/abi: (\[.*\]),\n/)[1]);
const bytecode = block.match(/bytecode: "(0x[0-9a-f]+)"/)[1];

const rpc = process.env.RPC_URL ?? "https://rpc.testnet.chain.robinhood.com";
const chain = defineChain({
  id: 46630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [rpc] } },
});
const publicClient = createPublicClient({ chain, transport: http() });
if ((await publicClient.getChainId()) !== chain.id) throw new Error("RPC is not Robinhood Chain Testnet");

const wallet = createWalletClient({ chain, transport: http(), account: privateKeyToAccount(key) });
const hash = await wallet.deployContract({ abi, bytecode });
const receipt = await publicClient.waitForTransactionReceipt({ hash });
console.log(`NEXT_PUBLIC_FACTORY_ADDRESS=${receipt.contractAddress}`);
console.log(`FACTORY_DEPLOY_BLOCK=${receipt.blockNumber}`);
