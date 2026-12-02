import { parseInterfaceRangeSpec } from "./interfaceRange";
import { canonicalizeInterfaceName } from "./modes";
import { abbrevMatches, tokenize } from "./parser";
import {
  showIpInterfaceBrief,
  showInterfacesStatus,
  showInterfacesTrunk,
  showInterfaceSwitchport,
  showMacAddressTable,
  showRunningConfig,
  showVlanBrief,
} from "./commands/show";
import { formatVlanList, parseVlanList } from "./vlanList";
import {
  ERR_INCOMPLETE_COMMAND,
  ERR_INVALID_INPUT,
  type CommandResult,
  type ConfigSnapshot,
  type DeviceState,
  type InterfaceState,
  type MacTableEntry,
  type OutputLine,
} from "./types";

export interface DeviceInit {
  hostname: string;
  interfaces: InterfaceState[];
  vlans?: ConfigSnapshot["vlans"];
  macTable?: MacTableEntry[];
}

function cloneConfig(config: ConfigSnapshot): ConfigSnapshot {
  return {
    hostname: config.hostname,
    vlans: config.vlans.map((v) => ({ ...v })),
    interfaces: Object.fromEntries(
      Object.entries(config.interfaces).map(([name, iface]) => [
        name,
        { ...iface, trunkAllowedVlans: [...iface.trunkAllowedVlans] },
      ]),
    ),
  };
}

export function createDevice(init: DeviceInit): DeviceState {
  const interfaces = Object.fromEntries(init.interfaces.map((iface) => [iface.name, iface]));
  const config: ConfigSnapshot = { hostname: init.hostname, vlans: init.vlans ?? [], interfaces };
  return {
    hostname: init.hostname,
    mode: "user-exec",
    activeInterfaces: [],
    running: cloneConfig(config),
    startup: cloneConfig(config),
    macTable: init.macTable ?? [],
    history: [],
  };
}

function out(text: string): OutputLine {
  return { kind: "output", text };
}
function err(text: string): OutputLine {
  return { kind: "error", text };
}

function withRunning(device: DeviceState, running: ConfigSnapshot): DeviceState {
  return { ...device, running };
}

function updateActiveInterfaces(
  device: DeviceState,
  fn: (iface: InterfaceState) => InterfaceState,
): DeviceState {
  const interfaces = { ...device.running.interfaces };
  for (const name of device.activeInterfaces) {
    const iface = interfaces[name];
    if (iface) interfaces[name] = fn(iface);
  }
  return withRunning(device, { ...device.running, interfaces });
}

/** Applies one line of input to a device. Pure: returns a new device + the output produced. */
export function applyCommand(device: DeviceState, rawLine: string): CommandResult {
  const line = rawLine.trim();
  if (line.length === 0) return { device, output: [] };

  const history = [...device.history, line];
  const withHistory = { ...device, history };

  if (line === "?" || line.toLowerCase() === "help") {
    return { device: withHistory, output: [out(helpText(device))] };
  }

  const tokens = tokenize(line);
  const result = dispatch(withHistory, tokens);
  return result;
}

function helpText(device: DeviceState): string {
  switch (device.mode) {
    case "user-exec":
      return "Exec commands:\n  enable  Turn on privileged commands";
    case "priv-exec":
      return "Exec commands:\n  configure  Enter configuration mode\n  show       Show running system information\n  copy       Copy configuration or image\n  write      Write running configuration to memory";
    case "global-config":
      return "Configure commands:\n  interface  Select an interface to configure\n  exit       Exit from configure mode\n  end        End configuration session";
    case "interface-config":
      return "Interface configuration commands:\n  switchport  Set switching mode characteristics\n  shutdown    Shutdown the selected interface\n  exit        Exit from interface configuration mode";
  }
}

function dispatch(device: DeviceState, tokens: string[]): CommandResult {
  switch (device.mode) {
    case "user-exec":
      return dispatchUserExec(device, tokens);
    case "priv-exec":
      return dispatchPrivExec(device, tokens);
    case "global-config":
      return dispatchGlobalConfig(device, tokens);
    case "interface-config":
      return dispatchInterfaceConfig(device, tokens);
  }
}

