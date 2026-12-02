import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const switchDevice: DeviceInit = {
  hostname: "SW-NAC",
  vlans: [{ id: 20, name: "USERS" }],
  interfaces: [
    {
      name: "GigabitEthernet1/0/1",
      mode: "access",
      accessVlan: 20,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      // fault: bypasses 802.1X entirely — should require authentication like every other user port
      dot1xPortControl: "force-authorized",
    },
    {
      name: "GigabitEthernet1/0/2",
      mode: "access",
      accessVlan: 20,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      // fault: same bypass on a second user port
      dot1xPortControl: "force-authorized",
    },
    {
      name: "GigabitEthernet1/0/3",
      mode: "access",
      accessVlan: 20,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      // intentional: a network printer that can't speak 802.1X — this one is correct as-is
      dot1xPortControl: "force-authorized",
    },
  ],
};

export const dot1xNacScenario: Scenario = {
  id: "dot1x-nac",
  title: "SW-NAC — two user ports are silently bypassing 802.1X",
  ticket:
    "SW-NAC has 802.1X enabled globally for network access control. Two user laptop ports " +
    "(Gi1/0/1 and Gi1/0/2) were set to force-authorized during a rollout and never switched " +
    "back — they let any device on without authenticating at all. Gi1/0/3 is a network " +
    "printer that genuinely can't do 802.1X, so it's intentionally force-authorized and must " +
    "stay that way.",
  checklist: [
    "Check each port's authentication state with `show running-config`",
    "Set Gi1/0/1 to require 802.1X authentication (port-control auto)",
    "Set Gi1/0/2 to require 802.1X authentication (port-control auto)",
    "Leave Gi1/0/3 (the printer) force-authorized — don't touch it",
    "Save the configuration so the fix survives a reload",
  ],
  hints: [
    "force-authorized means the port is always open, no 802.1X exchange required at all — that's the bypass.",
    'auto is the normal enforced mode: "authentication port-control auto".',
    "Gi1/0/3 is correctly force-authorized on purpose — the printer hardware can't do 802.1X, so don't change it.",
  ],
  devices: { "SW-NAC": switchDevice },
  topology: {
    nodes: [
      { id: "SW-NAC", label: "SW-NAC", kind: "switch", x: 220, y: 120 },
      { id: "Laptop-1", label: "Laptop-1\n(bypassing 802.1X)", kind: "pc", x: 40, y: 40 },
      { id: "Laptop-2", label: "Laptop-2\n(bypassing 802.1X)", kind: "pc", x: 40, y: 200 },
      { id: "Printer", label: "Printer\n(no 802.1X support)", kind: "pc", x: 420, y: 120 },
    ],
    links: [
      { from: "SW-NAC", to: "Laptop-1", label: "Gi1/0/1" },
      { from: "SW-NAC", to: "Laptop-2", label: "Gi1/0/2" },
      { from: "SW-NAC", to: "Printer", label: "Gi1/0/3" },
    ],
  },
};
