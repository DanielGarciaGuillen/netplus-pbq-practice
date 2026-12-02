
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
