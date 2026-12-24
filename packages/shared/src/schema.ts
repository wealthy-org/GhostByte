export type TokenDraft = { name: string; symbol: string; supply: string; metadataURI: string };

export const MAX_SUPPLY = 10n ** 15n;
export const emptyDraft: TokenDraft = { name: "", symbol: "", supply: "1000000", metadataURI: "" };

export function validateDraft(d: TokenDraft): Partial<Record<keyof TokenDraft, string>> {
  const errors: Partial<Record<keyof TokenDraft, string>> = {};
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  if (!d.name.trim()) errors.name = "Enter a token name.";
  else if (bytes(d.name) > 50) errors.name = "The name is too long (50 characters at most).";
  if (!/^[A-Z0-9]{2,11}$/.test(d.symbol)) errors.symbol = "Use 2 to 11 characters: A-Z and 0-9.";
  if (!/^\d+$/.test(d.supply) || BigInt(d.supply) < 1n || BigInt(d.supply) > MAX_SUPPLY)
    errors.supply = "Enter a whole number from 1 to 1,000,000,000,000,000.";
  if (d.metadataURI && (!/^(https:\/\/|ipfs:\/\/)\S+$/.test(d.metadataURI) || bytes(d.metadataURI) > 200))
    errors.metadataURI = "Use a link that starts with https:// or ipfs://, 200 characters at most.";
  return errors;
}
