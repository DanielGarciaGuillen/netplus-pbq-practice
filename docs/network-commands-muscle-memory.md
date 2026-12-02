# Network+ Commands: Muscle Memory

Type these on your own machine (and in Packet Tracer for the `show` commands). For each one, know what it tells you and which problem it solves.

## The troubleshooting ladder (drill this first)

Work from the bottom up, and stop at the first thing that fails.

```bash
ping 127.0.0.1            # 1. Is my own TCP/IP stack working? (loopback)
ping <my own IP>          # 2. Is my NIC configured?
ping <default gateway>    # 3. Can I reach my local network/router?
ping 8.8.8.8              # 4. Can I reach the Internet by IP?
ping google.com           # 5. Does DNS work? (IP works but name fails = DNS)
tracert / traceroute <host>  # 6. Where along the path does it stop?
```

| Where it fails | Likely problem |
|---|---|
| Step 1 or 2 | NIC, driver or TCP/IP stack |
| Step 3 | Cable, switch, VLAN, wrong IP/mask, or gateway down |
| Step 4 | Router, ISP or default route |
| Step 5 only | DNS |

## 1. Host IP configuration

| Command | OS | What it gives you |
|---|---|---|
| `ipconfig` | Windows | IP, mask, gateway |
| `ipconfig /all` | Windows | Adds MAC, DHCP server, DNS, lease times |
| `ipconfig /release` then `/renew` | Windows | Drop and request a new DHCP lease |
| `ipconfig /flushdns` | Windows | Clear the DNS cache |
| `ifconfig` | Linux/macOS (older) | Interface IP config |
| `ip addr` / `ip a` | Linux | Modern replacement for ifconfig |
| `ip route` | Linux | Routing table |

APIPA (169.254.x.x) in the output means DHCP failed.

## 2. Reachability and path

| Command | What it does |
|---|---|
| `ping host` | ICMP echo: is it reachable, and how fast? |
| `ping -t host` | Windows: ping continuously (`-n 10` for 10 pings) |
| `ping -c 4 host` | Linux: send 4 pings |
| `tracert host` | Windows: show each router hop to the host |
| `traceroute host` | Linux/macOS: same, using UDP by default |
| `pathping host` | Windows: tracert plus packet loss per hop |
| `mtr host` | Linux: live traceroute and ping combined |

## 3. DNS

| Command | What it does |
|---|---|
| `nslookup domain` | Query DNS (Windows and Linux) |
| `nslookup -type=MX domain` | Ask for a specific record type |
| `dig domain` | Detailed DNS query (Linux/macOS) |
| `dig domain MX` | MX records for a domain |
| `dig -t any domain` | Ask for all available records |
| `dig @8.8.8.8 domain` | Query a specific DNS server |
| `host domain` | Quick lookup |

Record types to know: A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail), PTR (reverse), TXT (SPF/DKIM), SRV (service), NS, SOA.

## 4. Connections and ports

| Command | What it does |
|---|---|
| `netstat -an` | All connections and listening ports, numeric |
| `netstat -r` | Routing table |
| `netstat -b` | Windows (admin): which program owns each connection |
| `ss -tuln` | Linux: listening TCP/UDP ports |
| `nmap host` | Scan the common ports |
| `nmap -p 22,80,443 host` | Scan specific ports (open, closed, filtered) |
| `nmap -sV host` | Detect service versions |
| `nmap -sU host` | UDP scan |
| `nmap -O host` | Guess the operating system |
| `nmap -sn 192.168.1.0/24` | Host discovery, no port scan |

## 5. ARP and routing tables

| Command | What it does |
|---|---|
| `arp -a` | Show the ARP cache (IP to MAC) |
| `arp -d` | Delete ARP entries |
| `route print` | Windows: routing table |
| `route add` | Add a static route |
| `ip route` | Linux: routing table |

## 6. Packet capture

| Command | What it does |
|---|---|
| `tcpdump -i eth0` | Capture packets on an interface |
| `tcpdump -i eth0 port 80` | Filter by port |
| `tcpdump -w file.pcap` | Save a capture to open in Wireshark |
| Wireshark | GUI protocol analyzer: filter first, don't capture everything |

## 7. Switch and router (Cisco-style) show commands

| Command | What it gives you |
|---|---|
| `show interface` | Per-interface status, errors, duplex, speed, bandwidth |
| `show ip interface brief` | Quick status/IP summary of every interface |
| `show ip route` | Routing table: known routes and next hops |
| `show mac address-table` | MAC to port mapping (switch) |
| `show vlan brief` | VLANs and the ports in each |
| `show arp` | ARP table on the device |
| `show running-config` | Current configuration |
| `show startup-config` | Saved configuration |
| `show power inline` | PoE consumption and status |
| `show version` | Software version, uptime |

Easy confusion: `show interface` (errors, duplex) vs `show mac address-table` (which MAC is on which port) vs `show vlan` (VLAN membership).

## 8. Cable and hardware tools (not commands, but exam favorites)

| Need | Tool |
|---|---|
| Find a cable in a bundle | Toner and probe |
| Check continuity and wiremap | Cable tester |
| Certify performance (pass/fail) | Cable certifier |
| Find a break in fiber | OTDR |
| Strip and terminate a cable | Stripper, crimper, punchdown tool |
| Measure Wi-Fi signal and channels | Wi-Fi analyzer |
| Throughput between two hosts | iPerf |

## 9. Practice drills

Do each from memory, then check here.

1. **Run the ladder** on your own PC and note which step each would fail at.
2. **DNS check:** find the MX record for a domain with both `nslookup` and `dig`.
3. **Release and renew** your DHCP lease and compare the output of `ipconfig /all` before and after.
4. **Path:** trace the route to a website and spot where latency jumps.
5. **Ports:** use `netstat -an` to list your listening ports, then `nmap -p 80,443` against a host you own (your Pi-hole works).
6. **ARP:** ping a device on your LAN, then find its MAC with `arp -a`.
7. **Capture:** use `tcpdump` or Wireshark to capture a ping and a DNS query. Identify ICMP and UDP 53.
8. **Packet Tracer:** on a switch, run `show vlan brief`, `show mac address-table` and `show interface` and say what each tells you.

## 10. Habits that build the memory

- Say what you expect the output to show before you run the command.
- When troubleshooting, always go bottom-up: cable, IP, gateway, DNS, application.
- Learn the Windows/Linux pairs: `ipconfig`/`ifconfig`, `tracert`/`traceroute`, `nslookup`/`dig`.
- Only scan networks you own or have permission to test.
