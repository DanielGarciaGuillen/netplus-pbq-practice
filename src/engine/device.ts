import { parseInterfaceRangeSpec } from "./interfaceRange";
import { canonicalizeInterfaceName } from "./modes";
import { abbrevMatches, tokenize } from "./parser";
import {
  showAccessLists,
  showCdpNeighbors,
  showIpDhcpPool,
  showIpInterfaceBrief,
  showIpRoute,
  showInterfaceDetail,
  showInterfacesStatus,
  showInterfacesTrunk,
  showInterfaceSwitchport,
  showMacAddressTable,
  showRunningConfig,
  showSpanningTree,
  showStandby,
  showVersion,
  showVlanBrief,
} from "./commands/show";
import { parseVlanList } from "./vlanList";
import {
  ERR_INCOMPLETE_COMMAND,
  ERR_INVALID_INPUT,
  type AclRule,
  type CdpNeighbor,
  type CommandResult,
  type ConfigSnapshot,
  type DeviceState,
  type InterfaceOperStatus,
  type InterfaceState,
  type MacTableEntry,
  type OutputLine,
  type Route,
} from "./types";

export interface DeviceInit {
  hostname: string;
  interfaces: InterfaceState[];
  vlans?: ConfigSnapshot["vlans"];
  macTable?: MacTableEntry[];
  cdpNeighbors?: CdpNeighbor[];
  routes?: Route[];
  dhcpPools?: ConfigSnapshot["dhcpPools"];
  dhcpExcluded?: ConfigSnapshot["dhcpExcluded"];
  acls?: ConfigSnapshot["acls"];
  spanningTreePriority?: ConfigSnapshot["spanningTreePriority"];
  users?: ConfigSnapshot["users"];
  /** Initial live port-security/physical state, keyed by canonical interface name. */
  operStatus?: Record<string, Partial<InterfaceOperStatus>>;
}

const DEFAULT_OPER_STATUS: InterfaceOperStatus = {
  errDisabled: false,
  physicalFault: "none",
  portSecurityCauseCleared: true,
};

function cloneConfig(config: ConfigSnapshot): ConfigSnapshot {
  return {
    hostname: config.hostname,
    vlans: config.vlans.map((v) => ({ ...v })),
    interfaces: Object.fromEntries(
      Object.entries(config.interfaces).map(([name, iface]) => [
        name,
        {
          ...iface,
          trunkAllowedVlans: [...iface.trunkAllowedVlans],
          ipAddress: iface.ipAddress ? { ...iface.ipAddress } : undefined,
          standby: iface.standby ? { ...iface.standby } : undefined,
          portSecurity: iface.portSecurity ? { ...iface.portSecurity } : undefined,
        },
      ]),
    ),
    routes: config.routes.map((r) => ({ ...r })),
    dhcpPools: Object.fromEntries(
      Object.entries(config.dhcpPools).map(([name, pool]) => [
        name,
        { ...pool, network: pool.network ? { ...pool.network } : undefined },
      ]),
    ),
    dhcpExcluded: config.dhcpExcluded.map((r) => ({ ...r })),
    acls: Object.fromEntries(
      Object.entries(config.acls).map(([name, rules]) => [name, rules.map((r) => ({ ...r }))]),
    ),
    spanningTreePriority: { ...config.spanningTreePriority },
    enableSecret: config.enableSecret,
    passwordEncryption: config.passwordEncryption,
    bannerMotd: config.bannerMotd,
    defaultGateway: config.defaultGateway,
    domainName: config.domainName,
    cryptoKeyGenerated: config.cryptoKeyGenerated,
    users: { ...config.users },
    vtyTransportInput: config.vtyTransportInput,
    vtyLoginLocal: config.vtyLoginLocal,
  };
}

