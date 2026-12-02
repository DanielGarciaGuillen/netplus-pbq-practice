import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const primaryRouter: DeviceInit = {
  hostname: "R-HQ-1",
  interfaces: [
    {
      name: "GigabitEthernet0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.10.0.2", mask: "255.255.255.0" },
      // fault: this is meant to be the primary gateway but has the LOWER priority and no preempt
      standby: { group: 1, vip: "10.10.0.1", priority: 100, preempt: false },
    },
  ],
};

const secondaryRouter: DeviceInit = {
  hostname: "R-HQ-2",
  interfaces: [
    {
      name: "GigabitEthernet0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.10.0.3", mask: "255.255.255.0" },
      // fault: this is meant to be the backup but has the HIGHER priority, so it wins active
      standby: { group: 1, vip: "10.10.0.1", priority: 150, preempt: true },
    },
  ],
};

const rootSwitch: DeviceInit = {
  hostname: "SW-ACCESS-1",
  vlans: [{ id: 10, name: "USERS" }],
  interfaces: [
    {
      name: "GigabitEthernet1/0/1",
      mode: "access",
      accessVlan: 10,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
  // fault: left at the IOS default (32768) when it should be the lowest-priority root
};

const nonRootSwitch: DeviceInit = {
  hostname: "SW-ACCESS-2",
  vlans: [{ id: 10, name: "USERS" }],
  interfaces: [
    {
      name: "GigabitEthernet1/0/1",
      mode: "access",
      accessVlan: 10,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
  // fault: this one was set LOWER than SW-ACCESS-1, so it's wrongly winning the root role
  spanningTreePriority: { 10: 4096 },
};

export const hsrpStpScenario: Scenario = {
  id: "hsrp-stp",
  title: "Harborfield HQ — the backup router is active, and the wrong switch is root",
  ticket:
    "Harborfield HQ runs HSRP between R-HQ-1 and R-HQ-2 for default-gateway redundancy, and " +
    "STP between SW-ACCESS-1 and SW-ACCESS-2. R-HQ-1 is supposed to be the primary gateway and " +
    "SW-ACCESS-1 is supposed to be the STP root for VLAN 10 — but a recent change swapped both: " +
    "the backup router is holding the active role, and the wrong switch is root. Fix the " +
    "priorities (not the topology) so the intended primary/root wins.",
  checklist: [
    "Check `show standby` on both routers — R-HQ-1 should have the higher HSRP priority and preempt enabled",
    "Fix R-HQ-1's standby priority/preempt so it reclaims the active role",
    "Check `show spanning-tree` on both switches — SW-ACCESS-1 should have the lowest bridge priority for VLAN 10",
    "Fix SW-ACCESS-1's (or SW-ACCESS-2's) spanning-tree priority so SW-ACCESS-1 wins root",
    "Save all four devices so the fix survives a reload",
  ],
  hints: [
    "HSRP: the higher standby priority wins active. R-HQ-2 currently has priority 150 vs. R-HQ-1's 100 — that's backwards.",
    "Without preempt, R-HQ-1 won't take back the active role automatically even after you raise its priority on this run — set `standby 1 preempt` on R-HQ-1 too.",
    "STP: the LOWEST bridge priority wins root. SW-ACCESS-2 is explicitly set to 4096 (low), while SW-ACCESS-1 is still at the IOS default of 32768 — that's why SW-ACCESS-2 is root.",
    "Lowering SW-ACCESS-1's priority below 4096 (e.g. to 0) is the direct fix.",
  ],
  devices: {
    "R-HQ-1": primaryRouter,
    "R-HQ-2": secondaryRouter,
    "SW-ACCESS-1": rootSwitch,
    "SW-ACCESS-2": nonRootSwitch,
  },
  topology: {
    nodes: [
      { id: "R-HQ-1", label: "R-HQ-1\n(should be active)", kind: "router", x: 60, y: 40 },
      { id: "R-HQ-2", label: "R-HQ-2\n(backup)", kind: "router", x: 60, y: 160 },
      { id: "SW-ACCESS-1", label: "SW-ACCESS-1\n(should be root)", kind: "switch", x: 320, y: 40 },
      { id: "SW-ACCESS-2", label: "SW-ACCESS-2", kind: "switch", x: 320, y: 160 },
    ],
    links: [
      { from: "R-HQ-1", to: "R-HQ-2", label: "HSRP group 1" },
      { from: "SW-ACCESS-1", to: "SW-ACCESS-2", label: "VLAN 10 trunk" },
      { from: "R-HQ-1", to: "SW-ACCESS-1" },
      { from: "R-HQ-2", to: "SW-ACCESS-2" },
    ],
  },
};
