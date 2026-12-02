import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeVlanFix } from "@/scenarios/vlan-fix/grader";
import { vlanFixScenario } from "@/scenarios/vlan-fix/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshSwitch(): DeviceState {
  return createDevice(vlanFixScenario.devices["SW-W1"]);
}

describe("gradeVlanFix", () => {
  it("fails everything on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeVlanFix({ "SW-W1": freshSwitch() });
    expect(result.passed).toBe(false);
  });

  it("fails the save check when the VLAN is fixed but not saved (the unsaved-config trap)", ({
    expect,
  }) => {
    expect.assertions(3);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/14",
      "switchport access vlan 40",
      "end",
    ]);
    const result = gradeVlanFix({ "SW-W1": device });
    const live = result.checks.find((c) => c.id === "printer-vlan-live");
    const saved = result.checks.find((c) => c.id === "printer-vlan-saved");
    expect(live?.pass).toBe(true);
    expect(saved?.pass).toBe(false);
    expect(result.passed).toBe(false);
  });

  it("passes once the VLAN is fixed and saved", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/14",
      "switchport access vlan 40",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeVlanFix({ "SW-W1": device });
    expect(result.passed).toBe(true);
  });
});
