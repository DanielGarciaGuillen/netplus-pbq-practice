import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeTrunkMismatch } from "@/scenarios/trunk-mismatch/grader";
import { trunkMismatchScenario } from "@/scenarios/trunk-mismatch/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshDevices(): Record<string, DeviceState> {
  return {
    "SW-TAPROOM": createDevice(trunkMismatchScenario.devices["SW-TAPROOM"]),
    "SW-BREWHOUSE": createDevice(trunkMismatchScenario.devices["SW-BREWHOUSE"]),
  };
}

const FIX_LINES = [
  "enable",
  "conf t",
  "interface gi1/0/24",
  "switchport mode trunk",
  "switchport trunk native vlan 99",
  "switchport trunk allowed vlan 10,20,99",
  "end",
  "copy running-config startup-config",
];

describe("gradeTrunkMismatch", () => {
  it("fails on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeTrunkMismatch(freshDevices());
    expect(result.passed).toBe(false);
  });

  it("fails the allowed-vlan check when the range trap is used instead of commas", ({ expect }) => {
    expect.assertions(2);
    const devices = freshDevices();
    devices["SW-TAPROOM"] = run(devices["SW-TAPROOM"], [
      "enable",
      "conf t",
      "interface gi1/0/24",
      "switchport mode trunk",
      "switchport trunk native vlan 99",
      "switchport trunk allowed vlan 10-20,99",
      "end",
      "copy running-config startup-config",
    ]);
    devices["SW-BREWHOUSE"] = run(devices["SW-BREWHOUSE"], FIX_LINES);
    const result = gradeTrunkMismatch(devices);
    const allowed = result.checks.find((c) => c.id === "SW-TAPROOM-allowed-vlans");
    expect(allowed?.pass).toBe(false);
    expect(result.passed).toBe(false);
  });

  it("passes once both ends are correctly trunked, native-99, allowed 10,20,99 and saved", ({
    expect,
  }) => {
    expect.assertions(1);
    const devices = freshDevices();
    devices["SW-TAPROOM"] = run(devices["SW-TAPROOM"], FIX_LINES);
    devices["SW-BREWHOUSE"] = run(devices["SW-BREWHOUSE"], FIX_LINES);
    const result = gradeTrunkMismatch(devices);
    expect(result.passed).toBe(true);
  });
});