export function createDevice(init: DeviceInit): DeviceState {
  const interfaces = Object.fromEntries(init.interfaces.map((iface) => [iface.name, iface]));
  const config: ConfigSnapshot = {
    hostname: init.hostname,
    vlans: init.vlans ?? [],
    interfaces,
    routes: init.routes ?? [],
    dhcpPools: init.dhcpPools ?? {},
    dhcpExcluded: init.dhcpExcluded ?? [],
    acls: init.acls ?? {},
    spanningTreePriority: init.spanningTreePriority ?? {},
    passwordEncryption: false,
    cryptoKeyGenerated: false,
    users: init.users ?? {},
    vtyLoginLocal: false,
  };
  const operStatus = Object.fromEntries(
    init.interfaces.map((iface) => [
      iface.name,
      { ...DEFAULT_OPER_STATUS, ...init.operStatus?.[iface.name] },
    ]),
  );
  return {
    hostname: init.hostname,
    mode: "user-exec",
    activeInterfaces: [],
    activeDhcpPool: null,
    activeAcl: null,
    running: cloneConfig(config),
    startup: cloneConfig(config),
    macTable: init.macTable ?? [],
    cdpNeighbors: init.cdpNeighbors ?? [],
    operStatus,
    history: [],
  };
}

/** Applies a non-CLI, physical-world fix (reconnecting a cable, removing a rogue device, etc.). */
export function applyPhysicalAction(
  device: DeviceState,
  interfaceName: string,
  effect: "clear-physical-fault" | "clear-port-security-cause",
): DeviceState {
  const current = device.operStatus[interfaceName];
  if (!current) return device;
  const updated: InterfaceOperStatus =
    effect === "clear-physical-fault"
      ? { ...current, physicalFault: "none" }
      : { ...current, portSecurityCauseCleared: true };
  return { ...device, operStatus: { ...device.operStatus, [interfaceName]: updated } };
}

function out(text: string): OutputLine {
  return { kind: "output", text };
}
function err(text: string): OutputLine {
  return { kind: "error", text };
}
/** Invalid-input error where the very first token of the line is the unrecognized one. */
function errInvalidAtStart(): OutputLine {
  return { kind: "error", text: ERR_INVALID_INPUT, caretOffset: 0 };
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

/** `no shutdown` on an err-disabled port stays err-disabled until the real-world cause is cleared. */
function applyShutdown(device: DeviceState, negate: boolean): DeviceState {
  const interfaces = { ...device.running.interfaces };
  const operStatus = { ...device.operStatus };
  for (const name of device.activeInterfaces) {
    const iface = interfaces[name];
    if (!iface) continue;
    interfaces[name] = { ...iface, shutdown: !negate };
    if (negate) {
      const status = operStatus[name];
      if (status?.errDisabled && status.portSecurityCauseCleared) {
        operStatus[name] = { ...status, errDisabled: false };
      }
    }
  }
  return { ...device, running: { ...device.running, interfaces }, operStatus };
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
      return "Configure commands:\n  interface  Select an interface to configure\n  ip route   Add a static route\n  ip dhcp    DHCP server configuration\n  ip access-list  Named access list configuration\n  exit       Exit from configure mode\n  end        End configuration session";
    case "interface-config":
      return "Interface configuration commands:\n  switchport  Set switching mode characteristics\n  ip address  Set the interface IP address\n  shutdown    Shutdown the selected interface\n  exit        Exit from interface configuration mode";
    case "dhcp-pool-config":
      return "DHCP pool configuration commands:\n  network         Network number and mask for this pool\n  default-router  Default router for this pool\n  dns-server      DNS server for this pool\n  exit            Exit from DHCP pool configuration mode";
    case "acl-config":
      return "Access-list configuration commands:\n  <seq> permit|deny ...  Add or replace a rule at that sequence number\n  no <seq>               Remove a rule\n  exit                   Exit from access-list configuration mode";
    case "line-config":
      return "Line configuration commands:\n  transport input  Specify which protocols may connect\n  login local      Use the local username/secret database\n  exit             Exit from line configuration mode";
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
    case "dhcp-pool-config":
      return dispatchDhcpPoolConfig(device, tokens);
    case "acl-config":
      return dispatchAclConfig(device, tokens);
    case "line-config":
      return dispatchLineConfig(device, tokens);
  }
}

