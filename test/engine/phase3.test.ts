import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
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
    ],
  });
}

function freshSwitch(): DeviceState {
  return createDevice({
    hostname: "SW1",
    interfaces: [
      {
        name: "GigabitEthernet1/0/1",
        mode: "access",
        accessVlan: 10,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
    ],
  });
}

describe("HSRP (standby)", () => {
  it("configures a virtual IP, priority, and preempt on an interface", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "interface gi0/0",
      "standby 1 ip 10.0.0.1",
      "standby 1 priority 150",
      "standby 1 preempt",
    ]);
    expect(device.running.interfaces["GigabitEthernet0/0"].standby).toEqual({
      group: 1,
      vip: "10.0.0.1",
      priority: 150,
      preempt: true,
    });
  });

  it("shows configured HSRP groups", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "interface gi0/0",
      "standby 1 ip 10.0.0.1",
      "standby 1 priority 150",
      "end",
    ]);
    const { output } = applyCommand(device, "show standby");
    expect(output.some((l) => l.text.includes("Priority 150"))).toBe(true);
  });
});

describe("spanning-tree priority", () => {
  it("sets per-VLAN bridge priority", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable", "conf t", "spanning-tree vlan 10 priority 4096"]);
    expect(device.running.spanningTreePriority[10]).toBe(4096);
  });

  it("shows the configured priority", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "spanning-tree vlan 10 priority 4096",
      "end",
    ]);
    const { output } = applyCommand(device, "show spanning-tree");
    expect(output.some((l) => l.text.includes("4096"))).toBe(true);
  });
});

describe("802.1X port-control", () => {
  it("sets authentication port-control on an interface", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "authentication port-control auto",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].dot1xPortControl).toBe("auto");
  });

  it("accepts dot1x and aaa no-op commands without erroring", ({ expect }) => {
    expect.assertions(1);
    const { output } = applyCommand(
      run(freshSwitch(), ["enable", "conf t"]),
      "dot1x system-auth-control",
    );
    expect(output).toHaveLength(0);
  });
});
