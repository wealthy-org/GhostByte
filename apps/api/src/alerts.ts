import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Hono, type Context } from "hono";
import { isAddress, type PublicClient } from "viem";
import { snapshotOf } from "@ghostbyte/alerts/detect";
import { publicReason, runAlerts, safeName } from "@ghostbyte/alerts/runner";
import { syncTelegram } from "@ghostbyte/alerts/sync";
import { handleUpdate, type Update } from "@ghostbyte/alerts/webhook";
import { createTelegram, type Telegram } from "@ghostbyte/alerts/telegram";
import { largeTransfers } from "@ghostbyte/alerts/transfers";
import { getStore, type Store } from "@ghostbyte/db";
import { ScanError, scanToken } from "@ghostbyte/scanner/scan";
import { publicClient } from "@ghostbyte/shared/chain";
import { readSession } from "./auth";
import { rateLimit } from "./limit";
import { record } from "./progress";

const MAX_WATCHES = 10;
let telegram: Telegram | undefined;

type Env = { Variables: { store: Store; telegram: Telegram; wallet: string } };

/** Names of the settings that are still empty. Never their values. */
const missing = () => ["DATABASE_URL", "TELEGRAM_BOT_TOKEN", "SESSION_SECRET", "CRON_SECRET"].filter((key) => !process.env[key]);
const siteUrl = () =>
  process.env.SITE_URL?.replace(/\/$/, "") || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);
const digest = (value: string) => createHash("sha256").update(value).digest();
const address = async (c: Context) => {
  const value = String(((await c.req.json().catch(() => null)) as { address?: unknown } | null)?.address ?? "").trim();
  return isAddress(value, { strict: false }) ? value : null;
};

/** Telegram sends this back with every delivery, which proves the request came from our webhook. */
const webhookSecret = () => createHmac("sha256", process.env.TELEGRAM_BOT_TOKEN!).update("webhook").digest("hex");

let webhookReady = false;
/** Points the bot at this site, so it answers /start at once. Skipped locally and on preview deployments. */
async function ensureWebhook(bot: Telegram) {
  const site = siteUrl();
  if (webhookReady || !site?.startsWith("https://") || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) return;
  try {
    const url = `${site}/api/alerts/webhook`;
    if ((await bot.webhookUrl()) !== url) await bot.setWebhook(url, webhookSecret());
    webhookReady = true;
  } catch (error) { console.error("Telegram webhook was not set:", (error as Error).message); }
}

export const alerts = new Hono<Env>();

alerts.get("/config", (c) => c.json({ available: missing().length === 0, missing: missing() }));

alerts.post("/webhook", async (c) => {
  const store = getStore();
  if (!store || missing().length) return c.json({ error: "Not set up." }, 503);
  if (!timingSafeEqual(digest(c.req.header("x-telegram-bot-api-secret-token") ?? ""), digest(webhookSecret()))) return c.json({ error: "Not allowed." }, 401);
  const update = (await c.req.json().catch(() => ({}))) as Update;
  try { await handleUpdate(store, (telegram ??= createTelegram(process.env.TELEGRAM_BOT_TOKEN!)), update); }
  catch (error) {
    // Telegram delivers it again later.
    console.error("Telegram update failed:", (error as Error).message);
    return c.json({ error: "Try again." }, 500);
  }
  return c.json({ ok: true });
});

alerts.use(rateLimit(60), async (c, next) => {
  const store = getStore();
  if (!store || missing().length) return c.json({ error: "Telegram alerts are not set up on this server." }, 503);
  c.set("store", store);
  c.set("telegram", (telegram ??= createTelegram(process.env.TELEGRAM_BOT_TOKEN!)));
  await next();
});
alerts.onError((error, c) => {
  console.error("Alerts request failed:", error.message);
  return c.json({ error: "Alerts are unavailable right now. Try again." }, 502);
});

/** Called by the scheduler. Protected by a shared secret, not a wallet session. */
alerts.post("/run", async (c) => {
  const given = c.req.header("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${process.env.CRON_SECRET}`))) return c.json({ error: "Not allowed." }, 401);
  await ensureWebhook(c.var.telegram);
  try {
    return c.json(await runAlerts({ store: c.var.store, telegram: c.var.telegram, scan: scanToken, siteUrl: siteUrl(),
      transfers: (token, from, to, supply) => largeTransfers(publicClient() as PublicClient, token, from, to, supply),
    }));
  } catch (error) {
    console.error("Alert run failed:", (error as Error).message);
    return c.json({ error: "The check did not finish.", reason: publicReason(error) }, 502);
  }
});

alerts.use(async (c, next) => {
  const session = readSession(c.req.header("authorization"));
  if (!session) return c.json({ error: "Sign in with your wallet first." }, 401);
  c.set("wallet", session.address);
  await next();
});

const overview = async (c: Context<Env>) =>
  c.json({ linked: (await c.var.store.chatFor(c.var.wallet)) !== null, limit: MAX_WATCHES, watches: await c.var.store.listWatches(c.var.wallet) });

alerts.get("/me", overview);

alerts.post("/link", async (c) => {
  await ensureWebhook(c.var.telegram);
  const code = randomBytes(16).toString("base64url");
  const bot = await c.var.telegram.botName();
  await c.var.store.createLinkCode(code, c.var.wallet, Date.now() + 10 * 60_000);
  return c.json({ code, url: `https://t.me/${bot}?start=${code}` });
});

alerts.post("/link/confirm", async (c) => {
  const code = String(((await c.req.json().catch(() => null)) as { code?: unknown } | null)?.code ?? "");
  if (!(await c.var.store.hasLinkCode(code, c.var.wallet))) return c.json({ error: "This link expired. Start again." }, 400);
  // With a webhook the message has already arrived, and polling is refused by Telegram.
  await syncTelegram(c.var.store, c.var.telegram).catch(() => {});
  const chatId = await c.var.store.linkCodeChat(code, c.var.wallet);
  if (!chatId) return c.json({ error: "Not connected yet. Press Start in Telegram, then try again." }, 409);
  await c.var.store.link(c.var.wallet, chatId);
  await c.var.telegram.send(chatId, `GHOSTBYTE alerts are connected to wallet ${c.var.wallet}.\nIf this was not you, send /stop.`).catch(() => {});
  return overview(c);
});

alerts.post("/unlink", async (c) => {
  await c.var.store.unlink(c.var.wallet);
  return overview(c);
});

alerts.post("/delete", async (c) => {
  await c.var.store.deleteWallet(c.var.wallet);
  return overview(c);
});

alerts.post("/watches", async (c) => {
  const token = await address(c);
  if (!token) return c.json({ error: "Enter a valid token address." }, 400);
  const watches = await c.var.store.listWatches(c.var.wallet);
  if (!watches.some((w) => w.token === token.toLowerCase())) {
    if (watches.length >= MAX_WATCHES) return c.json({ error: `You can watch up to ${MAX_WATCHES} tokens.` }, 400);
    await record(c, "watch", token);
    try {
      const report = await scanToken(token);
      await c.var.store.saveWatch(c.var.wallet, token, safeName(report.token.symbol ?? report.token.name ?? "Token"), snapshotOf(report));
    } catch (error) {
      if (error instanceof ScanError) return c.json({ error: error.message }, 404);
      throw error;
    }
  }
  return overview(c);
});

alerts.post("/watches/remove", async (c) => {
  const token = await address(c);
  if (!token) return c.json({ error: "Enter a valid token address." }, 400);
  await c.var.store.removeWatch(c.var.wallet, token);
  return overview(c);
});
