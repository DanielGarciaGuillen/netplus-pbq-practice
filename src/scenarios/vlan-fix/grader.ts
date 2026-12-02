import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const PRINTER_PORT = "GigabitEthernet1/0/14";
const WAREHOUSE_VLAN = 40;

export function gradeVlanFix(devices: Record<string, DeviceState>): GraderResult {
  const sw = devices["SW-W1"];
  const checks: GraderCheck[] = [];

  const runningVlan = sw?.running.interfaces[PRINTER_PORT]?.accessVlan;
  const livePass = runningVlan === WAREHOUSE_VLAN;
  checks.push({
    id: "printer-vlan-live",
    description: `Gi1/0/14 is in VLAN ${WAREHOUSE_VLAN} (running-config)`,
    pass: livePass,
    explanation: livePass
      ? "Gi1/0/14 is correctly assigned to the WAREHOUSE VLAN."
      : `Gi1/0/14 is still in VLAN ${runningVlan ?? "unknown"}. Use ` +
        `"switchport access vlan ${WAREHOUSE_VLAN}" in interface config mode on Gi1/0/14.`,
  });

  const startupVlan = sw?.startup.interfaces[PRINTER_PORT]?.accessVlan;
  const savedPass = livePass && startupVlan === WAREHOUSE_VLAN;
  checks.push({
    id: "printer-vlan-saved",
    description: "The fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "The change is saved — it will survive a reload."
      : "The running-config change hasn't been saved. Run " +
        '"copy running-config startup-config" (or "write memory") so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
