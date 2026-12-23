import { findReport, lockData, logoOf, tokenData, tokenLaunch, type LockInfo } from "@ghostbyte/api";
import type { ScanReport } from "@ghostbyte/scanner/scan";

export { lockData, tokenData, type LockInfo };

export async function tokenLogo(token: `0x${string}`) {
  const launch = await tokenLaunch(token).catch(() => undefined);
  return launch ? logoOf(token, launch.creator as `0x${string}`) : undefined;
}

// Same rule as next.config: locally the API is its own process, and it holds reports when there is no database.
const apiUrl = process.env.API_URL || (process.env.VERCEL ? null : "http://127.0.0.1:4000");

export async function reportData(id: string): Promise<ScanReport | null> {
  if (!/^\d{1,18}-0x[0-9a-fA-F]{40}$/.test(id)) return null;
  if (!apiUrl) return (await findReport(id)) ?? null;
  const res = await fetch(`${apiUrl}/api/scans/${id}`, { cache: "no-store" });
  return res.ok ? ((await res.json()) as ScanReport) : null;
}
