import { Hono, type Context } from "hono";
import { getStore } from "@ghostbyte/db";
import { readLaunches } from "@ghostbyte/indexer";
import { LESSONS } from "@ghostbyte/shared/academy";
import { readSession } from "./auth";
import { rateLimit } from "./limit";

const ANSWERS: Record<string, number> = { wallet: 0, contract: 1, risk: 2, scanner: 1 };
export type Kind = "wallet" | "scan" | "shield" | "simulate" | "watch" | "launch" | "lesson";

/** Records an action the server saw itself. Repeating the same one does not add progress. */
export async function record(c: Context, kind: Kind, ref: string) {
  const session = readSession(c.req.header("authorization"));
  if (!session) return;
  await getStore()?.addProgress(session.address, kind, ref).catch((error) => console.error("Progress was not saved:", (error as Error).message));
}

export const academy = new Hono().post("/check", rateLimit(12), async (c) => {
  const { id, answer } = (await c.req.json().catch(() => ({}))) as { id?: string; answer?: number };
  if (!LESSONS.some((l) => l.id === id)) return c.json({ error: "Unknown lesson." }, 400);
  const correct = ANSWERS[id!] === answer;
  if (correct) await record(c, "lesson", id!);
  return c.json({ correct });
});

export const progress = new Hono();

progress.use(rateLimit(60), async (c, next) => {
  if (!getStore()) return c.json({ error: "Accounts are not available right now." }, 503);
  if (!readSession(c.req.header("authorization"))) return c.json({ error: "Sign in with your wallet first." }, 401);
  await next();
});

async function summary(c: Context) {
  const wallet = readSession(c.req.header("authorization"))!.address;
  const rows = await getStore()!.listProgress(wallet);
  const count = (kind: Kind) => rows.filter((r) => r.kind === kind).length;
  return c.json({
    wallet: count("wallet"), scan: count("scan"), shield: count("shield"), simulate: count("simulate"),
    watch: count("watch"), launch: count("launch"), lessons: rows.filter((r) => r.kind === "lesson").map((r) => r.ref),
  });
}

progress.get("/", async (c) => {
  await record(c, "wallet", "signed-in");
  return summary(c);
});

/** Launches count only when the factory itself says this wallet created them. */
progress.post("/launches", async (c) => {
  const wallet = readSession(c.req.header("authorization"))!.address.toLowerCase();
  try {
    for (const launch of (await readLaunches(0, 1000)).launches) if (launch.creator.toLowerCase() === wallet) await record(c, "launch", launch.token.toLowerCase());
  } catch { return c.json({ error: "Could not check your tokens. Try again." }, 502); }
  return summary(c);
});

progress.post("/delete", async (c) => {
  await getStore()!.deleteWallet(readSession(c.req.header("authorization"))!.address);
  return c.json({ deleted: true });
});
