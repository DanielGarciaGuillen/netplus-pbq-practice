<!-- docs/netplus-lab-material.md: part 1 of 2: guide -->
# Network+ N10-009 PBQ Lab for Cisco Packet Tracer

Built from the Techvault Academy video "Network+ PBQs: All 10, Fully Worked in 1 Hr 45 (N10-009)".
One Packet Tracer file, **nine isolated clusters** (PBQ 9 is a paper exercise). Each cluster starts **broken**, exactly like the video. You find the fault, fix it, then save.

Clusters are not connected to each other, so reusing the same IP ranges (e.g. 198.51.100.0/24) is fine.

## Read this first

- **Not tested in Packet Tracer.** I can't run PT here, so the configs follow standard IOS syntax. A few commands may differ slightly on your PT version.
- **No `.pkt` file.** The format is encrypted and proprietary, and I can't verify one without PT. Build the clusters with the tables below, then paste the configs.
- **Auto-captions garbled some values.** Where I reconstructed a value, it's marked **(assumed)**.
- **Devices:** Switch = Catalyst **3650-24PS** (ports `Gi1/0/x`, same names as the video). Router = **2911** (`Gi0/0`-`Gi0/2`). Use the lightning-bolt auto cable, or cross-over for router-to-router and switch-to-switch.
- **PT limits:** PT can't simulate CRC errors, SNMP, NetFlow, captive portals, WPA3, band steering or client isolation. Those parts are marked "reading only".
- **Save after every fix** with `copy running-config startup-config`. Several PBQs grade exactly that.
- **Layout tip:** put each cluster in its own PT cluster/note box and label it with the PBQ number.

---

## PBQ 1: Switch port triage (Cedar Ridge Dental)

**Devices:** SW-FRONT (3650), PC-Reception, PC-XRay, PC-Printer + PC-Extra (on a Hub), PC-Billing, PC-Conf. All on 192.168.1.0/24, no gateway needed.

| Switch port | Connected | IP |
|---|---|---|
| Gi1/0/3 | PC-Reception (**leave the cable out**) | 192.168.1.13 |
| Gi1/0/5 | PC-XRay | 192.168.1.15 |
| Gi1/0/8 | Hub, with PC-Printer .18 and PC-Extra .19 | 192.168.1.18 / .19 |
| Gi1/0/10 | PC-Billing | 192.168.1.20 |
| Gi1/0/12 | PC-Conf | 192.168.1.22 |

```
hostname SW-FRONT
interface range gi1/0/3 , gi1/0/5 , gi1/0/8 , gi1/0/10 , gi1/0/12
 switchport mode access
 switchport port-security
 switchport port-security maximum 1
 switchport port-security violation shutdown
interface gi1/0/12
 shutdown
```

**Set-up:** connect only PC-Printer to the hub first and ping something so its MAC is learned. Then connect PC-Extra and ping from it. Gi1/0/8 goes err-disabled.

**Triage:** `show interfaces status`

