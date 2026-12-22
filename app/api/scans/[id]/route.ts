import { fail, ok } from "@/lib/server";
import { getReport } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const report = getReport((await params).id);
  return report ? ok(report) : fail("Report not found. Reports are kept in memory only.", 404);
}
