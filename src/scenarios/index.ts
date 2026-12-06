import { vlanFixScenario } from "./vlan-fix/scenario";
import { gradeVlanFix } from "./vlan-fix/grader";
import { trunkMismatchScenario } from "./trunk-mismatch/scenario";
import { gradeTrunkMismatch } from "./trunk-mismatch/grader";
import { switchPortTriageScenario } from "./switch-port-triage/scenario";
import { gradeSwitchPortTriage } from "./switch-port-triage/grader";
import { branchDefaultRouteScenario } from "./branch-default-route/scenario";
import { gradeBranchDefaultRoute } from "./branch-default-route/grader";
import { guestAclScenario } from "./guest-acl/scenario";
import { gradeGuestAcl } from "./guest-acl/grader";
import { vetDhcpScenario } from "./vet-dhcp/scenario";
import { gradeVetDhcp } from "./vet-dhcp/grader";
import { hsrpStpScenario } from "./hsrp-stp/scenario";
import { gradeHsrpStp } from "./hsrp-stp/grader";
import { dot1xNacScenario } from "./dot1x-nac/scenario";
import { gradeDot1xNac } from "./dot1x-nac/grader";
import { newSwitchSetupScenario } from "./new-switch-setup/scenario";
import { gradeNewSwitchSetup } from "./new-switch-setup/grader";
import { switchTroubleshootingOrderScenario } from "./switch-troubleshooting-order/scenario";
import { gradeSwitchTroubleshootingOrder } from "./switch-troubleshooting-order/grader";
import type { GradeFn, Scenario } from "./types";

export * from "./types";
export {
  vlanFixScenario,
  gradeVlanFix,
  trunkMismatchScenario,
  gradeTrunkMismatch,
  switchPortTriageScenario,
  gradeSwitchPortTriage,
  branchDefaultRouteScenario,
  gradeBranchDefaultRoute,
  guestAclScenario,
  gradeGuestAcl,
  vetDhcpScenario,
  gradeVetDhcp,
  hsrpStpScenario,
  gradeHsrpStp,
  dot1xNacScenario,
  gradeDot1xNac,
  newSwitchSetupScenario,
  gradeNewSwitchSetup,
  switchTroubleshootingOrderScenario,
  gradeSwitchTroubleshootingOrder,
};

export interface ScenarioEntry {
  scenario: Scenario;
  grade: GradeFn;
}

export const scenarios: ScenarioEntry[] = [
  { scenario: vlanFixScenario, grade: gradeVlanFix },
  { scenario: trunkMismatchScenario, grade: gradeTrunkMismatch },
  { scenario: switchPortTriageScenario, grade: gradeSwitchPortTriage },
  { scenario: branchDefaultRouteScenario, grade: gradeBranchDefaultRoute },
  { scenario: guestAclScenario, grade: gradeGuestAcl },
  { scenario: vetDhcpScenario, grade: gradeVetDhcp },
  { scenario: hsrpStpScenario, grade: gradeHsrpStp },
  { scenario: dot1xNacScenario, grade: gradeDot1xNac },
  { scenario: newSwitchSetupScenario, grade: gradeNewSwitchSetup },
  {
    scenario: switchTroubleshootingOrderScenario,
    grade: gradeSwitchTroubleshootingOrder,
  },
];
