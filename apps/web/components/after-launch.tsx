"use client";
import { useCallback, useEffect, useState } from "react";
import { bytesToHex, type Abi, type Address } from "viem";
import { Button, api } from "@ghostbyte/ui/ui";
import { logoRegistry } from "@ghostbyte/shared/artifacts";
import { LOGOS_ADDRESS } from "@ghostbyte/shared/chain";
import { useTx } from "./tx";

/** Center-crops to 96x96 and re-encodes, which keeps the on-chain bytes small and drops metadata. */
async function shrink(dataUrl: string) {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const side = Math.min(img.width, img.height);
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 96, 96);
  for (const [type, quality] of [["image/webp", 0.85], ["image/webp", 0.6], ["image/webp", 0.35]] as const) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    // Browsers without WebP encoding return PNG, which is accepted when small enough.
    if (blob && blob.size <= 8192) return new Uint8Array(await blob.arrayBuffer());
  }
  throw new Error("This image is too detailed to store on-chain. Try a simpler one.");
}

export function AfterLaunch({ token, image }: { token: Address; image: string }) {
  const [source, setSource] = useState<"checking" | "verified" | "submitted" | "failed">("checking");
  const [saved, setSaved] = useState(false);
  const { busy, send, run } = useTx();

  const verify = useCallback(async () => {
    setSource("checking");
    // The explorer may need a moment before it knows the new contract.
    for (let attempt = 0; attempt < 4; attempt++) {
      try { return setSource((await api<{ status: "verified" | "submitted" }>("/api/verify", { address: token })).status); }
      catch { await new Promise((resolve) => setTimeout(resolve, 5000)); }
    }
    setSource("failed");
  }, [token]);
  useEffect(() => { verify(); }, [verify]);

  return (
    <div className="mt-4 space-y-3 text-sm">
      <p className="text-mute">
        {{ checking: "Sending the source code to the explorer...", verified: "Source code is verified on the explorer.", submitted: "Source code sent. The explorer shows it in a minute or so.", failed: "Source verification did not go through." }[source]}
        {source === "failed" && <> <button className="underline" onClick={verify}>Retry</button></>}
      </p>
      {image && LOGOS_ADDRESS && !saved && (
        <div className="space-y-2 border border-line p-3">
          <p className="font-semibold">Save your logo on the blockchain (optional)</p>
          <p className="text-xs text-mute">One more small transaction. GHOSTBYTE, and anyone who reads its logo registry, can then show your logo. Only the logo saved by your wallet is shown. Other wallets and explorers may not display it.</p>
          <Button variant="ghost" loading={busy === "logo"} onClick={() => run("logo", async () => {
          await send({ address: LOGOS_ADDRESS!, abi: logoRegistry.abi as Abi, functionName: "setLogo", args: [token, bytesToHex(await shrink(image))] });
          setSaved(true);
        }, "Logo saved.")}>Save logo (second transaction)</Button>
        </div>
      )}
      {saved && <p className="text-neon">Logo saved. It now shows next to your token in GHOSTBYTE.</p>}
    </div>
  );
}
