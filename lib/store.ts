import type { ScanReport } from "./scan";

const reports = new Map<string, ScanReport>();

export function saveReport(report: ScanReport) {
  reports.set(report.id, report);
  if (reports.size > 200) reports.delete(reports.keys().next().value!);
}
export const getReport = (id: string) => reports.get(id);
