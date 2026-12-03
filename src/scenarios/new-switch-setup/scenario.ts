import type { DeviceInit } from "../../engine";
import type { Scenario } from "../types";

const switchDevice: DeviceInit = {
  // Factory default hostname — this unit has never been configured.
  hostname: "Switch",
  interfaces: [
    {
      name: "GigabitEthernet1/0/1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      // The management SVI — "interface vlan1" (no space), same as any other interface.
      name: "Vlan1",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
  ],
  cdpNeighbors: [
    {
      deviceId: "R-CAFE",
      localInterface: "Gig 1/0/24",
      capability: "R",
      platform: "C1100",
      remoteInterface: "Gig 0/1",
    },
  ],
};

export const newSwitchSetupScenario: Scenario = {
  id: "new-switch-setup",
  title: "Driftwood Café — the replacement switch is still at factory defaults",
  ticket:
    "Driftwood Café's old access switch died overnight and got swapped for a spare — but the " +
    'spare is still completely unconfigured (hostname "Switch", no passwords, no remote ' +
    "access at all). Before it can go live: give it an identity and basic protections, get it " +
    "reachable for remote management over SSH only (never Telnet), and finish configuring the " +
    "counter kiosk's port (Gi1/0/1) the way the rest of the café's end-user ports are set up. " +
    "Management network is 192.168.1.0/24; the switch should be 192.168.1.2 with gateway " +
    '192.168.1.1; domain is cafe.local; local admin account is "admin" / "CafeAdmin!1".',
  checklist: [
    "Rename the switch to SW-CAFE1",
    "Set an enable secret so privileged mode is actually protected",
    "Turn on service password-encryption",
    "Add a warning banner (banner motd)",
    "Give Vlan1 the management IP 192.168.1.2/255.255.255.0, and set the default gateway to 192.168.1.1",
    "Set the domain name to cafe.local, THEN generate the RSA keys (order matters)",
    'Create the local admin account, then lock vty access to SSH only with local login — not Telnet, not "transport input all"',
    "On Gi1/0/1: add a description, set speed 100 / duplex full, and enable spanning-tree portfast + bpduguard (it's an end-user port, not a switch uplink)",
    "Save everything so it survives a reload",
  ],
  hints: [
    'Start in global config: hostname, then "enable secret <password>", then "service password-encryption", then "banner motd #...#".',
    'The management IP goes under "interface vlan1" (one word, no space) — this switch does the actual routing nowhere, so "ip default-gateway" (not "ip route") is how it reaches other subnets.',
    '"crypto key generate rsa" will fail with "% Please define a domain-name first." if you haven\'t set "ip domain-name" yet — order matters here.',
    '"username admin secret CafeAdmin!1" creates the account; then "line vty 0 15" followed by "transport input ssh" and "login local" locks remote access down to SSH with that account.',
    '"transport input all" or leaving Telnet enabled both pass a casual glance but fail the real security requirement — it has to be "ssh" specifically.',
    'Gi1/0/1\'s hygiene commands all run in interface config mode: "description ...", "speed 100", "duplex full", "spanning-tree portfast", "spanning-tree bpduguard enable".',
    'Don\'t forget "copy running-config startup-config" (or "write memory") at the end.',
  ],
  devices: { "SW-CAFE1": switchDevice },
  topology: {
    nodes: [
      { id: "SW-CAFE1", label: "SW-CAFE1\n(factory default)", kind: "switch", x: 220, y: 120 },
      { id: "R-CAFE", label: "R-CAFE", kind: "router", x: 220, y: 20 },
      { id: "PC-Kiosk", label: "PC-Kiosk\nGi1/0/1", kind: "pc", x: 60, y: 200 },
      { id: "Admin-Laptop", label: "Admin laptop\n(remote SSH)", kind: "pc", x: 380, y: 200 },
    ],
    links: [
      { from: "SW-CAFE1", to: "R-CAFE", label: "Gi1/0/24" },
      { from: "SW-CAFE1", to: "PC-Kiosk", label: "Gi1/0/1" },
      { from: "R-CAFE", to: "Admin-Laptop" },
    ],
  },
};
