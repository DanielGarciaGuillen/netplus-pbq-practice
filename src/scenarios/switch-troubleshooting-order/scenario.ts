import type { DeviceInit } from "../../engine";
import type { PhysicalAction, Scenario } from "../types";

const PC4 = "GigabitEthernet1/0/4"; // admin-down
const PC6 = "GigabitEthernet1/0/6"; // duplex mismatch
const PC9 = "GigabitEthernet1/0/9"; // CRC errors (bad cable)
const SCANNER14 = "GigabitEthernet1/0/14"; // wrong access VLAN
const UPLINK24 = "GigabitEthernet1/0/24"; // trunk missing the VLAN
const PC20 = "GigabitEthernet1/0/20"; // nothing wrong — leave it alone

const switchDevice: DeviceInit = {
  hostname: "SW-ACCT1",
  vlans: [
    { id: 10, name: "FRONT_OFFICE" },
    { id: 30, name: "ACCOUNTING" },
  ],
  interfaces: [
    {
      name: PC4,
      mode: "access",
      accessVlan: 30,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: true, // fault: someone left it admin-down
    },
    {
      name: PC6,
      mode: "access",
      accessVlan: 30,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      speed: "100",
      duplex: "half", // fault: the far end is full-duplex, this side is hardcoded half
    },
    {
      name: PC9,
      mode: "access",
      accessVlan: 30,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: SCANNER14,
      mode: "access",
      accessVlan: 1, // fault: should be VLAN 30, stuck on default
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: UPLINK24,
      mode: "trunk",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [10], // fault: VLAN 30 isn't allowed across the uplink
      shutdown: false,
    },
    {
      name: PC20,
      mode: "access",
      accessVlan: 30,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false, // already correct — don't touch it
    },
  ],
  operStatus: {
    [PC9]: { physicalFault: "crc-errors" },
  },
  macTable: [{ vlan: 30, mac: "0011.2233.4420", port: PC20 }],
};

const physicalActions: PhysicalAction[] = [
  {
    id: "replace-cable-pc9",
    label: "Replace the cable on Gi1/0/9 (Analyst3)",
    device: "SW-ACCT1",
    interface: PC9,
    effect: "clear-physical-fault",
  },
];

export const switchTroubleshootingOrderScenario: Scenario = {
  id: "switch-troubleshooting-order",
  title: "Ridgeline Accounting — four accounting PCs, four different problems",
  ticket:
    "Ridgeline Accounting's helpdesk has four tickets this morning, all from the ACCOUNTING " +
    "VLAN (30): Analyst1 (Gi1/0/4), Analyst2 (Gi1/0/6), and Analyst3 (Gi1/0/9) can't reach " +
    "anything, and the shared scanner (Gi1/0/14) isn't showing up on anyone's computer. " +
    "Analyst4 (Gi1/0/20) has no complaint — leave that port alone. " +
    "Work the switch troubleshooting ladder from the bottom of the stack up on SW-ACCT1: port " +
    "status, then speed/duplex and physical errors, then VLAN membership, then the trunk. Stop " +
    "at the first step that actually shows a problem for each port — don't apply a fix a port " +
    "doesn't need.",
  checklist: [
    "Gi1/0/4 (Analyst1): find it's administratively down and bring it back up",
    "Gi1/0/6 (Analyst2): find the duplex mismatch (hardcoded half) and set it to match the far end (full)",
    "Gi1/0/9 (Analyst3): find the CRC errors, replace the bad cable (physical action — the CLI alone can't fix a cable)",
    "Gi1/0/14 (scanner): find it's stuck on VLAN 1 instead of VLAN 30 (ACCOUNTING) and move it",
    "Gi1/0/24 (uplink): find VLAN 30 isn't in the trunk's allowed list and add it",
    "Gi1/0/20 (Analyst4): confirm it's already fine and leave it completely untouched",
    "Save the running configuration to startup so none of the fixes are lost on reload",
  ],
  hints: [
    'Step 1-2: "show ip interface brief" — Gi1/0/4 shows "administratively down". Fix: interface Gi1/0/4, then "no shutdown".',
    '"show interfaces status" is a faster one-table version of the same port-status check across every port at once.',
    'Step 3: "show interfaces status" also shows duplex/speed per port — Gi1/0/6 shows "half" where every other ACCOUNTING port runs full. Fix: interface Gi1/0/6, then "duplex full".',
    'Step 4: "show interfaces Gi1/0/9" (no extra keyword) prints input errors/CRC counts — a high CRC count on an otherwise-up port means a bad cable, not a config problem. The CLI can\'t fix a cable; use the physical action instead.',
    'Step 5: "show vlan brief" — Gi1/0/14 is listed under VLAN 1, not 30. Fix: interface Gi1/0/14, then "switchport access vlan 30".',
    'Step 6: "show interfaces trunk" — Gi1/0/24\'s allowed-VLAN list is missing 30, so VLAN 30 traffic never crosses the uplink even though every access port is configured correctly. Fix: interface Gi1/0/24, then "switchport trunk allowed vlan add 30".',
    '"show mac address-table" would show Gi1/0/20\'s PC already learned correctly on VLAN 30 — a clean result at any step means stop and move to the next port, not keep "fixing" things.',
    'Finish with "copy running-config startup-config" (or "write memory") so every fix survives a reload.',
  ],
  devices: { "SW-ACCT1": switchDevice },
  physicalActions,
  topology: {
    nodes: [
      { id: "SW-ACCT1", label: "SW-ACCT1", kind: "switch", x: 220, y: 140 },
      { id: "PC-Analyst1", label: "Analyst1\nGi1/0/4", kind: "pc", x: 40, y: 40 },
      { id: "PC-Analyst2", label: "Analyst2\nGi1/0/6", kind: "pc", x: 40, y: 110 },
      { id: "PC-Analyst3", label: "Analyst3\nGi1/0/9", kind: "pc", x: 40, y: 180 },
      { id: "Scanner", label: "Scanner\nGi1/0/14", kind: "pc", x: 40, y: 250 },
      { id: "PC-Analyst4", label: "Analyst4\nGi1/0/20 (ok)", kind: "pc", x: 400, y: 40 },
      { id: "Core", label: "Core switch\nGi1/0/24", kind: "switch", x: 400, y: 180 },
    ],
    links: [
      { from: "SW-ACCT1", to: "PC-Analyst1", label: "Gi1/0/4" },
      { from: "SW-ACCT1", to: "PC-Analyst2", label: "Gi1/0/6" },
      { from: "SW-ACCT1", to: "PC-Analyst3", label: "Gi1/0/9" },
      { from: "SW-ACCT1", to: "Scanner", label: "Gi1/0/14" },
      { from: "SW-ACCT1", to: "PC-Analyst4", label: "Gi1/0/20" },
      { from: "SW-ACCT1", to: "Core", label: "Gi1/0/24 (trunk)" },
    ],
  },
};
