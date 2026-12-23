"use client";
import type { Finding } from "@ghostbyte/scanner/rules";
import { Panel } from "@ghostbyte/ui/ui";
import { byStatus, FindingRow, Gauge } from "./scan-view";

export function ReportFindings({ score, findings }: { score: number; findings: Finding[] }) {
  return (
    <>
      <Panel><Gauge score={score} unavailable={findings.filter((f) => f.status === "unavailable").length} /></Panel>
      <div className="space-y-2">{byStatus(findings).map((f, i) => <FindingRow key={f.id} finding={f} index={i} />)}</div>
    </>
  );
}
