import type { ConfigSnapshot, DeviceState } from "../types";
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
    "Vlan    Mac Address       Type        Ports",
    "----    -----------       --------    -----",
  ];
  for (const entry of device.macTable) {
    lines.push(`${String(entry.vlan).padEnd(8)}${entry.mac.padEnd(18)}DYNAMIC     ${entry.port}`);
  }
  return lines;
}

export function showInterfacesStatus(device: DeviceState): string[] {
  const lines = ["Port      Name                 Status       Vlan       Duplex  Speed Type"];
  for (const iface of Object.values(device.running.interfaces)) {
    const status = iface.shutdown ? "disabled" : "connected";
    const vlanCol = iface.mode === "trunk" ? "trunk" : String(iface.accessVlan);
    lines.push(
      `${iface.name.padEnd(10)}${"".padEnd(21)}${status.padEnd(13)}${vlanCol.padEnd(11)}auto    auto  10/100/1000BaseTX`,
    );
  }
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
    lines.push(
      `${iface.name.padEnd(23)}${"unassigned".padEnd(16)}YES unset  ${status.padEnd(22)}${
        iface.shutdown ? "down" : "up"
      }`,
    );
  }
  return lines;
}

function renderInterfaceBlock(iface: ConfigSnapshot["interfaces"][string]): string[] {
  const lines = [`interface ${iface.name}`];
  if (iface.mode === "trunk") {
    lines.push(
      " switchport trunk encapsulation dot1q",
      ` switchport trunk native vlan ${iface.trunkNativeVlan}`,
      ` switchport trunk allowed vlan ${formatVlanList(iface.trunkAllowedVlans)}`,
      " switchport mode trunk",
    );
  } else {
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
  lines.push("!");
  for (const iface of Object.values(config.interfaces)) {
    lines.push(...renderInterfaceBlock(iface), "!");
  }
  lines.push("end");
  return lines;
}
