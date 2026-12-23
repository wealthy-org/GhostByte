"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./logo";

const BOOT_MS = 1100;

/** Runs before paint, so a repeat visit never flashes the loader. */
export const BOOT_SCRIPT = `try{if(sessionStorage.getItem("gb-booted"))document.documentElement.dataset.booted="1"}catch(e){}`;

/** Full-screen loader for the first landing page view in a tab. App pages use their own skeletons. */
export function Loader() {
  const [done, setDone] = useState(false);
  const landing = usePathname() === "/";

  useEffect(() => {
    const skip = !landing || document.documentElement.dataset.booted || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { sessionStorage.setItem("gb-booted", "1"); } catch { /* storage can be blocked */ }
    const t = setTimeout(() => setDone(true), skip ? 0 : BOOT_MS);
    return () => clearTimeout(t);
  }, []);

  if (!landing) return null;
  return (
    <div className="loader" data-phase={done ? "idle" : "boot"} role="status" aria-hidden={done}>
      <div className="loader-mark">
        <span className="loader-ring" />
        <span className="loader-ring loader-ring-2" />
        <Logo size={72} />
      </div>
      <p className="loader-name">GHOST<span>BYTE</span></p>
      <div className="loader-bar"><i /></div>
      <span className="sr-only">{done ? "" : "Loading"}</span>
      <noscript><style>{".loader{display:none}"}</style></noscript>
    </div>
  );
}
