import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const RECEPTION = "GigabitEthernet1/0/3";
const XRAY = "GigabitEthernet1/0/5";
const PRINTER = "GigabitEthernet1/0/8";
const BILLING = "GigabitEthernet1/0/10";
const CONF = "GigabitEthernet1/0/12";

export function gradeSwitchPortTriage(devices: Record<string, DeviceState>): GraderResult {
  const sw = devices["SW-FRONT"];
  const checks: GraderCheck[] = [];
  if (!sw) return { checks, passed: false };

  const reception = sw.operStatus[RECEPTION];
  const receptionPass = reception?.physicalFault === "none";
  checks.push({
    id: "reception-cable",
    description: "Gi1/0/3 (Reception) has a cable connected",
    pass: receptionPass,
    explanation: receptionPass
      ? "Gi1/0/3 has signal again."
      : 'Gi1/0/3 is still notconnect — use the "Reconnect the cable" action, the CLI can\'t fix a missing cable.',
  });

  const xray = sw.operStatus[XRAY];
  const xrayPass = xray?.physicalFault === "none";
  checks.push({
    id: "xray-cable",
    description: "Gi1/0/5 (X-Ray) no longer has a bad cable",
    pass: xrayPass,
    explanation: xrayPass
      ? "Gi1/0/5's cable has been replaced."
      : 'Gi1/0/5 still has a bad cable (CRC errors) — use the "Replace/reroute" action.',
  });

  const printer = sw.operStatus[PRINTER];
  const printerIface = sw.running.interfaces[PRINTER];
  const printerPass = printer?.errDisabled === false && printerIface?.shutdown === false;
  let printerExplanation = "Gi1/0/8 is up and out of err-disabled.";
  if (!printerPass) {
    printerExplanation = !printer?.portSecurityCauseCleared
      ? "Gi1/0/8 is still err-disabled — removing the rogue device first (physical action) is " +
        'required; "no shutdown" alone does not clear err-disabled.'
      : 'The rogue device is gone, but the port still needs to be bounced: "shutdown" then "no shutdown".';
  }
  checks.push({
    id: "printer-port",
    description: "Gi1/0/8 (printer hub) is out of err-disabled",
    pass: printerPass,
    explanation: printerExplanation,
  });

  const billingPass = sw.running.interfaces[BILLING]?.shutdown === false;
  checks.push({
    id: "billing-untouched",
    description: "Gi1/0/10 (Billing) was left alone — it was never broken",
    pass: billingPass,
    explanation: billingPass
      ? "Gi1/0/10 is unchanged, as it should be."
      : "Gi1/0/10 didn't need any fix — something was changed on it that shouldn't have been.",
  });

  const confPass = sw.running.interfaces[CONF]?.shutdown === false;
  checks.push({
    id: "conf-no-shutdown",
    description: "Gi1/0/12 (Conference) is administratively up",
    pass: confPass,
    explanation: confPass
      ? "Gi1/0/12 is up."
      : 'Gi1/0/12 is still administratively down — run "no shutdown" on it.',
  });

  const savedPass = confPass && sw.startup.interfaces[CONF]?.shutdown === false;
  checks.push({
    id: "saved",
    description: "The Gi1/0/12 fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
