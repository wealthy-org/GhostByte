"use client";
import { useEffect, useRef } from "react";
import { HexField } from "./hex-field";

/** Fixed backdrop: a dim hex lattice that lights up where the pointer (the "ghost light") is. */
export function Backdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        ref.current?.style.setProperty("--gx", `${e.clientX}px`);
        ref.current?.style.setProperty("--gy", `${e.clientY}px`);
      });
    };
    window.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", move); };
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hex-lattice absolute inset-0" />
      <div className="ghost-light absolute inset-0"><div className="hex-lattice hex-lattice-lit absolute inset-0" /></div>
      <HexField />
    </div>
  );
}
