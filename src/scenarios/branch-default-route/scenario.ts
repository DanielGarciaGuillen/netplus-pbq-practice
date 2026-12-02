import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const branchRouter: DeviceInit = {
  hostname: "R-BRANCH",
  interfaces: [
    {
      name: "GigabitEthernet0/0",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.40.0.1", mask: "255.255.255.0" },
      natInside: true,
    },
    {
      name: "GigabitEthernet0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "203.0.113.2", mask: "255.255.255.252" },
      natOutside: true,
    },
    {
      name: "GigabitEthernet0/2",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "172.16.99.2", mask: "255.255.255.252" },
    },
  ],
  routes: [{ network: "10.10.0.0", mask: "255.255.0.0", nextHop: "172.16.99.1" }],
};

export const branchDefaultRouteScenario: Scenario = {
  id: "branch-default-route",
  title: "Summit Outdoor Supplies — branch can reach HQ but not the internet",
  ticket:
    "Summit Outdoor Supplies' branch router (R-BRANCH) can reach the HQ file server fine, but " +
    "nothing at the branch can reach the internet. NAT is already configured correctly and the " +
    "route to HQ is fine — don't touch either of those. `show ip route` shows \"Gateway of last " +
    "resort is not set\". Add the one route that's missing, and make sure it survives a reload.",
  checklist: [
    "Run `show ip route` and confirm there's no gateway of last resort",
    "Add a default route pointing at the ISP router (203.0.113.1)",
    "Don't touch the existing route to 10.10.0.0/16 or the NAT configuration",
    "Save the configuration so the fix survives a reload",
  ],
  hints: [
    "`show ip route` on R-BRANCH shows the HQ route is fine but no default route exists.",
    "The ISP link is Gi0/1, with the ISP router at 203.0.113.1.",
    'Use the next-hop address, not just an exit interface: "ip route 0.0.0.0 0.0.0.0 203.0.113.1".',
    'Don\'t forget "copy running-config startup-config".',
  ],
  devices: { "R-BRANCH": branchRouter },
  topology: {
    nodes: [
      { id: "R-BRANCH", label: "R-BRANCH", kind: "router", x: 220, y: 140 },
      { id: "PC-Branch", label: "PC-Branch", kind: "pc", x: 40, y: 140 },
      { id: "R-HQ", label: "R-HQ", kind: "router", x: 220, y: 20 },
      { id: "HQ-SRV", label: "HQ-SRV", kind: "server", x: 40, y: 20 },
      { id: "R-ISP", label: "R-ISP", kind: "router", x: 400, y: 140 },
      { id: "Internet-SRV", label: "Internet-SRV", kind: "server", x: 560, y: 140 },
    ],
    links: [
      { from: "PC-Branch", to: "R-BRANCH", label: "Gi0/0" },
      { from: "R-BRANCH", to: "R-HQ", label: "Gi0/2" },
      { from: "R-HQ", to: "HQ-SRV" },
      { from: "R-BRANCH", to: "R-ISP", label: "Gi0/1" },
      { from: "R-ISP", to: "Internet-SRV" },
    ],
  },
};
