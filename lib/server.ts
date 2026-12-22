import { NextResponse } from "next/server";

const hits = new Map<string, { count: number; reset: number }>();

/** In-memory limiter. Use a shared store when running more than one instance. */
export function limited(request: Request, limit = 20, windowMs = 60_000) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${ip}:${new URL(request.url).pathname}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) { hits.set(key, { count: 1, reset: now + windowMs }); return null; }
  if (++entry.count <= limit) return null;
  return fail("Too many requests. Try again in a minute.", 429);
}

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const ok = <T>(data: T) => NextResponse.json(data);
