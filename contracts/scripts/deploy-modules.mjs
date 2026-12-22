// Usage: DEPLOYER_PRIVATE_KEY=0x... pnpm contracts:deploy-modules
// Deploys the vesting vault, logo registry and community factory. Skips the ones already deployed.
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
try { process.loadEnvFile(".env"); } catch { /* optional */ }

const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY is required");

const source = readFileSync("packages/shared/src/artifacts.ts", "utf8");
const artifact = (name) => {
  const block = source.slice(source.indexOf(`export const ${name} =`));
  return { abi: JSON.parse(block.match(/abi: (\[.*\]),\r?\n/)[1]), bytecode: block.match(/bytecode: "(0x[0-9a-f]+)"/)[1] };
};

const rpc = process.env.RPC_URL ?? "https://rpc.testnet.chain.robinhood.com";
const chain = defineChain({ id: 46630, name: "Robinhood Chain Testnet", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [rpc] } } });
const reader = createPublicClient({ chain, transport: http() });
if ((await reader.getChainId()) !== chain.id) throw new Error("RPC is not Robinhood Chain Testnet");
const wallet = createWalletClient({ chain, transport: http(), account: privateKeyToAccount(key) });

const file = "contracts/deployments/46630.json";
for (const name of ["vestingVault", "logoRegistry", "communityFactory"]) {
  const deployment = JSON.parse(readFileSync(file, "utf8"));
  if (deployment[name]) { console.log(`${name} already deployed at ${deployment[name]}`); continue; }
  const receipt = await reader.waitForTransactionReceipt({ hash: await wallet.deployContract(artifact(name)) });
  if (receipt.status !== "success") throw new Error(`${name} failed to deploy`);
  writeFileSync(file, `${JSON.stringify({ ...deployment, [name]: receipt.contractAddress }, null, 2)}\n`);
  console.log(`${name} deployed at ${receipt.contractAddress}`);
}
console.log(`Saved to ${file}. Verify each with: pnpm contracts:verify <address> <ContractName>`);
