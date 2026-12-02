import type { DrillSet } from "./types";

const FAULT_OPTIONS = [
  "No fault",
  "Wrong subnet mask",
  "Wrong default gateway",
  "No DHCP lease (APIPA)",
  "Wrong DNS server",
];

export const pingLadderDiagnosisDrill: DrillSet = {
  id: "ping-ladder-diagnosis",
  title: "Host IP-config diagnosis: ping ladder",
  description:
    "Brightwater Clinic's standard: network 10.20.30.64/26, gateway .65, DNS .70. Five PCs, " +
    "five configs — work the ping ladder in your head and pick the fault for each.",
  questions: [
    {
      id: "reception1",
      context: "Reception1: DHCP-assigned, no static config.",
      prompt: "What's wrong with Reception1?",
      options: FAULT_OPTIONS,
      correctIndex: 0,
      explanation: "DHCP is working as expected here — nothing to fix.",
    },
    {
      id: "nurse2",
      context:
        "Nurse2: static 10.20.30.74, mask 255.255.255.0, gateway 10.20.30.65, DNS 10.20.30.70.",
      prompt: "What's wrong with Nurse2?",
      options: FAULT_OPTIONS,
      correctIndex: 1,
      explanation:
        "The standard is /26 (255.255.255.192), not /24. A /24 mask makes this host think the " +
        "gateway and everything else is on its own local segment, breaking routing in subtle ways.",
    },
    {
      id: "lab3",
      context: "Lab3: static 10.20.30.75/26, gateway 10.20.30.1, DNS 10.20.30.70.",
      prompt: "What's wrong with Lab3?",
      options: FAULT_OPTIONS,
      correctIndex: 2,
      explanation: "The gateway should be 10.20.30.65 — .1 isn't even in this /26 subnet.",
    },
    {
      id: "billing4",
      context:
        "Billing4: DHCP-assigned, but its switch port is in an isolated VLAN with no DHCP relay.",
      prompt: "What's wrong with Billing4?",
      options: FAULT_OPTIONS,
      correctIndex: 3,
      explanation:
        "Stuck on an isolated VLAN, the DHCP request never reaches the server, so the host falls " +
        "back to APIPA (169.254.x.x) and never gets a usable lease.",
    },
    {
      id: "office5",
      context: "Office5: static 10.20.30.76/26, gateway 10.20.30.65, DNS 10.20.30.7.",
      prompt: "What's wrong with Office5?",
      options: FAULT_OPTIONS,
      correctIndex: 4,
      explanation:
        "DNS should be 10.20.30.70 — .7 is a typo that points at the wrong server entirely.",
    },
  ],
};
