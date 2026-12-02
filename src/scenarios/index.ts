import { vlanFixScenario } from "./vlan-fix/scenario";
import { gradeVlanFix } from "./vlan-fix/grader";
import { trunkMismatchScenario } from "./trunk-mismatch/scenario";
import { gradeTrunkMismatch } from "./trunk-mismatch/grader";
import type { DeviceState } from "../engine";
import type { GraderResult, Scenario } from "./types";

export * from "./types";
export { vlanFixScenario, gradeVlanFix, trunkMismatchScenario, gradeTrunkMismatch };

export interface ScenarioEntry {
  scenario: Scenario;
  grade: (devices: Record<string, DeviceState>) => GraderResult;
}

export const scenarios: ScenarioEntry[] = [
  { scenario: vlanFixScenario, grade: gradeVlanFix },
  { scenario: trunkMismatchScenario, grade: gradeTrunkMismatch },
];
