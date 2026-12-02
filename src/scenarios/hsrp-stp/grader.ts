import type { ConfigSnapshot, DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const DEFAULT_STP_PRIORITY = 32768;
const VLAN = 10;
const STANDBY_IFACE = "GigabitEthernet0/1";

function stpPriority(config: ConfigSnapshot | undefined): number {
  return config?.spanningTreePriority[VLAN] ?? DEFAULT_STP_PRIORITY;
}

function configsEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function gradeHsrpStp(devices: Record<string, DeviceState>): GraderResult {
  const r1 = devices["R-HQ-1"];
  const r2 = devices["R-HQ-2"];
  const sw1 = devices["SW-ACCESS-1"];
  const sw2 = devices["SW-ACCESS-2"];
  const checks: GraderCheck[] = [];
  if (!r1 || !r2 || !sw1 || !sw2) return { checks, passed: false };

  const r1Standby = r1.running.interfaces[STANDBY_IFACE]?.standby;
  const r2Standby = r2.running.interfaces[STANDBY_IFACE]?.standby;
  const hsrpPriorityPass = (r1Standby?.priority ?? 0) > (r2Standby?.priority ?? 0);
  checks.push({
    id: "hsrp-priority",
    description: "R-HQ-1 has the higher HSRP priority (wins active)",
    pass: hsrpPriorityPass,
    explanation: hsrpPriorityPass
      ? `R-HQ-1 (${r1Standby?.priority}) outranks R-HQ-2 (${r2Standby?.priority}).`
      : `R-HQ-1 (${r1Standby?.priority ?? "unset"}) must have a higher standby priority than ` +
        `R-HQ-2 (${r2Standby?.priority ?? "unset"}) — raise R-HQ-1's with "standby 1 priority 150" ` +
        "or similar.",
  });

  const preemptPass = r1Standby?.preempt === true;
  checks.push({
    id: "hsrp-preempt",
    description: "R-HQ-1 has preempt enabled",
    pass: preemptPass,
    explanation: preemptPass
      ? "R-HQ-1 will reclaim active status once it has the higher priority."
      : 'Without "standby 1 preempt" on R-HQ-1, it won\'t automatically take back the active role.',
  });

  const sw1Priority = stpPriority(sw1.running);
  const sw2Priority = stpPriority(sw2.running);
  const stpPass = sw1Priority < sw2Priority;
  checks.push({
    id: "stp-root",
    description: "SW-ACCESS-1 has the lower (winning) VLAN 10 bridge priority",
    pass: stpPass,
    explanation: stpPass
      ? `SW-ACCESS-1 (${sw1Priority}) beats SW-ACCESS-2 (${sw2Priority}) for root.`
      : `SW-ACCESS-1 (${sw1Priority}) must be lower than SW-ACCESS-2 (${sw2Priority}) — the ` +
        'lowest priority wins root. Use "spanning-tree vlan 10 priority <n>".',
  });

  const savedPass =
    hsrpPriorityPass &&
    preemptPass &&
    stpPass &&
    configsEqual(
      r1.startup.interfaces[STANDBY_IFACE]?.standby,
      r1.running.interfaces[STANDBY_IFACE]?.standby,
    ) &&
    configsEqual(
      r2.startup.interfaces[STANDBY_IFACE]?.standby,
      r2.running.interfaces[STANDBY_IFACE]?.standby,
    ) &&
    configsEqual(sw1.startup.spanningTreePriority, sw1.running.spanningTreePriority) &&
    configsEqual(sw2.startup.spanningTreePriority, sw2.running.spanningTreePriority);
  checks.push({
    id: "saved",
    description: "All four devices are saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved on every device — the fix survives a reload."
      : 'Run "copy running-config startup-config" on each device you changed.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
