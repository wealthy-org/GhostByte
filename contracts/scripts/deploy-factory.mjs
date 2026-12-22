// Usage: DEPLOYER_PRIVATE_KEY=0x... pnpm contracts:deploy
// Use a throwaway testnet key. Never commit it.
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
try { process.loadEnvFile(".env"); } catch { /* optional */ }

const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY is required");

const source = readFileSync("packages/shared/src/artifacts.ts", "utf8");
const block = source.slice(source.indexOf("export const tokenFactory"));
const abi = JSON.parse(block.match(/abi: (\[.*\]),\r?\n/)[1]);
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
writeFileSync("contracts/deployments/46630.json", `${JSON.stringify({ chainId: chain.id, tokenFactory: receipt.contractAddress, deployBlock: Number(receipt.blockNumber) }, null, 2)}\n`);
console.log(`Factory deployed at ${receipt.contractAddress}. Saved to contracts/deployments/46630.json`);
