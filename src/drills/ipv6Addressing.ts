import type { DrillSet } from "./types";

export const ipv6AddressingDrill: DrillSet = {
  id: "ipv6-addressing",
  title: "IPv6 addressing and transition",
  description:
    "Core IPv6 concepts N10-009 expects: address types, autoconfiguration, and how IPv6 " +
    "coexists with an IPv4-only world.",
  questions: [
    {
      id: "link-local-prefix",
      prompt: "Every IPv6-enabled interface automatically gets an address in which range?",
      options: ["2000::/3", "fe80::/10 (link-local)", "ff00::/8 (multicast)", "::1/128 (loopback)"],
      correctIndex: 1,
      explanation:
        "fe80::/10 link-local addresses are generated automatically on every interface and never " +
        "leave the local segment.",
    },
    {
      id: "ula-equivalent",
      prompt: "Which IPv6 range is the rough equivalent of IPv4's private RFC 1918 space?",
      options: [
        "Global unicast (2000::/3)",
        "Multicast (ff00::/8)",
        "Unique local (fc00::/7)",
        "Link-local (fe80::/10)",
      ],
      correctIndex: 2,
      explanation:
        "fc00::/7 unique local addresses (ULA) are routable within an organization but not on " +
        "the public internet — the IPv6 analogue of 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.",
    },
    {
      id: "slaac",
      prompt: "A host with no DHCPv6 server still gets a usable global address. How?",
      options: [
        "SLAAC — it self-configures from router advertisements",
        "It falls back to APIPA",
        "It uses NAT64",
        "It can't — DHCPv6 is required",
      ],
      correctIndex: 0,
      explanation:
        "Stateless Address Autoconfiguration lets a host build its own address from a router's " +
        "advertised prefix, with no DHCPv6 server required.",
    },
    {
      id: "dual-stack",
      prompt: "A network running both IPv4 and IPv6 side by side on the same hosts is using what?",
      options: ["Dual stack", "Tunneling", "NAT64", "6to4"],
      correctIndex: 0,
      explanation:
        "Dual stack simply means both protocol stacks run concurrently on the same hosts/links.",
    },
    {
      id: "nat64",
      prompt: "An IPv6-only host needs to reach an IPv4-only server. What translates between them?",
      options: ["Dual stack", "SLAAC", "NAT64", "ULA"],
      correctIndex: 2,
      explanation:
        "NAT64 translates IPv6 traffic to IPv4 (and back) so IPv6-only clients can reach IPv4-only resources.",
    },
    {
      id: "tunneling",
      prompt:
        "Carrying IPv6 packets encapsulated inside IPv4 across a network that only routes IPv4 is called what?",
      options: ["Tunneling", "Dual stack", "NAT64", "Anycast"],
      correctIndex: 0,
      explanation:
        "Tunneling (e.g. 6to4, Teredo) wraps IPv6 packets inside IPv4 so they can cross an " +
        "IPv4-only path, rather than running both stacks natively end to end.",
    },
    {
      id: "address-compression",
      prompt: "How can 2001:0db8:0000:0000:0000:0000:0000:0001 be correctly compressed?",
      options: ["2001:db8::1", "2001:db8:::1", "2001.db8::1", "2001-db8::1"],
      correctIndex: 0,
      explanation:
        "Leading zeros in each group can be dropped, and one run of all-zero groups can collapse " +
        'to "::" — but only once per address.',
    },
    {
      id: "exhaustion",
      prompt: "IPv6's 128-bit address space mainly exists to solve which IPv4 problem?",
      options: ["DNS cache poisoning", "Address exhaustion", "ARP spoofing", "Routing loops"],
      correctIndex: 1,
      explanation:
        "IPv4's 32-bit space ran out of globally routable addresses — 128 bits gives IPv6 enough " +
        "room that exhaustion isn't a practical concern.",
    },
  ],
};
