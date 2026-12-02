import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeGuestAcl } from "@/scenarios/guest-acl/grader";
import { guestAclScenario } from "@/scenarios/guest-acl/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshRouter(): DeviceState {
  return createDevice(guestAclScenario.devices["R-CORE"]);
}

const FIX_LINES = [
  "enable",
  "conf t",
  "ip access-list extended guest-in",
  "5 permit udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53",
  "no 20",
  "no 30",
  "end",
  "copy running-config startup-config",
];

describe("gradeGuestAcl", () => {
  it("fails on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeGuestAcl({ "R-CORE": freshRouter() });
    expect(result.passed).toBe(false);
  });

  it("fails if the broad deny rule is deleted instead of adding a DNS permit above it", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip access-list extended guest-in",
      "no 10",
      "no 30",
      "end",
      "copy running-config startup-config",
    ]);
    const result = gradeGuestAcl({ "R-CORE": device });
    expect(result.checks.find((c) => c.id === "broad-deny-kept")?.pass).toBe(false);
  });

  it("passes with the reference fix: DNS permit above the deny, stale rule removed, saved", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshRouter(), FIX_LINES);
    const result = gradeGuestAcl({ "R-CORE": device });
    expect(result.passed).toBe(true);
  });
});
