/**
 * Parses an IOS VLAN list like "10,20,99" or "10-20,99".
 * A dash means an inclusive range (real IOS behavior) — "10-20,99" expands
 * to 10 through 20 plus 99, which is the classic PBQ trap when the intent
 * was the three discrete VLANs 10, 20 and 99.
 *
 * Returns `null` if any comma-separated segment isn't a valid VLAN number or
 * range (e.g. a stray "20.99") — real IOS rejects the whole command rather
 * than silently accepting the parts it could parse.
 */
export function parseVlanList(spec: string): number[] | null {
  const vlans = new Set<number>();
  for (const part of spec.split(",")) {
    const trimmed = part.trim();
    if (trimmed.length === 0) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      const [lo, hi] = start <= end ? [start, end] : [end, start];
      for (let v = lo; v <= hi; v++) vlans.add(v);
    } else if (/^\d+$/.test(trimmed)) {
      vlans.add(Number(trimmed));
    } else {
      return null;
    }
  }
  return Array.from(vlans).sort((a, b) => a - b);
}

export function formatVlanList(vlans: number[]): string {
  return Array.from(new Set(vlans))
    .sort((a, b) => a - b)
    .join(",");
}

export function vlanListsEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((v, i) => v === sortedB[i]);
}