| Port | Status | Fault | Fix |
|---|---|---|---|
| Gi1/0/3 | notconnect | no signal | reconnect the cable |
| Gi1/0/5 | connected | CRC errors/runts (**PT can't show this**, treat as given) | replace or reroute the cable |
| Gi1/0/8 | err-disabled | port-security violation | **remove the desk switch/PC-Extra first**, then `shutdown` / `no shutdown` |
| Gi1/0/10 | connected | none | nothing |
| Gi1/0/12 | disabled | admin down | `no shutdown` |

**Trap from the video:** `no shutdown` alone does not clear err-disabled. Remove the cause, then bounce the port.

---

## PBQ 2: Wrong VLAN, typed fix (Lake View Logistics)

**Devices:** SW-W1 (3650), PC-Office (Gi1/0/1), PC-Ship1/2/3 (Gi1/0/9-11), Printer (Gi1/0/14).

| Device | VLAN | IP |
|---|---|---|
| PC-Office | 10 | 10.10.10.11/24 |
| PC-Ship1-3 | 40 | 10.40.40.11-.13/24 |
| Printer | **1 (broken)** | 10.40.40.25/24 |

```
hostname SW-W1
vlan 10
 name OFFICE
vlan 40
 name WAREHOUSE
interface gi1/0/1
 switchport mode access
 switchport access vlan 10
interface range gi1/0/9 - 11
 switchport mode access
 switchport access vlan 40
interface gi1/0/14
 switchport mode access
```

**Task:** the PCs can't ping 10.40.40.25.

```
show mac address-table
show vlan brief
configure terminal
interface gi1/0/14
 switchport access vlan 40
end
copy running-config startup-config
```

**Trap:** the port looks fixed after `switchport access vlan 40`, but without the `copy` the change is lost on reload.

---

## PBQ 3: Five hosts, one standard (Brightwater Clinic)

**Standard:** network 10.20.30.64/26 (255.255.255.192), gateway .65, DNS .70, static .66-.79, DHCP .80-.126, print server PS01 10.20.30.140 on the next subnet, **proxy ARP disabled**.

**Devices:** R1-BW (2911), SW-BW (3650), DNS01 (Server-PT), PS01 (Server-PT), Portal (Server-PT), five PCs.

| Cabling | |
|---|---|
| R1-BW Gi0/0 | SW-BW Gi1/0/1 |
| R1-BW Gi0/1 | PS01 |
| R1-BW Gi0/2 | Portal |
| SW-BW Gi1/0/2 | DNS01 |
| SW-BW Gi1/0/3 | Reception1 |
| SW-BW Gi1/0/4 | Billing4 |
| SW-BW Gi1/0/5 | Nurse2 |
| SW-BW Gi1/0/6 | Lab3 |
| SW-BW Gi1/0/7 | Office5 |

```
hostname R1-BW
ip dhcp excluded-address 10.20.30.65 10.20.30.79
ip dhcp pool BW-LAN
 network 10.20.30.64 255.255.255.192
 default-router 10.20.30.65
 dns-server 10.20.30.70
interface gi0/0
 ip address 10.20.30.65 255.255.255.192
 no ip proxy-arp
 no shutdown
interface gi0/1
 ip address 10.20.30.129 255.255.255.192
 no ip proxy-arp
 no shutdown
interface gi0/2
 ip address 198.51.100.1 255.255.255.0
 no shutdown
```

```
hostname SW-BW
vlan 99
interface gi1/0/4
 switchport mode access
 switchport access vlan 99
```

**Static hosts:**
- DNS01: 10.20.30.70/26, gw .65. DNS record `portal.example.com` → 198.51.100.20.
- PS01: 10.20.30.140/26, gw 10.20.30.129 **(assumed)**.
- Portal: 198.51.100.20/24, gw 198.51.100.1.

| PC | Config | Expected verdict |
|---|---|---|
| Reception1 | DHCP | no fault |
| Nurse2 | static 10.20.30.74, mask **255.255.255.0**, gw .65, DNS .70 | wrong subnet mask |
| Lab3 | static 10.20.30.75/26, gw **10.20.30.1**, DNS .70 | wrong default gateway |
| Billing4 | DHCP, but its port is in isolated VLAN 99 | APIPA 169.254.x.x, no DHCP lease |
| Office5 | static 10.20.30.76/26, gw .65, DNS **10.20.30.7** | wrong DNS server |

**Ping ladder on each PC:** 127.0.0.1, own IP, gateway .65, 198.51.100.20, `portal.example.com`.
Note: Nurse2 pinging PS01 .140 fails because, with a /24 mask, it ARPs locally and proxy ARP is off.

---

## PBQ 4: Branch router, missing route (Summit Outdoor Supplies)

**Devices:** R-BRANCH, R-HQ, R-ISP (all 2911), SW-BR (3650), PC-Branch, HQ-SRV, Internet-SRV.

| Link | A side | B side |
|---|---|---|
| Branch LAN | R-BRANCH Gi0/0 10.40.0.1/24 **(assumed /24)** | SW-BR, PC-Branch 10.40.0.10 gw .1 |
| ISP link | R-BRANCH Gi0/1 203.0.113.2/30 | R-ISP Gi0/0 203.0.113.1/30 |
| HQ link | R-BRANCH Gi0/2 172.16.99.2/30 | R-HQ Gi0/0 172.16.99.1/30 |
| HQ LAN | R-HQ Gi0/1 10.10.0.1/16 | HQ-SRV 10.10.5.20/16 gw 10.10.0.1 |
| Internet | R-ISP Gi0/1 198.51.100.1/24 | Internet-SRV 198.51.100.20/24 gw .1 |

```
hostname R-BRANCH
interface gi0/0
 ip address 10.40.0.1 255.255.255.0
 ip nat inside
 no shutdown
interface gi0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
interface gi0/2
 ip address 172.16.99.2 255.255.255.252
 no shutdown
ip route 10.10.0.0 255.255.0.0 172.16.99.1
access-list 1 permit 10.40.0.0 0.0.0.255
ip nat inside source list 1 interface gi0/1 overload
! NOTE: no default route (that's the fault)
```

```
hostname R-HQ
interface gi0/0
 ip address 172.16.99.1 255.255.255.252
 no shutdown
interface gi0/1
 ip address 10.10.0.1 255.255.0.0
 no shutdown
ip route 10.40.0.0 255.255.255.0 172.16.99.2
```

```
hostname R-ISP
interface gi0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface gi0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
```

**Task:** PC-Branch pings 10.10.5.20 OK but not 198.51.100.20. `show ip route` shows "Gateway of last resort is not set".

**Fix:**
```
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
end
copy running-config startup-config
```

The video's first ping from a router shows `.!!!!` (ARP delay). That's normal.
**Trap:** the video shows a default route with only an interface fails on its simulator. The fix there uses the next hop, which is what is typed above.

---

## PBQ 5: Guest Wi-Fi ACL (Harborview Hotel)

**Policy:** guests get DNS to 10.99.0.53, web to the internet, and nothing inside the hotel.

**Devices:** R-CORE (2911), SW-G (3650), SW-H (3650), Laptop-1F, Laptop-4F, Hotel-DNS, Booking-SRV, Web-SRV. Guests are wired to the switch, since PT can't hand out DHCP from the AP in this scenario.

| Interface | Address | Connected |
|---|---|---|
| R-CORE Gi0/0 (guest) | 10.50.0.1/22 | SW-G with Laptop-1F 10.50.0.20/22 and Laptop-4F 10.50.3.112/22, gw 10.50.0.1, DNS 10.99.0.53 |
| R-CORE Gi0/1 (hotel) | 10.99.0.1/24 | SW-H with Hotel-DNS 10.99.0.53 and Booking-SRV 10.99.0.10, gw 10.99.0.1 |
| R-CORE Gi0/2 (internet) | 198.51.100.1/24 | Web-SRV 198.51.100.20, gw .1 |

Hotel-DNS has an A record `news.example.net` → 198.51.100.20.

```
hostname R-CORE
interface gi0/0
 ip address 10.50.0.1 255.255.252.0
 ip access-group guest-in in
 no shutdown
interface gi0/1
 ip address 10.99.0.1 255.255.255.0
 no shutdown
interface gi0/2
 ip address 198.51.100.1 255.255.255.0
 no shutdown
ip access-list extended guest-in
 10 deny ip 10.50.0.0 0.0.3.255 10.0.0.0 0.255.255.255
 20 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53
 30 deny ip 10.50.2.0 0.0.1.255 any
 40 permit tcp 10.50.0.0 0.0.3.255 any eq 80
 50 permit tcp 10.50.0.0 0.0.3.255 any eq 443
```

**Symptoms:** DNS from Laptop-1F fails (rule 1 sits above the DNS permit). Laptop-4F can't browse at all (rule 3 is a leftover from the renovation).

**Correct fix:**
```
configure terminal
ip access-list extended guest-in
 5 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53
 no 20
 no 30
end
copy running-config startup-config
```

**Trap:** deleting rule 1 makes DNS work but opens Booking-SRV to guests. From either laptop, `http://10.99.0.10` must **fail**, and `http://news.example.net` must work. Check with `show access-lists`.

---

## PBQ 6: Subnet a site with VLSM (Quillmir Library)

Split 192.168.40.0/24. Host counts include the router interface. Largest first, no gaps, /30 for the router link.

**Do it on paper first, then check the answer.**

| Segment | Hosts | Network | Prefix | First | Last | Broadcast |
|---|---|---|---|---|---|---|
| Public Wi-Fi | 100 | 192.168.40.0 | /25 | .1 | .126 | .127 |
| Staff | 50 | 192.168.40.128 | /26 | .129 | .190 | .191 |
| Kiosks/printers | 20 | 192.168.40.192 | /27 | .193 | .222 | **.223** |
| Archive link | 2 | 192.168.40.224 | /30 | .225 | .226 | .227 |

The classic mistake: kiosks broadcast is .223, **not .224**. 192 + 32 = 224 is the *next* network.

**Optional PT check.** Add **HWIC-2T** to R-LIB and R-ARCHIVE (power off first). Serial DCE cable on R-LIB.

```
hostname R-LIB
interface gi0/0
 ip address 192.168.40.1 255.255.255.128
 no shutdown
interface gi0/1
 ip address 192.168.40.129 255.255.255.192
 no shutdown
interface gi0/2
 ip address 192.168.40.193 255.255.255.224
 no shutdown
interface se0/0/0
 ip address 192.168.40.225 255.255.255.252
 clock rate 64000
 no shutdown
```
```
hostname R-ARCHIVE
interface se0/0/0
 ip address 192.168.40.226 255.255.255.252
 no shutdown
```

PC-WiFi 192.168.40.10 gw .1, PC-Staff 192.168.40.130 gw .129, PC-Kiosk 192.168.40.200 gw .193, each connected directly to its router interface. `show ip interface brief` should show all four /25, /26, /27, /30 networks.

---

## PBQ 7: Trunk two switches (Fern Hollow Brewing)

**Standard:** 802.1Q trunk, native VLAN 99, allow only VLANs 10, 20, 99. VLAN 30 (guest) exists only on SW-TAPROOM and must never cross.

**Cabling:** SW-TAPROOM Gi1/0/24 to SW-BREWHOUSE Gi1/0/24 (cross-over).

| Device | Switch port | VLAN | IP |
|---|---|---|---|
| PC-Staff | TAPROOM Gi1/0/1 | 10 | 192.168.10.11 |
| PC-Till | TAPROOM Gi1/0/2 | 20 | 192.168.20.11 |
| PC-Guest | TAPROOM Gi1/0/3 | 30 | 192.168.30.11 |
| File-SRV | BREWHOUSE Gi1/0/1 | 10 | 192.168.10.20 |
| POS-SRV | BREWHOUSE Gi1/0/2 | 20 | 192.168.20.20 |

```
hostname SW-BREWHOUSE
vlan 10
 name STAFF
vlan 20
 name POS
vlan 99
 name NATIVE
interface gi1/0/1
 switchport mode access
 switchport access vlan 10
interface gi1/0/2
 switchport mode access
 switchport access vlan 20
interface gi1/0/24
 switchport mode trunk
```
```
hostname SW-TAPROOM
vlan 10
 name STAFF
vlan 20
 name POS
vlan 30
 name GUEST
vlan 99
 name NATIVE
interface gi1/0/1
 switchport mode access
 switchport access vlan 10
interface gi1/0/2
 switchport mode access
 switchport access vlan 20
interface gi1/0/3
 switchport mode access
 switchport access vlan 30
! gi1/0/24 left as default access port in VLAN 1 (that's the fault)
```

**Inspect:** `show interfaces trunk` and `show interfaces gi1/0/24 switchport` on both ends.

**Fix, both switches:**
```
interface gi1/0/24
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
end
copy running-config startup-config
```
(On the BREWHOUSE side `switchport mode trunk` is already set.)

**Trap:** `allowed vlan 10-20,99` opens VLANs 10 **through** 20. Use commas.
**Test:** PC-Staff to File-SRV and PC-Till to POS-SRV work; PC-Guest reaches neither. Both ends should show native 99 and no CDP mismatch warning.

---

## PBQ 8: Marina office zones and wireless (Gwing Cove Marina)

**Placement (the answer to the zone question):**

| Device | Zone | Why |
|---|---|---|
| Booking web server | Screened subnet (DMZ) | reached from the internet over HTTPS |
| Mail relay | Screened subnet | receives inbound mail from the internet |
| Internal mail server | Trusted LAN | never reached directly from the internet |
| File server | Trusted LAN | staff files never leave |
| Wi-Fi AP | Trusted LAN | guest traffic is tagged into a VLAN the firewall sends only to the internet |

**Wireless settings (the answer):**

| Setting | Answer |
|---|---|
| Staff SSID `Marina staff` | WPA3-Enterprise (RADIUS) |
| Guest SSID `Marina guest` | Open + captive portal, client isolation ON |
| 2.4 GHz channel | **11** (neighbors use 1 and 6; channel 3 overlaps both) |
| Band steering | ON |

**Optional PT build** (ASA 5506-X; PT has no WPA3, captive portal, isolation or band steering, so use WPA2-Enterprise and channel 11 on the AP):

| Interface | Address | Connected |
|---|---|---|
| Gi1/1 outside | 203.0.113.2/30 | Internet-PC 203.0.113.1/30 |
| Gi1/2 dmz | 172.16.50.1/24 | Web-SRV 172.16.50.10, Relay 172.16.50.25 |
| Gi1/3 inside | 10.10.10.1/24 | SW-IN: Mail-SRV 10.10.10.25, File-SRV 10.10.10.30, RADIUS 10.10.10.40, AP |

```
hostname ASA-MARINA
interface gi1/1
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
interface gi1/2
 nameif dmz
 security-level 50
 ip address 172.16.50.1 255.255.255.0
 no shutdown
interface gi1/3
 nameif inside
 security-level 100
 ip address 10.10.10.1 255.255.255.0
 no shutdown
access-list OUTSIDE-IN extended permit tcp any host 172.16.50.10 eq 443
access-list OUTSIDE-IN extended permit tcp any host 172.16.50.25 eq 25
access-group OUTSIDE-IN in interface outside
access-list DMZ-IN extended permit tcp host 172.16.50.25 host 10.10.10.25 eq 25
access-group DMZ-IN in interface dmz
```

Test: Internet-PC can reach the web server on 443 and the relay on 25, but **cannot** reach 10.10.10.x. Only the relay can reach the internal mail server.

---

## PBQ 9: Read the monitoring console (Talis Ridge Outdoor Supplies)

**Paper exercise.** PT has no SNMP/NetFlow console. Targets: one-way latency < 150 ms, jitter < 30 ms, loss < 1%.

| Item | Data | Verdict |
|---|---|---|
| R-Edge Gi0/1 (ISP) | out 98% vs baseline 40%; NetFlow: backup01 HTTPS = 84% of bytes | **Bandwidth saturation** |
| SW-W2 Gi1/7 (dock camera) | 9%/1%, 3,412 CRC/hr, 0 flaps | **Physical-layer errors on a stable link** |
| SW-Core Gi1/48 (uplink) | 28 flaps/hr, 0 CRC, syslog up/down pairs | **Interface flapping** (not physical errors; the data shows down/up) |
| Voice probe | RTT 118 ms (about 59 ms one way), loss 0.2%, **jitter 41 ms** | **Jitter above the voice target** |
| SW-Core Gi1/12 (file server) | 23/26% vs baseline 25/27%, no errors | **No issue found** |

**Rules:** compare each number to its own baseline first, then match the evidence. Round-trip time is not one-way latency. High utilization is saturation, CRC on a stable link is physical, repeated down/up is flapping, and no issue is a real answer.

---

## PBQ 10: DHCP and DNS at the vet clinic

**Standard:** R1 is the DHCP server for both LANs with no relay. Proxy ARP disabled. No ACLs. Each LAN excludes exactly .1-.20.
Staff 10.70.10.0/24 gw .1. Exam 10.70.20.0/24 gw .1. DNS is NS1 10.70.10.5. `records` is an alias (CNAME) of `pms` **(domain `clinic.example.com` assumed)**.

**Devices:** R1-VET (2911), SW-STAFF, SW-EXAM (3650), NS1, PMS-SRV 10.70.10.15, PC-Front1, PC-Exam1, PC-Exam2.

| Cabling | |
|---|---|
| R1 Gi0/0 | SW-STAFF (NS1, PMS-SRV, PC-Front1) |
| R1 Gi0/1 | SW-EXAM (PC-Exam1, PC-Exam2) |

```
hostname R1-VET
ip dhcp excluded-address 10.70.10.1 10.70.10.20
ip dhcp excluded-address 10.70.20.1 10.70.20.253
ip dhcp pool STAFF
 network 10.70.10.0 255.255.255.0
 default-router 10.70.10.1
 dns-server 10.70.10.5
ip dhcp pool EXAM
 network 10.70.20.0 255.255.255.0
 default-router 10.70.10.1
 dns-server 10.70.10.5
interface gi0/0
 ip address 10.70.10.1 255.255.255.0
 no ip proxy-arp
 no shutdown
interface gi0/1
 ip address 10.70.20.1 255.255.255.0
 no ip proxy-arp
 no shutdown
```

**Scaled down for PT:** the video excludes .1-.240 (14 leases left for 30 devices). With only 2 exam PCs, this lab excludes **.1-.253**, so one lease is available. Exam1 gets .254, Exam2 gets APIPA 169.254.x.x.

**NS1 records (broken):**
- A `pms.clinic.example.com` → **10.70.10.14** (old server)
- CNAME `records.clinic.example.com` → `pms.clinic.example.com`

**Faults and fixes**
1. Exclusion too wide (the 169.254 PCs).
2. EXAM pool hands out the staff gateway 10.70.10.1 (the lease that goes nowhere).
3. DNS A record points to the old server.

```
configure terminal
ip dhcp pool EXAM
 default-router 10.70.20.1
exit
no ip dhcp excluded-address 10.70.20.1 10.70.20.253
ip dhcp excluded-address 10.70.20.1 10.70.20.20
end
clear ip dhcp binding *
copy running-config startup-config
show ip dhcp pool
```
- NS1: change the **A** record to 10.70.10.15. Leave the CNAME alone, since it follows the A record.
- Release/renew on PC-Exam1 and PC-Exam2 (`ipconfig /renew`, or toggle DHCP off/on in the GUI).

**Trap from the video:** pool names are case-sensitive. `ip dhcp pool exam` (lowercase) silently creates a **new empty pool**. Check with `show ip dhcp pool`.
**Test:** PC-Front1 `ping pms.clinic.example.com` replies from 10.70.10.15. PC-Exam1 and PC-Exam2 can ping NS1 10.70.10.5.

---

## Self-check for every PBQ

1. Read the status or output first. Don't guess.
2. Fix only what is actually broken.
3. Verify with a `show` command or a ping.
4. Save the config if the ticket says "survive a reload".

<!-- part 2 of 2: devices, addressing and starting configs -->
# Network+ PBQ labs: paste-only build

For each lab: (1) drag out the devices, (2) cable them, (3) set host IPs in Desktop > IP Configuration, (4) open each router/switch CLI and paste its block, (5) do the manual steps. Use the auto-cable (lightning bolt). Ports: switch `g1/0/x` = GigabitEthernet1/0/x, router `g0/x` = GigabitEthernet0/x, PC/server `f0` = FastEthernet0.

If the CLI asks 'Continue with configuration dialog?', answer `no`. Paste blocks one device at a time.


---

## PBQ 1: Switch port triage

### Devices

- SW-FRONT  (Switch 3650-24PS)
- PC-Reception  (PC-PT)
- PC-XRay  (PC-PT)
- HUB1  (Hub-PT)
- PC-Printer  (PC-PT)
- PC-Extra  (PC-PT)
- PC-Billing  (PC-PT)
- PC-Conf  (PC-PT)

### Cables

- SW-FRONT g1/0/5  <->  PC-XRay f0
- SW-FRONT g1/0/8  <->  HUB1 f0
- HUB1 f1  <->  PC-Printer f0
- SW-FRONT g1/0/10  <->  PC-Billing f0
- SW-FRONT g1/0/12  <->  PC-Conf f0

### Host IP settings

- PC-Reception: 192.168.1.13 / 255.255.255.0
- PC-XRay: 192.168.1.15 / 255.255.255.0
- PC-Printer: 192.168.1.18 / 255.255.255.0
- PC-Extra: 192.168.1.19 / 255.255.255.0
- PC-Billing: 192.168.1.20 / 255.255.255.0
- PC-Conf: 192.168.1.22 / 255.255.255.0

### CLI: SW-FRONT

```
enable
configure terminal
hostname SW-FRONT
interface GigabitEthernet1/0/3
switchport mode access
switchport port-security
switchport port-security maximum 1
switchport port-security violation shutdown
interface GigabitEthernet1/0/5
switchport mode access
switchport port-security
switchport port-security maximum 1
switchport port-security violation shutdown
interface GigabitEthernet1/0/8
switchport mode access
switchport port-security
switchport port-security maximum 1
switchport port-security violation shutdown
interface GigabitEthernet1/0/10
switchport mode access
switchport port-security
switchport port-security maximum 1
switchport port-security violation shutdown
interface GigabitEthernet1/0/12
switchport mode access
switchport port-security
switchport port-security maximum 1
switchport port-security violation shutdown
interface GigabitEthernet1/0/12
shutdown
end
write memory
```

### Manual steps

- PC-Reception on Gi1/0/3: cable left out on purpose.
- Ping from PC-Printer so its MAC is learned, THEN cable HUB1 Fa2 to PC-Extra and ping from it -> Gi1/0/8 err-disables.

---

## PBQ 2: Wrong VLAN, typed fix

### Devices

- SW-W1  (Switch 3650-24PS)
- PC-Office  (PC-PT)
- PC-Ship1  (PC-PT)
- PC-Ship2  (PC-PT)
- PC-Ship3  (PC-PT)
- Printer-WH  (PC-PT)

### Cables

- SW-W1 g1/0/1  <->  PC-Office f0
- SW-W1 g1/0/9  <->  PC-Ship1 f0
- SW-W1 g1/0/10  <->  PC-Ship2 f0
- SW-W1 g1/0/11  <->  PC-Ship3 f0
- SW-W1 g1/0/14  <->  Printer-WH f0

### Host IP settings

- PC-Office: 10.10.10.11 / 255.255.255.0
- PC-Ship1: 10.40.40.11 / 255.255.255.0
- PC-Ship2: 10.40.40.12 / 255.255.255.0
- PC-Ship3: 10.40.40.13 / 255.255.255.0
- Printer-WH: 10.40.40.25 / 255.255.255.0

### CLI: SW-W1

```
enable
configure terminal
hostname SW-W1
vlan 10
name OFFICE
vlan 40
name WAREHOUSE
interface GigabitEthernet1/0/1
switchport mode access
switchport access vlan 10
interface range GigabitEthernet1/0/9 - 11
switchport mode access
switchport access vlan 40
interface GigabitEthernet1/0/14
switchport mode access
end
write memory
```

### Manual steps

- Printer-WH is a PC-PT stand-in; swap for a real Printer if you like (same IP 10.40.40.25).

---

## PBQ 3: Five hosts, one standard

### Devices

- R1-BW  (Router 2911)
- SW-BW  (Switch 3650-24PS)
- DNS01  (Server-PT)
- PS01  (Server-PT)
- Portal  (Server-PT)
- Reception1  (PC-PT)
- Billing4  (PC-PT)
- Nurse2  (PC-PT)
- Lab3  (PC-PT)
- Office5  (PC-PT)

### Cables

- R1-BW g0/0  <->  SW-BW g1/0/1
- R1-BW g0/1  <->  PS01 f0
- R1-BW g0/2  <->  Portal f0
- SW-BW g1/0/2  <->  DNS01 f0
- SW-BW g1/0/3  <->  Reception1 f0
- SW-BW g1/0/4  <->  Billing4 f0
- SW-BW g1/0/5  <->  Nurse2 f0
- SW-BW g1/0/6  <->  Lab3 f0
- SW-BW g1/0/7  <->  Office5 f0

### Host IP settings

- DNS01: 10.20.30.70 / 255.255.255.192, gateway 10.20.30.65
- PS01: 10.20.30.140 / 255.255.255.192, gateway 10.20.30.129
- Portal: 198.51.100.20 / 255.255.255.0, gateway 198.51.100.1
- Reception1: **DHCP**
- Billing4: **DHCP**
- Nurse2: 10.20.30.74 / 255.255.255.0, gateway 10.20.30.65, DNS 10.20.30.70
- Lab3: 10.20.30.75 / 255.255.255.192, gateway 10.20.30.1, DNS 10.20.30.70
- Office5: 10.20.30.76 / 255.255.255.192, gateway 10.20.30.65, DNS 10.20.30.7

### CLI: R1-BW

```
enable
configure terminal
hostname R1-BW
ip dhcp excluded-address 10.20.30.65 10.20.30.79
ip dhcp pool BW-LAN
network 10.20.30.64 255.255.255.192
default-router 10.20.30.65
dns-server 10.20.30.70
exit
interface GigabitEthernet0/0
ip address 10.20.30.65 255.255.255.192
no ip proxy-arp
no shutdown
interface GigabitEthernet0/1
ip address 10.20.30.129 255.255.255.192
no ip proxy-arp
no shutdown
interface GigabitEthernet0/2
ip address 198.51.100.1 255.255.255.0
no shutdown
end
write memory
```

### CLI: SW-BW

```
enable
configure terminal
hostname SW-BW
vlan 99
interface GigabitEthernet1/0/4
switchport mode access
switchport access vlan 99
end
write memory
```

### Manual steps

- DNS01: Services > DNS > add A record portal.example.com = 198.51.100.20 (turn DNS service ON).
- Reception1/Billing4: confirm DHCP is enabled in Desktop > IP Configuration (Billing4 should end up 169.254.x.x).

---

## PBQ 4: Branch router, missing route

### Devices

- R-BRANCH  (Router 2911)
- R-HQ  (Router 2911)
- R-ISP  (Router 2911)
- SW-BR  (Switch 3650-24PS)
- PC-Branch  (PC-PT)
- HQ-SRV  (Server-PT)
- Internet-SRV  (Server-PT)

### Cables

- R-BRANCH g0/0  <->  SW-BR g1/0/1
- SW-BR g1/0/2  <->  PC-Branch f0
- R-BRANCH g0/1  <->  R-ISP g0/0
- R-BRANCH g0/2  <->  R-HQ g0/0
- R-HQ g0/1  <->  HQ-SRV f0
- R-ISP g0/1  <->  Internet-SRV f0

### Host IP settings

- PC-Branch: 10.40.0.10 / 255.255.255.0, gateway 10.40.0.1
- HQ-SRV: 10.10.5.20 / 255.255.0.0, gateway 10.10.0.1
- Internet-SRV: 198.51.100.20 / 255.255.255.0, gateway 198.51.100.1

### CLI: R-BRANCH

```
enable
configure terminal
hostname R-BRANCH
interface GigabitEthernet0/0
ip address 10.40.0.1 255.255.255.0
ip nat inside
no shutdown
interface GigabitEthernet0/1
ip address 203.0.113.2 255.255.255.252
ip nat outside
no shutdown
interface GigabitEthernet0/2
ip address 172.16.99.2 255.255.255.252
no shutdown
exit
ip route 10.10.0.0 255.255.0.0 172.16.99.1
access-list 1 permit 10.40.0.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
end
write memory
```

### CLI: R-HQ

```
enable
configure terminal
hostname R-HQ
interface GigabitEthernet0/0
ip address 172.16.99.1 255.255.255.252
no shutdown
interface GigabitEthernet0/1
ip address 10.10.0.1 255.255.0.0
no shutdown
exit
ip route 10.40.0.0 255.255.255.0 172.16.99.2
end
write memory
```

### CLI: R-ISP

```
enable
configure terminal
hostname R-ISP
interface GigabitEthernet0/0
ip address 203.0.113.1 255.255.255.252
no shutdown
interface GigabitEthernet0/1
ip address 198.51.100.1 255.255.255.0
no shutdown
end
write memory
```

---

## PBQ 5: Guest Wi-Fi ACL

### Devices

- R-CORE  (Router 2911)
- SW-G  (Switch 3650-24PS)
- SW-H  (Switch 3650-24PS)
- Laptop-1F  (PC-PT)
- Laptop-4F  (PC-PT)
- Hotel-DNS  (Server-PT)
- Booking-SRV  (Server-PT)
- Web-SRV  (Server-PT)

### Cables

- R-CORE g0/0  <->  SW-G g1/0/1
- SW-G g1/0/2  <->  Laptop-1F f0
- SW-G g1/0/3  <->  Laptop-4F f0
- R-CORE g0/1  <->  SW-H g1/0/1
- SW-H g1/0/2  <->  Hotel-DNS f0
- SW-H g1/0/3  <->  Booking-SRV f0
- R-CORE g0/2  <->  Web-SRV f0

### Host IP settings

- Laptop-1F: 10.50.0.20 / 255.255.252.0, gateway 10.50.0.1, DNS 10.99.0.53
- Laptop-4F: 10.50.3.112 / 255.255.252.0, gateway 10.50.0.1, DNS 10.99.0.53
- Hotel-DNS: 10.99.0.53 / 255.255.255.0, gateway 10.99.0.1
- Booking-SRV: 10.99.0.10 / 255.255.255.0, gateway 10.99.0.1
- Web-SRV: 198.51.100.20 / 255.255.255.0, gateway 198.51.100.1

### CLI: R-CORE

```
enable
configure terminal
hostname R-CORE
ip access-list extended guest-in
10 deny ip 10.50.0.0 0.0.3.255 10.0.0.0 0.255.255.255
20 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53
30 deny ip 10.50.2.0 0.0.1.255 any
40 permit tcp 10.50.0.0 0.0.3.255 any eq 80
50 permit tcp 10.50.0.0 0.0.3.255 any eq 443
exit
interface GigabitEthernet0/0
ip address 10.50.0.1 255.255.252.0
ip access-group guest-in in
no shutdown
interface GigabitEthernet0/1
ip address 10.99.0.1 255.255.255.0
no shutdown
interface GigabitEthernet0/2
ip address 198.51.100.1 255.255.255.0
no shutdown
end
write memory
```

### Manual steps

- Hotel-DNS: Services > DNS ON, add A record news.example.net = 198.51.100.20.
- Web-SRV / Booking-SRV: Services > HTTP ON.

---

## PBQ 7: Trunk two switches

### Devices

- SW-TAPROOM  (Switch 3650-24PS)
- SW-BREWHOUSE  (Switch 3650-24PS)
- PC-Staff  (PC-PT)
- PC-Till  (PC-PT)
- PC-Guest  (PC-PT)
- File-SRV  (Server-PT)
- POS-SRV  (Server-PT)

### Cables

- SW-TAPROOM g1/0/24  <->  SW-BREWHOUSE g1/0/24
- SW-TAPROOM g1/0/1  <->  PC-Staff f0
- SW-TAPROOM g1/0/2  <->  PC-Till f0
- SW-TAPROOM g1/0/3  <->  PC-Guest f0
- SW-BREWHOUSE g1/0/1  <->  File-SRV f0
- SW-BREWHOUSE g1/0/2  <->  POS-SRV f0

### Host IP settings

- PC-Staff: 192.168.10.11 / 255.255.255.0
- PC-Till: 192.168.20.11 / 255.255.255.0
- PC-Guest: 192.168.30.11 / 255.255.255.0
- File-SRV: 192.168.10.20 / 255.255.255.0
- POS-SRV: 192.168.20.20 / 255.255.255.0

### CLI: SW-BREWHOUSE

```
enable
configure terminal
hostname SW-BREWHOUSE
vlan 10
name STAFF
vlan 20
name POS
vlan 99
name NATIVE
interface GigabitEthernet1/0/1
switchport mode access
switchport access vlan 10
interface GigabitEthernet1/0/2
switchport mode access
switchport access vlan 20
interface GigabitEthernet1/0/24
switchport mode trunk
end
write memory
```

### CLI: SW-TAPROOM

```
enable
configure terminal
hostname SW-TAPROOM
vlan 10
name STAFF
vlan 20
name POS
vlan 30
name GUEST
vlan 99
name NATIVE
interface GigabitEthernet1/0/1
switchport mode access
switchport access vlan 10
interface GigabitEthernet1/0/2
switchport mode access
switchport access vlan 20
interface GigabitEthernet1/0/3
switchport mode access
switchport access vlan 30
end
write memory
```

---

## PBQ 10: DHCP and DNS at the vet clinic

### Devices

- R1-VET  (Router 2911)
- SW-STAFF  (Switch 3650-24PS)
- SW-EXAM  (Switch 3650-24PS)
- NS1  (Server-PT)
- PMS-SRV  (Server-PT)
- PC-Front1  (PC-PT)
- PC-Exam1  (PC-PT)
- PC-Exam2  (PC-PT)

### Cables

- R1-VET g0/0  <->  SW-STAFF g1/0/1
- SW-STAFF g1/0/2  <->  NS1 f0
- SW-STAFF g1/0/3  <->  PMS-SRV f0
- SW-STAFF g1/0/4  <->  PC-Front1 f0
- R1-VET g0/1  <->  SW-EXAM g1/0/1
- SW-EXAM g1/0/2  <->  PC-Exam1 f0
- SW-EXAM g1/0/3  <->  PC-Exam2 f0

### Host IP settings

- NS1: 10.70.10.5 / 255.255.255.0, gateway 10.70.10.1
- PMS-SRV: 10.70.10.15 / 255.255.255.0, gateway 10.70.10.1
- PC-Front1: **DHCP**
- PC-Exam1: **DHCP**
- PC-Exam2: **DHCP**

### CLI: R1-VET

```
enable
configure terminal
hostname R1-VET
ip dhcp excluded-address 10.70.10.1 10.70.10.20
ip dhcp excluded-address 10.70.20.1 10.70.20.253
ip dhcp pool STAFF
network 10.70.10.0 255.255.255.0
default-router 10.70.10.1
dns-server 10.70.10.5
exit
ip dhcp pool EXAM
network 10.70.20.0 255.255.255.0
default-router 10.70.10.1
dns-server 10.70.10.5
exit
interface GigabitEthernet0/0
ip address 10.70.10.1 255.255.255.0
no ip proxy-arp
no shutdown
interface GigabitEthernet0/1
ip address 10.70.20.1 255.255.255.0
no ip proxy-arp
no shutdown
end
write memory
```

### Manual steps

- NS1: Services > DNS ON; A record pms.clinic.example.com = 10.70.10.14 (the old, wrong one);
-     CNAME records.clinic.example.com -> pms.clinic.example.com.
- PCs: toggle DHCP off/on (or ipconfig /renew) after the router is configured.

---

After each build, follow the task, fix and verify steps for that PBQ in `netplus-pbq-packet-tracer-lab.md`.
