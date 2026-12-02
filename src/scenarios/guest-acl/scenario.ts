import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const coreRouter: DeviceInit = {
  hostname: "R-CORE",
  interfaces: [
    {
      name: "GigabitEthernet0/0",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.50.0.1", mask: "255.255.252.0" },
    },
    {
      name: "GigabitEthernet0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.99.0.1", mask: "255.255.255.0" },
    },
    {
      name: "GigabitEthernet0/2",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "198.51.100.1", mask: "255.255.255.0" },
    },
  ],
  acls: {
    "guest-in": [
      { seq: 10, action: "deny", matchText: "ip 10.50.0.0 0.0.3.255 10.0.0.0 0.255.255.255" },
      {
        seq: 20,
        action: "permit",
        matchText: "udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53",
      },
      { seq: 30, action: "deny", matchText: "ip 10.50.2.0 0.0.1.255 any" },
      { seq: 40, action: "permit", matchText: "tcp 10.50.0.0 0.0.3.255 any eq 80" },
      { seq: 50, action: "permit", matchText: "tcp 10.50.0.0 0.0.3.255 any eq 443" },
    ],
  },
};

export const guestAclScenario: Scenario = {
  id: "guest-acl",
  title: "Harborview Hotel — guest Wi-Fi can't resolve DNS, and one laptop can't browse at all",
  ticket:
    "Harborview Hotel's guest network policy is: guests get DNS to 10.99.0.53, web to the " +
    "internet, and nothing else inside the hotel network. Right now DNS fails for every guest " +
    "(the broad deny rule sits above the DNS permit), and one laptop on a different part of " +
    "the guest subnet can't browse at all (a stale rule left over from a renovation). Fix both " +
    "— but the broad deny at the top still has to block guests from reaching internal servers " +
    "like the booking system.",
  checklist: [
    "Inspect the ACL with `show access-lists` on R-CORE",
    "Add a rule permitting DNS to 10.99.0.53 ABOVE the broad deny (use a lower sequence number)",
    "Remove the stale rule blocking part of the guest subnet",
    "Do NOT delete the broad deny rule — internal servers must stay blocked from guests",
    "Save the configuration so the fix survives a reload",
  ],
  hints: [
    "`show access-lists` lists every rule in guest-in by sequence number, in the order they're evaluated.",
    "Sequence 10 (the broad deny) matches before sequence 20 (the DNS permit) ever gets a chance — " +
      "insert a new rule at a lower sequence number, like 5.",
    "Sequence 30 is the stale rule from the renovation — it's what's blocking the one laptop.",
    'Deleting sequence 10 would make DNS "work" too, but it would also let guests reach the ' +
      "booking server — don't do that.",
  ],
  devices: { "R-CORE": coreRouter },
  topology: {
    nodes: [
      { id: "R-CORE", label: "R-CORE", kind: "router", x: 260, y: 160 },
      { id: "Laptop-1F", label: "Laptop-1F", kind: "pc", x: 60, y: 60 },
      { id: "Laptop-4F", label: "Laptop-4F", kind: "pc", x: 60, y: 260 },
      { id: "Hotel-DNS", label: "Hotel-DNS", kind: "server", x: 460, y: 60 },
      {
        id: "Booking-SRV",
        label: "Booking-SRV\n(must stay blocked)",
        kind: "server",
        x: 460,
        y: 160,
      },
      { id: "Web-SRV", label: "Web-SRV", kind: "server", x: 460, y: 260 },
    ],
    links: [
      { from: "Laptop-1F", to: "R-CORE", label: "guest" },
      { from: "Laptop-4F", to: "R-CORE", label: "guest" },
      { from: "R-CORE", to: "Hotel-DNS", label: "hotel" },
      { from: "R-CORE", to: "Booking-SRV", label: "hotel" },
      { from: "R-CORE", to: "Web-SRV", label: "internet" },
    ],
  },
};
