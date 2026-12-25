import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { isAddress, verifyMessage } from "viem";
import { getStore } from "@ghostbyte/db";
import { CHAIN_ID } from "@ghostbyte/shared/chain";
import { rateLimit } from "./limit";

const secret = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
const nonces = new Map<string, { message: string; expires: number }>();
const sign = (payload: string) => createHmac("sha256", secret).update(payload).digest("base64url");

/** Challenges go to the database when there is one, because serverless instances do not share memory. */
async function saveChallenge(address: string, message: string, expires: number) {
  const store = getStore();
  if (store) return store.saveNonce(address, message, expires);
  if (nonces.size > 5000) nonces.clear();
  nonces.set(address, { message, expires });
}
async function takeChallenge(address: string) {
  const store = getStore();
  if (store) return store.takeNonce(address);
  const challenge = nonces.get(address);
  nonces.delete(address);
  return challenge ?? null;
}

export function readSession(header?: string) {
  const [payload, mac] = (header?.replace(/^Bearer /, "") ?? "").split(".");
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { address: string; expires: number };
  return data.expires > Date.now() ? data : null;
}

/** Signature challenge with a single-use nonce. Proves wallet control; it never sends a transaction. */
export const auth = new Hono()
  .post("/challenge", rateLimit(), async (c) => {
    // A random secret differs between serverless instances, so sessions would fail at random.
    if (process.env.VERCEL && !process.env.SESSION_SECRET) return c.json({ error: "Sign-in is not available right now." }, 503);
    const { address } = await c.req.json().catch(() => ({ address: "" }));
    if (!isAddress(String(address))) return c.json({ error: "Invalid address." }, 400);
    const message = `Sign in to GHOSTBYTE\nAddress: ${address}\nNetwork: ${CHAIN_ID}\nOne-time code: ${randomBytes(16).toString("hex")}\nSigning is free and does not move any money.`;
    await saveChallenge(String(address).toLowerCase(), message, Date.now() + 5 * 60_000);
    return c.json({ message });
  })
  .post("/verify", rateLimit(), async (c) => {
    const { address, signature } = await c.req.json().catch(() => ({ address: "", signature: "" }));
    const key = String(address).toLowerCase();
    const challenge = await takeChallenge(key);
    if (!challenge || challenge.expires < Date.now()) return c.json({ error: "Sign-in took too long. Try again." }, 401);
    const valid = await verifyMessage({ address, message: challenge.message, signature }).catch(() => false);
    if (!valid) return c.json({ error: "The signature does not match this wallet." }, 401);
    const expires = Date.now() + 60 * 60_000;
    const payload = Buffer.from(JSON.stringify({ address, expires })).toString("base64url");
    return c.json({ token: `${payload}.${sign(payload)}`, expires });
  })
  .get("/me", (c) => {
    const session = readSession(c.req.header("authorization"));
    return session ? c.json(session) : c.json({ error: "Not signed in." }, 401);
  });