function dispatchUserExec(device: DeviceState, tokens: string[]): CommandResult {
  const [cmd] = tokens;
  if (cmd && abbrevMatches(cmd, "enable")) {
    return { device: { ...device, mode: "priv-exec" }, output: [] };
  }
  return { device, output: [err(ERR_INVALID_INPUT)] };
}

function dispatchPrivExec(device: DeviceState, tokens: string[]): CommandResult {
  const [cmd, ...rest] = tokens;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (abbrevMatches(cmd, "configure")) {
    if (rest[0] && abbrevMatches(rest[0], "terminal")) {
      return { device: { ...device, mode: "global-config" }, output: [] };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "exit") || abbrevMatches(cmd, "disable")) {
    return { device: { ...device, mode: "user-exec" }, output: [] };
  }

  if (abbrevMatches(cmd, "write")) {
    if (rest.length === 0 || abbrevMatches(rest[0], "memory")) {
      return {
        device: { ...device, startup: cloneConfig(device.running) },
        output: [out("Building configuration...\n[OK]")],
      };
    }
    return { device, output: [err(ERR_INVALID_INPUT)] };
  }

  if (abbrevMatches(cmd, "copy")) {
    if (
      rest[0] &&
      abbrevMatches(rest[0], "running-config") &&
      rest[1] &&
      abbrevMatches(rest[1], "startup-config")
    ) {
      return {
        device: { ...device, startup: cloneConfig(device.running) },
        output: [
          out("Destination filename [startup-config]?"),
          out("Building configuration...\n[OK]"),
        ],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "reload")) {
    return {
      device: { ...device, running: cloneConfig(device.startup) },
      output: [out("Proceed with reload? [confirm]")],
    };
  }

  if (abbrevMatches(cmd, "show")) {
    return { device, output: dispatchShow(device, rest) };
  }

  return { device, output: [err(ERR_INVALID_INPUT)] };
}

function dispatchShow(device: DeviceState, args: string[]): OutputLine[] {
  const [a, b, c] = args;
  if (!a) return [err(ERR_INCOMPLETE_COMMAND)];

  if (abbrevMatches(a, "vlan") && b && abbrevMatches(b, "brief")) {
    return showVlanBrief(device).map(out);
  }
  if (
    abbrevMatches(a, "mac") &&
    ((b && abbrevMatches(b, "address-table")) || (b && abbrevMatches(b, "address_table")))
  ) {
    return showMacAddressTable(device).map(out);
  }
  if (abbrevMatches(a, "interfaces") || abbrevMatches(a, "interface")) {
    if (b && abbrevMatches(b, "status")) return showInterfacesStatus(device).map(out);
    if (b && abbrevMatches(b, "trunk")) return showInterfacesTrunk(device).map(out);
    if (b) {
      const canonical = canonicalizeInterfaceName(b);
      if (!canonical) return [err(ERR_INVALID_INPUT)];
      if (c && abbrevMatches(c, "switchport"))
        return showInterfaceSwitchport(device, canonical).map(out);
      return showInterfaceSwitchport(device, canonical).map(out);
    }
    return [err(ERR_INCOMPLETE_COMMAND)];
  }
  if (abbrevMatches(a, "running-config")) {
    return showRunningConfig(device).map(out);
  }
  if (
    abbrevMatches(a, "ip") &&
    b &&
    abbrevMatches(b, "interface") &&
    c &&
    abbrevMatches(c, "brief")
  ) {
    return showIpInterfaceBrief(device).map(out);
  }
  return [err(ERR_INVALID_INPUT)];
}

function dispatchGlobalConfig(device: DeviceState, tokens: string[]): CommandResult {
  const [cmd, ...rest] = tokens;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (abbrevMatches(cmd, "interface")) {
    if (rest[0] && abbrevMatches(rest[0], "range")) {
      const spec = rest.slice(1).join(" ");
      const names = parseInterfaceRangeSpec(spec).filter(
        (name) => name in device.running.interfaces,
      );
      if (names.length === 0) return { device, output: [err(ERR_INVALID_INPUT)] };
      return {
        device: { ...device, mode: "interface-config", activeInterfaces: names },
        output: [],
      };
    }
    const canonical = rest[0] ? canonicalizeInterfaceName(rest[0]) : null;
    if (!canonical || !(canonical in device.running.interfaces)) {
      return { device, output: [err(ERR_INVALID_INPUT)] };
    }
    return {
      device: { ...device, mode: "interface-config", activeInterfaces: [canonical] },
      output: [],
    };
  }

  if (abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "priv-exec" }, output: [] };
  }
  if (abbrevMatches(cmd, "end")) {
    return { device: { ...device, mode: "priv-exec", activeInterfaces: [] }, output: [] };
  }
  if (abbrevMatches(cmd, "hostname") && rest[0]) {
    const running = { ...device.running, hostname: rest[0] };
    return { device: { ...device, hostname: rest[0], running }, output: [] };
  }

  return { device, output: [err(ERR_INVALID_INPUT)] };
}

