import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <><Header /><main className="min-h-screen">{children}</main><Footer /></>;
}
