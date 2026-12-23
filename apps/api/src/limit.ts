import type { MiddlewareHandler } from "hono";
import { getStore } from "@ghostbyte/db";

const hits = new Map<string, { count: number; reset: number }>();

function countLocally(key: string, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) { hits.set(key, { count: 1, reset: now + windowMs }); return 1; }
  return ++entry.count;
}

/** Counts in the database when there is one, so serverless instances share the limit. */
export const rateLimit = (limit = 20, windowMs = 60_000): MiddlewareHandler => async (c, next) => {
  // Vercel sets these itself. Behind another host, make sure its proxy overwrites them.
  const ip = c.req.header("x-real-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  // Path parameters are left out, so changing an id does not give a fresh allowance.
  const [, , group, action = ""] = c.req.path.split("/");
  const key = `${ip}:${c.req.method}:${group}/${["scans", "tokens"].includes(group!) ? "" : action}`;
  // A database problem must not take the site down, so fall back to this instance's memory.
  const count = (await getStore()?.hit(key, windowMs).catch(() => null)) ?? countLocally(key, windowMs);
  if (count > limit) return c.json({ error: "Too many requests. Try again in a minute." }, 429);
  await next();
};
