import { describe, it } from "vitest";

import { applyCommand, applyPhysicalAction, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeSwitchPortTriage } from "@/scenarios/switch-port-triage/grader";
import { switchPortTriageScenario } from "@/scenarios/switch-port-triage/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshSwitch(): DeviceState {
  return createDevice(switchPortTriageScenario.devices["SW-FRONT"]);
}

describe("gradeSwitchPortTriage", () => {
  it("fails everything on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeSwitchPortTriage({ "SW-FRONT": freshSwitch() });
    expect(result.passed).toBe(false);
  });

  it("fails Gi1/0/8 if no shutdown is tried without clearing the real-world cause first", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/8",
      "shutdown",
      "no shutdown",
    ]);
    const result = gradeSwitchPortTriage({ "SW-FRONT": device });
    const check = result.checks.find((c) => c.id === "printer-port");
    expect(check?.pass).toBe(false);
  });

  it("passes once every port is fixed (including the physical actions) and saved", ({ expect }) => {
    expect.assertions(1);
    let device = freshSwitch();
    device = applyPhysicalAction(device, "GigabitEthernet1/0/3", "clear-physical-fault");
    device = applyPhysicalAction(device, "GigabitEthernet1/0/5", "clear-physical-fault");
    device = applyPhysicalAction(device, "GigabitEthernet1/0/8", "clear-port-security-cause");
    device = run(device, [
      "enable",
      "conf t",
      "interface gi1/0/8",
      "shutdown",
      "no shutdown",
      "interface gi1/0/12",
      "no shutdown",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeSwitchPortTriage({ "SW-FRONT": device });
    expect(result.passed).toBe(true);
  });
});
