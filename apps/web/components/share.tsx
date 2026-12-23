"use client";
import { Download, Share2, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Button, Panel } from "@ghostbyte/ui/ui";

/**
 * Previews the share card and opens a post on X. X cannot attach an image by itself: it shows the
 * card of the linked page. The PNG is for people who want to attach it themselves.
 */
export function ShareButton({ path, card, text, label = "Share" }: { path: string; card: string; text: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}><Share2 className="size-4" />{label}</Button>
      {/* In the body, because animated panels would otherwise clip a fixed dialog. */}
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Share" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 p-4" onClick={() => setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
            <Panel className="text-left">
              <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Share</h3><button autoFocus aria-label="Close" onClick={() => setOpen(false)}><X className="size-5" /></button></div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/card/${card}`} alt="Preview of the share card" width={1200} height={630} className="h-auto w-full border border-line" />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button onClick={() => window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`, "_blank", "noopener,noreferrer")}>Share on X</Button>
                <a href={`/card/${card}`} download={`ghostbyte-${card.replaceAll("/", "-")}.png`} className="inline-flex items-center gap-2 text-sm underline"><Download className="size-4" />Download PNG</a>
                <a href={path} className="text-sm underline">Open page</a>
              </div>
            </Panel>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
