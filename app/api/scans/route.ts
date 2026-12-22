import { isAddress } from "viem";
import { ScanError, scanToken } from "@/lib/scan";
import { fail, limited, ok } from "@/lib/server";
import { saveReport } from "@/lib/store";

export async function POST(request: Request) {
  const blocked = limited(request);
  if (blocked) return blocked;
  const body = await request.json().catch(() => null);
  const address = String(body?.address ?? "").trim();
  if (!isAddress(address, { strict: false })) return fail("Enter a valid contract address (0x followed by 40 hex characters).");
  const block = String(body?.blockNumber ?? "").trim();
  if (block && !/^\d{1,18}$/.test(block)) return fail("Block number must be a whole number.");
  try {
    const report = await scanToken(address, block ? BigInt(block) : undefined);
    saveReport(report);
    return ok(report);
  } catch (error) {
    if (error instanceof ScanError) return fail(error.message, 404);
    return fail("The network could not complete this scan. Try again, or remove the block number.", 502);
  }
}
