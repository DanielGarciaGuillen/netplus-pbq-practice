import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeVetDhcp } from "@/scenarios/vet-dhcp/grader";
import { vetDhcpScenario } from "@/scenarios/vet-dhcp/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshRouter(): DeviceState {
  return createDevice(vetDhcpScenario.devices["R1-VET"]);
}

const STARTING_FACTS = { "ns1-a-record-pms": "10.70.10.14" };

const FIX_LINES = [
  "enable",
  "conf t",
  "ip dhcp pool EXAM",
  "default-router 10.70.20.1",
  "exit",
  "no ip dhcp excluded-address 10.70.20.1 10.70.20.253",
  "ip dhcp excluded-address 10.70.20.1 10.70.20.20",
  "end",
  "copy running-config startup-config",
];

describe("gradeVetDhcp", () => {
  it("fails on the untouched starting state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeVetDhcp({ "R1-VET": freshRouter() }, STARTING_FACTS);
    expect(result.passed).toBe(false);
  });

  it("falls for the case-sensitive pool-name trap: lowercase 'exam' doesn't fix EXAM", ({
    expect,
  }) => {
    expect.assertions(2);
    const device = run(freshRouter(), [
      "enable",
      "conf t",
      "ip dhcp pool exam",
      "default-router 10.70.20.1",
    ]);
    const result = gradeVetDhcp({ "R1-VET": device }, STARTING_FACTS);
    const check = result.checks.find((c) => c.id === "exam-default-router");
    expect(check?.pass).toBe(false);
    expect(check?.explanation).toContain("case-sensitive");
  });

  it("passes once the pool, exclusion range, and DNS record are all fixed and saved", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshRouter(), FIX_LINES);
    const result = gradeVetDhcp({ "R1-VET": device }, { "ns1-a-record-pms": "10.70.10.15" });
    expect(result.passed).toBe(true);
  });

  it("fails overall if the DNS record isn't fixed, even with the router fully fixed", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshRouter(), FIX_LINES);
    const result = gradeVetDhcp({ "R1-VET": device }, STARTING_FACTS);
    expect(result.passed).toBe(false);
  });
});
