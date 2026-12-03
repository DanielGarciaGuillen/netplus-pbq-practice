import type { DrillSet } from "./types";

export const commandMuscleMemoryDrill: DrillSet = {
  id: "command-muscle-memory",
  title: "Network commands: muscle memory",
  description:
    "Quick-fire recall for the host, DNS, and switch/router commands N10-009 expects you to " +
    "know cold — not a CLI simulation, just fast command-to-purpose matching.",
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
      id: "ipconfig-all",
      prompt: "Which Windows command shows IP, MAC, DHCP server, and DNS server all at once?",
      options: ["ipconfig", "ipconfig /all", "ipconfig /renew", "arp -a"],
      correctIndex: 1,
      explanation:
        "Plain ipconfig only shows IP/mask/gateway — /all adds MAC, DHCP, and DNS detail.",
    },
    {
      id: "dhcp-release-renew",
      prompt: "What's the correct two-step Windows sequence to force a brand-new DHCP lease?",
      options: [
        "ipconfig /flushdns then /all",
        "ipconfig /release then /renew",
        "ipconfig /renew then /release",
        "arp -d then ipconfig /all",
      ],
      correctIndex: 1,
      explanation:
        "Release the current lease first, then request a new one — renew alone may keep the same lease.",
    },
    {
      id: "modern-ifconfig",
      prompt: "What's the modern Linux replacement for `ifconfig`?",
      options: ["ip addr", "netstat -r", "ss -tuln", "route print"],
      correctIndex: 0,
      explanation:
        "`ip addr` (or `ip a`) is the current tool; ifconfig is deprecated on most distros.",
    },
    {
      id: "hostname-command",
      prompt: "Which command, with no arguments, just prints the local machine's hostname?",
      options: ["hostname", "ipconfig /all", "whoami", "uname -a"],
      correctIndex: 0,
      explanation:
        "`hostname` works the same way on Windows, Linux, and macOS — it just prints the " +
        "machine name, nothing else.",
    },
    {
      id: "tracert-basic",
      prompt: "Which Windows command shows every router hop between you and a destination?",
      options: ["tracert", "ping -t", "netstat -r", "nslookup"],
      correctIndex: 0,
      explanation:
        "tracert (traceroute on Linux/macOS) lists each hop's address and round-trip time along the path.",
    },
    {
      id: "route-print",
      prompt: "Which Windows command shows (and can also add to) the local routing table?",
      options: ["route", "arp", "netstat -b", "ipconfig /all"],
      correctIndex: 0,
      explanation:
        "`route print` displays it and `route add` adds a static route — same command, different switches.",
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
      id: "tcpdump-basic",
      prompt: "Which Linux command-line tool captures live packets on an interface for analysis?",
      options: ["tcpdump", "nmap", "dig", "ss"],
      correctIndex: 0,
      explanation:
        "tcpdump captures traffic in real time and can save it to a .pcap file for Wireshark.",
    },
    {
      id: "mtr-tool",
      prompt: "Which Linux tool gives a live, continuously-updating traceroute+ping combo?",
      options: ["dig", "mtr", "pathping", "nmap -sn"],
      correctIndex: 1,
      explanation: "mtr refreshes per-hop stats in real time, unlike a one-shot traceroute.",
    },
    {
      id: "pathping-tool",
      prompt: "Which Windows tool adds per-hop packet loss statistics on top of a traceroute?",
      options: ["tracert", "pathping", "netstat -r", "route print"],
      correctIndex: 1,
      explanation: "pathping runs longer than tracert but reports loss percentage at each hop.",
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
      id: "nslookup-cross-platform",
      prompt: "Which DNS query command is standard on both Windows and Linux/macOS?",
      options: ["dig", "nslookup", "host", "nmap"],
      correctIndex: 1,
      explanation: "nslookup ships on Windows; dig and host are Linux/macOS-only by default.",
    },
    {
      id: "dig-specific-server",
      prompt: "Which command queries a specific DNS server (e.g. 8.8.8.8) directly?",
      options: [
        "dig @8.8.8.8 domain",
        "nslookup -server domain",
        "host -s domain",
        "dig -t any domain",
      ],
      correctIndex: 0,
      explanation: "The @server syntax in dig overrides the system's configured resolver.",
    },
    {
      id: "ss-listening-ports",
      prompt: "Which Linux command lists listening TCP/UDP ports?",
      options: ["netstat -b", "ss -tuln", "ip route", "arp -a"],
      correctIndex: 1,
      explanation:
        "ss is the modern replacement for netstat; -tuln filters to listening TCP/UDP sockets.",
    },
    {
      id: "netstat-b-windows",
      prompt: "On Windows (as admin), which command shows which program owns each connection?",
      options: ["netstat -an", "netstat -b", "netstat -r", "ipconfig /all"],
      correctIndex: 1,
      explanation:
        "-b maps each connection to the executable that opened it, but needs admin rights.",
    },
    {
      id: "nmap-specific-ports",
      prompt: "Which nmap flag scans only specific ports instead of the common set?",
      options: ["nmap -sV host", "nmap -O host", "nmap -p 22,80,443 host", "nmap -sn host"],
      correctIndex: 2,
      explanation:
        "-p takes an explicit port list; -sV/-O probe versions/OS, -sn is host discovery only.",
    },
    {
      id: "arp-cache",
      prompt: "Which command shows the ARP cache (IP-to-MAC mappings) on a host?",
      options: ["arp -a", "route print", "show mac address-table", "ip route"],
      correctIndex: 0,
      explanation: "arp -a lists what the host currently believes maps each local IP to a MAC.",
    },
    {
      id: "show-mac-address-table",
      prompt: "On a Cisco switch, which command shows which MAC address is on which port?",
      options: ["show vlan brief", "show ip route", "show mac address-table", "show version"],
      correctIndex: 2,
      explanation:
        "show mac address-table is per-port MAC learning; show vlan brief is VLAN membership, not MACs.",
    },
    {
      id: "show-vlan-brief",
      prompt: "Which Cisco command shows VLAN membership for every access port?",
      options: ["show interface", "show vlan brief", "show arp", "show power inline"],
      correctIndex: 1,
      explanation: "show vlan brief lists each VLAN and the access ports assigned to it.",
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
