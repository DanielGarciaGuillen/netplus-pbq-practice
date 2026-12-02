import type { DeviceState } from "./types";

const USER_EXEC_WORDS = ["enable"];
const PRIV_EXEC_WORDS = ["configure", "show", "copy", "write", "reload", "exit"];
const GLOBAL_CONFIG_WORDS = ["interface", "hostname", "exit", "end"];
const INTERFACE_CONFIG_WORDS = ["switchport", "shutdown", "no", "exit", "end"];

const SHOW_WORDS = ["vlan", "mac", "interfaces", "running-config", "ip"];

const SWITCHPORT_WORDS = ["mode", "access", "trunk", "port-security"];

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
  } else {
    return [];
  }

  return candidates.filter((word) => word.toLowerCase().startsWith(partial.toLowerCase()));
}
