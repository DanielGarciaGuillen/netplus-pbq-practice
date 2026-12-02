import type { DeviceState, Mode } from "./types";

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
  }
}

/** Interface abbreviations accepted before a slash/number, e.g. "gi1/0/14" or "int gi1/0/14". */
const INTERFACE_PREFIXES: Array<[RegExp, string]> = [
  [/^gigabitethernet$/i, "GigabitEthernet"],
  [/^gig$/i, "GigabitEthernet"],
  [/^gi$/i, "GigabitEthernet"],
  [/^fastethernet$/i, "FastEthernet"],
  [/^fa$/i, "FastEthernet"],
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

export function nextMode(
  current: Mode,
  verb: "enter-config" | "enter-interface" | "exit" | "end",
): Mode {
  if (verb === "end") return "priv-exec";
  if (verb === "enter-config") return "global-config";
  if (verb === "enter-interface") return "interface-config";
  // exit
  if (current === "interface-config") return "global-config";
  if (current === "global-config") return "priv-exec";
  if (current === "priv-exec") return "user-exec";
  return "user-exec";
}
