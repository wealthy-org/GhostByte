import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EXPLORER } from "@ghostbyte/shared/chain";
import { Button, Panel } from "@ghostbyte/ui/ui";
import { ReportFindings } from "@/components/report-findings";
import { ShareButton } from "@/components/share";
import { reportData } from "@/lib/public-data";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
type Props = { params: Promise<{ scanId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await reportData((await params).scanId);
  const title = r ? `Scan of ${r.token.symbol ?? "a contract"} at block ${r.blockNumber}` : "Report not found";
  return { title, openGraph: { title }, twitter: { card: "summary_large_image", title } };
}

export default async function ReportPage({ params }: Props) {
  const r = await reportData((await params).scanId);
  if (!r) notFound();
  return (
    <div className="space-y-4">
      <Panel>
        <p className="text-xs text-mute">Saved report, exactly as scanned at block {r.blockNumber} ({r.blockTime.replace("T", " ").slice(0, 19)} UTC). Not an audit. Do your own research.</p>
        <h1 className="mt-2 text-2xl font-bold break-words">{r.token.name ?? "Unnamed contract"} <span className="text-neon">{r.token.symbol}</span></h1>
        <a className="font-mono text-xs break-all text-mute underline" href={`${EXPLORER}/address/${r.address}`} target="_blank" rel="noreferrer">{r.address}</a>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button href={`/app/scanner?address=${r.address}`}>Scan again at latest block</Button>
          <ShareButton path={`/report/${r.id}`} card={`report/${r.id}`} text={`GHOSTBYTE rule check of ${r.token.symbol ?? "a contract"} on Robinhood Chain testnet. Not an audit. Do your own research.`} />
        </div>
      </Panel>
      {!!r.warnings?.length && <Panel><h2 className="mb-2 font-bold text-amber-200">Check before you trust it</h2><ul className="space-y-1 text-sm">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Panel>}
      <ReportFindings score={r.score} findings={r.findings} />
    </div>
  );
}
