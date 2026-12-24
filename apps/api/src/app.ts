import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { encodeDeployData, formatEther, getAddress, hexToString, isAddress, size, slice, type Address, type PublicClient } from "viem";
import { aiHealth, modelProviders, rulesProvider, safeDraft, type AiProvider } from "@ghostbyte/ai";
import { getStore } from "@ghostbyte/db";
import { readExplorerTokens, readLaunches } from "@ghostbyte/indexer";
import { readLiquidity, type Liquidity } from "@ghostbyte/scanner/liquidity";
import { readVolume } from "@ghostbyte/scanner/volume";
import { ScanError, collectFacts, scanToken, type ScanReport } from "@ghostbyte/scanner/scan";
import { fixedSupplyToken, logoRegistry, tokenFactory } from "@ghostbyte/shared/artifacts";
import { FACTORY_ADDRESS, LOGOS_ADDRESS, publicClient, robinhoodTestnet as chain, EXPLORER, robinhoodTestnet } from "@ghostbyte/shared/chain";
import { validateDraft } from "@ghostbyte/shared/schema";
import { alerts } from "./alerts";
import { auth } from "./auth";
import { rateLimit } from "./limit";
import { academy, progress, record } from "./progress";
import { factoryScore, lockedShare, locksFor, topHolders, topStaker } from "./public";
import { warningsFor } from "@ghostbyte/scanner/warnings";
import { verifyContract } from "./verify";

export * from "./public";

const reports = new Map<string, ScanReport>();
export async function findReport(id: string) {
  return reports.get(id) ?? (await getStore()?.findReport<ScanReport>(id).catch(() => null)) ?? undefined;
}
const explanations = new Map<string, { provider: string; paragraphs: string[] }>();

const DAY = 24 * 60 * 60_000;
let localDay = { count: 0, reset: 0 };
/** One daily allowance for all visitors, so a script cannot use up the model quota. */
async function aiBudgetLeft() {
  if (!modelProviders().length) return false;
  if (localDay.reset < Date.now()) localDay = { count: 0, reset: Date.now() + DAY };
  const count = (await getStore()?.hit("ai:day", DAY).catch(() => null)) ?? ++localDay.count;
  return count <= (Number(process.env.AI_DAILY_LIMIT) || 1000);
}

/** Tries each configured model, then falls back to the built-in rules. */
async function withAi<T>(task: (provider: AiProvider) => Promise<T>): Promise<T> {
  for (const provider of (await aiBudgetLeft()) ? modelProviders() : []) {
    try { return await task(provider); }
    catch (error) { console.error("AI provider failed:", provider.id, (error as Error).message); }
  }
  return task(rulesProvider);
}

const volumes = new Map<string, { expires: number; value: Awaited<ReturnType<typeof readVolume>> }>();

/** Volume needs several log requests, so it is kept for five minutes. */
async function volumeFor(tokens: Address[], liquidity: Liquidity[]) {
  const pools = liquidity.flatMap((l, i) => (l.available ? l.pools.map((p) => ({ address: p.address, quote: p.quote, tokenAddress: tokens[i]! })) : []));
  const key = pools.map((p) => p.address).join();
  const hit = volumes.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await readVolume(publicClient() as PublicClient, pools).catch(() => null);
  if (!value) return null;
  if (volumes.size > 20) volumes.clear();
  volumes.set(key, { expires: Date.now() + 5 * 60_000, value });
  return value;
}

/** Adds pooled WETH and 24 hour WETH volume to each row, or null when they could not be read. */
async function withMarket<T>(rows: T[], token: (row: T) => string) {
  const tokens = rows.map((r) => getAddress(token(r)));
  const found = await readLiquidity(publicClient() as PublicClient, tokens.map((address) => ({ address })));
  const volume = await volumeFor(tokens, found);
  return rows.map((r, i) => {
    const l = found[i]!;
    return {
      ...r,
      weth: l.available ? l.weth : null,
      volume: l.available && volume ? l.pools.reduce((sum, p) => sum + (volume.totals.get(p.address.toLowerCase()) ?? 0), 0) : null,
    };
  });
}

