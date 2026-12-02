export type Mode = "user-exec" | "priv-exec" | "global-config" | "interface-config";

export interface InterfaceState {
  name: string; // canonical form, e.g. "GigabitEthernet1/0/14"
  mode: "access" | "trunk";
  accessVlan: number;
  trunkNativeVlan: number;
  trunkAllowedVlans: number[]; // sorted, de-duplicated
  shutdown: boolean;
}

export interface VlanEntry {
  id: number;
  name: string;
}

export interface ConfigSnapshot {
  hostname: string;
  vlans: VlanEntry[];
  interfaces: Record<string, InterfaceState>;
}

export interface MacTableEntry {
  vlan: number;
  mac: string;
  port: string;
}

export interface DeviceState {
  hostname: string;
  mode: Mode;
  /** Interfaces currently being configured — more than one means "interface range". */
  activeInterfaces: string[];
  running: ConfigSnapshot;
  startup: ConfigSnapshot;
  /** Static, not part of running/startup config — supplied by the scenario. */
  macTable: MacTableEntry[];
  history: string[];
}

export type OutputLineKind = "output" | "error";

export interface OutputLine {
  kind: OutputLineKind;
  text: string;
}

export interface CommandResult {
  device: DeviceState;
  output: OutputLine[];
}

export const ERR_INVALID_INPUT = "% Invalid input detected at '^' marker.";
export const ERR_INCOMPLETE_COMMAND = "% Incomplete command.";
