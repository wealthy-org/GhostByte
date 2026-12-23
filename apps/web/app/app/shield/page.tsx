"use client";
import { ShieldCheck } from "lucide-react";
import { useEffect } from "react";
import { byStatus, FindingRow, ScanForm, useScan } from "@/components/scan-view";
import { track } from "@/components/storage";
import { Counter, PageHeader, Panel } from "@ghostbyte/ui/ui";
import { runRules } from "@ghostbyte/scanner/rules";

const catalogue = runRules({ bytecode: "0x", implementation: null, proxyKind: null, owner: null, paused: null, erc20: { name: null, symbol: null, decimals: null, totalSupply: null } }).findings;

export default function Shield() {
  const { report, loading, error, run } = useScan("shield");
  useEffect(() => { if (report) track("shield"); }, [report]);
  const count = (s: string) => report?.findings.filter((f) => f.status === s).length ?? 0;
  return (
    <>
      <PageHeader icon={ShieldCheck} title="Ghost Shield" text="Rule-based checks for permissions, sensitive functions and proxies. A label is not a safety certificate, and an independent audit is still required." />
      <ScanForm run={run} loading={loading} error={error} />
      {report && <div className="mb-4 grid grid-cols-3 gap-3">{[["Flagged", "flag", "text-rose-400"], ["No flag", "pass", "text-neon"], ["No data", "unavailable", "text-mute"]].map(([l, s, c]) => <Panel key={s} className="text-center"><div className={`font-display text-3xl font-bold ${c}`}><Counter to={count(s)} /></div><div className="text-xs text-mute">{l}</div></Panel>)}</div>}
      <h2 className="mb-3 font-bold">{report ? `Results for ${report.token.symbol ?? "contract"} at block ${report.blockNumber}` : `Rule catalogue (${catalogue.length})`}</h2>
      <div className="space-y-2">
        {(report ? byStatus(report.findings) : catalogue.map((f) => ({ ...f, status: "unavailable" as const, weight: 0, evidence: "Run a scan to collect evidence." }))).map((f, i) => <FindingRow key={f.id + (report?.id ?? "")} finding={f} index={i} idle={!report} />)}
      </div>
    </>
  );
}