/** The logo each creator stored on-chain for their own token. Only PNG and WebP are passed on. */
async function withLogos<T extends { token: string; creator: string }>(rows: T[]) {
  if (!LOGOS_ADDRESS) return rows;
  const client = publicClient() as PublicClient;
  return Promise.all(rows.map(async (r) => {
    const bytes = await client.readContract({ address: LOGOS_ADDRESS!, abi: logoRegistry.abi, functionName: "logoOf", args: [r.token as Address, r.creator as Address] }).catch(() => "0x" as const);
    if (size(bytes) < 12) return r;
    const type = slice(bytes, 0, 4) === "0x89504e47" ? "png" : hexToString(slice(bytes, 8, 12)) === "WEBP" ? "webp" : null;
    return type ? { ...r, logo: `data:image/${type};base64,${Buffer.from(bytes.slice(2), "hex").toString("base64")}` } : r;
  }));
}
const body = async (c: { req: { json(): Promise<unknown> } }) => ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;

export const app = new Hono().basePath("/api");
const tooLarge = { onError: (c: { json(body: object, status: 413): Response }) => c.json({ error: "Request is too large." }, 413) };
const small = bodyLimit({ maxSize: 8 * 1024, ...tooLarge });
// Telegram messages with formatting can be larger than our own requests.
const telegramSize = bodyLimit({ maxSize: 64 * 1024, ...tooLarge });
app.use((c, next) => (c.req.path === "/api/alerts/webhook" ? telegramSize : small)(c, next));
app.route("/auth", auth);
app.route("/alerts", alerts);
app.route("/academy", academy);
app.route("/progress", progress);

app.post("/verify", rateLimit(10), async (c) => {
  const address = String((await body(c)).address ?? "");
  if (!isAddress(address, { strict: false })) return c.json({ error: "Invalid address." }, 400);
  // The explorer cannot see a local chain, so nothing is sent from a test setup.
  if (/127\.0\.0\.1|localhost/.test(process.env.NEXT_PUBLIC_RPC_URL ?? "")) return c.json({ error: "Verification needs the public testnet." }, 400);
  try {
    const result = await verifyContract(publicClient() as PublicClient, address);
    return result.status === "unknown" ? c.json({ error: "Only GHOSTBYTE contracts can be verified here." }, 400) : c.json(result);
  } catch { return c.json({ error: "Publishing the token code did not work. Try again later." }, 502); }
});

app.get("/chains", (c) => c.json([{ id: chain.id, name: chain.name, rpc: chain.rpcUrls.default.http[0], explorer: chain.blockExplorers.default.url, testnet: true }]));

app.post("/scans", rateLimit(), async (c) => {
  const input = await body(c);
  const address = String(input.address ?? "").trim();
  if (!isAddress(address, { strict: false })) return c.json({ error: "Enter a valid token address (it starts with 0x and has 42 characters)." }, 400);
  const block = String(input.blockNumber ?? "").trim();
  if (block && !/^\d{1,18}$/.test(block)) return c.json({ error: "Block number must be a whole number." }, 400);
  try {
    const report = await scanToken(address, block ? BigInt(block) : undefined);
    reports.set(report.id, report);
    if (reports.size > 200) reports.delete(reports.keys().next().value!);
    await getStore()?.saveReport(report.id, report).catch((error) => console.error("Report was not saved:", (error as Error).message));
    await record(c, input.view === "shield" ? "shield" : "scan", address);
    return c.json(report);
  } catch (error) {
    if (error instanceof ScanError) return c.json({ error: error.message }, 404);
    return c.json({ error: "The check could not finish. Try again, or leave the block number empty." }, 502);
  }
});
app.get("/scans/:id", rateLimit(60), async (c) => {
  const report = await findReport(c.req.param("id"));
  return report ? c.json(report) : c.json({ error: "Report not found." }, 404);
});
async function reachable(name: string, check: () => Promise<boolean>) {
  try { if (await check()) return "ok"; }
  catch (error) { console.error(`${name} check failed:`, (error as Error).message); }
  return "error";
}

