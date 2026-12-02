import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeDot1xNac } from "@/scenarios/dot1x-nac/grader";
import { dot1xNacScenario } from "@/scenarios/dot1x-nac/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshSwitch(): DeviceState {
  return createDevice(dot1xNacScenario.devices["SW-NAC"]);
}

describe("gradeDot1xNac", () => {
  it("fails on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeDot1xNac({ "SW-NAC": freshSwitch() });
    expect(result.passed).toBe(false);
  });

  it("fails if the printer port is also switched to auto (shouldn't be touched)", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "authentication port-control auto",
      "interface gi1/0/2",
      "authentication port-control auto",
      "interface gi1/0/3",
      "authentication port-control auto",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeDot1xNac({ "SW-NAC": device });
    expect(result.checks.find((c) => c.id === "printer-untouched")?.pass).toBe(false);
  });

  it("passes once both user ports are fixed, the printer is untouched, and saved", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), [
      "enable",
      "conf t",
      "interface gi1/0/1",
      "authentication port-control auto",
      "interface gi1/0/2",
      "authentication port-control auto",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeDot1xNac({ "SW-NAC": device });
    expect(result.passed).toBe(true);
  });
});
