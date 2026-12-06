import { describe, it } from "vitest";

import { applyCommand, applyPhysicalAction, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeSwitchTroubleshootingOrder } from "@/scenarios/switch-troubleshooting-order/grader";
import { switchTroubleshootingOrderScenario } from "@/scenarios/switch-troubleshooting-order/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshSwitch(): DeviceState {
  return createDevice(switchTroubleshootingOrderScenario.devices["SW-ACCT1"]);
}

describe("gradeSwitchTroubleshootingOrder", () => {
  it("fails everything on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeSwitchTroubleshootingOrder({ "SW-ACCT1": freshSwitch() });
    expect(result.passed).toBe(false);
  });

  it("fails the cable check if the port is bounced without the physical action", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/9",
      "shutdown",
      "no shutdown",
    ]);
    const result = gradeSwitchTroubleshootingOrder({ "SW-ACCT1": device });
    const check = result.checks.find((c) => c.id === "pc9-cable");
    expect(check?.pass).toBe(false);
  });

  it("fails the untouched-port check if Gi1/0/20 is changed even though it had no fault", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable", "conf t", "interface gi1/0/20", "duplex half"]);
    const result = gradeSwitchTroubleshootingOrder({ "SW-ACCT1": device });
    const check = result.checks.find((c) => c.id === "pc20-untouched");
    expect(check?.pass).toBe(false);
  });

  it("passes once every port is fixed (including the physical action) and saved", ({ expect }) => {
    expect.assertions(1);
    let device = freshSwitch();
    device = applyPhysicalAction(device, "GigabitEthernet1/0/9", "clear-physical-fault");
    device = run(device, [
      "enable",
      "conf t",
      "interface gi1/0/4",
      "no shutdown",
      "interface gi1/0/6",
      "duplex full",
      "interface gi1/0/14",
      "switchport access vlan 30",
      "interface gi1/0/24",
      "switchport trunk allowed vlan add 30",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeSwitchTroubleshootingOrder({ "SW-ACCT1": device });
    expect(result.passed).toBe(true);
  });
});