function dispatchInterfaceConfig(device: DeviceState, tokens: string[]): CommandResult {
  const negate = tokens[0] === "no";
  const effective = negate ? tokens.slice(1) : tokens;
  const [cmd, ...rest] = effective;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "global-config", activeInterfaces: [] }, output: [] };
  }
  if (abbrevMatches(cmd, "end")) {
    return { device: { ...device, mode: "priv-exec", activeInterfaces: [] }, output: [] };
  }

  if (abbrevMatches(cmd, "shutdown")) {
    return {
      device: updateActiveInterfaces(device, (iface) => ({ ...iface, shutdown: !negate })),
      output: [],
    };
  }

  if (abbrevMatches(cmd, "switchport")) {
    const [sub, ...subRest] = rest;
    if (!sub) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

    if (abbrevMatches(sub, "mode")) {
      const modeArg = subRest[0];
      if (modeArg && abbrevMatches(modeArg, "access")) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({ ...iface, mode: "access" })),
          output: [],
        };
      }
      if (modeArg && abbrevMatches(modeArg, "trunk")) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({ ...iface, mode: "trunk" })),
          output: [],
        };
      }
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    }

    if (abbrevMatches(sub, "access")) {
      if (
        subRest[0] &&
        abbrevMatches(subRest[0], "vlan") &&
        subRest[1] &&
        /^\d+$/.test(subRest[1])
      ) {
        const vlanId = Number(subRest[1]);
        return {
          device: updateActiveInterfaces(device, (iface) => ({ ...iface, accessVlan: vlanId })),
          output: [],
        };
      }
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    }

    if (abbrevMatches(sub, "trunk")) {
      const [trunkSub, ...trunkRest] = subRest;
      if (trunkSub && abbrevMatches(trunkSub, "native")) {
        if (
          trunkRest[0] &&
          abbrevMatches(trunkRest[0], "vlan") &&
          trunkRest[1] &&
          /^\d+$/.test(trunkRest[1])
        ) {
          const vlanId = Number(trunkRest[1]);
          return {
            device: updateActiveInterfaces(device, (iface) => ({
              ...iface,
              trunkNativeVlan: vlanId,
            })),
            output: [],
          };
        }
        return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      }
      if (trunkSub && abbrevMatches(trunkSub, "allowed")) {
        if (trunkRest[0] && abbrevMatches(trunkRest[0], "vlan") && trunkRest[1]) {
          const spec = trunkRest.slice(1).join(" ");
          const vlans = parseVlanList(spec);
          return {
            device: updateActiveInterfaces(device, (iface) => ({
              ...iface,
              trunkAllowedVlans: vlans,
            })),
            output: [out(`Configured allowed VLANs: ${formatVlanList(vlans)}`)],
          };
        }
        return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      }
      if (trunkSub && abbrevMatches(trunkSub, "encapsulation")) {
        return { device, output: [] };
      }
      return { device, output: [err(ERR_INVALID_INPUT)] };
    }

    if (abbrevMatches(sub, "port-security")) {
      return { device, output: [] };
    }

    return { device, output: [err(ERR_INVALID_INPUT)] };
  }

  return { device, output: [err(ERR_INVALID_INPUT)] };
}
