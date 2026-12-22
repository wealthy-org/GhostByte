import { startChain } from "../contracts/test/anvil";

/** A local chain with the testnet's chain ID and a freshly deployed factory. */
export default async function setup() {
  const chain = await startChain(8600, 46630);
  return () => { chain.stop(); };
}
