import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import { prompt } from "@/engine/modes";
import { ERR_INCOMPLETE_COMMAND, ERR_INVALID_INPUT, type DeviceState } from "@/engine/types";

function freshDevice(): DeviceState {
  return createDevice({
    hostname: "SW1",
    vlans: [{ id: 10, name: "OFFICE" }],
    interfaces: [
      {
        name: "GigabitEthernet1/0/1",
        mode: "access",
        accessVlan: 10,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
      {
        name: "GigabitEthernet1/0/2",
        mode: "access",
        accessVlan: 10,
        trunkNativeVlan: 1,
        trunkAllowedVlans: [],
        shutdown: false,
      },
    ],
  });
}

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

describe("mode transitions and prompts", () => {
  it("starts in user EXEC", ({ expect }) => {
    expect.assertions(1);
    expect(prompt(freshDevice())).toBe("SW1>");
  });

  it("moves through enable, configure terminal, and interface", ({ expect }) => {
    expect.assertions(3);
    let device = freshDevice();
    device = applyCommand(device, "enable").device;
    expect(prompt(device)).toBe("SW1#");
    device = applyCommand(device, "conf t").device;
    expect(prompt(device)).toBe("SW1(config)#");
    device = applyCommand(device, "interface gi1/0/1").device;
    expect(prompt(device)).toBe("SW1(config-if)#");
  });

  it("returns to privileged EXEC on end", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable", "conf t", "interface gi1/0/1", "end"]);
    expect(prompt(device)).toBe("SW1#");
  });

  it("shows a config-if-range prompt for interface range", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable", "conf t", "interface range gi1/0/1 - 2"]);
    expect(prompt(device)).toBe("SW1(config-if-range)#");
  });
});

describe("command abbreviation", () => {
  it("accepts 'conf t' for 'configure terminal'", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable", "conf t"]);
    expect(device.mode).toBe("global-config");
  });

  it("accepts 'sh run' for 'show running-config'", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable"]);
    const { output } = applyCommand(device, "sh run");
    expect(output.some((line) => line.text.includes("hostname SW1"))).toBe(true);
  });

  it("accepts 'int gi1/0/1' for 'interface GigabitEthernet1/0/1'", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable", "conf t", "int gi1/0/1"]);
    expect(device.activeInterfaces).toEqual(["GigabitEthernet1/0/1"]);
  });
});

describe("show interfaces <name> vs show interfaces <name> switchport", () => {
  it("shows line/protocol status, not switchport info, with no keyword", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshDevice(), ["enable"]);
    const { output } = applyCommand(device, "show interfaces gi1/0/1");
    const text = output.map((l) => l.text).join("\n");
    expect(text).toContain("line protocol is up");
    expect(text).not.toContain("Administrative Mode");
  });

  it("shows switchport info only when the switchport keyword is given", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable"]);
    const { output } = applyCommand(device, "show interfaces gi1/0/1 switchport");
    expect(output.some((l) => l.text.includes("Administrative Mode"))).toBe(true);
  });
});

describe("IOS-style errors", () => {
  it("rejects an unknown command with the invalid-input marker, caret at the start", ({
    expect,
  }) => {
    expect.assertions(2);
    const { output } = applyCommand(freshDevice(), "frobnicate");
    expect(output).toHaveLength(1);
    expect(output[0]).toEqual({ kind: "error", text: ERR_INVALID_INPUT, caretOffset: 0 });
  });

  it("reports an incomplete command", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), ["enable", "conf t", "interface gi1/0/1"]);
    const { output } = applyCommand(device, "switchport access vlan");
    expect(output[0]).toEqual({ kind: "error", text: ERR_INCOMPLETE_COMMAND });
  });
});

describe("running-config vs startup-config vs reload", () => {
  it("changes running-config but leaves startup-config untouched until saved", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport access vlan 99",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].accessVlan).toBe(99);
    expect(device.startup.interfaces["GigabitEthernet1/0/1"].accessVlan).toBe(10);
  });

  it("copy running-config startup-config persists the change", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport access vlan 99",
      "end",
      "copy running-config startup-config",
    ]);
    expect(device.startup.interfaces["GigabitEthernet1/0/1"].accessVlan).toBe(99);
  });

  it("reload restores running-config from the last saved startup-config", ({ expect }) => {
    expect.assertions(2);
    let device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport access vlan 99",
      "end",
      "copy running-config startup-config",
      "conf t",
      "interface gi1/0/1",
      "switchport access vlan 5",
      "end",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].accessVlan).toBe(5);
    device = applyCommand(device, "reload").device;
    expect(device.running.interfaces["GigabitEthernet1/0/1"].accessVlan).toBe(99);
  });
});

describe("switchport trunk allowed vlan add/remove/except", () => {
  it("replaces the list by default", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport mode trunk",
      "switchport trunk allowed vlan 10,20",
      "switchport trunk allowed vlan 30",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].trunkAllowedVlans).toEqual([30]);
  });

  it("'add' appends to the existing list instead of replacing it", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport mode trunk",
      "switchport trunk allowed vlan 10,20",
      "switchport trunk allowed vlan add 30",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].trunkAllowedVlans).toEqual([
      10, 20, 30,
    ]);
  });

  it("'remove' removes only the given VLANs from the existing list", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "switchport mode trunk",
      "switchport trunk allowed vlan 10,20,30",
      "switchport trunk allowed vlan remove 20",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].trunkAllowedVlans).toEqual([10, 30]);
  });
});

describe("interface range", () => {
  it("applies a command to every interface in the range", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface range gi1/0/1 - 2",
      "switchport mode trunk",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].mode).toBe("trunk");
    expect(device.running.interfaces["GigabitEthernet1/0/2"].mode).toBe("trunk");
  });
});

describe("hopping between interfaces without exiting first", () => {
  it("lets 'interface X' switch context directly from inside another interface's config", ({
    expect,
  }) => {
    expect.assertions(2);
    const device = run(freshDevice(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "shutdown",
      "interface gi1/0/2",
      "shutdown",
    ]);
    expect(device.running.interfaces["GigabitEthernet1/0/1"].shutdown).toBe(true);
    expect(device.running.interfaces["GigabitEthernet1/0/2"].shutdown).toBe(true);
  });
});
