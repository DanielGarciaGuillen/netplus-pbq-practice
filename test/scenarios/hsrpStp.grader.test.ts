import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeHsrpStp } from "@/scenarios/hsrp-stp/grader";
import { hsrpStpScenario } from "@/scenarios/hsrp-stp/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshDevices(): Record<string, DeviceState> {
  return Object.fromEntries(
    Object.entries(hsrpStpScenario.devices).map(([name, init]) => [name, createDevice(init)]),
  );
}

describe("gradeHsrpStp", () => {
  it("fails on the untouched starting state (backup active, wrong root)", ({ expect }) => {
    expect.assertions(1);
    const result = gradeHsrpStp(freshDevices());
    expect(result.passed).toBe(false);
  });

  it("passes once HSRP priorities, preempt, STP priorities, and saves are all fixed", ({
    expect,
  }) => {
    expect.assertions(1);
    const devices = freshDevices();
    devices["R-HQ-1"] = run(devices["R-HQ-1"], [
      "enable",
      "conf t",
      "interface gi0/1",
      "standby 1 priority 150",
      "standby 1 preempt",
      "end",
      "copy running-config startup-config",
    ]);
    devices["R-HQ-2"] = run(devices["R-HQ-2"], [
      "enable",
      "conf t",
      "interface gi0/1",
      "standby 1 priority 100",
      "end",
      "copy running-config startup-config",
    ]);
    devices["SW-ACCESS-1"] = run(devices["SW-ACCESS-1"], [
      "enable",
      "conf t",
      "spanning-tree vlan 10 priority 0",
      "end",
      "copy running-config startup-config",
    ]);
    devices["SW-ACCESS-2"] = run(devices["SW-ACCESS-2"], [
      "enable",
      "conf t",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeHsrpStp(devices);
    expect(result.passed).toBe(true);
  });
});
