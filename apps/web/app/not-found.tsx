import Link from "next/link";
import { Logo } from "@ghostbyte/ui/logo";

export default function NotFound() {
  return <main className="grid min-h-screen place-content-center justify-items-center gap-4 text-center"><Logo size={90} /><h1 className="text-3xl font-bold">Page not found</h1><Link href="/" className="text-neon underline">Back to home</Link></main>;
}
