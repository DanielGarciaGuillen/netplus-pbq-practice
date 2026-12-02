import type { ConfigSnapshot, DeviceState, InterfaceState } from "../types";
import { maskToPrefixLength, networkAddress } from "../ip";
import { formatVlanList } from "../vlanList";

function portsInVlan(config: ConfigSnapshot, vlanId: number): string[] {
  return Object.values(config.interfaces)
    .filter((iface) => iface.mode === "access" && iface.accessVlan === vlanId)
    .map((iface) => iface.name);
}

export function showVlanBrief(device: DeviceState): string[] {
  const config = device.running;
  const lines = [
    "VLAN Name                             Status    Ports",
    "---- -------------------------------- --------- -------------------------------",
  ];
  const vlans = [{ id: 1, name: "default" }, ...config.vlans].sort((a, b) => a.id - b.id);
  const seen = new Set<number>();
  for (const vlan of vlans) {
    if (seen.has(vlan.id)) continue;
    seen.add(vlan.id);
    const ports = portsInVlan(config, vlan.id).join(", ");
    lines.push(`${String(vlan.id).padEnd(5)}${vlan.name.padEnd(35)}active    ${ports}`);
  }
  return lines;
}

export function showMacAddressTable(device: DeviceState): string[] {
  const lines = [
    "          Mac Address Table",
    "-------------------------------------------",
    "",
    "Vlan    Mac Address       Type        Ports",
    "----    -----------       --------    -----",
  ];
  for (const entry of device.macTable) {
    lines.push(`${String(entry.vlan).padEnd(8)}${entry.mac.padEnd(18)}DYNAMIC     ${entry.port}`);
  }
  return lines;
}

/** Combines admin state (shutdown) with live oper state (err-disable, physical fault) for display. */
function displayStatus(device: DeviceState, iface: InterfaceState): string {
  const oper = device.operStatus[iface.name];
  if (oper?.errDisabled) return "err-disabled";
  if (iface.shutdown) return "disabled";
  if (oper?.physicalFault === "no-cable") return "notconnect";
  return "connected";
}

export function showInterfacesStatus(device: DeviceState): string[] {
  const lines = ["Port      Name                 Status       Vlan       Duplex  Speed Type"];
  for (const iface of Object.values(device.running.interfaces)) {
    const status = displayStatus(device, iface);
    const vlanCol = iface.mode === "trunk" ? "trunk" : String(iface.accessVlan);
    lines.push(
      `${iface.name.padEnd(10)}${"".padEnd(21)}${status.padEnd(13)}${vlanCol.padEnd(11)}auto    auto  10/100/1000BaseTX`,
    );
  }
  return lines;
}

/** "show interfaces <name>" with no keyword — line/protocol status, not switchport details. */
export function showInterfaceDetail(device: DeviceState, ifaceName: string): string[] {
  const iface = device.running.interfaces[ifaceName];
  if (!iface) return [`% Invalid interface ${ifaceName}`];
  const status = displayStatus(device, iface);
  const lineUp = status === "connected";
  const oper = device.operStatus[iface.name];
  const crcErrors = oper?.physicalFault === "crc-errors" ? 3412 : 0;
  const lines = [
    `${iface.name} is ${iface.shutdown ? "administratively down" : "up"}, line protocol is ${lineUp ? "up" : "down"} (${status})`,
    `  Hardware is Gigabit Ethernet, address is 0000.0000.0000`,
  ];
  if (iface.ipAddress) {
    lines.push(
      `  Internet address is ${iface.ipAddress.address}/${maskToPrefixLength(iface.ipAddress.mask)}`,
    );
  }
  lines.push(
    "  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec,",
    "  Full-duplex, 1000Mb/s, media type is RJ45",
    "  5 minute input rate 0 bits/sec, 0 packets/sec",
    "  5 minute output rate 0 bits/sec, 0 packets/sec",
    `  ${crcErrors} input errors, ${crcErrors} CRC, 0 frame, 0 overrun, 0 ignored`,
  );
  return lines;
}

