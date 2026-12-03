import { troubleshootingConceptsDrill } from "./troubleshootingConcepts";
import { pingLadderDiagnosisDrill } from "./pingLadderDiagnosis";
import { monitoringConsoleDrill } from "./monitoringConsole";
import { protocolsAndPortsDrill } from "./protocolsAndPorts";
import { wirelessSettingsDrill } from "./wirelessSettings";
import { ipv6AddressingDrill } from "./ipv6Addressing";
import { securityZonesDrill } from "./securityZones";

export * from "./types";
export * from "./grading";
export {
  troubleshootingConceptsDrill,
  pingLadderDiagnosisDrill,
  monitoringConsoleDrill,
  protocolsAndPortsDrill,
  wirelessSettingsDrill,
  ipv6AddressingDrill,
  securityZonesDrill,
};

export const drillSets = [
  troubleshootingConceptsDrill,
  pingLadderDiagnosisDrill,
  monitoringConsoleDrill,
  protocolsAndPortsDrill,
  wirelessSettingsDrill,
  ipv6AddressingDrill,
  securityZonesDrill,
];
