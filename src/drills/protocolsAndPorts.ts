import type { DrillSet } from "./types";

export const protocolsAndPortsDrill: DrillSet = {
  id: "protocols-and-ports",
  title: "Protocols and ports",
  description:
    "Quick-fire recall for the well-known TCP/UDP port numbers N10-009 expects you to know cold, " +
    "including the TCP-vs-UDP traps the real exam likes to set.",
  questions: [
    {
      id: "ftp-ports",
      prompt: "FTP uses which two TCP ports?",
      options: ["20 and 21", "21 and 22", "20 and 22", "69 and 21"],
      correctIndex: 0,
      explanation:
        "Port 21 is the control channel (commands); port 20 is the data channel (the actual " +
        "file transfer) in active mode.",
    },
    {
      id: "ssh-port",
      prompt: "SSH (and SFTP/SCP, which tunnel over it) uses which port?",
      options: ["20", "22", "23", "21"],
      correctIndex: 1,
      explanation:
        "TCP 22 — encrypted remote access and file transfer, the modern replacement for Telnet.",
    },
    {
      id: "telnet-port",
      prompt: "Telnet — plaintext, should be replaced by SSH — uses which port?",
      options: ["22", "21", "23", "25"],
      correctIndex: 2,
      explanation:
        "TCP 23. No encryption at all, including the login — that's why SSH replaced it.",
    },
    {
      id: "smtp-port",
      prompt: "SMTP (sending email between mail servers) uses which port?",
      options: ["25", "110", "143", "587"],
      correctIndex: 0,
      explanation:
        "TCP 25 is classic server-to-server SMTP. 587 is the modern submission port for " +
        "client-to-server mail (often with STARTTLS) — both are valid to know, but 25 is the " +
        "original.",
    },
    {
      id: "dns-port",
      prompt: "DNS runs over which port(s)?",
      options: ["UDP 53 only", "TCP 53 only", "UDP 53 and TCP 53", "UDP 53 and TCP 43"],
      correctIndex: 2,
      explanation:
        "The classic exam trap: DNS uses UDP 53 for ordinary lookups, but falls back to TCP 53 " +
        "for responses too large for one UDP packet (e.g. zone transfers, large record sets).",
    },
    {
      id: "dhcp-ports",
      prompt: "DHCP uses which two UDP ports?",
      options: ["67 and 68", "66 and 67", "68 and 69", "67 and 69"],
      correctIndex: 0,
      explanation: "UDP 67 is the server; UDP 68 is the client. Both are UDP, never TCP.",
    },
    {
      id: "tftp-port",
      prompt: "TFTP (used for things like switch/router firmware transfers) uses which port?",
      options: ["TCP 69", "UDP 69", "UDP 21", "TCP 20"],
      correctIndex: 1,
      explanation: "UDP 69 — a lightweight, connectionless FTP alternative with no authentication.",
    },
    {
      id: "http-https-ports",
      prompt: "HTTP and HTTPS use which ports, respectively?",
      options: ["80 and 443", "8080 and 8443", "21 and 443", "80 and 22"],
      correctIndex: 0,
      explanation: "TCP 80 for plaintext HTTP, TCP 443 for TLS-encrypted HTTPS.",
    },
    {
      id: "pop3-imap-ports",
      prompt: "POP3 and IMAP (both for retrieving email) use which ports, respectively?",
      options: ["110 and 143", "25 and 110", "143 and 110", "995 and 993"],
      correctIndex: 0,
      explanation:
        "TCP 110 for POP3, TCP 143 for IMAP — their encrypted variants are 995 and 993, " +
        "respectively, which is a good secondary fact to know.",
    },
    {
      id: "ntp-port",
      prompt: "NTP (time synchronization) uses which port?",
      options: ["TCP 123", "UDP 123", "UDP 161", "TCP 161"],
      correctIndex: 1,
      explanation:
        "UDP 123 — low-overhead, connectionless, since time sync doesn't need TCP's reliability.",
    },
    {
      id: "snmp-ports",
      prompt: "SNMP uses which two UDP ports for agent queries and trap notifications?",
      options: ["161 and 162", "161 and 163", "162 and 161", "160 and 161"],
      correctIndex: 0,
      explanation:
        "UDP 161 for manager-to-agent queries, UDP 162 for agent-to-manager traps (alerts).",
    },
    {
      id: "ldap-port",
      prompt: "LDAP (directory services, e.g. Active Directory lookups) uses which port?",
      options: ["389", "636", "3389", "88"],
      correctIndex: 0,
      explanation:
        "TCP 389 for plain LDAP; 636 is LDAPS (LDAP over TLS) — worth knowing both the plaintext " +
        "and encrypted port.",
    },
    {
      id: "smb-port",
      prompt: "SMB (Windows file/printer sharing) uses which port?",
      options: ["139", "445", "3389", "21"],
      correctIndex: 1,
      explanation:
        "TCP 445 is modern SMB direct-over-TCP; 139 was the older NetBIOS-session-based SMB, " +
        "still sometimes seen on legacy networks.",
    },
    {
      id: "rdp-port",
      prompt: "RDP (Windows Remote Desktop) uses which port?",
      options: ["22", "23", "3389", "445"],
      correctIndex: 2,
      explanation: "TCP 3389 — graphical remote access to a Windows desktop.",
    },
    {
      id: "syslog-port",
      prompt: "Syslog (centralized log forwarding) uses which port?",
      options: ["TCP 514", "UDP 514", "UDP 161", "TCP 25"],
      correctIndex: 1,
      explanation:
        "UDP 514 traditionally — some modern implementations also support TCP for reliability.",
    },
  ],
};
