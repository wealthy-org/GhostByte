import { readFileSync } from "node:fs";
import { join } from "node:path";

export const DOCS = [
  { slug: "user-guide", title: "User guide" },
  { slug: "getting-started", title: "For developers: setup" },
  { slug: "architecture", title: "Architecture" },
  { slug: "specs", title: "Module specs" },
  { slug: "risk-methodology", title: "Risk methodology" },
  { slug: "api", title: "API reference" },
  { slug: "threat-model", title: "Threat model" },
  { slug: "runbooks", title: "Runbooks" },
];

/** Markdown in /docs is the single source for these pages. Read at build time. */
export const readDoc = (slug: string) => readFileSync(join(process.cwd(), "../../docs", `${slug}.md`), "utf8");
export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
