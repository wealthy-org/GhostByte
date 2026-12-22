import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { encodeDeployData, formatEther, isAddress, type PublicClient } from "viem";
import { rulesProvider, safeDraft } from "@ghostbyte/ai";
import { getStore } from "@ghostbyte/db";
import { readExplorerTokens, readLaunches } from "@ghostbyte/indexer";
import { ScanError, collectFacts, scanToken, type ScanReport } from "@ghostbyte/scanner/scan";
import { fixedSupplyToken } from "@ghostbyte/shared/artifacts";
import { FACTORY_ADDRESS, publicClient, robinhoodTestnet as chain } from "@ghostbyte/shared/chain";
import { validateDraft } from "@ghostbyte/shared/schema";
import { alerts } from "./alerts";
import { auth } from "./auth";
import { rateLimit } from "./limit";

const reports = new Map<string, ScanReport>();
async function findReport(id: string) {
  return reports.get(id) ?? (await getStore()?.findReport<ScanReport>(id).catch(() => null)) ?? undefined;
}
const body = async (c: { req: { json(): Promise<unknown> } }) => ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;

export const app = new Hono().basePath("/api");
app.use(bodyLimit({ maxSize: 8 * 1024, onError: (c) => c.json({ error: "Request is too large." }, 413) }));
app.route("/auth", auth);
app.route("/alerts", alerts);

app.get("/chains", (c) => c.json([{ id: chain.id, name: chain.name, rpc: chain.rpcUrls.default.http[0], explorer: chain.blockExplorers.default.url, testnet: true }]));

app.post("/scans", rateLimit(), async (c) => {
  const input = await body(c);
  const address = String(input.address ?? "").trim();
  if (!isAddress(address, { strict: false })) return c.json({ error: "Enter a valid contract address (0x followed by 40 hex characters)." }, 400);
  const block = String(input.blockNumber ?? "").trim();
  if (block && !/^\d{1,18}$/.test(block)) return c.json({ error: "Block number must be a whole number." }, 400);
  try {
    const report = await scanToken(address, block ? BigInt(block) : undefined);
    reports.set(report.id, report);
    if (reports.size > 200) reports.delete(reports.keys().next().value!);
    await getStore()?.saveReport(report.id, report).catch((error) => console.error("Report was not saved:", (error as Error).message));
    return c.json(report);
  } catch (error) {
    if (error instanceof ScanError) return c.json({ error: error.message }, 404);
    return c.json({ error: "The network could not complete this scan. Try again, or remove the block number." }, 502);
  }
});
app.get("/scans/:id", rateLimit(60), async (c) => {
  const report = await findReport(c.req.param("id"));
  return report ? c.json(report) : c.json({ error: "Report not found." }, 404);
});
app.get("/status", rateLimit(30), async (c) => {
  const store = getStore();
  if (!store) return c.json({ database: "not configured" });
  try { await store.ping(); return c.json({ database: "connected" }); }
  catch (error) {
    console.error("Database check failed:", (error as Error).message);
    return c.json({ database: "error" }, 503);
  }
});

app.get("/tokens/:chainId/:address", rateLimit(), async (c) => {
  const { chainId, address } = c.req.param();
  if (Number(chainId) !== chain.id) return c.json({ error: "Unsupported chain." }, 400);
  if (!isAddress(address, { strict: false })) return c.json({ error: "Invalid address." }, 400);
  try {
    const client = publicClient() as PublicClient;
    const blockNumber = await client.getBlockNumber();
    const facts = await collectFacts(client, address, blockNumber);
    return facts ? c.json({ address, blockNumber: blockNumber.toString(), ...facts.erc20, owner: facts.owner }) : c.json({ error: "No contract at this address." }, 404);
  } catch { return c.json({ error: "RPC request failed." }, 502); }
});

app.post("/ai/draft", rateLimit(30), async (c) => {
  const description = String((await body(c)).description ?? "").slice(0, 600);
  return description.trim() ? c.json(await safeDraft(rulesProvider, description)) : c.json({ error: "Describe your token first." }, 400);
});
app.post("/ai/explain", rateLimit(30), async (c) => {
  const id = String((await body(c)).scanId ?? "");
  let report = await findReport(id);
  // Serverless hosts may answer from another instance. The id holds block and address, so the scan can be repeated.
  const [, block, address] = id.match(/^(\d{1,18})-(0x[0-9a-f]{40})$/i) ?? [];
  if (!report && address) report = await scanToken(address as `0x${string}`, BigInt(block)).catch(() => undefined);
  return report ? c.json({ provider: rulesProvider.id, paragraphs: await rulesProvider.explain(report.score, report.findings) }) : c.json({ error: "Run a scan first." }, 404);
});

app.post("/simulations", rateLimit(), async (c) => {
  const input = await body(c);
  const draft = { name: String(input.name ?? ""), symbol: String(input.symbol ?? ""), supply: String(input.supply ?? ""), metadataURI: "" };
  if (Object.keys(validateDraft(draft)).length) return c.json({ error: "The token configuration is not valid." }, 400);
  const sender = "0x000000000000000000000000000000000000dEaD";
  try {
    const client = publicClient();
    const data = encodeDeployData({ abi: fixedSupplyToken.abi, bytecode: fixedSupplyToken.bytecode, args: [draft.name, draft.symbol, BigInt(draft.supply) * 10n ** 18n, sender] });
    const [gas, gasPrice, block] = await Promise.all([client.estimateGas({ account: sender, data }), client.getGasPrice(), client.getBlockNumber()]);
    return c.json({
      gas: gas.toString(), gasPriceWei: gasPrice.toString(), costEth: formatEther(gas * gasPrice), blockNumber: block.toString(), time: new Date().toISOString(),
      assumptions: ["Direct deployment of the fixed-supply token. A factory launch uses slightly different gas.", "Gas price is read at request time and can change.", "No transaction is sent."],
    });
  } catch { return c.json({ error: "Gas estimation failed. The public RPC may be busy." }, 502); }
});

app.get("/launches", rateLimit(30), async (c) => {
  try { return c.json({ factory: FACTORY_ADDRESS, updatedAt: new Date().toISOString(), launches: await readLaunches() }); }
  catch { return c.json({ error: "Could not read factory events." }, 502); }
});
app.get("/radar", rateLimit(30), async (c) => {
  try { return c.json({ updatedAt: new Date().toISOString(), tokens: await readExplorerTokens() }); }
  catch { return c.json({ error: "The explorer index is unavailable right now." }, 502); }
});

app.notFound((c) => c.json({ error: "Not found." }, 404));
