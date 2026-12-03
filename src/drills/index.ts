import { commandMuscleMemoryDrill } from "./commandMuscleMemory";
import { pingLadderDiagnosisDrill } from "./pingLadderDiagnosis";
import { monitoringConsoleDrill } from "./monitoringConsole";
import { protocolsAndPortsDrill } from "./protocolsAndPorts";
import { wirelessSettingsDrill } from "./wirelessSettings";
import { ipv6AddressingDrill } from "./ipv6Addressing";
import { securityZonesDrill } from "./securityZones";

export * from "./types";
export * from "./grading";
export {
  commandMuscleMemoryDrill,
  pingLadderDiagnosisDrill,
  monitoringConsoleDrill,
  protocolsAndPortsDrill,
  wirelessSettingsDrill,
  ipv6AddressingDrill,
  securityZonesDrill,
};

export const drillSets = [
  commandMuscleMemoryDrill,
  protocolsAndPortsDrill,
  pingLadderDiagnosisDrill,
  monitoringConsoleDrill,
  wirelessSettingsDrill,
  ipv6AddressingDrill,
  securityZonesDrill,
];
