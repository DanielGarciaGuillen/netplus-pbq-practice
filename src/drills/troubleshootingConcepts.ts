import type { DrillSet } from "./types";

export const troubleshootingConceptsDrill: DrillSet = {
  id: "troubleshooting-concepts",
  title: "Network troubleshooting concepts",
  description:
    "Conceptual recall — what a result means, not which command to type. For the commands " +
    'themselves, exactly as you\'d type them, use "Command line drill" instead.',
  questions: [
    {
      id: "ladder-first-step",
      prompt:
        "On the troubleshooting ladder, after confirming your own IP is configured, what's the next step?",
      options: ["ping 8.8.8.8", "ping the default gateway", "ping google.com", "tracert the host"],
      correctIndex: 1,
      explanation:
        "Work bottom-up: loopback, own IP, default gateway, then the internet by IP, then by name.",
    },
    {
      id: "loopback-purpose",
      prompt: "What does `ping 127.0.0.1` actually test?",
      options: [
        "Whether the default gateway is up",
        "Whether DNS is working",
        "Your own machine's TCP/IP stack (loopback)",
        "Whether the ISP link is up",
      ],
      correctIndex: 2,
      explanation: "127.0.0.1 never leaves the host — it only proves the local stack works.",
    },
    {
      id: "apipa-meaning",
      prompt: "Your PC's IP is 169.254.12.34. What does that tell you?",
      options: [
        "DHCP succeeded with a short lease",
        "DHCP failed — this is APIPA",
        "The PC is on the guest VLAN",
        "Proxy ARP is disabled",
      ],
      correctIndex: 1,
      explanation: "169.254.x.x is Automatic Private IP Addressing: the DHCP request failed.",
    },
    {
      id: "telnet-vs-ssh",
      prompt:
        "Which remote-access protocol sends credentials in plaintext and should be replaced by SSH?",
      options: ["Telnet (TCP 23)", "SSH (TCP 22)", "RDP (TCP 3389)", "SNMP (UDP 161)"],
      correctIndex: 0,
      explanation:
        "Telnet on TCP 23 has no encryption at all — everything, including the login, is sent in the clear.",
    },
    {
      id: "name-vs-ip-fault",
      prompt: "`ping 8.8.8.8` works but `ping google.com` fails. What's broken?",
      options: ["The default gateway", "The NIC driver", "DNS", "The physical cable"],
      correctIndex: 2,
      explanation: "IP connectivity is fine, so the failure is isolated to name resolution — DNS.",
    },
    {
      id: "mx-record",
      prompt: "Which DNS record type points to a domain's mail server?",
      options: ["A", "CNAME", "MX", "PTR"],
      correctIndex: 2,
      explanation: "MX records tell other mail servers where to deliver mail for the domain.",
    },
    {
      id: "fiber-break-tool",
      prompt: "Which tool finds the location of a break in a fiber run?",
      options: ["Cable certifier", "Toner and probe", "OTDR", "Cable tester"],
      correctIndex: 2,
      explanation:
        "An OTDR (optical time-domain reflectometer) measures distance to a fiber fault.",
    },
    {
      id: "toner-probe-tool",
      prompt: "Which tool traces one specific cable through a bundle to identify it?",
      options: ["Toner and probe", "OTDR", "Cable certifier", "iPerf"],
      correctIndex: 0,
      explanation:
        "A toner injects a tone on one end; the probe finds that tone among a bundle of cables.",
    },
  ],
};