/** `?check=1` also reaches the RPC and the explorer. Answers 503 when anything configured fails. */
app.get("/status", rateLimit(30), async (c) => {
  const store = getStore();
  const database = !store ? "not configured" : (await reachable("Database", async () => { await store.ping(); return true; })) === "ok" ? "connected" : "error";
  if (!c.req.query("check")) return c.json({ database }, database === "error" ? 503 : 200);
  const [rpc, explorer] = await Promise.all([
    reachable("RPC", async () => (await publicClient().getChainId()) === robinhoodTestnet.id),
    reachable("Explorer", async () => (await fetch(`${EXPLORER}/api/v2/stats`, { signal: AbortSignal.timeout(9000) })).ok),
  ]);
  return c.json({ database, rpc, explorer }, [database, rpc, explorer].includes("error") ? 503 : 200);
});

app.get("/tokens/:chainId/:address", rateLimit(), async (c) => {
  const { chainId, address } = c.req.param();
  if (Number(chainId) !== chain.id) return c.json({ error: "This network is not supported." }, 400);
  if (!isAddress(address, { strict: false })) return c.json({ error: "Invalid address." }, 400);
  try {
    const client = publicClient() as PublicClient;
    const blockNumber = await client.getBlockNumber();
    const facts = await collectFacts(client, address, blockNumber);
    return facts ? c.json({ address, blockNumber: blockNumber.toString(), ...facts.erc20, owner: facts.owner }) : c.json({ error: "There is no token at this address." }, 404);
  } catch { return c.json({ error: "Could not reach the network. Try again." }, 502); }
});

app.post("/ai/draft", rateLimit(30), async (c) => {
  const description = String((await body(c)).description ?? "").slice(0, 600);
  return description.trim() ? c.json(await withAi((provider) => safeDraft(provider, description))) : c.json({ error: "Describe your token first." }, 400);
});
app.post("/ai/explain", rateLimit(30), async (c) => {
  const id = String((await body(c)).scanId ?? "");
  let report = await findReport(id);
  // Serverless hosts may answer from another instance. The id holds block and address, so the scan can be repeated.
  const [, block, address] = id.match(/^(\d{1,18})-(0x[0-9a-f]{40})$/i) ?? [];
  if (!report && address) report = await scanToken(address as `0x${string}`, BigInt(block)).catch(() => undefined);
  if (!report) return c.json({ error: "Scan the token first." }, 404);
  const cached = explanations.get(report.id);
  if (cached) return c.json(cached);
  const result = await withAi(async (provider) => ({ provider: provider.id, paragraphs: await provider.explain(report.score, report.findings) }));
  if (result.provider !== rulesProvider.id) {
    explanations.set(report.id, result);
    if (explanations.size > 200) explanations.delete(explanations.keys().next().value!);
  }
  return c.json(result);
});
let lastCheck = 0;
/** `?check=1` makes one real call per model, at most every five minutes, so failures are visible. */
app.get("/ai/status", rateLimit(10), async (c) => {
  const providers = modelProviders();
  if (c.req.query("check") && Date.now() - lastCheck > 5 * 60_000) {
    lastCheck = Date.now();
    await Promise.all(providers.map((p) => p.ping?.().catch(() => {})));
  }
  const health = aiHealth();
  const failing = providers.length > 0 && providers.every((p) => health[p.id]?.ok === false);
  return c.json({ models: providers.map((p) => p.id), health }, failing && c.req.query("check") ? 503 : 200);
});

