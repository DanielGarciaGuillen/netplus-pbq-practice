import type { TypingDrillSet } from "./types";

export const commandTypingPracticeDrill: TypingDrillSet = {
  id: "command-typing-practice",
  title: "Type the command",
  description:
    "No multiple choice — type the actual command for each task, exactly as you'd run it. " +
    "Case and extra spaces don't matter, but the command and its flags do.",
  questions: [
    {
      id: "ping-host",
      prompt: "Send a basic ICMP ping to 8.8.8.8.",
      acceptedAnswers: ["ping 8.8.8.8"],
      explanation: "The plain form on both Windows and Linux.",
    },
    {
      id: "ping-continuous",
      prompt: "On Windows, ping 8.8.8.8 continuously until stopped.",
      acceptedAnswers: ["ping -t 8.8.8.8"],
      explanation: "-t pings forever on Windows (Linux ping already runs forever by default).",
    },
    {
      id: "ipconfig-all",
      prompt:
        "On Windows, show full IP configuration details (MAC, DHCP server, DNS server included).",
      acceptedAnswers: ["ipconfig /all"],
      explanation: "Plain ipconfig only shows IP/mask/gateway — /all adds the rest.",
    },
    {
      id: "ipconfig-release",
      prompt: "On Windows, release the current DHCP lease.",
      acceptedAnswers: ["ipconfig /release"],
      explanation: "Drops the current lease — pair with /renew to force a brand-new one.",
    },
    {
      id: "ipconfig-renew",
      prompt: "On Windows, request a new DHCP lease.",
      acceptedAnswers: ["ipconfig /renew"],
      explanation:
        "Requests a lease — run /release first to guarantee a fresh one, not a renewal of the old lease.",
    },
    {
      id: "ipconfig-flushdns",
      prompt: "On Windows, clear the local DNS resolver cache.",
      acceptedAnswers: ["ipconfig /flushdns"],
      explanation:
        "Forces the next lookup to go back to the DNS server instead of using a cached answer.",
    },
    {
      id: "ip-addr",
      prompt: "On modern Linux, show interface IP addresses (the replacement for ifconfig).",
      acceptedAnswers: ["ip addr", "ip a"],
      explanation:
        "`ip addr` (or the short form `ip a`) is the current tool; ifconfig is deprecated.",
    },
    {
      id: "ip-route-show",
      prompt: "On Linux, show the local routing table.",
      acceptedAnswers: ["ip route"],
      explanation: "Lists routes the same way `route print` does on Windows.",
    },
    {
      id: "nslookup-domain",
      prompt: "Look up the DNS record for example.com (basic form, works on Windows and Linux).",
      acceptedAnswers: ["nslookup example.com"],
      explanation: "nslookup is the cross-platform DNS query tool.",
    },
    {
      id: "dig-domain",
      prompt: "On Linux/macOS, query DNS for example.com with dig.",
      acceptedAnswers: ["dig example.com"],
      explanation: "dig gives more detailed output than nslookup, but isn't on Windows by default.",
    },
    {
      id: "dig-specific-server",
      prompt:
        "Using dig, query 8.8.8.8 directly for example.com instead of your configured resolver.",
      acceptedAnswers: ["dig @8.8.8.8 example.com"],
      explanation:
        "The @server syntax overrides the system's default DNS server for this one query.",
    },
    {
      id: "tracert-windows",
      prompt: "On Windows, trace the router path to example.com.",
      acceptedAnswers: ["tracert example.com"],
      explanation: "traceroute is the Linux/macOS equivalent of the same command.",
    },
    {
      id: "traceroute-linux",
      prompt: "On Linux/macOS, trace the router path to example.com.",
      acceptedAnswers: ["traceroute example.com"],
      explanation: "tracert is the Windows equivalent of the same command.",
    },
    {
      id: "arp-table",
      prompt: "Show the local ARP cache (IP-to-MAC mappings).",
      acceptedAnswers: ["arp -a"],
      explanation: "Works the same way on Windows, Linux, and macOS.",
    },
    {
      id: "netstat-listening",
      prompt:
        "On Windows, list all active connections and listening ports, numerically (no name lookups).",
      acceptedAnswers: ["netstat -an"],
      explanation:
        "-a shows all connections/listeners, -n keeps addresses and ports numeric instead of resolving them.",
    },
    {
      id: "netstat-owner",
      prompt: "On Windows (as admin), show which program owns each connection.",
      acceptedAnswers: ["netstat -b"],
      explanation: "-b maps each connection to the executable that opened it.",
    },
    {
      id: "ss-listening",
      prompt:
        "On modern Linux, list listening TCP and UDP ports (the ss equivalent of netstat -an).",
      acceptedAnswers: ["ss -tuln"],
      explanation: "-t (TCP), -u (UDP), -l (listening only), -n (numeric).",
    },
    {
      id: "hostname-command",
      prompt: "Print the local machine's hostname.",
      acceptedAnswers: ["hostname"],
      explanation: "Same command, no arguments, on Windows, Linux, and macOS.",
    },
    {
      id: "route-print",
      prompt: "On Windows, display the local routing table.",
      acceptedAnswers: ["route print"],
      explanation: "The Windows equivalent of Linux's `ip route` (or the older `route -n`).",
    },
    {
      id: "telnet-port",
      prompt: "Open a Telnet session to 192.168.1.1 on port 23.",
      acceptedAnswers: ["telnet 192.168.1.1 23", "telnet 192.168.1.1"],
      explanation:
        "Port 23 is Telnet's default, so it can be omitted — but know it's unencrypted, unlike SSH.",
    },
    {
      id: "tcpdump-interface",
      prompt: "On Linux, capture live packets on interface eth0.",
      acceptedAnswers: ["tcpdump -i eth0"],
      explanation: "-i selects the interface to capture on.",
    },
    {
      id: "nmap-ports",
      prompt: "Scan host 192.168.1.10 for just ports 22, 80, and 443 with nmap.",
      acceptedAnswers: ["nmap -p 22,80,443 192.168.1.10"],
      explanation:
        "-p takes an explicit port list instead of scanning the default common-port set.",
    },
    {
      id: "show-vlan-brief",
      prompt: "On a Cisco switch, show every VLAN and the access ports assigned to each.",
      acceptedAnswers: ["show vlan brief"],
      explanation: "Lists VLAN ID, name, and member access ports in one table.",
    },
    {
      id: "show-mac-address-table",
      prompt: "On a Cisco switch, show which MAC address was learned on which port.",
      acceptedAnswers: ["show mac address-table"],
      explanation: "Per-port MAC learning — different from VLAN membership.",
    },
    {
      id: "show-running-config",
      prompt: "On a Cisco device, display the current active (running) configuration.",
      acceptedAnswers: ["show running-config"],
      explanation: "Running-config is live and unsaved until copied to startup-config.",
    },
    {
      id: "show-ip-route",
      prompt: "On a Cisco router, display the IP routing table.",
      acceptedAnswers: ["show ip route"],
      explanation:
        "Lists known routes, their source (connected/static/etc.), and the gateway of last resort.",
    },
    {
      id: "copy-run-start",
      prompt: "On a Cisco device, save the running configuration so it survives a reload.",
      acceptedAnswers: ["copy running-config startup-config", "write memory", "write"],
      explanation: "Any of these copies running-config to startup-config.",
    },
  ],
};
