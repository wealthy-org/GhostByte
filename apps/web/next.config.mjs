import { fileURLToPath } from "node:url";

try { process.loadEnvFile(new URL("../../.env", import.meta.url)); } catch { /* optional */ }
const root = fileURLToPath(new URL("../..", import.meta.url));

// On Vercel there is no separate API process, unless API_URL points to one.
const apiUrl = process.env.API_URL || (process.env.VERCEL ? null : "http://127.0.0.1:4000");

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
    ] }];
  },
};
