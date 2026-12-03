export type Mode =
  | "user-exec"
  | "priv-exec"
  | "global-config"
  | "interface-config"
  | "dhcp-pool-config"
  | "acl-config"
  | "line-config";

export interface IpAddress {
  address: string;
  mask: string;
}

export interface StandbyGroup {
  group: number;
  vip: string;
  priority: number;
  preempt: boolean;
}

export type Dot1xPortControl = "auto" | "force-authorized" | "force-unauthorized";

export type PortSecurityViolation = "shutdown" | "restrict" | "protect";

export interface PortSecurityConfig {
  enabled: boolean;
  maximum?: number;
  violation?: PortSecurityViolation;
}

export interface InterfaceState {
  name: string; // canonical form, e.g. "GigabitEthernet1/0/14"
  mode: "access" | "trunk";
  accessVlan: number;
  trunkNativeVlan: number;
  trunkAllowedVlans: number[]; // sorted, de-duplicated
  shutdown: boolean;
  ipAddress?: IpAddress;
  natInside?: boolean;
  natOutside?: boolean;
  standby?: StandbyGroup;
  dot1xPortControl?: Dot1xPortControl;
  description?: string;
  speed?: "10" | "100" | "1000" | "auto";
  duplex?: "half" | "full" | "auto";
  spanningTreePortfast?: boolean;
  spanningTreeBpduGuard?: boolean;
  portSecurity?: PortSecurityConfig;
}

export interface VlanEntry {
  id: number;
  name: string;
}

export interface Route {
  network: string;
  mask: string;
  nextHop: string;
}

export interface DhcpPool {
  network?: IpAddress;
  defaultRouter?: string;
  dnsServer?: string;
}

export interface ExcludedAddressRange {
  start: string;
  end: string;
}

export interface AclRule {
  seq: number;
  action: "permit" | "deny";
  /** Everything after the permit/deny verb, verbatim (protocol, src, dst, port, etc.). */
  matchText: string;
}

export type VtyTransportInput = "ssh" | "telnet" | "all" | "none";

export interface ConfigSnapshot {
  hostname: string;
  vlans: VlanEntry[];
  interfaces: Record<string, InterfaceState>;
  routes: Route[];
  dhcpPools: Record<string, DhcpPool>;
  dhcpExcluded: ExcludedAddressRange[];
  acls: Record<string, AclRule[]>;
  /** Per-VLAN spanning-tree bridge priority (IOS default is 32768). */
  spanningTreePriority: Record<number, number>;
  enableSecret?: string;
  passwordEncryption: boolean;
  bannerMotd?: string;
  /** Default gateway for a Layer 2 switch with no routing — a separate idea from `ip route`. */
  defaultGateway?: string;
  domainName?: string;
  /** Whether `crypto key generate rsa` has succeeded (requires `domainName` to be set first). */
  cryptoKeyGenerated: boolean;
  /** Local user accounts: username -> secret. */
  users: Record<string, string>;
  vtyTransportInput?: VtyTransportInput;
  vtyLoginLocal: boolean;
}

export interface MacTableEntry {
  vlan: number;
  mac: string;
  port: string;
}

export interface CdpNeighbor {
  deviceId: string;
  localInterface: string;
  /** e.g. "S I" for Switch+IGMP, "R" for Router — printed verbatim. */
  capability: string;
  platform: string;
  remoteInterface: string;
}

/**
 * Live operational state per interface — port-security/err-disable status
 * and simulated physical faults. Not part of running/startup config: it
 * isn't saved by `copy running-config startup-config` and isn't restored
 * by `reload` (a cable being unplugged, or a port tripping err-disabled,
 * isn't a config setting).
 */
export interface InterfaceOperStatus {
  errDisabled: boolean;
  physicalFault: "none" | "no-cable" | "crc-errors";
  /** Whether the real-world cause of an err-disable (e.g. a rogue device) has been removed. */
  portSecurityCauseCleared: boolean;
}

export interface DeviceState {
  hostname: string;
  mode: Mode;
  /** Interfaces currently being configured — more than one means "interface range". */
  activeInterfaces: string[];
  activeDhcpPool: string | null;
  activeAcl: string | null;
  running: ConfigSnapshot;
  startup: ConfigSnapshot;
  /** Static, not part of running/startup config — supplied by the scenario. */
  macTable: MacTableEntry[];
  /** Static, not part of running/startup config — supplied by the scenario. */
  cdpNeighbors: CdpNeighbor[];
  operStatus: Record<string, InterfaceOperStatus>;
  history: string[];
}

export type OutputLineKind = "output" | "error";

export interface OutputLine {
  kind: OutputLineKind;
  text: string;
  /**
   * Column offset (within the typed command, not counting the prompt) where IOS would print
   * the "^" marker for an invalid-input error. Only set for the common case where the very
   * first token of the line is unrecognized, where it's always 0.
   */
  caretOffset?: number;
}

export interface CommandResult {
  device: DeviceState;
  output: OutputLine[];
}

export const ERR_INVALID_INPUT = "% Invalid input detected at '^' marker.";
export const ERR_INCOMPLETE_COMMAND = "% Incomplete command.";
