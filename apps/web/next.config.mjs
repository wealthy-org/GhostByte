import { fileURLToPath } from "node:url";

try { process.loadEnvFile(new URL("../../.env", import.meta.url)); } catch { /* optional */ }
const root = fileURLToPath(new URL("../..", import.meta.url));

/** @type {import('next').NextConfig} */
export default {
  allowedDevOrigins: ["*.e2b.app"],
  poweredByHeader: false,
  transpilePackages: ["@ghostbyte/shared", "@ghostbyte/ui", "@ghostbyte/scanner", "@ghostbyte/alerts"],
  turbopack: { root },
  outputFileTracingRoot: root,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL || "http://127.0.0.1:4000"}/api/:path*` }];
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
