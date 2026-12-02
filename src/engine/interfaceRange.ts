import { canonicalizeInterfaceName } from "./modes";

/**
 * Parses the argument of "interface range ..." into canonical interface
 * names, e.g. "gi1/0/3 , gi1/0/5 , gi1/0/8" -> three names, or
 * "GigabitEthernet1/0/9 - 11" -> Gi1/0/9, Gi1/0/10, Gi1/0/11.
 */
export function parseInterfaceRangeSpec(spec: string): string[] {
  const names: string[] = [];
  for (const rawSegment of spec.split(",")) {
    const segment = rawSegment.trim();
    if (segment.length === 0) continue;
    const dashMatch = /^(\S+)\s*-\s*(\S+)$/.exec(segment);
    if (dashMatch) {
      const [, startToken, endToken] = dashMatch;
      const startCanonical = canonicalizeInterfaceName(startToken);
      if (!startCanonical) continue;
      const prefixMatch = /^(.*\/)(\d+)$/.exec(startCanonical);
      if (!prefixMatch) {
        names.push(startCanonical);
        continue;
      }
      const [, prefix, startNumStr] = prefixMatch;
      const startNum = Number(startNumStr);
      const endNum = /^\d+$/.test(endToken) ? Number(endToken) : null;
      if (endNum === null) {
        const endCanonical = canonicalizeInterfaceName(endToken) ?? startCanonical;
        names.push(startCanonical, endCanonical);
        continue;
      }
      for (let n = startNum; n <= endNum; n++) names.push(`${prefix}${n}`);
    } else {
      const canonical = canonicalizeInterfaceName(segment);
      if (canonical) names.push(canonical);
    }
  }
  return Array.from(new Set(names));
}
