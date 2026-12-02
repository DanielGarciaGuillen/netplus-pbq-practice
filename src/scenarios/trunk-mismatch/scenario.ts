import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const tapRoom: DeviceInit = {
  hostname: "SW-TAPROOM",
  vlans: [
    { id: 10, name: "STAFF" },
    { id: 20, name: "POS" },
    { id: 30, name: "GUEST" },
    { id: 99, name: "NATIVE" },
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
      name: "GigabitEthernet1/0/2",
      mode: "access",
      accessVlan: 20,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/3",
      mode: "access",
      accessVlan: 30,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      // fault: left as a default access port in VLAN 1 instead of a trunk
      name: "GigabitEthernet1/0/24",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
};

const brewHouse: DeviceInit = {
  hostname: "SW-BREWHOUSE",
  vlans: [
    { id: 10, name: "STAFF" },
    { id: 20, name: "POS" },
    { id: 99, name: "NATIVE" },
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
      name: "GigabitEthernet1/0/2",
      mode: "access",
      accessVlan: 20,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      // mode trunk is already set, but native vlan and allowed list are still defaults
      name: "GigabitEthernet1/0/24",
      mode: "trunk",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
};

export const trunkMismatchScenario: Scenario = {
  id: "trunk-mismatch",
  title: "Fern Hollow Brewing — taproom and brewhouse can't share the network",
  ticket:
    "Fern Hollow Brewing has two switches linked by a single cable: SW-TAPROOM " +
    "(Gi1/0/24) to SW-BREWHOUSE (Gi1/0/24). The link should be an 802.1Q trunk with " +
    "native VLAN 99, carrying only VLANs 10 (staff), 20 (POS) and 99 (native) — " +
    "VLAN 30 (guest) exists only on SW-TAPROOM and must never cross the link. Staff " +
    "and POS traffic currently isn't getting across. Fix both ends.",
  checklist: [
    "Inspect both ends with `show interfaces trunk` and `show interfaces Gi1/0/24 switchport`",
    "Set Gi1/0/24 to trunk mode on both switches",
    "Set the native VLAN to 99 on both switches",
    "Set the allowed VLAN list to exactly 10,20,99 on both switches (not a range)",
    "Save both switches so the fix survives a reload",
  ],
  hints: [
    "On SW-TAPROOM, Gi1/0/24 was never converted to a trunk — it's still a VLAN 1 access port.",
    "On SW-BREWHOUSE, Gi1/0/24 is already in trunk mode, but its native VLAN and allowed list were never set.",
    "`switchport trunk allowed vlan 10-20,99` is NOT the same as `10,20,99` — a dash means a range, so " +
      "10-20,99 opens every VLAN from 10 through 20 plus 99. Use commas only.",
    "Don't forget `copy running-config startup-config` on both switches.",
  ],
  devices: { "SW-TAPROOM": tapRoom, "SW-BREWHOUSE": brewHouse },
  topology: {
    nodes: [
      { id: "SW-TAPROOM", label: "SW-TAPROOM", kind: "switch", x: 80, y: 120 },
      { id: "SW-BREWHOUSE", label: "SW-BREWHOUSE", kind: "switch", x: 360, y: 120 },
      { id: "PC-Staff", label: "PC-Staff\nVLAN 10", kind: "pc", x: 20, y: 30 },
      { id: "PC-Till", label: "PC-Till\nVLAN 20", kind: "pc", x: 80, y: 220 },
      { id: "PC-Guest", label: "PC-Guest\nVLAN 30", kind: "pc", x: 140, y: 30 },
      { id: "File-SRV", label: "File-SRV\nVLAN 10", kind: "server", x: 300, y: 30 },
      { id: "POS-SRV", label: "POS-SRV\nVLAN 20", kind: "server", x: 360, y: 220 },
    ],
    links: [
      { from: "SW-TAPROOM", to: "SW-BREWHOUSE", label: "Gi1/0/24 trunk" },
      { from: "SW-TAPROOM", to: "PC-Staff", label: "Gi1/0/1" },
      { from: "SW-TAPROOM", to: "PC-Till", label: "Gi1/0/2" },
      { from: "SW-TAPROOM", to: "PC-Guest", label: "Gi1/0/3" },
      { from: "SW-BREWHOUSE", to: "File-SRV", label: "Gi1/0/1" },
      { from: "SW-BREWHOUSE", to: "POS-SRV", label: "Gi1/0/2" },
    ],
  },
};
