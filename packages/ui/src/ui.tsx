"use client";
import { animate, motion, useInView } from "motion/react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Decode } from "./decode";

export function Panel({ children, className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`panel cut p-5 ${className}`} onPointerMove={(e) => {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
      e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
    }}>{children}</div>
  );
}

export const Reveal = ({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
);

type ButtonProps = { children: React.ReactNode; variant?: "solid" | "ghost"; loading?: boolean; href?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>;
export function Button({ children, variant = "solid", loading, href, className = "", disabled, ...rest }: ButtonProps) {
  const style = `sheen cut-sm relative inline-flex items-center justify-center gap-2 overflow-hidden px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[.97] disabled:pointer-events-none disabled:opacity-45 ${variant === "solid" ? "bg-neon text-ink" : "bg-line text-white hover:bg-[#1b4b52]"} ${className}`;
  const inner = <><span className="sheen-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-[140%] bg-white/30" />{loading && <LoaderCircle className="size-4 animate-spin" />}{children}</>;
  if (href) return <Link href={href} className={style}>{inner}</Link>;
  return <button {...rest} disabled={disabled || loading} className={style}>{inner}</button>;
}

export const PageHeader = ({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) => (
  <header className="mb-8">
    <div className="flex items-start gap-4">
      <motion.span initial={{ rotate: -120, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 180, damping: 16 }} className="page-hex grid size-14 shrink-0 place-items-center"><span className="hex absolute inset-0 bg-neon" /><Icon className="relative size-6 text-ink" /></motion.span>
      <div className="min-w-0"><h1 className="text-2xl font-bold sm:text-4xl"><Decode key={title} text={title} /></h1><p className="mt-1 max-w-2xl text-sm text-mute">{text}</p></div>
    </div>
    <div className="rule-line mt-5" />
  </header>
);

export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const controls = animate(0, to, { duration: 1.3, onUpdate: (v) => setN(Math.round(v)) });
    return () => controls.stop();
  }, [seen, to]);
  return <span ref={ref}>{n.toLocaleString("en-US")}{suffix}</span>;
}

export const Field = ({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-medium text-mute">{label}</span>
    {children}
    {error ? <motion.span initial={{ x: -8 }} animate={{ x: [-8, 6, -4, 0] }} role="alert" className="mt-1 block text-xs text-rose-400">{error}</motion.span> : hint && <span className="mt-1 block text-xs text-mute/70">{hint}</span>}
  </label>
);

export const Empty = ({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children?: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-2 py-12 text-center">
    <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }}><Icon className="size-10 text-neon/70" /></motion.div>
    <h3 className="font-bold">{title}</h3><div className="max-w-sm text-sm text-mute">{children}</div>
  </div>
);

/** The wallet session of this tab, sent only to this site's own API. */
function sessionHeader(url: string): Record<string, string> {
  if (!url.startsWith("/api/")) return {};
  try {
    const session = JSON.parse(sessionStorage.getItem("gb:session") ?? "null") as { token: string; expires: number } | null;
    return session && session.expires > Date.now() ? { authorization: `Bearer ${session.token}` } : {};
  } catch { return {}; }
}

export async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body
    ? { method: "POST", headers: { "content-type": "application/json", ...sessionHeader(url) }, body: JSON.stringify(body) }
    : { cache: "no-store", headers: sessionHeader(url) });
  const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
  if (!res.ok) throw new Error(data.error ?? "Request failed.");
  return data as T;
}
