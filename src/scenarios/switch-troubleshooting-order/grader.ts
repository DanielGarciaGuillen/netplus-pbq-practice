import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const PC4 = "GigabitEthernet1/0/4";
const PC6 = "GigabitEthernet1/0/6";
const PC9 = "GigabitEthernet1/0/9";
const SCANNER14 = "GigabitEthernet1/0/14";
const UPLINK24 = "GigabitEthernet1/0/24";
const PC20 = "GigabitEthernet1/0/20";

export function gradeSwitchTroubleshootingOrder(
  devices: Record<string, DeviceState>,
): GraderResult {
  const sw = devices["SW-ACCT1"];
  const checks: GraderCheck[] = [];
  if (!sw) return { checks, passed: false };

  const pc4Pass = sw.running.interfaces[PC4]?.shutdown === false;
  checks.push({
    id: "pc4-no-shutdown",
    description: "Gi1/0/4 (Analyst1) is administratively up",
    pass: pc4Pass,
    explanation: pc4Pass
      ? "Gi1/0/4 is up."
      : 'Gi1/0/4 is still administratively down — "show ip interface brief" would show this ' +
        'first, before you even get to VLANs. Run "no shutdown" on it.',
  });

  const pc6Pass = sw.running.interfaces[PC6]?.duplex === "full";
  checks.push({
    id: "pc6-duplex",
    description: "Gi1/0/6 (Analyst2) duplex matches the far end (full)",
    pass: pc6Pass,
    explanation: pc6Pass
      ? "Gi1/0/6 is now full-duplex."
      : 'Gi1/0/6 is still hardcoded to half-duplex — "show interfaces status" would show the ' +
        'mismatch. Run "duplex full" on it.',
  });

  const pc9 = sw.operStatus[PC9];
  const pc9Pass = pc9?.physicalFault === "none";
  checks.push({
    id: "pc9-cable",
    description: "Gi1/0/9 (Analyst3) no longer has a bad cable",
    pass: pc9Pass,
    explanation: pc9Pass
      ? "Gi1/0/9's cable has been replaced."
      : 'Gi1/0/9 still shows CRC errors in "show interfaces Gi1/0/9" — that\'s a physical-layer ' +
        'fault, not a config problem. Use the "Replace the cable" action, the CLI can\'t fix it.',
  });

  const scannerPass = sw.running.interfaces[SCANNER14]?.accessVlan === 30;
  checks.push({
    id: "scanner-vlan",
    description: "Gi1/0/14 (scanner) is on VLAN 30 (ACCOUNTING)",
    pass: scannerPass,
    explanation: scannerPass
      ? "Gi1/0/14 is on VLAN 30."
      : '"show vlan brief" would show Gi1/0/14 still sitting on VLAN 1 — run ' +
        '"switchport access vlan 30" on it.',
  });

  const uplinkPass = sw.running.interfaces[UPLINK24]?.trunkAllowedVlans.includes(30) ?? false;
  checks.push({
    id: "uplink-trunk",
    description: "Gi1/0/24 (uplink trunk) allows VLAN 30",
    pass: uplinkPass,
    explanation: uplinkPass
      ? "VLAN 30 now crosses the uplink."
      : '"show interfaces trunk" would show VLAN 30 missing from the allowed list — run ' +
        '"switchport trunk allowed vlan add 30" on Gi1/0/24.',
  });

  const pc20Iface = sw.running.interfaces[PC20];
  const pc20Pass =
    pc20Iface?.shutdown === false && pc20Iface?.accessVlan === 30 && pc20Iface?.duplex !== "half";
  checks.push({
    id: "pc20-untouched",
    description: "Gi1/0/20 (Analyst4) was left alone — it was never broken",
    pass: pc20Pass,
    explanation: pc20Pass
      ? "Gi1/0/20 is unchanged, as it should be."
      : "Gi1/0/20 didn't have a problem at any step of the ladder — something was changed on it " +
        "that shouldn't have been.",
  });

  const savedPass =
    pc4Pass &&
    pc6Pass &&
    scannerPass &&
    uplinkPass &&
    sw.startup.interfaces[PC4]?.shutdown === false &&
    sw.startup.interfaces[PC6]?.duplex === "full" &&
    sw.startup.interfaces[SCANNER14]?.accessVlan === 30 &&
    (sw.startup.interfaces[UPLINK24]?.trunkAllowedVlans.includes(30) ?? false);
  checks.push({
    id: "saved",
    description: "Every config fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — the fixes will survive a reload."
      : 'Run "copy running-config startup-config" (or "write memory") so the fixes survive a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
