"use client";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

const STATEMENT = "Launching a token takes minutes. Understanding what is inside it usually takes much longer. GHOSTBYTE puts both in one place, so you can see the permissions, the supply and the gaps in the data before you sign anything.";

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

/** Text that lights up word by word as the page scrolls. */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = STATEMENT.split(" ");
  return (
    <section className="mx-auto max-w-4xl px-5 py-28 text-center">
      <p ref={ref} className="font-display text-2xl leading-snug font-medium sm:text-4xl sm:leading-snug">
        {words.map((w, i) => <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>)}
      </p>
    </section>
  );
}

const STEPS = [
  ["Connect your wallet", "Use any EVM wallet. Keys never leave it."],
  ["Describe the token", "One sentence is enough to start a draft."],
  ["Validate the details", "Fixed limits check name, symbol and supply."],
  ["Simulate the cost", "Estimate gas without sending a transaction."],
  ["Review the security", "Run the same rules on the exact code to be deployed."],
  ["Sign and deploy", "You approve it, then track it from the dashboard."],
];

export function Journey() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <section className="mx-auto max-w-3xl px-5 py-24">
      <h2 className="mb-14 text-center text-3xl font-bold sm:text-4xl">How a launch works</h2>
      <ol ref={ref} className="relative space-y-10">
        <span aria-hidden className="absolute top-0 bottom-0 left-6 w-0.5 bg-line" />
        <motion.span aria-hidden style={{ scaleY }} className="absolute top-0 bottom-0 left-6 w-0.5 origin-top bg-neon" />
        {STEPS.map(([title, text], i) => (
          <li key={title} className="relative flex items-start gap-6">
            <motion.span initial={{ backgroundColor: "#12323a", color: "#8aa7ad", scale: 0.8 }} whileInView={{ backgroundColor: "#03fadb", color: "#000b0f", scale: 1 }} viewport={{ margin: "0px 0px -35% 0px" }} className="hex relative grid size-[3.1rem] shrink-0 place-items-center font-display font-bold">{i + 1}</motion.span>
            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-60px" }}><h3 className="text-xl font-bold">{title}</h3><p className="text-mute">{text}</p></motion.div>
          </li>
        ))}
      </ol>
    </section>
  );
}
