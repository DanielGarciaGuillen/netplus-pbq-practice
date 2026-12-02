import type { AclRule, DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const ACL_NAME = "guest-in";
const BROAD_DENY_MATCH = "ip 10.50.0.0 0.0.3.255 10.0.0.0 0.255.255.255";
const DNS_PERMIT_MATCH = "udp 10.50.0.0 0.0.3.255 host 10.99.0.53 eq 53";
const STALE_DENY_MATCH = "ip 10.50.2.0 0.0.1.255 any";

function findRule(
  rules: AclRule[],
  action: AclRule["action"],
  matchText: string,
): AclRule | undefined {
  return rules.find((r) => r.action === action && r.matchText === matchText);
}

export function gradeGuestAcl(devices: Record<string, DeviceState>): GraderResult {
  const router = devices["R-CORE"];
  const checks: GraderCheck[] = [];
  if (!router) return { checks, passed: false };

  const rules = router.running.acls[ACL_NAME] ?? [];
  const broadDeny = findRule(rules, "deny", BROAD_DENY_MATCH);
  const dnsPermit = findRule(rules, "permit", DNS_PERMIT_MATCH);

  const broadDenyPass = broadDeny !== undefined;
  checks.push({
    id: "broad-deny-kept",
    description: "The broad deny rule is still present (internal servers stay blocked)",
    pass: broadDenyPass,
    explanation: broadDenyPass
      ? "The broad deny is still in place — guests still can't reach internal servers like Booking-SRV."
      : 'The broad deny rule is gone. Deleting it would "fix" DNS too, but it also opens ' +
        "Booking-SRV to every guest — add a DNS permit above it instead.",
  });

  const dnsAboveDenyPass =
    dnsPermit !== undefined && broadDeny !== undefined && dnsPermit.seq < broadDeny.seq;
  checks.push({
    id: "dns-permit-above-deny",
    description: "A DNS permit rule sits ABOVE the broad deny",
    pass: dnsAboveDenyPass,
    explanation: dnsAboveDenyPass
      ? "DNS is now permitted before the broad deny gets evaluated."
      : "There's no DNS-permit rule at a lower sequence number than the broad deny — guests' " +
        "DNS requests still hit the deny first.",
  });

  const stalePass = findRule(rules, "deny", STALE_DENY_MATCH) === undefined;
  checks.push({
    id: "stale-rule-removed",
    description: "The stale renovation-era rule is removed",
    pass: stalePass,
    explanation: stalePass
      ? "The stale rule blocking part of the guest subnet is gone."
      : 'The stale rule ("deny ip 10.50.2.0 0.0.1.255 any") is still there — remove it with "no <seq>".',
  });

  const savedPass =
    broadDenyPass &&
    dnsAboveDenyPass &&
    stalePass &&
    JSON.stringify(router.startup.acls[ACL_NAME]) === JSON.stringify(router.running.acls[ACL_NAME]);
  checks.push({
    id: "saved",
    description: "The ACL fix is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
