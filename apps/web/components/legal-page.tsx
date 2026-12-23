import Link from "next/link";
import { BackLink } from "./back-link";
import { Wordmark } from "@ghostbyte/ui/logo";

export type Section = { title: string; body: string[] };

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/"><Wordmark /></Link><BackLink /></div>
      <h1 className="mt-10 font-display text-3xl font-bold">{title}</h1>
      <p className="mt-3 border border-amber-300/40 px-3 py-2 text-sm text-amber-300">Draft, last updated December 22, 2026. It has not had a legal review.</p>
      <p className="mt-5 text-mute">{intro}</p>
      {sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="mb-3 text-lg font-bold">{s.title}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">{s.body.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      ))}
      <p className="mt-10 flex gap-4 border-t border-line pt-4 text-sm"><Link href="/privacy" className="hover:text-neon">Privacy</Link><Link href="/terms" className="hover:text-neon">Terms</Link><Link href="/app" className="hover:text-neon">Dashboard</Link></p>
    </div>
  );
}
