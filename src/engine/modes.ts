import type { DeviceState } from "./types";

export function prompt(device: DeviceState): string {
  switch (device.mode) {
    case "user-exec":
      return `${device.hostname}>`;
    case "priv-exec":
      return `${device.hostname}#`;
    case "global-config":
      return `${device.hostname}(config)#`;
    case "interface-config":
      return device.activeInterfaces.length > 1
        ? `${device.hostname}(config-if-range)#`
        : `${device.hostname}(config-if)#`;
    case "dhcp-pool-config":
      return `${device.hostname}(dhcp-config)#`;
    case "acl-config":
      return `${device.hostname}(config-ext-nacl)#`;
    case "line-config":
      return `${device.hostname}(config-line)#`;
  }
}

/** Interface abbreviations accepted before a slash/number, e.g. "gi1/0/14" or "int gi1/0/14". */
const INTERFACE_PREFIXES: Array<[RegExp, string]> = [
  [/^gigabitethernet$/i, "GigabitEthernet"],
  [/^gig$/i, "GigabitEthernet"],
  [/^gi$/i, "GigabitEthernet"],
  [/^fastethernet$/i, "FastEthernet"],
  [/^fa$/i, "FastEthernet"],
  [/^vlan$/i, "Vlan"],
];

/** Normalizes an interface token like "gi1/0/14" into "GigabitEthernet1/0/14". */
export function canonicalizeInterfaceName(token: string): string | null {
  const match = /^([A-Za-z]+)(\d.*)$/.exec(token.trim());
  if (!match) return null;
  const [, prefix, rest] = match;
  for (const [pattern, canonical] of INTERFACE_PREFIXES) {
    if (pattern.test(prefix)) return `${canonical}${rest}`;
  }
  return null;
}
