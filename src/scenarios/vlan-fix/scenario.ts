import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const switchDevice: DeviceInit = {
  hostname: "SW-W1",
  vlans: [
    { id: 10, name: "OFFICE" },
    { id: 40, name: "WAREHOUSE" },
  ],
  interfaces: [
    {
      name: "GigabitEthernet1/0/1",
      mode: "access",
      accessVlan: 10,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/9",
      mode: "access",
      accessVlan: 40,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/10",
      mode: "access",
      accessVlan: 40,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/11",
      mode: "access",
      accessVlan: 40,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/14",
      mode: "access",
      accessVlan: 1, // fault: printer is stuck on VLAN 1 instead of 40
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
  macTable: [
    { vlan: 10, mac: "0011.2233.4401", port: "GigabitEthernet1/0/1" },
    { vlan: 40, mac: "0011.2233.4409", port: "GigabitEthernet1/0/9" },
    { vlan: 1, mac: "0011.2233.4414", port: "GigabitEthernet1/0/14" },
  ],
};

export const vlanFixScenario: Scenario = {
  id: "vlan-fix",
  title: "Lake View Logistics — warehouse printer can't be reached",
  ticket:
    "Lake View Logistics reports that nobody in the warehouse can print. The three warehouse " +
    "PCs (10.40.40.11-13) are on the WAREHOUSE VLAN, but pings to the shared printer at " +
    "10.40.40.25 time out. Find why the printer's switch port isn't on the same VLAN as the " +
    "rest of the warehouse, fix it, and make sure the fix survives a reload.",
  checklist: [
    "Identify which VLAN the printer's port (Gi1/0/14) is currently on",
    "Move Gi1/0/14 to the WAREHOUSE VLAN (40)",
    "Save the running configuration to startup so the fix survives a reload",
  ],
  hints: [
    "Run `show vlan brief` or `show mac address-table` on SW-W1 to see which VLAN each port belongs to.",
    "Gi1/0/14 is still on VLAN 1 (the default) instead of VLAN 40 (WAREHOUSE).",
    "In interface config mode on Gi1/0/14: `switchport access vlan 40`.",
    "A config change only lives in running-config until you `copy running-config startup-config` (or `write memory`) — otherwise it's lost on reload.",
  ],
  devices: { "SW-W1": switchDevice },
  topology: {
    nodes: [
      { id: "SW-W1", label: "SW-W1", kind: "switch", x: 200, y: 120 },
      { id: "PC-Office", label: "PC-Office\nVLAN 10", kind: "pc", x: 60, y: 40 },
      { id: "PC-Ship1", label: "PC-Ship1\nVLAN 40", kind: "pc", x: 340, y: 40 },
      { id: "PC-Ship2", label: "PC-Ship2\nVLAN 40", kind: "pc", x: 340, y: 90 },
      { id: "PC-Ship3", label: "PC-Ship3\nVLAN 40", kind: "pc", x: 340, y: 140 },
      { id: "Printer-WH", label: "Printer-WH\nVLAN 1 (fault)", kind: "pc", x: 60, y: 200 },
    ],
    links: [
      { from: "SW-W1", to: "PC-Office", label: "Gi1/0/1" },
      { from: "SW-W1", to: "PC-Ship1", label: "Gi1/0/9" },
      { from: "SW-W1", to: "PC-Ship2", label: "Gi1/0/10" },
      { from: "SW-W1", to: "PC-Ship3", label: "Gi1/0/11" },
      { from: "SW-W1", to: "Printer-WH", label: "Gi1/0/14" },
    ],
  },
};
