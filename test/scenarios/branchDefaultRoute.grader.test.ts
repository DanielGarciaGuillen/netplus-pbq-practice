import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeBranchDefaultRoute } from "@/scenarios/branch-default-route/grader";
import { branchDefaultRouteScenario } from "@/scenarios/branch-default-route/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshRouter(): DeviceState {
  return createDevice(branchDefaultRouteScenario.devices["R-BRANCH"]);
}

describe("gradeBranchDefaultRoute", () => {
  it("fails on the untouched starting state (no default route)", ({ expect }) => {
    expect.assertions(1);
    const result = gradeBranchDefaultRoute({ "R-BRANCH": freshRouter() });
    expect(result.passed).toBe(false);
  });

  it("fails the saved check when the route is added but not copied to startup", ({ expect }) => {
    expect.assertions(2);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
      "end",
    ]);
    const result = gradeBranchDefaultRoute({ "R-BRANCH": device });
    expect(result.checks.find((c) => c.id === "default-route")?.pass).toBe(true);
    expect(result.passed).toBe(false);
  });

  it("passes once the default route is added and saved, with HQ route untouched", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeBranchDefaultRoute({ "R-BRANCH": device });
    expect(result.passed).toBe(true);
  });
});
