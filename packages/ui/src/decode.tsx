"use client";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "0123456789ABCDEF";

/** Text that resolves out of hex noise the first time it scrolls into view. */
export function Decode({ text, className = "", delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const node = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(text); return; }
    let timer: ReturnType<typeof setInterval>;
    let wait: ReturnType<typeof setTimeout>;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      wait = setTimeout(() => {
        let step = 0;
        timer = setInterval(() => {
          step += Math.max(0.6, text.length / 26);
          setShown([...text].map((c, i) => (i < step || c === " " ? c : GLYPHS[(Math.random() * 16) | 0])).join(""));
          if (step >= text.length) clearInterval(timer);
        }, 32);
      }, delay);
    });
    seen.observe(node);
    return () => { seen.disconnect(); clearInterval(timer); clearTimeout(wait); };
  }, [text, delay]);

  // The real text reserves the space, so the noise never shifts the layout.
  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      <span className="invisible">{text}</span>
      <span aria-hidden className="absolute inset-0 whitespace-nowrap">{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
