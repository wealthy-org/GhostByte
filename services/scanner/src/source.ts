/** Plain text checks on explorer-verified source. Informational only: they never change the score. */
export type SourceNote = { title: string; detail: string };

const PATTERNS: [string, RegExp][] = [
  ["Checks who started the transaction", /\btx\.origin\b/],
  ["Runs code from elsewhere", /\.delegatecall\s*[({]/],
  ["Can self-destruct", /\bselfdestruct\s*\(/],
  ["Uses low-level code", /\bassembly\s*(\([^)]*\)\s*)?\{/],
  ["Calls other contracts directly", /\.call\s*[({]/],
];

/** Removes comments and string contents, so words inside them do not count. */
export const stripSource = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, (m) => (m[0] === "/" ? " " : '""'));

export function reviewSource(files: { path: string; code: string }[]): SourceNote[] {
  const privileged = new Set<string>();
  const found = new Map<string, Set<string>>();
  for (const file of files) {
    const code = stripSource(file.code);
    for (const [title, pattern] of PATTERNS) if (pattern.test(code)) (found.get(title) ?? found.set(title, new Set()).get(title)!).add(file.path);
    for (const [, name, header] of code.matchAll(/\bfunction\s+(\w+)\s*\([^)]*\)([^{};]*)\{/g)) {
      // Modifiers such as onlyNotPaused check state, not who is calling.
      const guard = header!.match(/\b(only(?!Not|When|If)\w+|requiresAuth|auth|restricted)\b/);
      if (guard) privileged.add(`${name} (${guard[1]})`);
    }
  }
  const list = [...privileged];
  return [
    ...(list.length ? [{ title: `${list.length} action(s) only certain wallets can use`, detail: list.slice(0, 25).join(", ") + (list.length > 25 ? ", ..." : "") }] : []),
    ...[...found].map(([title, paths]) => ({ title, detail: `In ${[...paths].slice(0, 4).join(", ")}` })),
  ];
}