function dispatchUserExec(device: DeviceState, tokens: string[]): CommandResult {
  const [cmd] = tokens;
  if (cmd && abbrevMatches(cmd, "enable")) {
    return { device: { ...device, mode: "priv-exec" }, output: [] };
  }
  return { device, output: [errInvalidAtStart()] };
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

  return { device, output: [errInvalidAtStart()] };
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
      if (c && abbrevMatches(c, "switchport")) {
        return showInterfaceSwitchport(device, canonical).map(out);
      }
      // "show interfaces <name>" with no keyword shows line/protocol status, not switchport info.
      return showInterfaceDetail(device, canonical).map(out);
    }
    // Bare "show interfaces" dumps every interface's detail, one after another.
    const lines = Object.keys(device.running.interfaces).flatMap((name) =>
      showInterfaceDetail(device, name),
    );
    return lines.map(out);
  }
  if (abbrevMatches(a, "running-config")) {
    return showRunningConfig(device).map(out);
  }
  if (abbrevMatches(a, "access-lists") || abbrevMatches(a, "access-list")) {
    return showAccessLists(device).map(out);
  }
  if (abbrevMatches(a, "ip") && b) {
    if (abbrevMatches(b, "interface") && c && abbrevMatches(c, "brief")) {
      return showIpInterfaceBrief(device).map(out);
    }
    if (abbrevMatches(b, "route")) {
      return showIpRoute(device).map(out);
    }
    if (abbrevMatches(b, "dhcp") && c && abbrevMatches(c, "pool")) {
      return showIpDhcpPool(device).map(out);
    }
  }
  if (abbrevMatches(a, "standby")) {
    return showStandby(device).map(out);
  }
  if (abbrevMatches(a, "spanning-tree")) {
    return showSpanningTree(device).map(out);
  }
  if (abbrevMatches(a, "version")) {
    return showVersion(device).map(out);
  }
  if (abbrevMatches(a, "cdp") && b && abbrevMatches(b, "neighbors")) {
    return showCdpNeighbors(device).map(out);
  }
  return [err(ERR_INVALID_INPUT)];
}

/** "interface <name>" / "interface range ..." — valid from global config AND from inside
 * another interface's config mode (real IOS lets you hop interfaces without exiting first). */
