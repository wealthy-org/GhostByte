import { fileURLToPath } from "node:url";

try { process.loadEnvFile(new URL("../../.env", import.meta.url)); } catch { /* optional */ }
const root = fileURLToPath(new URL("../..", import.meta.url));

// On Vercel there is no separate API process, unless API_URL points to one.
const apiUrl = process.env.API_URL || (process.env.VERCEL ? null : "http://127.0.0.1:4000");

const dev = process.env.NODE_ENV !== "production";
const rpc = new URL(process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.mainnet.chain.robinhood.com").origin;
// Set ALLOW_FRAMING=1 only for a preview tool that shows the site inside a frame.
const framing = !dev && !process.env.ALLOW_FRAMING;
// Next.js needs inline scripts without a per-request nonce, so script-src allows them.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${rpc}${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(framing ? ["frame-ancestors 'none'"] : []),
].join("; ");

/** @type {import('next').NextConfig} */
export default {
  allowedDevOrigins: ["*.e2b.app"],
  poweredByHeader: false,
  transpilePackages: ["@ghostbyte/api", "@ghostbyte/db", "@ghostbyte/ai", "@ghostbyte/indexer", "@ghostbyte/shared", "@ghostbyte/ui", "@ghostbyte/scanner", "@ghostbyte/alerts"],
  turbopack: { root },
  outputFileTracingRoot: root,
  async rewrites() {
    return apiUrl ? [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }] : [];
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Content-Security-Policy", value: csp },
      ...(framing ? [{ key: "X-Frame-Options", value: "DENY" }] : []),
    ] }];
  },
};
