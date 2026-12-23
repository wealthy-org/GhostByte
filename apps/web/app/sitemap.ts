import type { MetadataRoute } from "next";
import { MODULES } from "@/components/modules";
import { SITE_URL } from "@/components/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/docs", "/privacy", "/terms", ...MODULES.map((m) => m.href)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
