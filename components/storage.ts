"use client";
import { useCallback, useSyncExternalStore } from "react";

/** localStorage state shared across components. Data stays in this browser. */
const cache = new Map<string, { raw: string | null; value: unknown }>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => { listeners.delete(fn); window.removeEventListener("storage", fn); };
};

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try { raw = localStorage.getItem(`gb:${key}`); } catch { return (cache.get(key)?.value as T) ?? fallback; }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try { if (raw) value = JSON.parse(raw) as T; } catch { /* ignore corrupt data */ }
  cache.set(key, { raw, value });
  return value;
}

export function write<T>(key: string, fallback: T, update: (current: T) => T) {
  const value = update(read(key, fallback));
  const raw = JSON.stringify(value);
  try { localStorage.setItem(`gb:${key}`, raw); } catch { /* storage blocked */ }
  cache.set(key, { raw, value });
  listeners.forEach((fn) => fn());
}

export function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(subscribe, () => read(key, fallback), () => fallback);
  const set = useCallback((update: (current: T) => T) => write(key, fallback, update), [key, fallback]);
  return [value, set] as const;
}

export type Activity = Partial<Record<"wallet" | "scan" | "simulate" | "launch" | "shield" | "watch", number>> & { lessons?: string[] };
export const NO_ACTIVITY: Activity = {};
export const track = (key: Exclude<keyof Activity, "lessons">) => write<Activity>("activity", NO_ACTIVITY, (a) => ({ ...a, [key]: (a[key] ?? 0) + 1 }));

export type LaunchRecord = { token: string; name: string; symbol: string; txHash: string; wallet: string; time: string };
export const NO_LAUNCHES: LaunchRecord[] = [];
export type Watched = { address: string; name: string; snapshot: { owner: string | null; supply: string | null; codeHash: string; paused: boolean | null; score: number; block: string } };
export const NO_WATCHED: Watched[] = [];
export type Alert = { key: string; address: string; message: string; time: string };
export const NO_ALERTS: Alert[] = [];

export function missions(a: Activity) {
  return [
    { id: "wallet", title: "Connect a wallet", xp: 50, done: !!a.wallet, href: "/app/identity" },
    { id: "scan", title: "Run your first scan", xp: 100, done: !!a.scan, href: "/app/scanner" },
    { id: "shield", title: "Review a Shield report", xp: 100, done: !!a.shield, href: "/app/shield" },
    { id: "simulate", title: "Estimate deployment gas", xp: 100, done: !!a.simulate, href: "/app/simulator" },
    { id: "watch", title: "Add a token to your watchlist", xp: 50, done: !!a.watch, href: "/app/alerts" },
    { id: "lesson", title: "Pass an Academy lesson", xp: 150, done: !!a.lessons?.length, href: "/app/academy" },
    { id: "launch", title: "Launch a testnet token", xp: 300, done: !!a.launch, href: "/app/launch" },
  ];
}