function enterInterfaceCommand(device: DeviceState, rest: string[]): CommandResult {
  if (rest[0] && abbrevMatches(rest[0], "range")) {
    const spec = rest.slice(1).join(" ");
    const names = parseInterfaceRangeSpec(spec).filter((name) => name in device.running.interfaces);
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

function dispatchGlobalConfig(device: DeviceState, tokens: string[]): CommandResult {
  const negate = tokens[0] === "no";
  const effective = negate ? tokens.slice(1) : tokens;
  const [cmd, ...rest] = effective;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (!negate && abbrevMatches(cmd, "interface")) {
    return enterInterfaceCommand(device, rest);
  }

  if (!negate && abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "priv-exec" }, output: [] };
  }
  if (!negate && abbrevMatches(cmd, "end")) {
    return { device: { ...device, mode: "priv-exec", activeInterfaces: [] }, output: [] };
  }
  if (!negate && abbrevMatches(cmd, "hostname") && rest[0]) {
    const running = { ...device.running, hostname: rest[0] };
    return { device: { ...device, hostname: rest[0], running }, output: [] };
  }

  if (abbrevMatches(cmd, "enable")) {
    const [enableSub, secret] = rest;
    if (!negate && enableSub && abbrevMatches(enableSub, "secret") && secret) {
      return {
        device: withRunning(device, { ...device.running, enableSecret: secret }),
        output: [],
      };
    }
    if (negate && enableSub && abbrevMatches(enableSub, "secret")) {
      return {
        device: withRunning(device, { ...device.running, enableSecret: undefined }),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "service")) {
    const [serviceSub] = rest;
    if (serviceSub && abbrevMatches(serviceSub, "password-encryption")) {
      return {
        device: withRunning(device, { ...device.running, passwordEncryption: !negate }),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (!negate && abbrevMatches(cmd, "banner")) {
    const [bannerSub, ...bannerRest] = rest;
    if (bannerSub && abbrevMatches(bannerSub, "motd")) {
      const joined = bannerRest.join(" ");
      const delimiter = joined[0];
      if (!delimiter) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      const closeIndex = joined.indexOf(delimiter, 1);
      const text = closeIndex === -1 ? joined.slice(1) : joined.slice(1, closeIndex);
      return { device: withRunning(device, { ...device.running, bannerMotd: text }), output: [] };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }
  if (negate && abbrevMatches(cmd, "banner") && rest[0] && abbrevMatches(rest[0], "motd")) {
    return {
      device: withRunning(device, { ...device.running, bannerMotd: undefined }),
      output: [],
    };
  }

  if (!negate && abbrevMatches(cmd, "username")) {
    const [name, secretKw, secret] = rest;
    if (name && secretKw && abbrevMatches(secretKw, "secret") && secret) {
      const users = { ...device.running.users, [name]: secret };
      return { device: withRunning(device, { ...device.running, users }), output: [] };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }
  if (negate && abbrevMatches(cmd, "username") && rest[0]) {
    const users = { ...device.running.users };
    delete users[rest[0]];
    return { device: withRunning(device, { ...device.running, users }), output: [] };
  }

  if (!negate && abbrevMatches(cmd, "crypto")) {
    const [keySub, generateSub, rsaSub] = rest;
    if (
      keySub &&
      abbrevMatches(keySub, "key") &&
      generateSub &&
      abbrevMatches(generateSub, "generate") &&
      rsaSub &&
      abbrevMatches(rsaSub, "rsa")
    ) {
      // Real IOS refuses this until a domain name is set — the FQDN is part of the key's name.
      if (!device.running.domainName) {
        return { device, output: [err("% Please define a domain-name first.")] };
      }
      return {
        device: withRunning(device, { ...device.running, cryptoKeyGenerated: true }),
        output: [
          out(
            `The name for the keys will be: ${device.running.hostname}.${device.running.domainName}`,
          ),
          out("% The key modulus size is 512 bits"),
          out("[OK]"),
        ],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (!negate && abbrevMatches(cmd, "line")) {
    const [lineSub, startTok, endTok] = rest;
    if (lineSub && abbrevMatches(lineSub, "vty") && startTok && endTok) {
      return { device: { ...device, mode: "line-config" }, output: [] };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "ip")) {
    const [sub, ...subRest] = rest;
    if (!sub) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

    if (abbrevMatches(sub, "default-gateway")) {
      if (negate) {
        return {
          device: withRunning(device, { ...device.running, defaultGateway: undefined }),
          output: [],
        };
      }
      const addr = subRest[0];
      if (!addr) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      return {
        device: withRunning(device, { ...device.running, defaultGateway: addr }),
        output: [],
      };
    }

    if (abbrevMatches(sub, "domain-name")) {
      const name = subRest[0];
      if (!name) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      return { device: withRunning(device, { ...device.running, domainName: name }), output: [] };
    }

    if (abbrevMatches(sub, "route")) {
      if (negate) return { device, output: [err(ERR_INVALID_INPUT)] };
      const [network, mask, nextHop] = subRest;
      if (!network || !mask || !nextHop) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      const routes = device.running.routes.filter(
        (r) => !(r.network === network && r.mask === mask),
      );
      routes.push({ network, mask, nextHop });
      return { device: withRunning(device, { ...device.running, routes }), output: [] };
    }

    if (abbrevMatches(sub, "dhcp")) {
      const [dhcpSub, ...dhcpRest] = subRest;
      if (dhcpSub && abbrevMatches(dhcpSub, "excluded-address")) {
        const [start, end] = dhcpRest;
        if (!start || !end) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
        const dhcpExcluded = negate
          ? device.running.dhcpExcluded.filter((r) => !(r.start === start && r.end === end))
          : [...device.running.dhcpExcluded, { start, end }];
        return { device: withRunning(device, { ...device.running, dhcpExcluded }), output: [] };
      }
      if (!negate && dhcpSub && abbrevMatches(dhcpSub, "pool")) {
        const name = dhcpRest[0];
        if (!name) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
        // IOS pool names are case-sensitive — a different case creates a new, empty pool.
        const dhcpPools =
          name in device.running.dhcpPools
            ? device.running.dhcpPools
            : { ...device.running.dhcpPools, [name]: {} };
        return {
          device: {
            ...device,
            mode: "dhcp-pool-config",
            activeDhcpPool: name,
            running: { ...device.running, dhcpPools },
          },
          output: [],
        };
      }
      return { device, output: [err(ERR_INVALID_INPUT)] };
    }

    if (!negate && abbrevMatches(sub, "access-list")) {
      const [listSub, name] = subRest;
      if (!listSub || !abbrevMatches(listSub, "extended") || !name) {
        return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      }
      const acls =
        name in device.running.acls ? device.running.acls : { ...device.running.acls, [name]: [] };
      return {
        device: {
          ...device,
          mode: "acl-config",
          activeAcl: name,
          running: { ...device.running, acls },
        },
        output: [],
      };
    }

    return { device, output: [err(ERR_INVALID_INPUT)] };
  }

  if (abbrevMatches(cmd, "spanning-tree")) {
    const [stSub, vlanTok, prioritySub, priorityTok] = rest;
    if (
      stSub &&
      abbrevMatches(stSub, "vlan") &&
      vlanTok &&
      /^\d+$/.test(vlanTok) &&
      prioritySub &&
      abbrevMatches(prioritySub, "priority") &&
      priorityTok &&
      /^\d+$/.test(priorityTok)
    ) {
      const spanningTreePriority = { ...device.running.spanningTreePriority };
      if (negate) {
        delete spanningTreePriority[Number(vlanTok)];
      } else {
        spanningTreePriority[Number(vlanTok)] = Number(priorityTok);
      }
      return {
        device: withRunning(device, { ...device.running, spanningTreePriority }),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "aaa") || abbrevMatches(cmd, "dot1x")) {
    // "aaa new-model" / "dot1x system-auth-control" — accepted no-ops, not graded directly.
    return { device, output: [] };
  }

  return { device, output: [errInvalidAtStart()] };
}

function dispatchInterfaceConfig(device: DeviceState, tokens: string[]): CommandResult {
  const negate = tokens[0] === "no";
  const effective = negate ? tokens.slice(1) : tokens;
  const [cmd, ...rest] = effective;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (!negate && abbrevMatches(cmd, "interface")) {
    return enterInterfaceCommand(device, rest);
  }

  if (abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "global-config", activeInterfaces: [] }, output: [] };
  }
  if (abbrevMatches(cmd, "end")) {
    return { device: { ...device, mode: "priv-exec", activeInterfaces: [] }, output: [] };
  }

  if (abbrevMatches(cmd, "shutdown")) {
    return { device: applyShutdown(device, negate), output: [] };
  }

  if (!negate && abbrevMatches(cmd, "description") && rest.length > 0) {
    const text = rest.join(" ");
    return {
      device: updateActiveInterfaces(device, (iface) => ({ ...iface, description: text })),
      output: [],
    };
  }
  if (negate && abbrevMatches(cmd, "description")) {
    return {
      device: updateActiveInterfaces(device, (iface) => ({ ...iface, description: undefined })),
      output: [],
    };
  }

  if (abbrevMatches(cmd, "speed")) {
    const val = rest[0];
    if (!val) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const speed =
      (["10", "100", "1000"] as const).find((s) => s === val) ??
      (abbrevMatches(val, "auto") ? "auto" : undefined);
    if (!speed) return { device, output: [err(ERR_INVALID_INPUT)] };
    return {
      device: updateActiveInterfaces(device, (iface) => ({ ...iface, speed })),
      output: [],
    };
  }

  if (abbrevMatches(cmd, "duplex")) {
    const val = rest[0];
    if (!val) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const duplex = (["half", "full", "auto"] as const).find((d) => abbrevMatches(val, d));
    if (!duplex) return { device, output: [err(ERR_INVALID_INPUT)] };
    return {
      device: updateActiveInterfaces(device, (iface) => ({ ...iface, duplex })),
      output: [],
    };
  }

  if (abbrevMatches(cmd, "spanning-tree")) {
    const [stSub, bpduSub] = rest;
    if (stSub && abbrevMatches(stSub, "portfast")) {
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          spanningTreePortfast: !negate,
        })),
        output: [],
      };
    }
    if (stSub && abbrevMatches(stSub, "bpduguard") && bpduSub && abbrevMatches(bpduSub, "enable")) {
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          spanningTreeBpduGuard: !negate,
        })),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "ip")) {
    const [sub, ...subRest] = rest;
    if (sub && abbrevMatches(sub, "address")) {
      if (negate) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({
            ...iface,
            ipAddress: undefined,
          })),
          output: [],
        };
      }
      const [address, mask] = subRest;
      if (!address || !mask) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          ipAddress: { address, mask },
        })),
        output: [],
      };
    }
    if (sub && abbrevMatches(sub, "nat")) {
      const natArg = subRest[0];
      if (natArg && abbrevMatches(natArg, "inside")) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({ ...iface, natInside: !negate })),
          output: [],
        };
      }
      if (natArg && abbrevMatches(natArg, "outside")) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({ ...iface, natOutside: !negate })),
          output: [],
        };
      }
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    }
    if (sub && abbrevMatches(sub, "proxy-arp")) {
      return { device, output: [] };
    }
    return { device, output: [err(ERR_INVALID_INPUT)] };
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
          // Real IOS: "... allowed vlan 10,20" replaces the list; "add"/"remove"/"except"
          // modify the existing list instead of replacing it outright.
          const [modifier, ...modifierRest] = trunkRest.slice(1);
          const op = abbrevMatches(modifier, "add")
            ? "add"
            : abbrevMatches(modifier, "remove")
              ? "remove"
              : abbrevMatches(modifier, "except")
                ? "except"
                : "replace";
          const specTokens = op === "replace" ? trunkRest.slice(1) : modifierRest;
          const spec = specTokens.join(" ");
          const vlans = parseVlanList(spec);
          if (vlans === null) return { device, output: [err(ERR_INVALID_INPUT)] };
          return {
            device: updateActiveInterfaces(device, (iface) => {
              let next: number[];
              if (op === "add") next = [...iface.trunkAllowedVlans, ...vlans];
              else if (op === "remove")
                next = iface.trunkAllowedVlans.filter((v) => !vlans.includes(v));
              else if (op === "except")
                next = Array.from({ length: 4094 }, (_, i) => i + 1).filter(
                  (v) => !vlans.includes(v),
                );
              else next = vlans;
              return {
                ...iface,
                trunkAllowedVlans: Array.from(new Set(next)).sort((a, b) => a - b),
              };
            }),
            output: [],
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
      const [psSub, ...psRest] = subRest;
      if (!psSub) {
        return {
          device: updateActiveInterfaces(device, (iface) => ({
            ...iface,
            portSecurity: { enabled: !negate, ...iface.portSecurity },
          })),
          output: [],
        };
      }
      if (abbrevMatches(psSub, "maximum") && psRest[0] && /^\d+$/.test(psRest[0])) {
        const maximum = Number(psRest[0]);
        return {
          device: updateActiveInterfaces(device, (iface) => ({
            ...iface,
            portSecurity: { enabled: true, ...iface.portSecurity, maximum },
          })),
          output: [],
        };
      }
      if (abbrevMatches(psSub, "violation") && psRest[0]) {
        const violation = (["shutdown", "restrict", "protect"] as const).find((v) =>
          abbrevMatches(psRest[0], v),
        );
        if (!violation) return { device, output: [err(ERR_INVALID_INPUT)] };
        return {
          device: updateActiveInterfaces(device, (iface) => ({
            ...iface,
            portSecurity: { enabled: true, ...iface.portSecurity, violation },
          })),
          output: [],
        };
      }
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    }

    return { device, output: [err(ERR_INVALID_INPUT)] };
  }

  if (abbrevMatches(cmd, "standby")) {
    const [groupTok, standbySub, ...standbyRest] = rest;
    const group = Number(groupTok);
    if (!groupTok || !Number.isInteger(group))
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

    if (standbySub && abbrevMatches(standbySub, "ip") && standbyRest[0]) {
      const vip = standbyRest[0];
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          standby: { group, priority: 100, preempt: false, ...iface.standby, vip },
        })),
        output: [],
      };
    }
    if (
      standbySub &&
      abbrevMatches(standbySub, "priority") &&
      standbyRest[0] &&
      /^\d+$/.test(standbyRest[0])
    ) {
      const priority = Number(standbyRest[0]);
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          standby: { group, vip: "", preempt: false, ...iface.standby, priority },
        })),
        output: [],
      };
    }
    if (standbySub && abbrevMatches(standbySub, "preempt")) {
      return {
        device: updateActiveInterfaces(device, (iface) => ({
          ...iface,
          standby: { group, vip: "", priority: 100, ...iface.standby, preempt: !negate },
        })),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "authentication")) {
    const [authSub, controlArg] = rest;
    if (authSub && abbrevMatches(authSub, "port-control") && controlArg) {
      const match = (["auto", "force-authorized", "force-unauthorized"] as const).find((m) =>
        abbrevMatches(controlArg, m),
      );
      if (!match) return { device, output: [err(ERR_INVALID_INPUT)] };
      return {
        device: updateActiveInterfaces(device, (iface) => ({ ...iface, dot1xPortControl: match })),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "dot1x")) {
    // "dot1x pae authenticator" — accepted no-op, not graded directly.
    return { device, output: [] };
  }

  return { device, output: [errInvalidAtStart()] };
}

