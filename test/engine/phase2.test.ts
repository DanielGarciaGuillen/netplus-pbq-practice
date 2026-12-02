import { describe, it } from "vitest";

import { applyCommand, applyPhysicalAction, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshRouter(): DeviceState {
  return createDevice({
    hostname: "R1",
    interfaces: [
      {
        name: "GigabitEthernet0/0",
        mode: "access",
        accessVlan: 1,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
      {
        name: "GigabitEthernet0/1",
        mode: "access",
        accessVlan: 1,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
    ],
    routes: [{ network: "10.10.0.0", mask: "255.255.0.0", nextHop: "172.16.99.1" }],
  });
}

function freshSwitchWithErrDisable(): DeviceState {
  return createDevice({
    hostname: "SW1",
    interfaces: [
      {
        name: "GigabitEthernet1/0/8",
        mode: "access",
        accessVlan: 1,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
    ],
    operStatus: {
      "GigabitEthernet1/0/8": { errDisabled: true, portSecurityCauseCleared: false },
    },
  });
}

describe("ip route", () => {
  it("adds a static route to running-config", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), ["enable", "conf t", "ip route 0.0.0.0 0.0.0.0 203.0.113.1"]);
    expect(device.running.routes).toContainEqual({
      network: "0.0.0.0",
      mask: "0.0.0.0",
      nextHop: "203.0.113.1",
    });
  });

  it("reports gateway of last resort once a default route exists", ({ expect }) => {
    expect.assertions(2);
    const before = run(freshRouter(), ["enable", "show ip route"]);
    expect(before.history).toContain("show ip route");
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
      "end",
    ]);
    const { output } = applyCommand(device, "show ip route");
    expect(output.some((l) => l.text.includes("Gateway of last resort is 203.0.113.1"))).toBe(true);
  });

  it("shows gateway of last resort is not set when there's no default route", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), ["enable"]);
    const { output } = applyCommand(device, "show ip route");
    expect(output.some((l) => l.text.includes("Gateway of last resort is not set"))).toBe(true);
  });
});

describe("DHCP pool configuration", () => {
  it("creates a named pool and configures it", ({ expect }) => {
    expect.assertions(3);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip dhcp pool STAFF",
      "network 10.70.10.0 255.255.255.0",
      "default-router 10.70.10.1",
      "dns-server 10.70.10.5",
    ]);
    const pool = device.running.dhcpPools.STAFF;
    expect(pool.network).toEqual({ address: "10.70.10.0", mask: "255.255.255.0" });
    expect(pool.defaultRouter).toBe("10.70.10.1");
    expect(pool.dnsServer).toBe("10.70.10.5");
  });

  it("pool names are case-sensitive — a different case creates a new, empty pool", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip dhcp pool EXAM",
      "default-router 10.70.20.1",
      "exit",
      "ip dhcp pool exam",
    ]);
    expect(device.running.dhcpPools.EXAM.defaultRouter).toBe("10.70.20.1");
    expect(device.running.dhcpPools.exam).toEqual({});
  });

  it("ip dhcp excluded-address adds a range, and no removes it", ({ expect }) => {
    expect.assertions(2);
    const withRange = run(freshRouter(), [
      "enable",
      "conf t",
      "ip dhcp excluded-address 10.70.20.1 10.70.20.253",
    ]);
    expect(withRange.running.dhcpExcluded).toContainEqual({
      start: "10.70.20.1",
      end: "10.70.20.253",
    });
    const removed = run(withRange, ["no ip dhcp excluded-address 10.70.20.1 10.70.20.253"]);
    expect(removed.running.dhcpExcluded).toHaveLength(0);
  });
});

describe("ACL configuration", () => {
  function routerWithAcl(): DeviceState {
    return createDevice({
      hostname: "R-CORE",
      interfaces: [
        {
          name: "GigabitEthernet0/0",
          mode: "access",
          accessVlan: 1,
          trunkNativeVlan: 1,
          trunkAllowedVlans: [],
          shutdown: false,
        },
      ],
      acls: {
        "guest-in": [
          { seq: 10, action: "deny", matchText: "ip 10.50.0.0 0.0.3.255 10.0.0.0 0.255.255.255" },
          { seq: 20, action: "permit", matchText: "udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53" },
          { seq: 30, action: "deny", matchText: "ip 10.50.2.0 0.0.1.255 any" },
        ],
      },
    });
  }

  it("inserts a new rule at a lower sequence number, keeping rules sorted", ({ expect }) => {
    expect.assertions(1);
    const device = run(routerWithAcl(), [
      "enable",
      "conf t",
      "ip access-list extended guest-in",
      "5 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53",
    ]);
    expect(device.running.acls["guest-in"].map((r) => r.seq)).toEqual([5, 10, 20, 30]);
  });

  it("no <seq> removes a rule", ({ expect }) => {
    expect.assertions(1);
    const device = run(routerWithAcl(), [
      "enable",
      "conf t",
      "ip access-list extended guest-in",
      "no 30",
    ]);
    expect(device.running.acls["guest-in"].map((r) => r.seq)).toEqual([10, 20]);
  });

  it("never requires deleting the broad deny rule to fix DNS", ({ expect }) => {
    expect.assertions(1);
    const device = run(routerWithAcl(), [
      "enable",
      "conf t",
      "ip access-list extended guest-in",
      "5 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53",
      "no 20",
      "no 30",
    ]);
    expect(device.running.acls["guest-in"].find((r) => r.seq === 10)).toBeTruthy();
  });
});

describe("err-disabled trap", () => {
  it("no shutdown alone does not clear err-disabled", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitchWithErrDisable(), [
      "enable",
      "conf t",
      "interface gi1/0/8",
      "shutdown",
      "no shutdown",
    ]);
    expect(device.operStatus["GigabitEthernet1/0/8"].errDisabled).toBe(true);
  });

  it("clears once the real-world cause is removed and the port is bounced", ({ expect }) => {
    expect.assertions(1);
    let device = applyPhysicalAction(
      freshSwitchWithErrDisable(),
      "GigabitEthernet1/0/8",
      "clear-port-security-cause",
    );
    device = run(device, ["enable", "conf t", "interface gi1/0/8", "shutdown", "no shutdown"]);
    expect(device.operStatus["GigabitEthernet1/0/8"].errDisabled).toBe(false);
  });
});

describe("interface ip address", () => {
  it("sets and shows the interface's IP address", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "interface gi0/0",
      "ip address 203.0.113.2 255.255.255.252",
    ]);
    expect(device.running.interfaces["GigabitEthernet0/0"].ipAddress).toEqual({
      address: "203.0.113.2",
      mask: "255.255.255.252",
    });
  });
});