app.post("/simulations", rateLimit(), async (c) => {
  const input = await body(c);
  const draft = { name: String(input.name ?? ""), symbol: String(input.symbol ?? ""), supply: String(input.supply ?? ""), metadataURI: "" };
  if (Object.keys(validateDraft(draft)).length) return c.json({ error: "Some token details are not valid." }, 400);
  const sender = "0x000000000000000000000000000000000000dEaD";
  try {
    const client = publicClient();
    const data = encodeDeployData({ abi: fixedSupplyToken.abi, bytecode: fixedSupplyToken.bytecode, args: [draft.name, draft.symbol, BigInt(draft.supply) * 10n ** 18n, sender] });
    const [gas, gasPrice, block] = await Promise.all([
      FACTORY_ADDRESS
        ? client.estimateContractGas({ account: sender, address: FACTORY_ADDRESS, abi: tokenFactory.abi, functionName: "launch", args: [draft.name, draft.symbol, BigInt(draft.supply) * 10n ** 18n, ""] })
        : client.estimateGas({ account: sender, data }), client.getGasPrice(), client.getBlockNumber()]);
    await record(c, "simulate", draft.symbol);
    return c.json({
      gas: gas.toString(), gasPriceWei: gasPrice.toString(), costEth: formatEther(gas * gasPrice), blockNumber: block.toString(), time: new Date().toISOString(),
      assumptions: [FACTORY_ADDRESS ? "Creating the token without a project link." : "Creating the token directly from your wallet.", "The network fee can change.", "Nothing is sent yet."],
    });
  } catch { return c.json({ error: "Could not estimate the fee. The network may be busy." }, 502); }
});

const PAGE_SIZE = 40;
const launchCache = new Map<number, { expires: number; body: object }>();

app.get("/launches", rateLimit(30), async (c) => {
  const offset = Math.max(0, Math.min(10_000, Math.floor(Number(c.req.query("offset")) || 0)));
  const hit = launchCache.get(offset);
  if (hit && hit.expires > Date.now()) return c.json(hit.body);
  try {
    const { launches, total } = await readLaunches(offset, PAGE_SIZE);
    const body = {
      factory: FACTORY_ADDRESS, updatedAt: new Date().toISOString(), next: offset + PAGE_SIZE < total ? offset + PAGE_SIZE : null,
      launches: await withLogos(await withMarket(launches, (l) => l.token)),
    };
    if (launchCache.size > 50) launchCache.clear();
    launchCache.set(offset, { expires: Date.now() + 20_000, body });
    return c.json(body);
  } catch { return c.json({ error: "Could not load the token list. Try again." }, 502); }
});
app.get("/explore", rateLimit(30), async (c) => {
  const offset = Math.max(0, Math.min(10_000, Math.floor(Number(c.req.query("offset")) || 0)));
  try {
    const { launches, total } = await readLaunches(offset, 20);
    const rows = await withLogos(await withMarket(launches, (l) => l.token));
    const tokens = await Promise.all(rows.map(async (l) => {
      const [locks, holders] = await Promise.all([locksFor(l.token as Address).catch(() => null), topHolders(l.token, BigInt(l.supply))]);
      const warnings = warningsFor({ address: l.token as Address, name: l.name, symbol: l.symbol, topHolders: holders ?? [], pooledWeth: l.weth });
      return { ...l, locked: locks && lockedShare(locks), warnings, holdersKnown: holders !== null, score: factoryScore };
    }));
    return c.json({ tokens, next: offset + 20 < total ? offset + 20 : null });
  } catch { return c.json({ error: "Could not load the token list. Try again." }, 502); }
});
app.get("/pools/:address/top", rateLimit(30), async (c) => {
  const pool = c.req.param("address");
  if (!isAddress(pool, { strict: false })) return c.json({ error: "Invalid address." }, 400);
  try { return c.json(await topStaker(getAddress(pool))); }
  catch { return c.json({ error: "Could not read the stakes." }, 502); }
});
app.get("/radar", rateLimit(30), async (c) => {
  try {
    const { tokens, next } = await readExplorerTokens(c.req.query("cursor"));
    return c.json({ updatedAt: new Date().toISOString(), tokens: await withMarket(tokens, (t) => t.address), next });
  } catch { return c.json({ error: "The token list is not available right now. Try again." }, 502); }
});

app.notFound((c) => c.json({ error: "Not found." }, 404));
