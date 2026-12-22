"use client";
import { useEffect, useState } from "react";
import { Logo } from "./logo";

const BOOT_MS = 1400;

/** Full-screen loader for the first visit only. It lives in the root layout, so page changes do not show it again. */
export function Loader() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDone(true), BOOT_MS);
    return () => clearTimeout(t);
  }, []);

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