function dispatchDhcpPoolConfig(device: DeviceState, tokens: string[]): CommandResult {
  const [cmd, ...rest] = tokens;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "global-config", activeDhcpPool: null }, output: [] };
  }
  if (abbrevMatches(cmd, "end")) {
    return {
      device: { ...device, mode: "priv-exec", activeInterfaces: [], activeDhcpPool: null },
      output: [],
    };
  }

  const poolName = device.activeDhcpPool;
  if (!poolName) return { device, output: [err(ERR_INVALID_INPUT)] };
  const pool = device.running.dhcpPools[poolName] ?? {};

  if (abbrevMatches(cmd, "network")) {
    const [addr, mask] = rest;
    if (!addr || !mask) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const dhcpPools = {
      ...device.running.dhcpPools,
      [poolName]: { ...pool, network: { address: addr, mask } },
    };
    return { device: withRunning(device, { ...device.running, dhcpPools }), output: [] };
  }
  if (abbrevMatches(cmd, "default-router")) {
    const addr = rest[0];
    if (!addr) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const dhcpPools = { ...device.running.dhcpPools, [poolName]: { ...pool, defaultRouter: addr } };
    return { device: withRunning(device, { ...device.running, dhcpPools }), output: [] };
  }
  if (abbrevMatches(cmd, "dns-server")) {
    const addr = rest[0];
    if (!addr) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const dhcpPools = { ...device.running.dhcpPools, [poolName]: { ...pool, dnsServer: addr } };
    return { device: withRunning(device, { ...device.running, dhcpPools }), output: [] };
  }

  return { device, output: [errInvalidAtStart()] };
}

