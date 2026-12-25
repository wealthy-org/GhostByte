// Usage: CONFIRM_MAINNET=yes DEPLOYER_KEY_FILE=C:\keys\deployer.key pnpm contracts:deploy-mainnet [--fresh] [--pace 300]
//        pnpm contracts:deploy-mainnet --verify-only [--pace 300]
//
// One run for the whole mainnet deployment on Robinhood Chain (chain 4663):
// check the network, compile, deploy the four contracts, verify each on Blockscout,
// and record the addresses in contracts/deployments/4663.json.
//
// This spends real ETH and the result is permanent. It stops at the first failure.
// The private key is read from DEPLOYER_KEY_FILE (a file outside the repository) or
// DEPLOYER_PRIVATE_KEY. It is never printed and never passed on the command line.
//
// --fresh        back up the recorded addresses to 4663.previous.json and deploy new contracts
// --verify-only  no transactions and no key. Checks the network, compiles, verifies the contracts
//                already recorded in 4663.json, and prints the summary
// --pace         pause in milliseconds between steps (default 300), so the output can be followed
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isAbsolute, relative, resolve } from "node:path";
import { createPublicClient, createWalletClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { COMPILER, CONTRACTS, compileContracts } from "./solc-input.mjs";
import { CHAIN_ID, DEPLOYMENT_FILE, EXPLORER_URL, loadNetwork, requireMainnetConfirmation } from "./network.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PLAN = [
  { name: "TokenFactory", field: "tokenFactory" },
  { name: "LogoRegistry", field: "logoRegistry" },
  { name: "VestingVault", field: "vestingVault" },
  { name: "CommunityFactory", field: "communityFactory" },
];
const FIELDS = PLAN.map((p) => p.field);
const TOTAL_STEPS = 8;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const redact = (text) =>
  String(text).replace(/0x[0-9a-fA-F]{64}/g, "[key hidden]").replace(/apikey=[^&\s"']+/gi, "apikey=[hidden]");
const fail = (message) => {
  console.error(`\n✗ ${redact(message)}`);
  process.exit(1);
};
const fmt = (wei) => Number(formatEther(wei)).toFixed(6);
const short = (address) => `${address.slice(0, 4)}…${address.slice(-2)}`;
const link = (address) => `${EXPLORER_URL}/address/${address}`;

async function main() {
  // ---- options -------------------------------------------------------------
  const args = process.argv.slice(2);
  if (args.some((a) => /0x[0-9a-fA-F]{64}/.test(a))) fail("Do not pass a private key on the command line. Use DEPLOYER_KEY_FILE.");
  let fresh = false;
  let verifyOnly = false;
  let pace = 300;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--fresh") fresh = true;
    else if (args[i] === "--verify-only") verifyOnly = true;
    else if (args[i] === "--pace") {
      pace = Number(args[++i]);
      if (!Number.isFinite(pace) || pace < 0) fail("--pace needs a number of milliseconds, for example --pace 300");
    } else fail(`Unknown option: ${args[i]}`);
  }
  if (verifyOnly && fresh) fail("--verify-only and --fresh cannot be used together.");
  const pause = () => sleep(pace);
  const step = (n, title) => console.log(`\n[${n}/${TOTAL_STEPS}] ${title}`);
  const line = (text) => console.log(`      ${text}`);

  // ---- network config and key ----------------------------------------------
  const { chain, rpcUrl, explorerApi } = loadNetwork();
  const current = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
  let account = null;
  if (!verifyOnly) {
    requireMainnetConfirmation("pnpm contracts:deploy-mainnet", "deploy the contracts");
    let key = process.env.DEPLOYER_PRIVATE_KEY || "";
    if (process.env.DEPLOYER_KEY_FILE) {
      const full = resolve(process.env.DEPLOYER_KEY_FILE);
      const rel = relative(ROOT, full);
      // Inside the repository when the relative path does not climb out of it.
      if (!isAbsolute(rel) && !rel.startsWith("..")) fail("DEPLOYER_KEY_FILE must be outside the repository, so the key can never be committed.");
      key = readFileSync(full, "utf8").trim();
    }
    if (!/^0x[0-9a-fA-F]{64}$/.test(key)) fail("No valid deployer key. Set DEPLOYER_KEY_FILE to a file outside the repository, or DEPLOYER_PRIVATE_KEY.");
    account = privateKeyToAccount(key);
  }

  // ---- what is already recorded --------------------------------------------
  const recorded = FIELDS.filter((f) => current[f]);
  if (verifyOnly) {
    const missing = FIELDS.filter((f) => !current[f]);
    if (missing.length) fail(`${DEPLOYMENT_FILE} has no address for ${missing.join(", ")}. Deploy first, then run --verify-only.`);
  } else {
    if (recorded.length && !fresh) {
      fail(
        `${DEPLOYMENT_FILE} already records ${recorded.join(", ")}.\n` +
          "Run with --fresh to back up that file and deploy new contracts.\n" +
          "The live site keeps using the old addresses until its environment variables are changed.\n" +
          "To only verify and print the summary, run with --verify-only.",
      );
    }
    if (recorded.length) copyFileSync(DEPLOYMENT_FILE, DEPLOYMENT_FILE.replace(/\.json$/, ".previous.json"));
  }
  const record = verifyOnly
    ? { ...current }
    : { chainId: CHAIN_ID, tokenFactory: "", deployBlock: 0, vestingVault: "", logoRegistry: "", communityFactory: "" };
  const saveRecord = () => writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify(record, null, 2)}\n`);

  // ---- 1. network ----------------------------------------------------------
  step(1, "Check the network");
  const reader = createPublicClient({ chain, transport: http(rpcUrl) });
  const chainId = await reader.getChainId();
  if (chainId !== CHAIN_ID) fail(`The RPC answered chain ${chainId}, not ${CHAIN_ID}. Nothing was sent.`);
  line(`chainId ${chainId} ✓ Robinhood Chain Mainnet`);
  if (account) {
    const balance = await reader.getBalance({ address: account.address });
    line(`deployer ${short(account.address)}   balance ${fmt(balance)} ETH`);
    if (balance === 0n) fail("The deployer holds no ETH on Robinhood Chain mainnet. Bridge ETH first.");
  } else {
    line("verify-only: no transactions, no key needed");
  }
  await pause();

  // ---- 2. compile ----------------------------------------------------------
  step(2, "Compile");
  const { input, output } = compileContracts();
  const comp = (name) => output.contracts[`${name}.sol`][name];
  const bytecodeOf = (name) => `0x${comp(name).evm.bytecode.object}`;
  line(`solc ${COMPILER.slice(1).split("+")[0]} ✓ ${CONTRACTS.length} contracts`);
  for (const { name } of PLAN) {
    const ctor = comp(name).abi.find((item) => item.type === "constructor");
    if (ctor?.inputs?.length) fail(`${name} takes constructor arguments. This script deploys without them, so update it first.`);
  }
  const artifacts = readFileSync(new URL("../../packages/shared/src/artifacts.ts", import.meta.url), "utf8");
  const stale = PLAN.map((p) => p.name).filter((name) => !artifacts.includes(bytecodeOf(name).slice(2)));
  if (stale.length) line(`note: packages/shared/src/artifacts.ts is out of date for ${stale.join(", ")}. Run pnpm contracts:compile and commit it.`);
  await pause();

  // ---- deploy (skipped in verify-only mode) --------------------------------
  const receipts = {};
  if (account) {
    // pre-flight cost check
    const fees = await reader.estimateFeesPerGas();
    let gasEstimate = 0n;
    for (const { name } of PLAN) gasEstimate += await reader.estimateGas({ account: account.address, data: bytecodeOf(name) });
    const maxCost = gasEstimate * fees.maxFeePerGas;
    const balance = await reader.getBalance({ address: account.address });
    line(`estimated cost up to ${fmt(maxCost)} ETH for ${PLAN.length} deployments`);
    if (balance < (maxCost * 12n) / 10n) fail(`The balance is too low. About ${fmt(maxCost)} ETH is needed, plus a 20% margin. Bridge more ETH first.`);

    // 3-6. deploy
    const wallet = createWalletClient({ chain, transport: http(rpcUrl), account });
    for (const [index, { name, field }] of PLAN.entries()) {
      step(index + 3, `Deploy ${name}`);
      const hash = await wallet.deployContract({ abi: comp(name).abi, bytecode: bytecodeOf(name) });
      const receipt = await reader.waitForTransactionReceipt({ hash, timeout: 180_000 });
      if (receipt.status !== "success") fail(`${name} deployment reverted: ${EXPLORER_URL}/tx/${hash}`);
      record[field] = receipt.contractAddress;
      if (field === "tokenFactory") record.deployBlock = Number(receipt.blockNumber);
      saveRecord();
      const cost = receipt.gasUsed * receipt.effectiveGasPrice;
      receipts[name] = { address: receipt.contractAddress, hash, gas: receipt.gasUsed, cost };
      line(`${receipt.contractAddress}`);
      line(`tx ${hash}`);
      line(`gas ${receipt.gasUsed.toLocaleString("en-US")}   cost ${fmt(cost)} ETH`);
      await pause();
    }
  } else {
    for (const { name, field } of PLAN) receipts[name] = { address: current[field], hash: null, gas: null, cost: null };
  }

  // ---- 7. verify -----------------------------------------------------------
  step(7, "Verify source on Blockscout");
  const apiKey = process.env.EXPLORER_API_KEY;
  const withKey = (url) => (apiKey ? `${url}${url.includes("?") ? "&" : "?"}apikey=${encodeURIComponent(apiKey)}` : url);
  const isVerified = async (address) => {
    const res = await fetch(withKey(`${explorerApi}/smart-contracts/${address}`), { signal: AbortSignal.timeout(20_000) });
    return res.ok && (await res.json()).is_verified === true;
  };
  const cloudflareHint =
    `\n${EXPLORER_URL} may sit behind a Cloudflare challenge that refuses server-side requests.\n` +
    "Set EXPLORER_API_URL=https://api.blockscout.com/4663/api/v2 and EXPLORER_API_KEY in .env,\n" +
    "then verify the contract again with: pnpm contracts:verify <address> <Name>";
  for (const { name } of PLAN) {
    const { address } = receipts[name];
    if (await isVerified(address).catch(() => false)) {
      line(`${name.padEnd(17)} verified ✓  ${link(address)}`);
      await pause();
      continue;
    }
    const form = new FormData();
    form.append("compiler_version", COMPILER);
    form.append("contract_name", `${name}.sol:${name}`);
    form.append("license_type", "mit");
    form.append("autodetect_constructor_args", "true");
    form.append("files[0]", new Blob([JSON.stringify(input)], { type: "application/json" }), "input.json");
    const res = await fetch(withKey(`${explorerApi}/smart-contracts/${address}/verification/via/standard-input`), {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      fail(`The explorer rejected ${name} (${res.status}): ${detail}${res.status === 403 || res.status === 503 ? cloudflareHint : ""}`);
    }
    let confirmed = false;
    for (let i = 0; i < 36 && !confirmed; i++) {
      await sleep(Number(process.env.VERIFY_POLL_MS ?? 5000));
      confirmed = await isVerified(address).catch(() => false);
    }
    if (!confirmed) fail(`${name} was sent to the explorer but is not confirmed yet. Check ${link(address)}?tab=contract in a few minutes.`);
    line(`${name.padEnd(17)} verified ✓  ${link(address)}`);
    await pause();
  }

  // ---- 8. summary ----------------------------------------------------------
  step(8, "Summary");
  const measured = Object.values(receipts).every((r) => r.gas !== null);
  console.log("");
  console.log("Contract           Address                                      Gas        Cost (ETH)");
  for (const { name } of PLAN) {
    const r = receipts[name];
    const gas = r.gas === null ? "-".padStart(10) : r.gas.toLocaleString("en-US").padStart(10);
    const cost = r.cost === null ? "-" : fmt(r.cost);
    console.log(`${name.padEnd(18)} ${r.address}  ${gas}  ${cost}`);
  }
  if (measured) {
    const totalGas = Object.values(receipts).reduce((sum, r) => sum + r.gas, 0n);
    const totalCost = Object.values(receipts).reduce((sum, r) => sum + r.cost, 0n);
    console.log(`\nTotal gas ${totalGas.toLocaleString("en-US")}   total cost ${fmt(totalCost)} ETH`);
  } else {
    console.log("\nGas figures were recorded when the contracts were deployed, not in this run.");
  }
  for (const { name } of PLAN) console.log(`  ${name.padEnd(18)} ${link(receipts[name].address)}`);
  if (!verifyOnly) {
    console.log(`\nSaved to ${DEPLOYMENT_FILE}.`);
    console.log("Next: set NEXT_PUBLIC_FACTORY_ADDRESS, NEXT_PUBLIC_VAULT_ADDRESS, NEXT_PUBLIC_LOGOS_ADDRESS and NEXT_PUBLIC_COMMUNITY_ADDRESS in Vercel, redeploy,");
    console.log("then commit contracts/deployments/4663.json.");
  }
}

main().catch((error) => fail(error?.shortMessage ?? error?.message ?? error));
