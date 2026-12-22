export type TokenDraft = { name: string; symbol: string; supply: string; metadataURI: string };

export const MAX_SUPPLY = 10n ** 15n;
export const emptyDraft: TokenDraft = { name: "", symbol: "", supply: "1000000", metadataURI: "" };

export function validateDraft(d: TokenDraft): Partial<Record<keyof TokenDraft, string>> {
  const errors: Partial<Record<keyof TokenDraft, string>> = {};
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  if (!d.name.trim()) errors.name = "Enter a token name.";
  else if (bytes(d.name) > 50) errors.name = "Name must be 50 bytes or fewer.";
  if (!/^[A-Z0-9]{2,11}$/.test(d.symbol)) errors.symbol = "Use 2 to 11 characters: A-Z and 0-9.";
  if (!/^\d+$/.test(d.supply) || BigInt(d.supply) < 1n || BigInt(d.supply) > MAX_SUPPLY)
    errors.supply = "Enter a whole number from 1 to 1,000,000,000,000,000.";
  if (d.metadataURI && (!/^(https:\/\/|ipfs:\/\/)\S+$/.test(d.metadataURI) || bytes(d.metadataURI) > 200))
    errors.metadataURI = "Use an https:// or ipfs:// link, 200 bytes or fewer.";
  return errors;
}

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
    notes.push("Tax, mint, burn, pause and blacklist features are not available in this release.");

  return { draft: { name, symbol, supply, metadataURI: "" }, notes };
}
