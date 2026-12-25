// Usage: CONFIRM_MAINNET=yes DEPLOYER_PRIVATE_KEY=0x... pnpm contracts:deploy-modules
//
// Deploys the vesting vault, logo registry and community factory on Robinhood Chain mainnet.
// Skips the ones already recorded, so it can be re-run after a partial failure. Real ETH is spent.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { DEPLOYMENT_FILE, EXPLORER_URL, loadNetwork, requireMainnetConfirmation } from "./network.mjs";

const { chain, rpcUrl } = loadNetwork();

const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY is required");
requireMainnetConfirmation("pnpm contracts:deploy-modules", "deploy the module contracts");

const source = readFileSync("packages/shared/src/artifacts.ts", "utf8");
const artifact = (name) => {
  const block = source.slice(source.indexOf(`export const ${name} =`));
  return { abi: JSON.parse(block.match(/abi: (\[.*\]),\r?\n/)[1]), bytecode: block.match(/bytecode: "(0x[0-9a-f]+)"/)[1] };
};

const reader = createPublicClient({ chain, transport: http(rpcUrl) });
if ((await reader.getChainId()) !== chain.id) throw new Error(`RPC is not Robinhood Chain mainnet (chain ${chain.id})`);
const account = privateKeyToAccount(key);
const balance = await reader.getBalance({ address: account.address });
console.log(`Deployer ${account.address} has ${formatEther(balance)} ETH on chain ${chain.id}`);
if (balance === 0n) throw new Error("The deployer holds no ETH on Robinhood Chain mainnet. Bridge some ETH first.");
const wallet = createWalletClient({ chain, transport: http(rpcUrl), account });

for (const name of ["vestingVault", "logoRegistry", "communityFactory"]) {
  const deployment = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
  if (deployment[name]) { console.log(`${name} already deployed at ${deployment[name]}`); continue; }
  const receipt = await reader.waitForTransactionReceipt({ hash: await wallet.deployContract(artifact(name)) });
  if (receipt.status !== "success") throw new Error(`${name} failed to deploy`);
  writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify({ ...deployment, [name]: receipt.contractAddress }, null, 2)}\n`);
  console.log(`${name} deployed at ${receipt.contractAddress}  (${EXPLORER_URL}/address/${receipt.contractAddress})`);
}
console.log(`Saved to ${DEPLOYMENT_FILE}. Verify each with: pnpm contracts:verify <address> <ContractName>`);