export function showInterfaceSwitchport(device: DeviceState, ifaceName: string): string[] {
  const iface = device.running.interfaces[ifaceName];
  if (!iface) return [`% Invalid interface ${ifaceName}`];
  const lines = [
    `Name: ${iface.name}`,
    `Switchport: Enabled`,
    `Administrative Mode: ${iface.mode === "trunk" ? "trunk" : "static access"}`,
    `Operational Mode: ${iface.mode === "trunk" ? "trunk" : "static access"}`,
    `Access Mode VLAN: ${iface.accessVlan} (default)`,
  ];
  if (iface.mode === "trunk") {
    lines.push(
      `Trunking Native Mode VLAN: ${iface.trunkNativeVlan}`,
      `Trunking VLANs Enabled: ${formatVlanList(iface.trunkAllowedVlans)}`,
    );
  }
  return lines;
}

export function showInterfacesTrunk(device: DeviceState): string[] {
  const trunks = Object.values(device.running.interfaces).filter((iface) => iface.mode === "trunk");
  if (trunks.length === 0) return ["No trunking interfaces configured."];
  const lines = ["Port        Mode             Encapsulation  Status        Native vlan"];
  for (const iface of trunks) {
    lines.push(
      `${iface.name.padEnd(12)}on               802.1q         trunking      ${iface.trunkNativeVlan}`,
    );
  }
  lines.push("", "Port        Vlans allowed on trunk");
  for (const iface of trunks) {
    lines.push(`${iface.name.padEnd(12)}${formatVlanList(iface.trunkAllowedVlans)}`);
  }
  return lines;
}

export function showIpInterfaceBrief(device: DeviceState): string[] {
  const lines = [
    "Interface              IP-Address      OK? Method Status                Protocol",
  ];
  for (const iface of Object.values(device.running.interfaces)) {
    const status = iface.shutdown ? "administratively down" : "up";
    const address = iface.ipAddress?.address ?? "unassigned";
    lines.push(
      `${iface.name.padEnd(23)}${address.padEnd(16)}YES unset  ${status.padEnd(22)}${
        iface.shutdown ? "down" : "up"
      }`,
    );
  }
  return lines;
}

export function showIpRoute(device: DeviceState): string[] {
  const lines: string[] = [];
  const defaultRoute = device.running.routes.find(
    (r) => r.network === "0.0.0.0" && r.mask === "0.0.0.0",
  );
  lines.push(
    defaultRoute
      ? `Gateway of last resort is ${defaultRoute.nextHop} to network 0.0.0.0`
      : "Gateway of last resort is not set",
    "",
  );
  // Real IOS prints routes as network/prefix-length (CIDR), never network/dotted-mask.
  for (const route of device.running.routes) {
    const isDefault = route.network === "0.0.0.0" && route.mask === "0.0.0.0";
    lines.push(
      `S${isDefault ? "*" : " "}    ${route.network}/${maskToPrefixLength(route.mask)} [1/0] via ${route.nextHop}`,
    );
  }
  for (const iface of Object.values(device.running.interfaces)) {
    if (!iface.ipAddress) continue;
    const prefix = maskToPrefixLength(iface.ipAddress.mask);
    const network = networkAddress(iface.ipAddress.address, iface.ipAddress.mask);
    lines.push(
      `C    ${network}/${prefix} is directly connected, ${iface.name}`,
      `L    ${iface.ipAddress.address}/32 is directly connected, ${iface.name}`,
    );
  }
  return lines;
}

export function showIpDhcpPool(device: DeviceState): string[] {
  const names = Object.keys(device.running.dhcpPools);
  if (names.length === 0) return ["No DHCP pools configured."];
  const lines: string[] = [];
  for (const name of names) {
    const pool = device.running.dhcpPools[name];
    lines.push(
      `Pool ${name} :`,
      ` Network: ${pool.network ? `${pool.network.address} ${pool.network.mask}` : "not set"}`,
      ` Default router: ${pool.defaultRouter ?? "not set"}`,
      ` DNS server: ${pool.dnsServer ?? "not set"}`,
    );
  }
  return lines;
}

export function showStandby(device: DeviceState): string[] {
  const lines: string[] = [];
  for (const iface of Object.values(device.running.interfaces)) {
    if (!iface.standby) continue;
    lines.push(
      `${iface.name} - Group ${iface.standby.group}`,
      `  Virtual IP address is ${iface.standby.vip || "unset"}`,
      `  Preemption ${iface.standby.preempt ? "enabled" : "disabled"}`,
      `  Priority ${iface.standby.priority} (configured ${iface.standby.priority})`,
    );
  }
  return lines.length > 0 ? lines : ["No HSRP groups configured."];
}

