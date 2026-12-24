import { ImageResponse } from "next/og";
import sharp from "sharp";
import { riskLabel } from "@ghostbyte/scanner/rules";
import { short } from "@ghostbyte/shared/chain";
import { SITE_URL } from "@/components/site";
import { amount, day, percent, supplyText } from "./format";
import { lockData, reportData, tokenData, tokenLogo } from "./public-data";

export const CARD_SIZE = { width: 1200, height: 630 };

type Card = { kicker: string; title: string; lines: string[]; warnings?: string[]; footer: string; symbol: string; logo?: string };

/** Built from chain data only, never from the request, so nobody can make a card with invented numbers. */
async function cardData(kind: string, id: string): Promise<Card | null> {
  if (kind === "token") {
    const t = await tokenData(id);
    if (!t) return null;
    const { token, score, warnings, blockNumber } = t.report;
    return {
      kicker: "Live on Robinhood Chain Testnet", title: `${token.name ?? "Unnamed"} (${token.symbol ?? "-"})`, symbol: token.symbol ?? "?", logo: t.logo,
      lines: [`Supply ${supplyText(token.totalSupply, token.decimals)}`, `Address ${short(t.address, 6)}`, `Risk score ${score}/100 at block ${blockNumber}`],
      warnings, footer: "Testnet. Not an audit. Do your own research.",
    };
  }
  if (kind === "lock" || kind === "release") {
    const l = await lockData(id);
    if (!l) return null;
    const released = percent(l.released, l.total);
    const unlocked = percent(l.released + l.claimable, l.total);
    const whole = (l.supply / 10n ** BigInt(l.decimals)).toLocaleString("en-US");
    return {
      kicker: `${l.name} (${l.symbol}). Anyone can check it on the blockchain`,
      title: kind === "lock" ? `\u{1F512} ${amount(l.total, l.decimals)} ${l.symbol} locked` : `Released ${amount(l.released, l.decimals)} ${l.symbol}`,
      symbol: l.symbol, logo: await tokenLogo(l.token),
      lines: [
        kind === "lock" ? `${percent(l.total, l.supply)}% of total supply (${whole})` : `From a GHOSTBYTE vesting lock: ${unlocked}% unlocked, ${released}% released`,
        l.unlockStart > l.start ? `Cliff until ${day(l.unlockStart)}, fully unlocked ${day(l.end)}` : `Unlocks gradually until ${day(l.end)}`,
        `Token ${short(l.token)} · Recipient ${short(l.beneficiary)}`,
      ],
      footer: "Testnet · not professionally audited",
    };
  }
  if (kind === "report") {
    const r = await reportData(id);
    if (!r) return null;
    const missing = r.findings.filter((f) => f.status === "unavailable").length;
    const count = r.warnings?.length ?? 0;
    return {
      kicker: `Automatic check at block ${r.blockNumber}, ${day(Date.parse(r.blockTime))}`,
      title: `${r.token.name ?? "Unnamed"} (${r.token.symbol ?? "-"})`, symbol: r.token.symbol ?? "?",
      lines: [`${riskLabel(r.score)} · ${r.score}/100 · ${count} warning${count === 1 ? "" : "s"}${missing ? ` · ${missing} without data` : ""}`, `Address ${short(r.address, 6)}`],
      warnings: r.warnings, footer: "Not an audit. Do your own research.",
    };
  }
  return null;
}

export async function cardImage(kind: string, id: string) {
  const card = await cardData(kind, id);
  if (!card) return new Response("Not found", { status: 404 });
  // Stored logos are usually WebP, and the image renderer cannot read that.
  const logo = card.logo
    ? await sharp(Buffer.from(card.logo.split(",")[1]!, "base64"), { limitInputPixels: 1_000_000 }).resize(128, 128).png().toBuffer()
      .then((png) => `data:image/png;base64,${png.toString("base64")}`).catch(() => null)
    : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#000b0f", color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
          <div style={{ display: "flex", letterSpacing: 8, color: "#03fadb" }}>GHOSTBYTE</div>
          <div style={{ display: "flex", color: "#8fb8bd" }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
            {logo
              // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
              ? <img src={logo} width={128} height={128} style={{ borderRadius: 24 }} />
              : <div style={{ display: "flex", width: 128, height: 128, borderRadius: 24, background: "#03fadb", color: "#000b0f", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 700 }}>{card.symbol.slice(0, 3)}</div>}
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", fontSize: 26, color: "#8fb8bd" }}>{card.kicker}</div>
              <div style={{ display: "flex", fontSize: card.title.length > 28 ? 46 : 62, fontWeight: 700 }}>{card.title.slice(0, 60)}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 32, fontSize: 32, gap: 8 }}>
            {card.lines.map((line) => <div key={line} style={{ display: "flex" }}>{line}</div>)}
          </div>
          {card.warnings?.length ? (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 24, padding: "14px 22px", border: "2px solid #fcd34d", color: "#fcd34d", fontSize: 24, gap: 6 }}>
              <div style={{ display: "flex", fontWeight: 700 }}>Check before you trust it</div>
              {card.warnings.slice(0, 3).map((w) => <div key={w} style={{ display: "flex" }}>{w}</div>)}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#8fb8bd" }}>{card.footer}</div>
      </div>
    ),
    { ...CARD_SIZE, headers: { "cache-control": "public, max-age=60, s-maxage=60" } },
  );
}
