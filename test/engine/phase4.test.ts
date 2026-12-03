import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function runOutput(device: DeviceState, line: string): string[] {
  return applyCommand(device, line).output.map((o) => o.text);
}

function freshSwitch(): DeviceState {
  return createDevice({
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
        name: "Vlan1",
        mode: "access",
        accessVlan: 1,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
    ],
  });
}

describe("basic device setup", () => {
  it("sets hostname, enable secret, password encryption, and a motd banner", ({ expect }) => {
    expect.assertions(4);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "hostname SW1",
      "enable secret MyPassword",
      "service password-encryption",
      "banner motd #Authorized access only#",
    ]);
    expect(device.hostname).toBe("SW1");
    expect(device.running.enableSecret).toBe("MyPassword");
    expect(device.running.passwordEncryption).toBe(true);
    expect(device.running.bannerMotd).toBe("Authorized access only");
  });

  it("configures a management IP on the VLAN 1 SVI and a default gateway", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface vlan1",
      "ip address 192.168.1.2 255.255.255.0",
      "exit",
      "ip default-gateway 192.168.1.1",
    ]);
    expect(device.running.interfaces["Vlan1"].ipAddress).toEqual({
      address: "192.168.1.2",
      mask: "255.255.255.0",
    });
    expect(device.running.defaultGateway).toBe("192.168.1.1");
  });
});

describe("SSH remote access setup", () => {
  it("refuses to generate RSA keys before a domain name is set — real IOS behavior", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable", "conf t"]);
    const output = runOutput(device, "crypto key generate rsa");
    expect(output[0]).toBe("% Please define a domain-name first.");
  });

  it("generates RSA keys once a domain name is set", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "ip domain-name lab.local",
      "crypto key generate rsa",
    ]);
    expect(device.running.domainName).toBe("lab.local");
    expect(device.running.cryptoKeyGenerated).toBe(true);
  });

  it("creates a local user and restricts vty access to SSH with local login", ({ expect }) => {
    expect.assertions(3);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "username admin secret MyPassword",
      "line vty 0 15",
      "transport input ssh",
      "login local",
    ]);
    expect(device.running.users).toEqual({ admin: "MyPassword" });
    expect(device.running.vtyTransportInput).toBe("ssh");
    expect(device.running.vtyLoginLocal).toBe(true);
  });
});

describe("interface hygiene", () => {
  it("sets description, speed, and duplex on an interface", ({ expect }) => {
    expect.assertions(3);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "description Printer-Warehouse",
      "speed 100",
      "duplex full",
    ]);
    const iface = device.running.interfaces["GigabitEthernet1/0/1"];
    expect(iface.description).toBe("Printer-Warehouse");
    expect(iface.speed).toBe("100");
    expect(iface.duplex).toBe("full");
  });

  it("enables spanning-tree portfast and bpduguard on an access port", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "spanning-tree portfast",
      "spanning-tree bpduguard enable",
    ]);
    const iface = device.running.interfaces["GigabitEthernet1/0/1"];
    expect(iface.spanningTreePortfast).toBe(true);
    expect(iface.spanningTreeBpduGuard).toBe(true);
  });

  it("configures port-security with a maximum and a violation action", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport port-security",
      "switchport port-security maximum 2",
      "switchport port-security violation shutdown",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].portSecurity).toEqual({
      enabled: true,
      maximum: 2,
      violation: "shutdown",
    });
  });
});

describe("show version and show cdp neighbors", () => {
  it("show version includes the hostname", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable"]);
    const output = runOutput(device, "show version").join("\n");
    expect(output).toContain("Switch uptime");
  });

  it("show cdp neighbors lists configured neighbors", ({ expect }) => {
    expect.assertions(1);
    const device = createDevice({
      hostname: "SW1",
      interfaces: [],
      cdpNeighbors: [
        {
          deviceId: "SW2",
          localInterface: "Gig 1/0/24",
          capability: "S",
          platform: "WS-C2960",
          remoteInterface: "Gig 1/0/1",
        },
      ],
    });
    const output = runOutput(run(device, ["enable"]), "show cdp neighbors").join("\n");
    expect(output).toContain("SW2");
  });
});
