import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const LAPTOP1 = "GigabitEthernet1/0/1";
const LAPTOP2 = "GigabitEthernet1/0/2";
const PRINTER = "GigabitEthernet1/0/3";

export function gradeDot1xNac(devices: Record<string, DeviceState>): GraderResult {
  const sw = devices["SW-NAC"];
  const checks: GraderCheck[] = [];
  if (!sw) return { checks, passed: false };

  const laptop1Pass = sw.running.interfaces[LAPTOP1]?.dot1xPortControl === "auto";
  checks.push({
    id: "laptop1-auto",
    description: "Gi1/0/1 requires 802.1X authentication (port-control auto)",
    pass: laptop1Pass,
    explanation: laptop1Pass
      ? "Gi1/0/1 now enforces 802.1X."
      : 'Gi1/0/1 is still force-authorized. Use "authentication port-control auto".',
  });

  const laptop2Pass = sw.running.interfaces[LAPTOP2]?.dot1xPortControl === "auto";
  checks.push({
    id: "laptop2-auto",
    description: "Gi1/0/2 requires 802.1X authentication (port-control auto)",
    pass: laptop2Pass,
    explanation: laptop2Pass
      ? "Gi1/0/2 now enforces 802.1X."
      : 'Gi1/0/2 is still force-authorized. Use "authentication port-control auto".',
  });

  const printerPass = sw.running.interfaces[PRINTER]?.dot1xPortControl === "force-authorized";
  checks.push({
    id: "printer-untouched",
    description: "Gi1/0/3 (the printer) stays force-authorized",
    pass: printerPass,
    explanation: printerPass
      ? "Gi1/0/3 is correctly left alone — the printer can't do 802.1X."
      : "Gi1/0/3 should stay force-authorized — it was never broken, and the printer genuinely can't authenticate.",
  });

  const savedPass =
    laptop1Pass &&
    laptop2Pass &&
    printerPass &&
    sw.startup.interfaces[LAPTOP1]?.dot1xPortControl === "auto" &&
    sw.startup.interfaces[LAPTOP2]?.dot1xPortControl === "auto";
  checks.push({
    id: "saved",
    description: "The fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
