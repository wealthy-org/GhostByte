"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, ExternalLink, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { NO_WATCHED, useStored, type Watched } from "@/components/storage";
import { TokenPicker } from "@/components/token-picker";
import { useToast } from "@/components/toast";
import { errorText, useWallet } from "@/components/wallet";
import { Button, Panel, api } from "@ghostbyte/ui/ui";
import { short } from "@ghostbyte/shared/chain";

type Overview = { linked: boolean; limit: number; watches: { token: string; name: string }[] };

async function call<T>(path: string, session: string, body?: object): Promise<T> {
  const res = await fetch(`/api/alerts/${path}`, {
    method: body ? "POST" : "GET", cache: "no-store",
    headers: { authorization: `Bearer ${session}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

/** Server-side watchlist that sends Telegram messages while this site is closed. */
export function TelegramAlerts() {
  const { address, open, clients } = useWallet();
  const toast = useToast();
  const [local] = useStored<Watched[]>("watched", NO_WATCHED);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [session, setSession] = useState("");
  const [data, setData] = useState<Overview | null>(null);
  const [link, setLink] = useState<{ code: string; url: string } | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const [unreachable, setUnreachable] = useState(false);
  useEffect(() => {
    const slow = setTimeout(() => setUnreachable(true), 10_000);
    api<{ available: boolean }>("/api/alerts/config").then((c) => { setAvailable(c.available); setUnreachable(false); }).catch(() => setUnreachable(true)).finally(() => clearTimeout(slow));
    return () => clearTimeout(slow);
  }, []);

  const run = useCallback(async (task: () => Promise<void>) => {
    setBusy(true);
    try { await task(); } catch (e) { toast(errorText(e), "error"); }
    setBusy(false);
  }, [toast]);

  // A session belongs to one wallet and lasts for this browser tab only.
  useEffect(() => {
    setData(null); setLink(null);
    const saved = address ? sessionStorage.getItem(`gb:session:${address}`) ?? "" : "";
    setSession(saved);
    if (saved) call<Overview>("me", saved).then(setData).catch(() => setSession(""));
  }, [address]);

  // Confirms on its own once the bot has received Start.
  const code = link?.code;
  useEffect(() => {
    if (!code || !session) return;
    let tries = 0;
    const timer = setInterval(() => {
      if (++tries > 30) return clearInterval(timer);
      call<Overview>("link/confirm", session, { code }).then((d) => { if (d.linked) { setData(d); setLink(null); toast("Telegram is connected.", "success"); } }).catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [code, session, toast]);

  const signIn = () => run(async () => {
    const wallet = clients()?.wallet;
    if (!wallet || !address) return;
    const { message } = await api<{ message: string }>("/api/auth/challenge", { address });
    const signature = await wallet.signMessage({ account: address, message });
    const { token } = await api<{ token: string }>("/api/auth/verify", { address, signature });
    sessionStorage.setItem(`gb:session:${address}`, token);
    setSession(token);
    setData(await call<Overview>("me", token));
  });
  const update = (path: string, body: object) => run(async () => { setData(await call<Overview>(path, session, body)); });
  const add = (token: string) => run(async () => { setData(await call<Overview>("watches", session, { address: token })); setInput(""); });
  const suggestions = local.filter((w) => !data?.watches.some((s) => s.token === w.address.toLowerCase()));

  return (
    <Panel className="mt-4">
      <h2 className="mb-1 flex items-center gap-2 font-bold"><Send className="size-4 text-neon" />Telegram alerts</h2>
      <p className="mb-4 text-sm text-mute">Checked on a schedule, even when this site is closed: changes to the token and large transfers (5% of all tokens or more). Checks can be delayed, so do not rely on them for urgent decisions.</p>
      {unreachable && available === null ? (
        <p className="text-sm text-amber-300">Could not check Telegram right now. Reload the page to try again.</p>
      ) : available === false ? (
        <p className="text-sm text-amber-300">Telegram alerts are not set up on this server yet.</p>
      ) : available === null ? (
        <p className="text-sm text-mute">Checking if Telegram alerts are available...</p>
      ) : !address ? (
        <Button onClick={open}>Connect wallet</Button>
      ) : !data ? (
        <><Button loading={busy} onClick={signIn}>Sign in with wallet</Button><p className="mt-2 text-xs text-mute">Signing in is free and does not move any money.</p></>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            {data.linked ? (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm"><Check className="size-4 text-neon" />Telegram is connected.</p>
                <Button variant="ghost" loading={busy} onClick={() => update("unlink", {})}>Disconnect Telegram</Button>
              </div>
            ) : link ? (
              <div className="space-y-3 text-sm">
                <p>1. Open the bot and press <b>Start</b>.</p>
                <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-neon underline"><ExternalLink className="size-4" />Open Telegram</a>
                <p>2. Come back here. It connects by itself, or press the button.</p>
                <Button loading={busy} onClick={() => run(async () => { setData(await call<Overview>("link/confirm", session, { code: link.code })); setLink(null); })}>I pressed Start</Button>
              </div>
            ) : (
              <Button loading={busy} onClick={() => run(async () => setLink(await call("link", session, {})))}>Connect Telegram</Button>
            )}
          </div>
          <div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(input.trim()); }}>
              <input aria-label="Token address" className="field min-w-0 flex-1 font-mono" placeholder="0x token address" value={input} onChange={(e) => setInput(e.target.value)} />
              <Button type="submit" loading={busy} disabled={!input.trim()}>Watch</Button>
            </form>
            {suggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {suggestions.slice(0, 5).map((w) => <button key={w.address} disabled={busy} onClick={() => add(w.address)} className="border border-line px-2 py-1 transition hover:border-neon">+ {w.name}</button>)}
              </div>
            )}
            <div className="mt-2 empty:hidden"><TokenPicker onPick={setInput} /></div>
            <h3 className="mt-4 text-sm font-bold">Watching on Telegram</h3>
            <p className="text-xs text-mute">{data.watches.length} of {data.limit} tokens</p>
            <AnimatePresence>
              {data.watches.map((w) => (
                <motion.div key={w.token} layout exit={{ opacity: 0, x: 40 }} className="flex items-center gap-3 border-t border-line py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate"><b>{w.name}</b><span className="ml-2 font-mono text-xs text-mute">{short(w.token)}</span></span>
                  <button aria-label={`Stop watching ${w.name}`} disabled={busy} onClick={() => update("watches/remove", { address: w.token })} className="text-mute hover:text-rose-400"><Trash2 className="size-4" /></button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
      <p className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-xs text-mute">
        <Link href="/privacy" className="underline hover:text-neon">What we store</Link>
        {data && (
          <button disabled={busy} className="underline hover:text-rose-400"
            onClick={() => { if (window.confirm("Delete your watchlist and Telegram connection ?")) { setLink(null); void update("delete", {}); } }}>
            Delete my saved data
          </button>
        )}
      </p>
    </Panel>
  );
}
