// Shared network definition for the deploy and verify scripts. Robinhood Chain mainnet only.
//
// Values verified against https://docs.robinhood.com/chain/connecting and against the chain
// itself: eth_chainId on the public RPC answers 0x1237.
import { fileURLToPath } from "node:url";
import { defineChain } from "viem";

export const CHAIN_ID = 4663;
export const EXPLORER_URL = "https://robinhoodchain.blockscout.com";
export const DEPLOYMENT_FILE = "contracts/deployments/4663.json";

/**
 * Moves to the repository root, reads .env if there is one, and returns everything the scripts
 * need. Called rather than run on import so that .env is read from the right directory.
 */
export function loadNetwork() {
  process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
  try { process.loadEnvFile(".env"); } catch { /* optional */ }

  const rpcUrl = process.env.RPC_URL || "https://rpc.mainnet.chain.robinhood.com";
  const explorerApi = (process.env.EXPLORER_API_URL || `${EXPLORER_URL}/api/v2`).replace(/\/+$/, "");
  const chain = defineChain({
    id: CHAIN_ID,
    name: "Robinhood Chain",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
    blockExplorers: { default: { name: "Blockscout", url: EXPLORER_URL } },
  });
  return { chain, rpcUrl, explorerApi };
}

/**
 * Deploying spends real ETH and cannot be undone, so it never happens by accident: the caller has
 * to say so in the environment. Running the script on its own stops here.
 */
export function requireMainnetConfirmation(command, what) {
  if ((process.env.CONFIRM_MAINNET || "").toLowerCase() === "yes") return;
  console.error(
    `Refusing to ${what} on Robinhood Chain mainnet (chain ${CHAIN_ID}) without confirmation.\n` +
    "This spends real ETH and the result is permanent.\n\n" +
    "  1. Check the deployer address and its balance on " + EXPLORER_URL + "\n" +
    "  2. Re-run with the confirmation flag:\n\n" +
    `     CONFIRM_MAINNET=yes ${command}\n`,
  );
  process.exit(1);
}
