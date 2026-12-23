"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Rocket, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { RobinhoodLogo } from "@/components/brands";
import { TokenIcon } from "@/components/token-icon";
import { Decode } from "@ghostbyte/ui/decode";
import { Button } from "@ghostbyte/ui/ui";
import { ByteLens } from "./byte-lens";

// Robinhood testnet faucet stock tokens, offered as one-tap examples.
const SAMPLES = [["TSLA", "0xC9f9c86933092BbbfFF3CCb4b105A4A94bf3Bd4E"], ["AMZN", "0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02"], ["NFLX", "0x3b8262A63d25f0477c4DDE23F83cfe22Cb768C93"]];

export function Hero() {
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const [address, setAddress] = useState("");

  return (
    <section ref={ref} className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-end overflow-hidden lg:justify-center">
      <ByteLens />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--color-ink)_52%,transparent_80%)] lg:bg-[linear-gradient(to_right,var(--color-ink)_38%,transparent_70%)]" />
      <motion.div style={{ y, opacity: fade }} className="pointer-events-none relative mx-auto w-full max-w-7xl px-5 pt-[34svh] pb-10 lg:py-16">
        <div className="pointer-events-auto max-w-2xl">
          <p className="flex items-center gap-2 font-mono text-xs text-mute"><RobinhoodLogo size={16} />Robinhood Chain Testnet<span className="size-1.5 animate-pulse rounded-full bg-neon" /></p>
          <h1 className="mt-4 text-[13vw] leading-[.92] font-bold uppercase sm:text-7xl xl:text-8xl">
            <span className="block"><Decode text="See the" delay={1100} /></span>
            <span className="block text-neon [text-shadow:0_0_40px_rgb(3_250_219/.45)]"><Decode text="ghost in" delay={1250} /></span>
            <span className="block"><Decode text="the bytes." delay={1400} /></span>
          </h1>
          <p className="mt-5 max-w-md text-mute sm:text-lg">Read what a token contract can do before you trust it. Then launch your own with nothing hidden.</p>

          <form className="cut group mt-7 flex items-center gap-2 bg-line p-px focus-within:bg-neon" onSubmit={(e) => { e.preventDefault(); if (address.trim()) router.push(`/app/scanner?address=${encodeURIComponent(address.trim())}`); }}>
            <div className="cut flex w-full items-center gap-3 bg-ink py-1.5 pr-1.5 pl-4">
              <span aria-hidden className="font-mono text-neon">&gt;</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} aria-label="Token contract address" placeholder="Paste a contract address" className="min-w-0 flex-1 bg-transparent py-2 font-mono text-sm outline-none placeholder:text-mute/60" />
              <Button type="submit" disabled={!address.trim()}><ScanSearch className="size-4" />Scan</Button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mute">
            Try a third-party faucet token
            {SAMPLES.map(([symbol, a], i) => (
              <motion.span key={symbol} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.1 }}>
                <Link href={`/app/scanner?address=${a}`} className="flex items-center gap-2 rounded-full border border-line bg-ink/70 py-1 pr-3 pl-1 transition hover:-translate-y-0.5 hover:border-neon hover:text-white"><span className="-m-1.5 scale-[.6]"><TokenIcon address={a} /></span>{symbol}</Link>
              </motion.span>
            ))}
          </div>
          <Link href="/app/launch" className="group mt-7 inline-flex items-center gap-2 text-sm font-semibold hover:text-neon"><Rocket className="size-4 text-neon transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />Launch a fixed-supply token<ArrowRight className="size-4 transition-transform group-hover:translate-x-2" /></Link>
        </div>
      </motion.div>
    </section>
  );
}
