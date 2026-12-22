import { explain } from "@/lib/rules";
import { fail, limited, ok } from "@/lib/server";
import { getReport } from "@/lib/store";

/** Template-based explanation of stored rule results. Read-only: it cannot sign or send anything. */
export async function POST(request: Request) {
  const blocked = limited(request);
  if (blocked) return blocked;
  const body = await request.json().catch(() => null);
  const report = getReport(String(body?.scanId ?? ""));
  return report ? ok({ provider: "template", paragraphs: explain(report.score, report.findings) }) : fail("Run a scan first.", 404);
}
