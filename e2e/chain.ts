import { communityFactory, logoRegistry, vestingVault } from "../packages/shared/src/artifacts";
import { startChain } from "../contracts/test/anvil";

/** A local chain with the testnet's chain ID and freshly deployed contracts. */
export default async function setup() {
  const chain = await startChain(8600, 46630);
  // The order fixes the addresses that run.mjs builds the app with.
  for (const { abi, bytecode } of [vestingVault, logoRegistry, communityFactory]) {
    const hash = await chain.wallet.deployContract({ account: chain.account!, abi, bytecode });
    await chain.reader.waitForTransactionReceipt({ hash });
  }
  return () => { chain.stop(); };
}
