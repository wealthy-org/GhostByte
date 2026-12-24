import { emptyDraft, type TokenDraft } from "@ghostbyte/shared/schema";

const UNITS: Record<string, bigint> = { thousand: 10n ** 3n, k: 10n ** 3n, million: 10n ** 6n, m: 10n ** 6n, billion: 10n ** 9n, b: 10n ** 9n };

/** Deterministic, rule-based drafting. No model is called and nothing is invented beyond the defaults shown in `notes`. */
export function draftFromDescription(text: string): { draft: TokenDraft; notes: string[] } {
  const input = text.slice(0, 600);
  const notes: string[] = [];

  const named = input.match(/(?:called|named)\s+["']?([A-Za-z0-9][A-Za-z0-9 ]{0,40}?)["']?(?=$|[,.;]|\s+(?:with|and|for|symbol|ticker|supply|of)\b)/i);
  const name = named?.[1].trim() ?? "";
  if (!name) notes.push('No name found. Try "a token called Night Owl".');

  const ticker = input.match(/(?:symbol|ticker)\s*(?:is|:)?\s*\$?([A-Za-z0-9]{2,11})/i) ?? input.match(/\$([A-Za-z][A-Za-z0-9]{1,10})/);
  let symbol = ticker?.[1].toUpperCase() ?? "";
  if (!symbol && name) {
    const words = name.split(/\s+/);
    symbol = (words.length > 1 ? words.map((w) => w[0]).join("") : name.slice(0, 4)).toUpperCase();
    notes.push(`Symbol ${symbol} was derived from the name.`);
  }

  const amount = input.match(/(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|k|m|b)?\s*(?:total\s+)?(?:supply|tokens|coins)/i)
    ?? input.match(/supply\s*(?:of|is|:)?\s*(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|k|m|b)?/i);
  let supply = emptyDraft.supply;
  if (amount) {
    const [whole, fraction = ""] = amount[1].replace(/,/g, "").split(".");
    const unit = UNITS[amount[2]?.toLowerCase() ?? ""] ?? 1n;
    supply = (BigInt(whole + fraction) * unit / 10n ** BigInt(fraction.length)).toString();
  } else notes.push("No supply found. Default of 1,000,000 applied.");

  if (/\b(tax|fee|mint|burn|blacklist|pause)/i.test(input))
    notes.push("Tax, mint, burn, pause and blacklist features are not available. Tokens made here cannot have them.");

  return { draft: { name, symbol, supply, metadataURI: "" }, notes };
}
