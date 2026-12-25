// Usage: pnpm contracts:verify                          (verifies the deployed factory)
//        pnpm contracts:verify 0xAddress FixedSupplyToken   (verifies a launched token)
//
// Verification publishes source code. It costs no gas and needs no private key.
import { readFileSync } from "node:fs";
import { COMPILER, CONTRACTS, compileContracts } from "./solc-input.mjs";
import { DEPLOYMENT_FILE, EXPLORER_URL, loadNetwork } from "./network.mjs";

const { explorerApi } = loadNetwork();

const deployment = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
const [address = deployment.tokenFactory, name = "TokenFactory"] = process.argv.slice(2);

const fail = (message) => { console.error(message); process.exit(1); };
if (!address) fail("No factory is deployed yet. Run pnpm contracts:deploy first, or pass an address.");
if (!/^0x[0-9a-fA-F]{40}$/.test(address)) fail(`Not a contract address: ${address}`);
if (!CONTRACTS.includes(name)) fail(`Contract must be one of: ${CONTRACTS.join(", ")}`);

const link = `${EXPLORER_URL}/address/${address}?tab=contract`;

// The public Blockscout on mainnet sits in front of a Cloudflare challenge and answers 403 to
// server-side requests. Say so plainly instead of reporting a generic failure.
const cloudflareHint =
  `\n\n${EXPLORER_URL} is behind a Cloudflare challenge and refused this request.\n` +
  `Point EXPLORER_API_URL at a Blockscout endpoint that accepts server-side calls, or verify by hand\n` +
  `in a browser at ${EXPLORER_URL}/address/${address}?tab=contract`;

const apiKey = process.env.EXPLORER_API_KEY;
const withKey = (url) => (apiKey ? `${url}${url.includes("?") ? "&" : "?"}apikey=${encodeURIComponent(apiKey)}` : url);

const isVerified = async () => {
  const res = await fetch(withKey(`${explorerApi}/smart-contracts/${address}`), { signal: AbortSignal.timeout(20_000) });
  return res.ok && (await res.json()).is_verified === true;
};

if (await isVerified().catch(() => false)) {
  console.log(`Already verified: ${link}`);
  process.exit(0);
}

const form = new FormData();
form.append("compiler_version", COMPILER);
form.append("contract_name", `${name}.sol:${name}`);
form.append("license_type", "mit");
form.append("autodetect_constructor_args", "true");
form.append("files[0]", new Blob([JSON.stringify(compileContracts().input)], { type: "application/json" }), "input.json");

const res = await fetch(withKey(`${explorerApi}/smart-contracts/${address}/verification/via/standard-input`), { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
if (!res.ok) {
  const detail = (await res.text()).slice(0, 500);
  fail(`The explorer rejected the request (${res.status}): ${detail}${res.status === 403 || res.status === 503 ? cloudflareHint : ""}`);
}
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
