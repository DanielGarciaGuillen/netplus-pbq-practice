import type { DeviceInit } from "../../engine";
import type { EditableFact, Scenario } from "../types";

const router: DeviceInit = {
  hostname: "R1-VET",
  interfaces: [
    {
      name: "GigabitEthernet0/0",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.70.10.1", mask: "255.255.255.0" },
    },
    {
      name: "GigabitEthernet0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
      ipAddress: { address: "10.70.20.1", mask: "255.255.255.0" },
    },
  ],
  dhcpExcluded: [
    { start: "10.70.10.1", end: "10.70.10.20" },
    { start: "10.70.20.1", end: "10.70.20.253" }, // fault: excludes almost the whole exam subnet
  ],
  dhcpPools: {
    STAFF: {
      network: { address: "10.70.10.0", mask: "255.255.255.0" },
      defaultRouter: "10.70.10.1",
      dnsServer: "10.70.10.5",
    },
    EXAM: {
      network: { address: "10.70.20.0", mask: "255.255.255.0" },
      defaultRouter: "10.70.10.1", // fault: hands out the STAFF gateway, not EXAM's own
      dnsServer: "10.70.10.5",
    },
  },
};

const editableFacts: EditableFact[] = [
  {
    id: "ns1-a-record-pms",
    label: "NS1 DNS server — A record for pms.clinic.example.com",
    initialValue: "10.70.10.14",
  },
];

export const vetDhcpScenario: Scenario = {
  id: "vet-dhcp",
  title: "Clearwater Vet Clinic — exam room PCs can't get online, and PMS lookups go nowhere",
  ticket:
    "Clearwater Vet Clinic's router (R1-VET) is the DHCP server for both the staff and exam-room " +
    "subnets. Exam-room PCs are coming up with APIPA addresses, and when they do get a lease " +
    "they can't reach the internet. Separately, pinging pms.clinic.example.com resolves to the " +
    "wrong server. Three faults, three fixes — DNS isn't fixed by typing a Cisco command.",
  checklist: [
    "Check `show ip dhcp pool` for both STAFF and EXAM",
    "Fix the EXAM pool's exclusion range — it currently excludes almost the entire subnet",
    "Fix the EXAM pool's default-router — it's handing out the STAFF gateway",
    "Watch the pool-name case: `ip dhcp pool exam` (lowercase) creates a NEW empty pool, it does " +
      "not edit EXAM",
    "Fix NS1's A record for pms.clinic.example.com using the DNS record editor (not the CLI)",
    "Save the router configuration so the fix survives a reload",
  ],
  hints: [
    "`show ip dhcp pool` shows the EXAM pool excludes 10.70.20.1-253 — only one address is left to lease.",
    'Fix it with: "no ip dhcp excluded-address 10.70.20.1 10.70.20.253" then ' +
      '"ip dhcp excluded-address 10.70.20.1 10.70.20.20".',
    'Inside "ip dhcp pool EXAM", run "default-router 10.70.20.1" — not 10.70.10.1.',
    "Pool names are case-sensitive. Always re-check with `show ip dhcp pool` after editing one.",
    "NS1 is a server with no Cisco CLI — its DNS A record is fixed in the DNS record editor panel, " +
      "not with a router command.",
  ],
  devices: { "R1-VET": router },
  editableFacts,
  topology: {
    nodes: [
      { id: "R1-VET", label: "R1-VET", kind: "router", x: 260, y: 160 },
      { id: "NS1", label: "NS1 (DNS)", kind: "server", x: 60, y: 60 },
      { id: "PMS-SRV", label: "PMS-SRV", kind: "server", x: 60, y: 160 },
      { id: "PC-Front1", label: "PC-Front1", kind: "pc", x: 60, y: 260 },
      { id: "PC-Exam1", label: "PC-Exam1", kind: "pc", x: 460, y: 100 },
      { id: "PC-Exam2", label: "PC-Exam2", kind: "pc", x: 460, y: 220 },
    ],
    links: [
      { from: "NS1", to: "R1-VET", label: "staff" },
      { from: "PMS-SRV", to: "R1-VET", label: "staff" },
      { from: "PC-Front1", to: "R1-VET", label: "staff" },
      { from: "R1-VET", to: "PC-Exam1", label: "exam" },
      { from: "R1-VET", to: "PC-Exam2", label: "exam" },
    ],
  },
};
