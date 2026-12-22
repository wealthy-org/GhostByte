"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./logo";

const BOOT_MS = 1400;
const ROUTE_MS = 550;

/** Full-screen loader for the first visit, then a shorter one between pages. */
export function Loader() {
  const path = usePathname();
  const [phase, setPhase] = useState<"boot" | "route" | "idle">("boot");
  const started = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setPhase((p) => (p === "boot" ? "idle" : p)), BOOT_MS);
    const begin = () => { started.current = Date.now(); setPhase("route"); };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin === location.origin && url.pathname !== location.pathname && !url.pathname.startsWith("/api/")) begin();
    };
    document.addEventListener("click", onClick, true);
    return () => { clearTimeout(t); document.removeEventListener("click", onClick, true); };
  }, []);

  // Close once the new page is in place, keeping it visible long enough to read as a transition.
  const previous = useRef(path);
  useEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    if (!started.current) started.current = Date.now();
    setPhase("route");
    const t = setTimeout(() => { setPhase("idle"); started.current = 0; }, Math.max(0, ROUTE_MS - (Date.now() - started.current)));
    return () => clearTimeout(t);
  }, [path]);

  // Never leave the screen covered if a navigation is cancelled.
  useEffect(() => {
    if (phase !== "route") return;
    const t = setTimeout(() => { setPhase("idle"); started.current = 0; }, 6000);
    return () => clearTimeout(t);
  }, [phase]);

  return (
    <div className="loader" data-phase={phase} role="status" aria-live="polite" aria-hidden={phase === "idle"}>
      <div className="loader-mark">
        <span className="loader-ring" />
        <span className="loader-ring loader-ring-2" />
        <Logo size={72} />
      </div>
      <p className="loader-name">GHOST<span>BYTE</span></p>
      <div className="loader-bar"><i /></div>
      <span className="sr-only">{phase === "idle" ? "" : "Loading"}</span>
      <noscript><style>{".loader{display:none}"}</style></noscript>
    </div>
  );
}