const DEFAULT_STP_PRIORITY = 32768;

export function showSpanningTree(device: DeviceState): string[] {
  const vlanIds = Object.keys(device.running.spanningTreePriority);
  if (vlanIds.length === 0) {
    return [
      `No per-VLAN priority configured — every VLAN uses the IOS default of ${DEFAULT_STP_PRIORITY}.`,
    ];
  }
  const lines: string[] = [];
  for (const vlanId of vlanIds) {
    const priority = device.running.spanningTreePriority[Number(vlanId)];
    lines.push(
      `VLAN${vlanId.padStart(4, "0")}`,
      "  Spanning tree enabled protocol ieee",
      `  Bridge ID  Priority    ${priority} (priority ${priority} sys-id-ext ${vlanId})`,
    );
  }
  return lines;
}

export function showAccessLists(device: DeviceState): string[] {
  const names = Object.keys(device.running.acls);
  if (names.length === 0) return ["No access lists configured."];
  const lines: string[] = [];
  for (const name of names) {
    lines.push(`Extended IP access list ${name}`);
    for (const rule of device.running.acls[name]) {
      lines.push(`    ${rule.seq} ${rule.action} ${rule.matchText}`);
    }
  }
  return lines;
}

function renderInterfaceBlock(iface: ConfigSnapshot["interfaces"][string]): string[] {
  const lines = [`interface ${iface.name}`];
  if (iface.ipAddress) {
    lines.push(` ip address ${iface.ipAddress.address} ${iface.ipAddress.mask}`);
  }
  if (iface.natInside) lines.push(" ip nat inside");
  if (iface.natOutside) lines.push(" ip nat outside");
  if (iface.standby) {
    lines.push(` standby ${iface.standby.group} ip ${iface.standby.vip}`);
    lines.push(` standby ${iface.standby.group} priority ${iface.standby.priority}`);
    if (iface.standby.preempt) lines.push(` standby ${iface.standby.group} preempt`);
  }
  if (iface.dot1xPortControl) {
    lines.push(` authentication port-control ${iface.dot1xPortControl}`);
  }
  if (iface.mode === "trunk") {
    lines.push(
      " switchport trunk encapsulation dot1q",
      ` switchport trunk native vlan ${iface.trunkNativeVlan}`,
      ` switchport trunk allowed vlan ${formatVlanList(iface.trunkAllowedVlans)}`,
      " switchport mode trunk",
    );
  } else if (!iface.ipAddress) {
    lines.push(" switchport mode access", ` switchport access vlan ${iface.accessVlan}`);
  }
  if (iface.shutdown) lines.push(" shutdown");
  return lines;
}

export function showRunningConfig(device: DeviceState): string[] {
  const config = device.running;
  const lines = ["Building configuration...", "", `hostname ${config.hostname}`, "!"];
  for (const vlan of config.vlans) {
    lines.push(`vlan ${vlan.id}`, ` name ${vlan.name}`);
  }
  for (const range of config.dhcpExcluded) {
    lines.push(`ip dhcp excluded-address ${range.start} ${range.end}`);
  }
  for (const [name, pool] of Object.entries(config.dhcpPools)) {
    lines.push(`ip dhcp pool ${name}`);
    if (pool.network) lines.push(` network ${pool.network.address} ${pool.network.mask}`);
    if (pool.defaultRouter) lines.push(` default-router ${pool.defaultRouter}`);
    if (pool.dnsServer) lines.push(` dns-server ${pool.dnsServer}`);
  }
  lines.push("!");
  for (const iface of Object.values(config.interfaces)) {
    lines.push(...renderInterfaceBlock(iface), "!");
  }
  for (const route of config.routes) {
    lines.push(`ip route ${route.network} ${route.mask} ${route.nextHop}`);
  }
  for (const [name, rules] of Object.entries(config.acls)) {
    lines.push(`ip access-list extended ${name}`);
    for (const rule of rules) lines.push(` ${rule.seq} ${rule.action} ${rule.matchText}`);
  }
  lines.push("end");
  return lines;
}
