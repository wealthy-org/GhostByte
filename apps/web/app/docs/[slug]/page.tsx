import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DocsShell } from "@/components/docs-shell";
import { DOCS, readDoc, slugify } from "@/lib/docs";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => DOCS.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: DOCS.find((d) => d.slug === slug)?.title };
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  if (!DOCS.some((d) => d.slug === slug)) notFound();
  const source = readDoc(slug);
  const sections = [...source.matchAll(/^## (.+)$/gm)].map((m) => ({ id: slugify(m[1]), title: m[1] }));
  return (
    <DocsShell docs={DOCS} active={slug} sections={sections}>
      <div className="prose">
        <Markdown remarkPlugins={[remarkGfm]} components={{
          h2: ({ children }) => <h2 id={slugify(String(children))}>{children}</h2>,
          table: ({ children }) => <div className="table"><table>{children}</table></div>,
        }}>{source}</Markdown>
      </div>
    </DocsShell>
  );
}
