/** True if `token` is a non-empty, case-insensitive prefix of `full` — IOS-style abbreviation. */
export function abbrevMatches(token: string, full: string): boolean {
  if (token.length === 0) return false;
  return full.toLowerCase().startsWith(token.toLowerCase());
}

export function tokenize(line: string): string[] {
  return line
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);
}
