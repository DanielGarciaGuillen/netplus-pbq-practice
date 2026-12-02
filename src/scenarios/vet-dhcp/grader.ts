import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const EXCLUDED_WIDE = { start: "10.70.20.1", end: "10.70.20.253" };
const EXCLUDED_FIXED = { start: "10.70.20.1", end: "10.70.20.20" };

export function gradeVetDhcp(
  devices: Record<string, DeviceState>,
  facts: Record<string, string>,
): GraderResult {
  const router = devices["R1-VET"];
  const checks: GraderCheck[] = [];
  if (!router) return { checks, passed: false };

  const examPool = router.running.dhcpPools.EXAM;
  const routerPass = examPool?.defaultRouter === "10.70.20.1";
  checks.push({
    id: "exam-default-router",
    description: "The EXAM pool hands out the EXAM gateway (10.70.20.1), not the STAFF one",
    pass: routerPass,
    explanation: routerPass
      ? "EXAM's default-router is correctly set to 10.70.20.1."
      : router.running.dhcpPools.exam !== undefined
        ? 'You configured a pool named "exam" (lowercase) — pool names are case-sensitive, so ' +
          'that created a brand-new empty pool and left EXAM untouched. Re-enter "ip dhcp pool EXAM" ' +
          "(exact case) and set default-router there."
        : `EXAM's default-router is ${examPool?.defaultRouter ?? "unset"}, not 10.70.20.1. Enter ` +
          '"ip dhcp pool EXAM" and run "default-router 10.70.20.1".',
  });

  const excluded = router.running.dhcpExcluded;
  const wideStillThere = excluded.some(
    (r) => r.start === EXCLUDED_WIDE.start && r.end === EXCLUDED_WIDE.end,
  );
  const narrowPresent = excluded.some(
    (r) => r.start === EXCLUDED_FIXED.start && r.end === EXCLUDED_FIXED.end,
  );
  const exclusionPass = !wideStillThere && narrowPresent;
  checks.push({
    id: "exam-exclusion-range",
    description: "The EXAM exclusion range is 10.70.20.1-20, not 10.70.20.1-253",
    pass: exclusionPass,
    explanation: exclusionPass
      ? "The exclusion range now leaves enough addresses to actually lease."
      : 'The exclusion range still excludes almost the whole subnet. Run "no ip dhcp ' +
        'excluded-address 10.70.20.1 10.70.20.253" then "ip dhcp excluded-address 10.70.20.1 10.70.20.20".',
  });

  const dnsFixedValue = facts["ns1-a-record-pms"];
  const dnsPass = dnsFixedValue === "10.70.10.15";
  checks.push({
    id: "ns1-a-record",
    description: "NS1's A record for pms.clinic.example.com points at 10.70.10.15",
    pass: dnsPass,
    explanation: dnsPass
      ? "pms.clinic.example.com now resolves to the current server."
      : `The A record still points at ${dnsFixedValue ?? "the old server"}. Fix it in the DNS ` +
        "record editor, not with a router command — NS1 has no Cisco CLI.",
  });

  const savedPass =
    routerPass &&
    exclusionPass &&
    JSON.stringify(router.startup.dhcpPools) === JSON.stringify(router.running.dhcpPools) &&
    JSON.stringify(router.startup.dhcpExcluded) === JSON.stringify(router.running.dhcpExcluded);
  checks.push({
    id: "saved",
    description: "The router fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
