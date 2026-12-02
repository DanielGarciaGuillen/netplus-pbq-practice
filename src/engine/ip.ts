/** Converts a dotted-decimal subnet mask ("255.255.255.252") to its CIDR prefix length (30). */
export function maskToPrefixLength(mask: string): number {
  return mask
    .split(".")
    .map(Number)
    .reduce(
      (bits, octet) =>
        bits + (Number.isFinite(octet) ? octet.toString(2).split("1").length - 1 : 0),
      0,
    );
}

/** Computes the network address for an IP/mask pair ("10.40.0.1", "255.255.255.0") -> "10.40.0.0". */
export function networkAddress(address: string, mask: string): string {
  const addrOctets = address.split(".").map(Number);
  const maskOctets = mask.split(".").map(Number);
  if (addrOctets.length !== 4 || maskOctets.length !== 4) return address;
  return addrOctets.map((o, i) => o & maskOctets[i]).join(".");
}
