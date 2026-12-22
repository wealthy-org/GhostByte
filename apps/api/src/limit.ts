import type { MiddlewareHandler } from "hono";

const hits = new Map<string, { count: number; reset: number }>();

/** In-memory limiter. Use a shared store when running more than one instance. */
export const rateLimit = (limit = 20, windowMs = 60_000): MiddlewareHandler => async (c, next) => {
  const ip = c.req.header("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${ip}:${c.req.method}:${c.req.path.split("/")[2]}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) hits.set(key, { count: 1, reset: now + windowMs });
  else if (++entry.count > limit) return c.json({ error: "Too many requests. Try again in a minute." }, 429);
  await next();
};
