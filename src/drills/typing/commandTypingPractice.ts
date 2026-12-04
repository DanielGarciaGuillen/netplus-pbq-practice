import type { TypingDrillSet } from "./types";

export const commandTypingPracticeDrill: TypingDrillSet = {
  id: "command-typing-practice",
  title: "Type the command",
  description:
    "No multiple choice — type the actual command for each task, exactly as you'd run it. " +
    "Case and extra spaces don't matter, but the command and its flags do. Questions follow the " +
    "actual troubleshooting ladder: check your own config, then the gateway, then a remote IP, " +
    "then DNS, then the path, then routing and services — followed by the parallel Cisco " +
    "device-side ladder (verify, diagnose, fix, secure, save). Stuck? There's a reference you " +
    "can peek at before submitting, and a sample of what the command actually prints once you " +
    "get it right.",
  questions: [
    // --- Host-side troubleshooting ladder: own config, then outward one hop at a time ---
    {
      id: "ipconfig-all",
      prompt:
        "On Windows, show full IP configuration details (MAC, DHCP server, DNS server included).",
      acceptedAnswers: ["ipconfig /all"],
      explanation:
        "Plain `ipconfig` only shows IP/mask/gateway per adapter. `/all` adds the adapter's " +
        "physical (MAC) address, whether DHCP is enabled, the DHCP server's address, the DNS " +
        "servers in use, and lease-obtained/expires times — everything you need to diagnose a " +
        "host IP-config PBQ. Always the first step: confirm your own config is even sane before " +
        "blaming anything downstream.",
      sampleOutput: [
        "Ethernet adapter Ethernet:",
        "   Physical Address. . . . . . . . . : 00-1A-2B-3C-4D-5E",
        "   DHCP Enabled. . . . . . . . . . . : Yes",
        "   IPv4 Address. . . . . . . . . . . : 192.168.1.42",
        "   Subnet Mask . . . . . . . . . . . : 255.255.255.0",
        "   Default Gateway . . . . . . . . . : 192.168.1.1",
        "   DHCP Server . . . . . . . . . . . : 192.168.1.1",
        "   DNS Servers . . . . . . . . . . . : 1.1.1.1",
      ],
      outputExplanation:
        "Physical Address is the NIC's MAC. DHCP Enabled: Yes means this address was leased, " +
        "not statically set. IPv4 Address/Subnet Mask is this host's address and network size. " +
        "Default Gateway is the router this host sends off-subnet traffic to. DHCP Server and " +
        "DNS Servers are who issued the lease and who resolves names — if either is wrong or " +
        "missing, that's your diagnosis right there.",
    },
    {
      id: "hostname-command",
      prompt: "Print the local machine's hostname.",
      acceptedAnswers: ["hostname"],
      explanation:
        "Same command, no arguments, on Windows, Linux, and macOS — it just prints the machine " +
        "name, nothing else. Useful for quickly confirming you're on the box you think you're on.",
      sampleOutput: ["DESKTOP-7F3K2QA"],
    },
    {
      id: "ip-addr",
      prompt: "On modern Linux, show interface IP addresses (the replacement for ifconfig).",
      acceptedAnswers: ["ip addr", "ip a"],
      explanation:
        "`ip addr` (short form `ip a`) is the current tool; `ifconfig` is deprecated and missing " +
        "entirely on many modern distros. It's part of the `ip` command family — `ip route`, " +
        "`ip link`, etc. — which replaced the old net-tools suite.",
      sampleOutput: [
        "2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500",
        "    link/ether 00:1a:2b:3c:4d:5e brd ff:ff:ff:ff:ff:ff",
        "    inet 192.168.1.42/24 brd 192.168.1.255 scope global eth0",
      ],
      outputExplanation:
        '"2: eth0" is the interface index and name; UP inside the <...> flags means the link ' +
        "is active (a down interface would show no UP flag at all). link/ether is the MAC " +
        "address. inet is this host's IPv4 address written as address/prefix-length (/24 = " +
        "255.255.255.0), followed by the subnet's broadcast address.",
    },
    {
      id: "arp-table",
      prompt: "Show the local ARP cache (IP-to-MAC mappings).",
      acceptedAnswers: ["arp -a"],
      explanation:
        "Works the same way on Windows, Linux, and macOS. Each entry shows what the host " +
        "currently believes maps a local IP to a MAC address — the next check after your own " +
        "config, since it confirms the local segment (the hop to your default gateway) is " +
        "resolving correctly at Layer 2. Also useful for catching ARP spoofing (two IPs claiming " +
        "the same MAC, or one IP's MAC changing unexpectedly).",
      sampleOutput: [
        "Interface: 192.168.1.42 --- 0xb",
        "  Internet Address      Physical Address      Type",
        "  192.168.1.1           aa-bb-cc-dd-ee-ff      dynamic",
        "  192.168.1.254         11-22-33-44-55-66      dynamic",
      ],
      outputExplanation:
        "Each row maps one local IP to the MAC address this host currently believes owns it. " +
        '"dynamic" means it was learned automatically and will expire; "static" entries (not ' +
        "shown here) were configured by hand and never expire. Two different IPs showing the " +
        "same MAC, or one IP's MAC changing between checks, is the signature of ARP spoofing.",
    },
    {
      id: "ping-host",
      prompt: "Send a basic ICMP ping to 8.8.8.8.",
      acceptedAnswers: ["ping 8.8.8.8"],
      explanation:
        "`ping` sends ICMP Echo Request packets and waits for Echo Reply. On Windows it sends 4 " +
        "by default and stops; on Linux/macOS it runs until you Ctrl+C. This is the next rung of " +
        "the troubleshooting ladder after your own config and the local ARP cache: ping the " +
        "gateway first, then a remote IP like this one, then a remote name — each step isolates " +
        "where connectivity actually breaks.",
      sampleOutput: [
        "Pinging 8.8.8.8 with 32 bytes of data:",
        "Reply from 8.8.8.8: bytes=32 time=14ms TTL=117",
        "Reply from 8.8.8.8: bytes=32 time=13ms TTL=117",
        "Reply from 8.8.8.8: bytes=32 time=15ms TTL=117",
        "Reply from 8.8.8.8: bytes=32 time=14ms TTL=117",
        "",
        "Ping statistics for 8.8.8.8:",
        "    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),",
        "Approximate round trip times in milli-seconds:",
        "    Minimum = 13ms, Maximum = 15ms, Average = 14ms",
      ],
    },
    {
      id: "ping-continuous",
      prompt: "On Windows, ping 8.8.8.8 continuously until stopped.",
      acceptedAnswers: ["ping -t 8.8.8.8"],
      explanation:
        "-t pings forever on Windows (Linux ping already runs forever by default, so Linux " +
        "never needs this flag). Stop it with Ctrl+C. Useful for watching a link while you make " +
        "a change elsewhere, to see exactly when it drops or recovers.",
      sampleOutput: [
        "Pinging 8.8.8.8 with 32 bytes of data:",
        "Reply from 8.8.8.8: bytes=32 time=14ms TTL=117",
        "Reply from 8.8.8.8: bytes=32 time=13ms TTL=117",
        "Reply from 8.8.8.8: bytes=32 time=14ms TTL=117",
        "... (continues until Ctrl+C) ...",
      ],
    },
    {
      id: "nslookup-domain",
      prompt: "Look up the DNS record for example.com (basic form, works on Windows and Linux).",
      acceptedAnswers: ["nslookup example.com"],
      explanation:
        "If `ping 8.8.8.8` works but `ping example.com` doesn't, the fault is isolated to name " +
        "resolution — that's exactly when you reach for this. nslookup is the cross-platform DNS " +
        "query tool — it ships on Windows by default, unlike dig and host, which are " +
        "Linux/macOS-only.",
      sampleOutput: [
        "Server:  resolver1.example.net",
        "Address:  192.168.1.1",
        "",
        "Non-authoritative answer:",
        "Name:    example.com",
        "Address: 93.184.216.34",
      ],
      outputExplanation:
        '"Server"/"Address" at the top is which DNS resolver answered — not the domain\'s own ' +
        'server. "Non-authoritative answer" means that resolver answered from its cache rather ' +
        "than querying the domain's authoritative nameserver directly — normal and expected for " +
        "almost every lookup. The final Address is the actual IP the name resolves to.",
      liveDnsQuery: { domain: "example.com" },
    },
    {
      id: "dig-domain",
      prompt: "On Linux/macOS, query DNS for example.com with dig.",
      acceptedAnswers: ["dig example.com"],
      explanation:
        "dig gives a much more detailed answer than nslookup — the full question/answer " +
        "sections, TTL, and query timing — which is why it's the preferred tool for anything " +
        "beyond a quick lookup, but it isn't on Windows by default.",
      sampleOutput: [
        ";; ANSWER SECTION:",
        "example.com.        86400   IN      A       93.184.216.34",
        "",
        ";; Query time: 23 msec",
        ";; SERVER: 192.168.1.1#53(192.168.1.1)",
      ],
      outputExplanation:
        "ANSWER SECTION shows: name, TTL (seconds this answer may be cached before it must be " +
        "re-queried), record class (IN = Internet), record type (A = IPv4 address), and the " +
        "data itself. Query time and SERVER at the bottom tell you how long the lookup took and " +
        "which resolver actually answered.",
      liveDnsQuery: { domain: "example.com" },
    },
    {
      id: "dig-specific-server",
      prompt:
        "Using dig, query 8.8.8.8 directly for example.com instead of your configured resolver.",
      acceptedAnswers: ["dig @8.8.8.8 example.com"],
      explanation:
        "The @server syntax overrides the system's default DNS server for this one query — " +
        "handy for checking whether a problem is your resolver's cache or the record itself, by " +
        "comparing the answer from your resolver against a known-good public one.",
      sampleOutput: [
        ";; ANSWER SECTION:",
        "example.com.        86400   IN      A       93.184.216.34",
        "",
        ";; SERVER: 8.8.8.8#53(8.8.8.8)",
      ],
      liveDnsQuery: { domain: "example.com", server: "8.8.8.8" },
    },
    {
      id: "tracert-windows",
      prompt: "On Windows, trace the router path to example.com.",
      acceptedAnswers: ["tracert example.com"],
      explanation:
        "If a plain ping fails partway (works to some hops, not others), trace exactly where the " +
        "path breaks. Sends packets with increasing TTL so each router along the path has to " +
        "respond once, revealing every hop. traceroute is the Linux/macOS equivalent — different " +
        "name, same idea.",
      sampleOutput: [
        "Tracing route to example.com [93.184.216.34]",
        "over a maximum of 30 hops:",
        "  1    1 ms    1 ms    1 ms  192.168.1.1",
        "  2   12 ms   11 ms   12 ms  10.10.0.1",
        "  3   14 ms   13 ms   14 ms  93.184.216.34",
        "Trace complete.",
      ],
      outputExplanation:
        "Each numbered line is one router hop, with three round-trip times (one per probe) — " +
        "a hop showing `*` instead of a time means that router didn't respond, which isn't " +
        "necessarily a failure (some routers are configured not to reply), but a hop where " +
        "every later hop also times out usually means the path breaks there.",
    },
    {
      id: "traceroute-linux",
      prompt: "On Linux/macOS, trace the router path to example.com.",
      acceptedAnswers: ["traceroute example.com"],
      explanation:
        "Same idea as Windows's tracert, just UDP-based by default instead of ICMP (some " +
        "firewalls block one but not the other, so it's worth knowing both exist).",
      sampleOutput: [
        " 1  192.168.1.1 (192.168.1.1)  1.1 ms",
        " 2  10.10.0.1 (10.10.0.1)  11.8 ms",
        " 3  93.184.216.34 (93.184.216.34)  13.9 ms",
      ],
    },
    {
      id: "pathping-windows",
      prompt: "On Windows, trace the path to example.com with per-hop packet-loss statistics.",
      acceptedAnswers: ["pathping example.com"],
      explanation:
        "When tracert shows a path but you suspect intermittent loss rather than a hard break, " +
        "pathping combines tracert and a sustained ping — it runs longer, but adds a loss " +
        "percentage at each hop, pinpointing exactly which hop is dropping packets.",
      sampleOutput: [
        "Tracing route to example.com [93.184.216.34]",
        "over a maximum of 30 hops:",
        "  0  host [192.168.1.42]",
        "  1  192.168.1.1",
        "  2  10.10.0.1",
        "  3  93.184.216.34",
        "Computing statistics for 75 seconds...",
        "            Source to Here   This Node/Link",
        "Hop  RTT    Lost/Sent = Pct  Lost/Sent = Pct  Address",
        "  1   1ms     0/ 100 =  0%                     192.168.1.1",
        "  2  12ms     0/ 100 =  0%     0/ 100 =  0%     10.10.0.1",
        "  3  14ms     2/ 100 =  2%     2/ 100 =  2%     93.184.216.34",
      ],
      outputExplanation:
        '"This Node/Link" loss is the key column — it isolates loss introduced AT that specific ' +
        'hop, as opposed to "Source to Here" loss which accumulates and can make a perfectly ' +
        "healthy later hop look bad just because an earlier one is dropping packets.",
    },
    {
      id: "mtr-linux",
      prompt: "On Linux/macOS, run a live, continuously-updating traceroute+ping to example.com.",
      acceptedAnswers: ["mtr example.com"],
      explanation:
        "mtr refreshes per-hop latency and loss stats in real time instead of the one-shot " +
        "snapshot a plain traceroute gives you — useful for watching exactly when and where a " +
        "path starts dropping packets.",
      sampleOutput: [
        "                             My traceroute  [v0.95]",
        "Host                                  Loss%   Snt   Last   Avg  Best  Wrst",
        "1. 192.168.1.1                          0.0%    10    1.1   1.2   1.0   1.5",
        "2. 10.10.0.1                             0.0%    10   11.8  12.0  11.5  12.9",
        "3. 93.184.216.34                         0.0%    10   13.9  14.1  13.5  14.8",
      ],
    },
    {
      id: "ip-route-show",
      prompt: "On Linux, show the local routing table.",
      acceptedAnswers: ["ip route"],
      explanation:
        "Once you know where the path breaks, confirm the host's own routing table actually has " +
        "a route out — a missing or wrong route is a common reason traffic goes nowhere. Lists " +
        "routes the same way `route print` does on Windows — default route, directly connected " +
        "networks, and any static routes you've added.",
      sampleOutput: [
        "default via 192.168.1.1 dev eth0",
        "192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.42",
      ],
      outputExplanation:
        '"default via X" is the route used for anything not matching a more specific entry — ' +
        "a missing default line (and nothing else that covers the destination) is exactly why " +
        "traffic to the internet goes nowhere while local-subnet traffic works fine. The second " +
        "line is the directly-connected local network, learned automatically from this " +
        "interface's own IP/mask.",
    },
    {
      id: "route-print",
      prompt: "On Windows, display the local routing table.",
      acceptedAnswers: ["route print"],
      explanation:
        "The Windows equivalent of Linux's `ip route` (or the older `route -n`). `route add` " +
        "adds a static route the same way `ip route add` does on Linux.",
      sampleOutput: [
        "Network Destination        Netmask          Gateway       Interface",
        "          0.0.0.0          0.0.0.0      192.168.1.1   192.168.1.42",
        "      192.168.1.0    255.255.255.0         On-link   192.168.1.42",
      ],
      outputExplanation:
        'The 0.0.0.0/0.0.0.0 row is the default route — "any destination not otherwise matched" ' +
        '— pointing at the gateway. "On-link" (instead of a gateway IP) means that network is ' +
        "directly reachable on this interface with no router hop needed.",
    },
    {
      id: "netstat-listening",
      prompt:
        "On Windows, list all active connections and listening ports, numerically (no name lookups).",
      acceptedAnswers: ["netstat -an"],
      explanation:
        'Once general connectivity and routing check out, a "can\'t reach this one service" ' +
        "complaint means checking what's actually listening. -a shows all connections and " +
        "listeners; -n keeps addresses and ports numeric instead of resolving them to names, " +
        "which is both faster and avoids DNS noise while you're troubleshooting.",
      sampleOutput: [
        "Proto  Local Address          Foreign Address        State",
        "TCP    0.0.0.0:135            0.0.0.0:0              LISTENING",
        "TCP    192.168.1.42:51000     93.184.216.34:443      ESTABLISHED",
        "UDP    0.0.0.0:68             *:*",
      ],
      outputExplanation:
        "LISTENING means a local process is waiting for inbound connections on that port — if a " +
        "service you expect is missing from this list entirely, it isn't running or isn't bound " +
        "to that port at all. ESTABLISHED is an active, two-way connection — Foreign Address " +
        "shows exactly who it's talking to.",
    },
    {
      id: "netstat-owner",
      prompt: "On Windows (as admin), show which program owns each connection.",
      acceptedAnswers: ["netstat -b"],
      explanation:
        "-b maps each connection to the executable that opened it, but needs admin rights — " +
        "without them you'll just get an access-denied-style note instead of the program name.",
      sampleOutput: [
        "TCP    192.168.1.42:51000     93.184.216.34:443      ESTABLISHED",
        "  [chrome.exe]",
      ],
    },
    {
      id: "ss-listening",
      prompt:
        "On modern Linux, list listening TCP and UDP ports (the ss equivalent of netstat -an).",
      acceptedAnswers: ["ss -tuln"],
      explanation:
        "ss is the modern replacement for netstat on Linux. -t (TCP), -u (UDP), -l (listening " +
        "only), -n (numeric, skip name resolution) — the same combination netstat -an gives you " +
        "on Windows.",
      sampleOutput: [
        "Netid  State   Local Address:Port    Peer Address:Port",
        "tcp    LISTEN  0.0.0.0:22            0.0.0.0:*",
        "udp    UNCONN  0.0.0.0:68            0.0.0.0:*",
      ],
      outputExplanation:
        "LISTEN is TCP's \"waiting for a connection\" state. UNCONN for UDP doesn't mean broken — " +
        'UDP is connectionless, so this is just its normal "bound to this port" state, the UDP ' +
        "equivalent of LISTEN.",
    },
    {
      id: "tcpdump-interface",
      prompt: "On Linux, capture live packets on interface eth0.",
      acceptedAnswers: ["tcpdump -i eth0"],
      explanation:
        "When the port-level check still doesn't explain it, go one level deeper and capture the " +
        "actual packets. -i selects the capture interface. Add a filter like `port 80` to narrow " +
        "it down, or `-w file.pcap` to save the capture and open it later in Wireshark instead of " +
        "reading raw terminal output.",
      sampleOutput: [
        "listening on eth0, link-type EN10MB",
        "14:02:11.118273 IP 192.168.1.42.51000 > 93.184.216.34.443: Flags [S]",
        "14:02:11.131842 IP 93.184.216.34.443 > 192.168.1.42.51000: Flags [S.]",
      ],
    },
    {
      id: "nmap-ports",
      prompt: "Scan host 192.168.1.10 for just ports 22, 80, and 443 with nmap.",
      acceptedAnswers: ["nmap -p 22,80,443 192.168.1.10"],
      explanation:
        "To check from the OTHER side — which ports a remote host actually has open, rather than " +
        "what your own machine is listening on — nmap is the tool. -p takes an explicit port " +
        "list instead of scanning nmap's default common-port set — faster and quieter when you " +
        "already know which services you're checking for. -sV adds version detection, -O guesses " +
        "the OS, -sn does host discovery only (no port scan at all).",
      sampleOutput: [
        "PORT    STATE SERVICE",
        "22/tcp  open  ssh",
        "80/tcp  open  http",
        "443/tcp open  https",
      ],
    },
    {
      id: "telnet-port",
      prompt: "Open a Telnet session to 192.168.1.1 on port 23.",
      acceptedAnswers: ["telnet 192.168.1.1 23", "telnet 192.168.1.1"],
      explanation:
        "A quick manual way to test whether one specific TCP port is actually open and " +
        "answering, independent of what service is supposed to be there. Port 23 is Telnet's " +
        "default, so it can be omitted. Telnet sends everything — including the login — in " +
        "plaintext, which is exactly why SSH (TCP 22, encrypted) replaced it for real " +
        "administrative access; Telnet still shows up on the exam as the classic " +
        "insecure-protocol example.",
      sampleOutput: [
        "Trying 192.168.1.1...",
        "Connected to 192.168.1.1.",
        "Escape character is '^]'.",
        "",
        "Username: ",
      ],
    },
    {
      id: "ipconfig-release-renew",
      prompt:
        "On Windows, force a brand-new DHCP lease: release the current one, then request a " +
        "fresh one — two commands, in order.",
      steps: [
        {
          prompt: "Step 1 — release the current DHCP lease.",
          acceptedAnswers: ["ipconfig /release"],
          explanation:
            "Once a bad DHCP-assigned config is the diagnosed cause, this is the fix. Drops the " +
            "current lease and gives the adapter an empty address (0.0.0.0) until a new one is " +
            "requested.",
          sampleOutput: [
            "Ethernet adapter Ethernet:",
            "   Connection-specific DNS Suffix  . :",
            "   IPv4 Address. . . . . . . . . . . : 0.0.0.0",
            "   Default Gateway . . . . . . . . . :",
          ],
        },
        {
          prompt: "Step 2 — request a new DHCP lease.",
          acceptedAnswers: ["ipconfig /renew"],
          explanation:
            "Requests a lease from the DHCP server — run right after `/release` to guarantee a " +
            "genuinely new lease rather than just a renewal of the one you already had.",
          sampleOutput: [
            "Ethernet adapter Ethernet:",
            "   IPv4 Address. . . . . . . . . . . : 192.168.1.57",
            "   Subnet Mask . . . . . . . . . . . : 255.255.255.0",
            "   Default Gateway . . . . . . . . . : 192.168.1.1",
          ],
        },
      ],
    },
    {
      id: "ipconfig-flushdns",
      prompt: "On Windows, clear the local DNS resolver cache.",
      acceptedAnswers: ["ipconfig /flushdns"],
      explanation:
        "The fix once a stale cached DNS answer is the diagnosed cause (e.g. right after a DNS " +
        "record change). Forces the next lookup to go back to the DNS server instead of using a " +
        "cached answer — otherwise a stale entry keeps resolving to the old value until its TTL " +
        "expires.",
      sampleOutput: [
        "Windows IP Configuration",
        "",
        "Successfully flushed the DNS Resolver Cache.",
      ],
    },

    // --- Cisco device-side ladder: verify baseline, diagnose, fix, secure, then save ---
    {
      id: "show-version",
      prompt: "On a Cisco device, show the IOS version and system uptime.",
      acceptedAnswers: ["show version"],
      explanation:
        "The first thing to check on any device-side investigation — confirms exactly which IOS " +
        "image is running and how long it's been up, before assuming a feature/bug is present on " +
        "this device's software.",
      sampleOutput: [
        "Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.2(7)E3",
        "SW1 uptime is 3 weeks, 2 days, 4 hours, 12 minutes",
      ],
    },
    {
      id: "show-running-config",
      prompt: "On a Cisco device, display the current active (running) configuration.",
      acceptedAnswers: ["show running-config"],
      explanation:
        "The baseline for any device-side fix — see exactly what's configured right now before " +
        "changing anything. Running-config is live and in effect, but unsaved — it's lost on " +
        "reload unless you copy it to startup-config. This is the classic PBQ trap: a fix that " +
        "works live but silently disappears after a reload.",
      sampleOutput: [
        "Building configuration...",
        "",
        "hostname SW1",
        "!",
        "interface GigabitEthernet1/0/1",
        " switchport mode access",
        " switchport access vlan 10",
        "!",
        "end",
      ],
    },
    {
      id: "show-ip-interface-brief",
      prompt:
        "On a Cisco device, show every interface's IP address and up/down status at a glance.",
      acceptedAnswers: ["show ip interface brief"],
      explanation:
        "The fastest way to see which interfaces have an IP and whether they're up/up — much " +
        "quicker to scan than `show running-config` when you just need a status overview.",
      sampleOutput: [
        "Interface              IP-Address      OK? Method Status                Protocol",
        "GigabitEthernet0/0     10.40.0.1       YES unset  up                    up",
        "GigabitEthernet0/1     unassigned      YES unset  administratively down down",
      ],
      outputExplanation:
        "Status and Protocol are two separate layers: Status is the physical/administrative " +
        'state ("administratively down" means someone ran "shutdown" on it); Protocol is ' +
        "Layer 2/3 — up/up is healthy, but up/down (status up, protocol down) usually means a " +
        "cabling or Layer-2 problem even though the port itself isn't disabled.",
    },
    {
      id: "show-interfaces-status",
      prompt: "On a Cisco switch, show every port's VLAN, speed, and duplex in one table.",
      acceptedAnswers: ["show interfaces status"],
      explanation:
        'One line per port: connected/notconnect/disabled, VLAN (or "trunk"), duplex, and ' +
        "speed — the standard first move when triaging a batch of switch ports.",
      sampleOutput: [
        "Port      Name                 Status       Vlan       Duplex  Speed Type",
        "Gi1/0/1                        connected    10         auto    auto  10/100/1000BaseTX",
        "Gi1/0/14                       notconnect   1          auto    auto  10/100/1000BaseTX",
      ],
      outputExplanation:
        "notconnect means no link detected at all (a cabling issue, not a config one) — " +
        'different from "disabled" (administratively shut down) or "err-disabled" (the switch ' +
        "shut it down itself, e.g. a port-security violation). The Vlan column shows the " +
        'access VLAN, or "trunk" for a trunk port.',
    },
    {
      id: "show-vlan-brief",
      prompt: "On a Cisco switch, show every VLAN and the access ports assigned to each.",
      acceptedAnswers: ["show vlan brief"],
      explanation:
        "Lists VLAN ID, name, status, and member access ports in one table — trunk ports aren't " +
        "shown under any single VLAN here, since they carry many VLANs at once.",
      sampleOutput: [
        "VLAN Name                             Status    Ports",
        "---- -------------------------------- --------- -------------------------------",
        "1    default                          active",
        "10   OFFICE                           active    Gi1/0/1",
        "40   WAREHOUSE                        active    Gi1/0/9, Gi1/0/10, Gi1/0/11",
      ],
      outputExplanation:
        "A port listed under the wrong VLAN here (or missing from the VLAN it should be in) is " +
        'the single most common cause of "this device can\'t reach the rest of its own team" ' +
        "PBQ tickets. Trunk ports never show up under any one VLAN — they carry all their " +
        "allowed VLANs at once.",
    },
    {
      id: "show-mac-address-table",
      prompt: "On a Cisco switch, show which MAC address was learned on which port.",
      acceptedAnswers: ["show mac address-table"],
      explanation:
        "Per-port MAC learning — different from VLAN membership (`show vlan brief`). Useful for " +
        "tracking down exactly which switch port a device is physically plugged into.",
      sampleOutput: [
        "Vlan    Mac Address       Type        Ports",
        "----    -----------       --------    -----",
        "10      0011.2233.4401    DYNAMIC     Gi1/0/1",
        "40      0011.2233.4409    DYNAMIC     Gi1/0/9",
      ],
      outputExplanation:
        'This is ground truth for "which physical port is this device actually plugged into" — ' +
        "more reliable than trusting a diagram, since it's learned live from real traffic. The " +
        "VLAN column here is which VLAN that MAC was seen on, not necessarily the port's only " +
        "VLAN if it's a trunk.",
    },
    {
      id: "show-cdp-neighbors",
      prompt: "On a Cisco device, list directly-connected Cisco neighbors (discovered via CDP).",
      acceptedAnswers: ["show cdp neighbors"],
      explanation:
        "CDP (Cisco Discovery Protocol) learns what's plugged into each port — useful for " +
        "confirming physical topology without trusting a possibly-stale network diagram.",
      sampleOutput: [
        "Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge",
        "                  S - Switch, H - Host, I - IGMP, r - Repeater",
        "",
        "Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID",
        "R-CORE            Gig 1/0/24        139        R           C1100     Gig 0/1",
      ],
    },
    {
      id: "show-ip-route",
      prompt: "On a Cisco router, display the IP routing table.",
      acceptedAnswers: ["show ip route"],
      explanation:
        "The Layer-3 check once Layer-2 (VLANs, MAC table, CDP) looks right. Lists known routes, " +
        "their source (C = connected, S = static, etc.), and the gateway of last resort — " +
        '"Gateway of last resort is not set" is the telltale sign of a missing default route.',
      sampleOutput: [
        "Gateway of last resort is 203.0.113.1 to network 0.0.0.0",
        "",
        "S*   0.0.0.0/0 [1/0] via 203.0.113.1",
        "C    10.40.0.0/24 is directly connected, GigabitEthernet0/0",
      ],
      outputExplanation:
        "The leading letter is the route source: S = static (manually configured), C = " +
        "directly connected (this router owns that interface's own subnet), the * marks which " +
        "route is actually the gateway of last resort. [1/0] is administrative distance / " +
        "metric — lower administrative distance wins when two sources claim the same route.",
    },
    {
      id: "switchport-access-vlan",
      prompt: "Assign the current interface to access VLAN 40.",
      acceptedAnswers: ["switchport access vlan 40"],
      explanation:
        "Once diagnosis points at a VLAN misassignment, this is the fix. Sets the one VLAN an " +
        "access port carries — the single most common switch-config command on the exam, " +
        "usually paired with `switchport mode access` first.",
    },
    {
      id: "switchport-trunk-allowed-vlan",
      prompt: "On a trunk port, allow exactly VLANs 10, 20, and 30 (and nothing else).",
      acceptedAnswers: ["switchport trunk allowed vlan 10,20,30"],
      explanation:
        'Commas separate discrete VLANs; a dash means a range instead — "10-20,30" is NOT the ' +
        'same as "10,20,30", it opens every VLAN from 10 through 20 plus 30. This exact mixup ' +
        "is one of the most common PBQ traps.",
    },
    {
      id: "vlan-create-and-name",
      prompt: "Create VLAN 40 and name it WAREHOUSE.",
      steps: [
        {
          prompt: "Step 1 — create the VLAN.",
          acceptedAnswers: ["vlan 40"],
          explanation:
            "Enters VLAN config submode for VLAN 40, creating it if it doesn't already exist.",
        },
        {
          prompt: "Step 2 — name it.",
          acceptedAnswers: ["name WAREHOUSE"],
          explanation:
            'Run inside VLAN config submode (right after "vlan 40") — naming is optional but ' +
            "makes `show vlan brief` far easier to read than a column of bare numbers.",
        },
      ],
    },
    {
      id: "interface-description",
      prompt: 'Label the current interface with the description "Printer-Warehouse".',
      acceptedAnswers: ["description Printer-Warehouse"],
      explanation:
        "Pure documentation — doesn't affect traffic at all, but makes `show running-config` " +
        "and `show interfaces status` self-explanatory to the next person who looks at this port.",
    },
    {
      id: "basic-device-identity",
      prompt: "Set this device's hostname to SW1, then protect privileged mode with a secret.",
      steps: [
        {
          prompt: "Step 1 — set the hostname.",
          acceptedAnswers: ["hostname SW1"],
          explanation: "Run in global config mode — takes effect immediately, no reload needed.",
        },
        {
          prompt: "Step 2 — set an enable secret.",
          acceptedAnswers: ["enable secret MyPassword"],
          explanation:
            "`enable secret` is hashed in the config; the older `enable password` is plaintext " +
            "and shouldn't be used if `enable secret` is available — real IOS lets both coexist " +
            "but secret always wins.",
        },
      ],
    },
    {
      id: "ssh-remote-access-setup",
      prompt:
        "Set this up for secure remote management: a domain name, RSA keys, a local account, " +
        "and vty lines locked to SSH only with local login.",
      steps: [
        {
          prompt: "Step 1 — set the domain name (required before keys can be generated).",
          acceptedAnswers: ["ip domain-name lab.local"],
          explanation:
            "The domain name becomes part of the key's identity (hostname.domain) — skip this " +
            'and "crypto key generate rsa" fails outright with ' +
            '"% Please define a domain-name first."',
        },
        {
          prompt: "Step 2 — generate the RSA keys SSH needs.",
          acceptedAnswers: ["crypto key generate rsa"],
          explanation: "Only works now that a domain name exists — order genuinely matters here.",
        },
        {
          prompt: "Step 3 — create a local account to log in with.",
          acceptedAnswers: ["username admin secret MyPassword"],
          explanation: 'The account "login local" (next step) will actually check against.',
        },
        {
          prompt: "Step 4 — enter line config for all 16 vty lines.",
          acceptedAnswers: ["line vty 0 15"],
          explanation: "0 15 covers every vty line on a typical switch/router — all at once.",
        },
        {
          prompt: "Step 5 — restrict those lines to SSH only.",
          acceptedAnswers: ["transport input ssh"],
          explanation:
            '"transport input all" (or leaving Telnet enabled) both pass a casual glance but ' +
            'fail a real security review — this has to be "ssh" specifically.',
        },
        {
          prompt: "Step 6 — use the local account database to authenticate.",
          acceptedAnswers: ["login local"],
          explanation:
            'Without this, "login" alone expects a single shared line password, not the ' +
            "per-user account you just created.",
        },
      ],
    },
    {
      id: "port-security-lockdown",
      prompt:
        "Lock this access port down to 2 known MAC addresses, shutting it down if a third shows up.",
      steps: [
        {
          prompt: "Step 1 — turn port security on.",
          acceptedAnswers: ["switchport port-security"],
          explanation: "Has to come before the maximum/violation sub-commands below.",
        },
        {
          prompt: "Step 2 — cap it at 2 learned MAC addresses.",
          acceptedAnswers: ["switchport port-security maximum 2"],
          explanation:
            "The default maximum is 1 — raise it only as far as the port genuinely needs.",
        },
        {
          prompt: "Step 3 — shut the port down if that limit is exceeded.",
          acceptedAnswers: ["switchport port-security violation shutdown"],
          explanation:
            "shutdown (the default) err-disables the port entirely; restrict/protect keep it up " +
            "but drop or silently ignore the extra traffic instead — know the difference between " +
            "all three for the exam.",
        },
      ],
    },
    {
      id: "end-user-port-hardening",
      prompt: "Harden this end-user port against someone plugging in a rogue switch.",
      steps: [
        {
          prompt:
            "Step 1 — skip the STP listening/learning delay (this is an end device, not a switch).",
          acceptedAnswers: ["spanning-tree portfast"],
          explanation:
            "Without PortFast, a PC rebooting or waking from sleep can take 30+ seconds to get " +
            "network access while the port cycles through STP's listening/learning states.",
        },
        {
          prompt: "Step 2 — guarantee it stays an end-user port by guarding against BPDUs.",
          acceptedAnswers: ["spanning-tree bpduguard enable"],
          explanation:
            "If this port ever receives a BPDU (a sign a switch — not a PC — got plugged in), " +
            "BPDU Guard err-disables it immediately, protecting the rest of the topology.",
        },
      ],
    },
    {
      id: "copy-run-start",
      prompt: "On a Cisco device, save the running configuration so it survives a reload.",
      acceptedAnswers: ["copy running-config startup-config", "write memory", "write"],
      explanation:
        "Always the last step of any device-side fix. Any of these copies running-config to " +
        "startup-config. Without this step, a change that looks correct in `show running-config` " +
        "is gone the moment the device reloads — one of the most common PBQ grading traps.",
      sampleOutput: ["Destination filename [startup-config]?", "Building configuration...", "[OK]"],
    },
  ],
};
