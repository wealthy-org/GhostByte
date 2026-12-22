import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createPublicClient, createTestClient, createWalletClient, http, parseEventLogs, type Address } from "viem";
import { foundry } from "viem/chains";
import { tokenFactory } from "@ghostbyte/shared/artifacts";

// Run the platform binary directly so it works the same on Windows, macOS and Linux.
function anvilBinary() {
  const os = process.platform;
  const arch = process.arch === "x64" ? "amd64" : process.arch;
  const local = createRequire(import.meta.url);
  const wrapper = createRequire(local.resolve("@foundry-rs/anvil/package.json"));
  return wrapper.resolve(`@foundry-rs/anvil-${os}-${arch}/bin/anvil${os === "win32" ? ".exe" : ""}`);
}

export async function startChain(port: number, chainId: number = foundry.id) {
  const node = spawn(anvilBinary(), ["--port", String(port), "--chain-id", String(chainId), "--silent"]);
  const local = { ...foundry, id: chainId };
  const transport = http(`http://127.0.0.1:${port}`);
  const reader = createPublicClient({ chain: local, transport, pollingInterval: 100 });
  const wallet = createWalletClient({ chain: local, transport });
  const test = createTestClient({ chain: local, mode: "anvil", transport });
  for (let i = 0; i < 100; i++) {
    try { await test.getAutomine(); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  const [account, other] = await wallet.getAddresses();
  const hash = await wallet.deployContract({ account, abi: tokenFactory.abi, bytecode: tokenFactory.bytecode });
  const factory = (await reader.waitForTransactionReceipt({ hash })).contractAddress!;

  const launch = async (name: string, symbol: string, supply: bigint): Promise<Address> => {
    const { request } = await reader.simulateContract({ account, address: factory, abi: tokenFactory.abi, functionName: "launch", args: [name, symbol, supply, ""] });
    const receipt = await reader.waitForTransactionReceipt({ hash: await wallet.writeContract(request) });
    return parseEventLogs({ abi: tokenFactory.abi, logs: receipt.logs, eventName: "TokenLaunched" })[0].args.token;
  };
  return { reader, wallet, test, account, other, factory, launch, stop: () => node.kill() };
}