function dispatchAclConfig(device: DeviceState, tokens: string[]): CommandResult {
  const [first, ...rest] = tokens;
  if (!first) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (abbrevMatches(first, "exit")) {
    return { device: { ...device, mode: "global-config", activeAcl: null }, output: [] };
  }
  if (abbrevMatches(first, "end")) {
    return {
      device: { ...device, mode: "priv-exec", activeInterfaces: [], activeAcl: null },
      output: [],
    };
  }

  const aclName = device.activeAcl;
  if (!aclName) return { device, output: [err(ERR_INVALID_INPUT)] };
  const rules = device.running.acls[aclName] ?? [];

  if (first === "no") {
    const seq = Number(rest[0]);
    if (!rest[0] || !Number.isInteger(seq))
      return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
    const acls = { ...device.running.acls, [aclName]: rules.filter((r) => r.seq !== seq) };
    return { device: withRunning(device, { ...device.running, acls }), output: [] };
  }

  const seq = Number(first);
  if (!Number.isInteger(seq)) return { device, output: [errInvalidAtStart()] };
  const [verb, ...matchTokens] = rest;
  if (!verb || (!abbrevMatches(verb, "permit") && !abbrevMatches(verb, "deny"))) {
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }
  const action: AclRule["action"] = abbrevMatches(verb, "permit") ? "permit" : "deny";
  const matchText = matchTokens.join(" ");
  if (matchText.length === 0) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  const next = [...rules.filter((r) => r.seq !== seq), { seq, action, matchText }].sort(
    (a, b) => a.seq - b.seq,
  );
  const acls = { ...device.running.acls, [aclName]: next };
  return { device: withRunning(device, { ...device.running, acls }), output: [] };
}

