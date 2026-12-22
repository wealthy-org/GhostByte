// Usage: pnpm contracts:verify                          (verifies the deployed factory)
//        pnpm contracts:verify 0xAddress FixedSupplyToken   (verifies a launched token)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COMPILER, CONTRACTS, compileContracts } from "./solc-input.mjs";

const deployment = JSON.parse(readFileSync(fileURLToPath(new URL("../deployments/46630.json", import.meta.url)), "utf8"));
const api = process.env.EXPLORER_API ?? "https://explorer.testnet.chain.robinhood.com/api/v2";
const [address = deployment.tokenFactory, name = "TokenFactory"] = process.argv.slice(2);

const fail = (message) => { console.error(message); process.exit(1); };
if (!address) fail("No factory is deployed yet. Run pnpm contracts:deploy first, or pass an address.");
if (!/^0x[0-9a-fA-F]{40}$/.test(address)) fail(`Not a contract address: ${address}`);
if (!CONTRACTS.includes(name)) fail(`Contract must be one of: ${CONTRACTS.join(", ")}`);

const isVerified = async () => {
  const res = await fetch(`${api}/smart-contracts/${address}`, { signal: AbortSignal.timeout(20_000) });
  return res.ok && (await res.json()).is_verified === true;
};
const link = `${api.replace(/\/api\/v2$/, "")}/address/${address}?tab=contract`;

if (await isVerified()) {
  console.log(`Already verified: ${link}`);
  process.exit(0);
}

const form = new FormData();
form.append("compiler_version", COMPILER);
form.append("contract_name", `${name}.sol:${name}`);
form.append("license_type", "mit");
form.append("autodetect_constructor_args", "true");
form.append("files[0]", new Blob([JSON.stringify(compileContracts().input)], { type: "application/json" }), "input.json");

const res = await fetch(`${api}/smart-contracts/${address}/verification/via/standard-input`, { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
if (!res.ok) fail(`The explorer rejected the request (${res.status}): ${(await res.text()).slice(0, 500)}`);
console.log("Submitted. Waiting for the explorer...");

const wait = Number(process.env.VERIFY_POLL_MS ?? 5000);
for (let i = 0; i < 36; i++) {
  await new Promise((resolve) => setTimeout(resolve, wait));
  if (await isVerified().catch(() => false)) {
    console.log(`Verified: ${link}`);
    process.exit(0);
  }
}
fail(`Not confirmed yet. Check ${link} in a few minutes.`);
