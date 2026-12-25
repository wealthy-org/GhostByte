// Usage: CONFIRM_MAINNET=yes DEPLOYER_PRIVATE_KEY=0x... pnpm contracts:deploy
//
// Deploys the TokenFactory on Robinhood Chain mainnet and writes its address to
// contracts/deployments/4663.json. This spends real ETH. Never commit a private key.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { DEPLOYMENT_FILE, EXPLORER_URL, loadNetwork, requireMainnetConfirmation } from "./network.mjs";

const { chain, rpcUrl } = loadNetwork();

const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY is required");
requireMainnetConfirmation("pnpm contracts:deploy", "deploy the token factory");

const existing = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
if (existing.tokenFactory) {
  console.error(
    `A factory is already recorded at ${existing.tokenFactory} (chain ${existing.chainId}).\n` +
    `Deploying again would replace it. Delete the "tokenFactory" entry in ${DEPLOYMENT_FILE} first if that is what you want.`,
  );
  process.exit(1);
}

const source = readFileSync("packages/shared/src/artifacts.ts", "utf8");
const block = source.slice(source.indexOf("export const tokenFactory"));
const abi = JSON.parse(block.match(/abi: (\[.*\]),\r?\n/)[1]);
const bytecode = block.match(/bytecode: "(0x[0-9a-f]+)"/)[1];

const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
if ((await publicClient.getChainId()) !== chain.id) throw new Error(`RPC is not Robinhood Chain mainnet (chain ${chain.id})`);

const account = privateKeyToAccount(key);
const balance = await publicClient.getBalance({ address: account.address });
console.log(`Deployer ${account.address} has ${formatEther(balance)} ETH on chain ${chain.id}`);
if (balance === 0n) throw new Error("The deployer holds no ETH on Robinhood Chain mainnet. Bridge some ETH first.");

const wallet = createWalletClient({ chain, transport: http(rpcUrl), account });
const hash = await wallet.deployContract({ abi, bytecode });
console.log(`Sent ${hash}, waiting for the network...`);
const receipt = await publicClient.waitForTransactionReceipt({ hash });
if (receipt.status !== "success") throw new Error(`The deployment transaction reverted: ${EXPLORER_URL}/tx/${hash}`);

const deployment = { ...existing, chainId: chain.id, tokenFactory: receipt.contractAddress, deployBlock: Number(receipt.blockNumber) };
writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify(deployment, null, 2)}\n`);
console.log(`Factory deployed at ${receipt.contractAddress} in block ${receipt.blockNumber}.`);
console.log(`Saved to ${DEPLOYMENT_FILE}.`);
console.log(`Next: pnpm contracts:verify   then   CONFIRM_MAINNET=yes pnpm contracts:deploy-modules`);
