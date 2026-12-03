import type { DeviceState } from "./types";

const USER_EXEC_WORDS = ["enable"];
const PRIV_EXEC_WORDS = ["configure", "show", "copy", "write", "reload", "exit"];
const GLOBAL_CONFIG_WORDS = [
  "interface",
  "hostname",
  "ip",
  "spanning-tree",
  "aaa",
  "dot1x",
  "enable",
  "service",
  "banner",
  "username",
  "crypto",
  "line",
  "exit",
  "end",
];
const INTERFACE_CONFIG_WORDS = [
  "switchport",
  "ip",
  "standby",
  "authentication",
  "dot1x",
  "shutdown",
  "description",
  "speed",
  "duplex",
  "spanning-tree",
  "no",
  "exit",
  "end",
];
const DHCP_POOL_CONFIG_WORDS = ["network", "default-router", "dns-server", "exit", "end"];
const ACL_CONFIG_WORDS = ["no", "permit", "deny", "exit", "end"];
const LINE_CONFIG_WORDS = ["transport", "login", "password", "no", "exit", "end"];

const SHOW_WORDS = [
  "vlan",
  "mac",
  "interfaces",
  "running-config",
  "ip",
  "access-lists",
  "standby",
  "spanning-tree",
  "version",
  "cdp",
];

const SWITCHPORT_WORDS = ["mode", "access", "trunk", "port-security"];

const GLOBAL_IP_WORDS = ["route", "dhcp", "access-list", "default-gateway", "domain-name"];
const INTERFACE_IP_WORDS = ["address", "nat"];

function wordsForMode(device: DeviceState): string[] {
  switch (device.mode) {
    case "user-exec":
      return USER_EXEC_WORDS;
    case "priv-exec":
      return PRIV_EXEC_WORDS;
    case "global-config":
      return GLOBAL_CONFIG_WORDS;
    case "interface-config":
      return INTERFACE_CONFIG_WORDS;
    case "dhcp-pool-config":
      return DHCP_POOL_CONFIG_WORDS;
    case "acl-config":
      return ACL_CONFIG_WORDS;
    case "line-config":
      return LINE_CONFIG_WORDS;
  }
}

/** Returns tab-completion candidates for the token currently being typed. */
export function suggestCompletions(device: DeviceState, line: string): string[] {
  const endsWithSpace = /\s$/.test(line);
  const tokens = line.trim().length === 0 ? [] : line.trim().split(/\s+/);
  const partial = endsWithSpace ? "" : (tokens.pop() ?? "");

  let candidates: string[];
  if (tokens.length === 0) {
    candidates = wordsForMode(device);
  } else if (tokens[0] === "show" || tokens[0] === "sh") {
    candidates = SHOW_WORDS;
  } else if (tokens[0] === "switchport") {
    candidates = SWITCHPORT_WORDS;
  } else if (tokens[0] === "ip" && tokens.length === 1) {
    candidates = device.mode === "global-config" ? GLOBAL_IP_WORDS : INTERFACE_IP_WORDS;
  } else {
    return [];
  }

  return candidates.filter((word) => word.toLowerCase().startsWith(partial.toLowerCase()));
}