function dispatchLineConfig(device: DeviceState, tokens: string[]): CommandResult {
  const negate = tokens[0] === "no";
  const effective = negate ? tokens.slice(1) : tokens;
  const [cmd, ...rest] = effective;
  if (!cmd) return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };

  if (!negate && abbrevMatches(cmd, "exit")) {
    return { device: { ...device, mode: "global-config" }, output: [] };
  }
  if (!negate && abbrevMatches(cmd, "end")) {
    return { device: { ...device, mode: "priv-exec", activeInterfaces: [] }, output: [] };
  }

  if (abbrevMatches(cmd, "transport")) {
    const [transportSub, protocol] = rest;
    if (transportSub && abbrevMatches(transportSub, "input") && protocol) {
      const match = (["ssh", "telnet", "all", "none"] as const).find((p) =>
        abbrevMatches(protocol, p),
      );
      if (!match) return { device, output: [err(ERR_INVALID_INPUT)] };
      return {
        device: withRunning(device, { ...device.running, vtyTransportInput: match }),
        output: [],
      };
    }
    return { device, output: [err(ERR_INCOMPLETE_COMMAND)] };
  }

  if (abbrevMatches(cmd, "login")) {
    const [loginSub] = rest;
    if (loginSub && abbrevMatches(loginSub, "local")) {
      return {
        device: withRunning(device, { ...device.running, vtyLoginLocal: !negate }),
        output: [],
      };
    }
    // Plain "login" (password-based, against a single shared line password) — accepted as a
    // no-op since this simulator only models local-database authentication.
    return { device, output: [] };
  }

  if (!negate && abbrevMatches(cmd, "password")) {
    // Legacy per-line password — accepted no-op; "login local" is what this simulator grades.
    return { device, output: [] };
  }

  return { device, output: [errInvalidAtStart()] };
}
