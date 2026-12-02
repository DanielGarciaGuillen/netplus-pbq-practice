# N10-009 Exam Coverage Research

Research pass cross-referencing CompTIA's own published N10-009 exam objectives
and PBQ guidance against what `netplus-pbq-practice` actually ships (confirmed
from `src/scenarios/index.ts`, `src/drills/index.ts`, and each scenario's
`scenario.ts`/`grader.ts`) and what the source lab write-up
(`docs/netplus-lab-material.md`, PBQs 1-10) describes but the app hasn't built
yet. Primary sources are CompTIA's own pages/PDF; anything else is marked
**(secondary)**.

## 1. CompTIA's official domains and weightings

Source: [CompTIA Network+ N10-009 Certification Exam: Exam Objectives,
Version 4.0](https://comptiacdn.azureedge.net/webcontent/docs/default-source/exam-objectives/comptia-network-n10-009-exam-objectives-(4-0)-(1).pdf)
(official PDF, linked from
[comptia.org/en-us/certifications/network/](https://www.comptia.org/en-us/certifications/network/)).
90 questions max, 90 minutes, mix of multiple-choice and PBQs.

| Domain | Weight |
|---|---|
| 1.0 Networking Concepts | 23% |
| 2.0 Network Implementation | 20% |
| 3.0 Network Operations | 19% |
| 4.0 Network Security | 14% |
| 5.0 Network Troubleshooting | 24% |

Sub-objectives (condensed from the PDF; each top-level objective's bulleted
examples aren't exhaustive per CompTIA's own disclaimer):

**1.0 Networking Concepts**
- 1.1 OSI model layers 1-7
- 1.2 Networking appliances/applications/functions — router, switch,
  firewall, IDS/IPS, load balancer, proxy, NAS, SAN, AP/controller, CDN,
  **VPN**, **QoS**, TTL
- 1.3 Cloud concepts and connectivity — NFV, VPC, security groups/lists,
  cloud gateways, VPN/Direct Connect, public/private/hybrid, SaaS/IaaS/PaaS,
  scalability/elasticity/multitenancy
- 1.4 Common ports, protocols, services, traffic types (FTP, SSH, DNS, DHCP,
  HTTP(S), SNMP, LDAP(S), SMB, syslog, SQL, RDP, SIP; ICMP/TCP/UDP/GRE/IPSec;
  unicast/multicast/anycast/broadcast)
- 1.5 Transmission media and transceivers — wireless (802.11, cellular,
  satellite), wired (802.3, fiber modes, DAC, coax), SFP/QSFP, connector types
- 1.6 Network topologies/architectures — mesh, hybrid, star, spine-and-leaf,
  point-to-point, three-tier (core/distribution/access), collapsed core,
  north-south/east-west traffic
- 1.7 IPv4 addressing — public/private, APIPA, RFC1918, loopback, **VLSM**,
  CIDR, address classes
- 1.8 Evolving use cases — **SDN/SD-WAN**, **VXLAN**, **zero trust
  architecture (ZTA)**, SASE/SSE, infrastructure as code, **IPv6
  addressing** (exhaustion, tunneling, dual stack, NAT64)

**2.0 Network Implementation**
- 2.1 Routing — static/dynamic (BGP, EIGRP, OSPF), route selection
  (administrative distance, prefix length, metric), NAT/PAT, **FHRP**, VIP,
  subinterfaces
- 2.2 Switching — VLANs, SVI, native/voice VLAN, 802.1Q tagging, link
  aggregation, speed/duplex, **spanning tree**, MTU/jumbo frames
- 2.3 Wireless devices/technologies — channels/channel width/non-overlapping
  channels, 2.4/5/6 GHz, band steering, SSID/BSSID/ESSID, mesh/ad
  hoc/infrastructure, WPA2/WPA3, captive portals, PSK vs. Enterprise,
  directional vs. omni antennas, autonomous vs. lightweight APs
- 2.4 Physical installation factors — IDF/MDF, rack size, cabling/patch
  panels, UPS/PDU/power load/voltage, humidity/fire suppression/temperature

**3.0 Network Operations**
- 3.1 Organizational processes — documentation (diagrams, rack/cable maps,
  asset inventory, IPAM, SLA, wireless survey), life-cycle management
  (EOL/EOS), change/configuration management
- 3.2 Network monitoring — SNMP (traps, MIB, v2c/v3, community strings), flow
  data, packet capture, baseline metrics/anomaly alerting, log aggregation
  (syslog, SIEM), API integration, port mirroring, network discovery
- 3.3 Disaster recovery — RPO/RTO/MTTR/MTBF, cold/warm/hot sites,
  active-active/active-passive, tabletop/validation testing
- 3.4 IPv4/IPv6 network services — DHCP (reservations, scope, lease,
  exclusions, relay), SLAAC, DNS (DNSSEC, DoH/DoT, record types A/AAAA/CNAME/
  MX/TXT/NS/PTR, zone types), NTP/PTP/NTS
- 3.5 Network access/management methods — site-to-site/client-to-site
  **VPN** (clientless, split/full tunnel), SSH/GUI/API/console, jump box,
  in-band vs. out-of-band

**4.0 Network Security**
- 4.1 Basic security concepts — encryption (in transit/at rest),
  certificates/PKI, **IAM/AAA** (MFA, SSO, **RADIUS**, LDAP, SAML,
  **TACACS+**), geofencing, physical security, honeypot/honeynet, CIA triad,
  PCI DSS/GDPR, segmentation for IoT/IIoT/SCADA/ICS/OT/guest/BYOD
- 4.2 Attack types — DoS/DDoS, VLAN hopping, MAC flooding, ARP/DNS
  poisoning/spoofing, rogue DHCP/AP, evil twin, on-path, social engineering,
  malware
- 4.3 Security features/defenses — device hardening, NAC (port security,
  **802.1X**, MAC filtering), key management, ACL/URL/content filtering,
  trusted/untrusted zones, screened subnet

**5.0 Network Troubleshooting**
- 5.1 Troubleshooting methodology (identify → theory → test → plan →
  implement → verify → document)
- 5.2 Cabling/physical interface issues — cable type mismatches, signal
  degradation, CRC/runts/giants/drops, err-disabled/admin-down/suspended,
  PoE issues, transceiver mismatch
- 5.3 Network service issues — STP (loops, root bridge, port roles/states),
  incorrect VLAN assignment, ACLs, route selection/default routes, address
  pool exhaustion, incorrect gateway/IP/mask, duplicate IP
- 5.4 Performance issues — congestion/bottlenecking, bandwidth/throughput,
  latency, packet loss, jitter, wireless interference/channel overlap,
  roaming
- 5.5 Tools/protocols — protocol analyzer, CLI (ping, tracert/traceroute,
  nslookup, dig, tcpdump, netstat, ip/ifconfig/ipconfig, arp), nmap,
  LLDP/CDP, hardware tools (toner, cable tester, taps, Wi-Fi analyzer,
  visual fault locator), basic device `show` commands

## 2. What CompTIA itself publishes about PBQs

Primary sources:
[Performance-Based Questions
Overview](https://www.comptia.org/en-us/resources/test-policies/exam-development/performance-based-questions-explained/)
and [What Is a Performance-Based
Question?](https://www.comptia.org/en-us/blog/what-is-a-performance-based-question/)
(both comptia.org).

CompTIA documents exactly **two PBQ categories**, and nothing more granular
than that — no public breakdown of "VLAN PBQs" vs. "ACL PBQs" vs.
"subnetting PBQs" exists on comptia.org:

- **Simulations** — "replicate tools or systems (firewalls, networks,
  terminals, operating systems)" with limited functionality, but "allow for
  multiple possible responses or paths." They carry a reset button and can be
  skipped and revisited. Partial credit may be given.
- **Virtual environments** — run full real operating systems/software;
  cannot be skipped once started, and "all manner of incorrect steps or paths
  may be pursued."

CompTIA states Network+ is one of the certifications that uses **simulation**
PBQs (not virtual-environment ones). Both pages say PBQs exist to test
whether a candidate can "solve problems in real-world settings," i.e.
hands-on task execution rather than recall — which is consistent with this
app's premise of a simulated IOS CLI with a ticket and a grader.

**CompTIA does not publish, on its own domain, a content taxonomy of PBQ
types specific to N10-009** (no official list of "subnetting PBQ,"
"topology-drag PBQ," etc.). Secondary/training-provider sources (destcert,
totalsem, and several newer SEO-style exam-prep blogs surfaced in search)
describe recurring PBQ patterns informally — port/protocol matching,
"fix the broken config," packet-path tracing, subnetting fill-ins, ACL/
firewall-rule ordering, and reading command-line/`show` output — but these
are candidate/instructor folklore from past exam experience, not CompTIA
statements, and should be weighted accordingly. **(secondary)**

## 3. Cross-reference: app coverage vs. objectives

### Shipped scenarios (`src/scenarios/index.ts`)

| Scenario | Objective(s) hit |
|---|---|
| `vlan-fix` (wrong access VLAN) | 2.2 (VLAN/port config), 5.3 (incorrect VLAN assignment) |
| `trunk-mismatch` (802.1Q native/allowed-VLAN trap) | 2.2 (802.1Q tagging, native VLAN), 5.3 |
| `switch-port-triage` (err-disable, admin-down, port security) | 4.3 (NAC/port security), 5.2 (port status, interface counters) |
| `branch-default-route` (missing default route) | 2.1 (static routing, route selection), 5.3 (route selection/default routes) |
| `guest-acl` (named extended ACL, sequence numbers) | 4.3 (ACL), 1.4 (DNS/HTTP/HTTPS ports) |
| `vet-dhcp` (DHCP pool/exclusion/DNS A record) | 3.4 (DHCP scope/exclusions, DNS record types), 5.3 (address pool exhaustion) |

### Command drills (`src/drills/commandMuscleMemory.ts`)

Covers 5.5 directly: `ping`, `tracert`/`traceroute`, `nslookup`, `dig`,
`netstat`, `ip`/`ifconfig`/`ipconfig`, `arp`, `nmap`, plus Cisco `show`
commands (`show mac address-table`, `show vlan brief`). It does **not**
include OSI-layer matching, port-number matching, or cable/connector-type
identification, even though the source doc
(`docs/network-commands-muscle-memory.md`) mentions cable tools — those stay
prose-only, not quizzed.

### Planned-but-unbuilt, per the source lab write-up

`docs/netplus-lab-material.md` functions as this project's de facto spec —
there's no separate roadmap doc. Checking it against `src/scenarios/index.ts`
confirms three of its ten PBQs have no in-app scenario or drill at all:

| Lab PBQ | Content | Objective(s) | Confirmed unbuilt |
|---|---|---|---|
| PBQ 3 (Brightwater Clinic) | Five-host ping-ladder diagnosis — wrong mask, wrong gateway, wrong DNS, APIPA | 5.3 (incorrect gateway/IP/mask), 1.7 | Yes — no scenario id matches |
| PBQ 6 (Quillmir Library) | VLSM subnet-table fill-in | 1.7 (VLSM) | Yes |
| PBQ 9 (Talis Ridge) | Monitoring-console reading (utilization/CRC/jitter/flap vs. baseline) | 3.2 (monitoring), 5.4 (performance) | Yes |

One more gap the task description didn't flag, found only by reading the
source doc: **PBQ 8 (Gwing Cove Marina)** — security-zone placement
(DMZ/trusted LAN) plus wireless SSID/encryption/channel/band-steering
answers — is also fully written up in `netplus-lab-material.md` but has
**no** in-app scenario, drill, or documented plan to build one. It isn't
mentioned in the task's "planned but unbuilt" list, so it's an additional,
previously-untracked gap covering 4.3 (zones) and 2.3 (wireless).

### Objectives with no exercise anywhere (shipped or planned)

Checked each flagged topic area against the objectives list above and the
full scenario/drill set:

| Topic | In objectives? | Covered (shipped/planned)? | CLI-simulatable or quiz/diagram-better? |
|---|---|---|---|
| Wireless config/channel planning | 2.3 | Written up in lab material PBQ 8 only — not built, not tracked | Not CLI — IOS terminal doesn't model APs/RF; needs a non-CLI "pick the channel/SSID settings" exercise, same lane as the planned monitoring console |
| IPv6 addressing/configuration | 1.8, 3.4 | **No** — absent everywhere | Partially CLI-simulatable (`ipv6 address`, SLAAC on a router) but the dual-stack/NAT64/tunneling concepts need a quiz, not a terminal |
| SDN/virtualization, VXLAN, IaC, zero trust | 1.8 | **No** — absent everywhere | Not CLI-simulatable in an IOS terminal (these are architecture/concept objectives); quiz mode fits best |
| Cloud connectivity models (VPC, gateways, SaaS/IaaS/PaaS) | 1.3 | **No** — absent everywhere | Not CLI-simulatable; quiz/diagram exercise |
| VPN types (site-to-site, client-to-site, split/full tunnel) | 1.2, 3.5 | **No** — absent everywhere | Partially CLI-simulatable (a router `crypto`/tunnel config stub) but likely higher-value as a quiz given Cisco VPN CLI is deep and low PBQ yield |
| Zero trust / AAA / 802.1X | 1.8, 4.1, 4.3 | **No** — absent everywhere | 802.1X/NAC port config is CLI-simulatable (`authentication port-control auto` style); AAA concepts (RADIUS/TACACS+/SSO) are better as quiz |
| Firewall rule concepts beyond ACLs (zones, URL/content filtering) | 4.3 | Zones written up in lab material PBQ 8 only — not built | The ACL engine already exists; a zone-based or ASA-style scenario is a natural CLI extension, closer to what's shipped than most other gaps |
| QoS | 1.2 | **No** — absent everywhere | Mostly conceptual at Network+ depth; quiz-appropriate |
| HSRP/VRRP (FHRP) / STP | 2.1, 2.2, 5.3 | **No** — absent everywhere | Strongly CLI-simulatable — both are classic IOS `show` + config scenarios (`show standby`, `show spanning-tree`) and fit the existing engine's pattern closely |

Additional objectives with no exercise that the task prompt didn't ask about
but are worth flagging: 1.1 OSI model, 1.5 transmission media/connectors,
1.6 topologies/architectures, 2.4 physical installation factors, 3.1
documentation/change management, 3.3 disaster recovery, 4.2 attack types
(VLAN hopping, ARP/DNS spoofing, evil twin, etc.). Most of these are
conceptual/recall objectives that fit the quiz lane rather than the CLI lane.

## 4. Recommended build order

1. **HSRP/VRRP + STP scenario** — highest-value gap: both sit inside
   2.0 Network Implementation (20%) and 5.0 Network Troubleshooting (24%,
   the single biggest domain), and the existing IOS engine already models
   interfaces/VLANs closely enough that `show standby`/`show spanning-tree`
   triage is a natural extension, not a new UI.
2. **VLSM subnet-table fill-in** (PBQ 6) — already fully specced in
   `netplus-lab-material.md`, zero new content to write, and subnetting is
   widely reported (secondary sources) as one of the most-tested PBQ
   patterns on this exam; closes a 1.7 gap cheaply.
3. **Ping-ladder / host-IP diagnosis exercise** (PBQ 3) — also fully
   specced already, covers 5.3's incorrect-gateway/mask/DNS/APIPA bullets
   directly, and 5.0 is the largest single domain (24%) — this and the
   switch-port-triage scenario are the two most exam-aligned tickets in the
   whole lab set.
4. **Monitoring-console reading exercise** (PBQ 9) — covers 3.2 (19%
   domain) and 5.4 jitter/latency/packet-loss, both explicitly named
   objectives with zero current coverage; needs new non-CLI UI but the
   content is already written.
5. **Zone-based firewall / wireless-settings exercise** (PBQ 8) — lower
   priority than the above since it blends two different objective areas
   (4.3 zones, 2.3 wireless) into one PBQ; worth splitting into two smaller
   exercises (an ASA-style zone scenario reusing the ACL engine, and a
   quiz-style wireless-settings picker) rather than building it as written.
6. **802.1X / NAC port-auth scenario** — natural next CLI scenario once the
   above are done; extends the existing switch-port-triage pattern into
   4.1/4.3 territory that's currently untouched.
7. **IPv6 addressing quiz/fill-in module** — note this is 1.8/3.4 content
   that's completely absent; lower priority only because it needs new
   quiz infrastructure for addressing math rather than reusing the IOS
   engine, but it closes a real, zero-coverage gap in the biggest
   concepts domain (1.0, 23%).

## Sources

- [CompTIA Network+ N10-009 Certification Exam: Exam Objectives, Version 4.0 (PDF)](https://comptiacdn.azureedge.net/webcontent/docs/default-source/exam-objectives/comptia-network-n10-009-exam-objectives-(4-0)-(1).pdf) — primary
- [CompTIA Network+ (Plus) Certification](https://www.comptia.org/en-us/certifications/network/) — primary
- [What Is on the CompTIA Network+ Exam?](https://www.comptia.org/en-us/blog/what-is-on-the-comptia-network-exam/) — primary
- [Performance-Based Questions Overview](https://www.comptia.org/en-us/resources/test-policies/exam-development/performance-based-questions-explained/) — primary
- [What Is a Performance-Based Question?](https://www.comptia.org/en-us/blog/what-is-a-performance-based-question/) — primary
- Assorted N10-009 exam-prep blogs (destcert, totalsem, and other training-content sites surfaced via search) describing informal PBQ-type folklore — secondary, used only for color in section 2, not as a source of fact
