import type { DeviceState, Route } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const HQ_ROUTE: Route = { network: "10.10.0.0", mask: "255.255.0.0", nextHop: "172.16.99.1" };
const DEFAULT_NEXT_HOP = "203.0.113.1";

function hasRoute(routes: Route[], route: Route): boolean {
  return routes.some(
    (r) => r.network === route.network && r.mask === route.mask && r.nextHop === route.nextHop,
  );
}

function hasDefaultRoute(routes: Route[]): boolean {
  return routes.some(
    (r) => r.network === "0.0.0.0" && r.mask === "0.0.0.0" && r.nextHop === DEFAULT_NEXT_HOP,
  );
}

export function gradeBranchDefaultRoute(devices: Record<string, DeviceState>): GraderResult {
  const router = devices["R-BRANCH"];
  const checks: GraderCheck[] = [];
  if (!router) return { checks, passed: false };

  const defaultPass = hasDefaultRoute(router.running.routes);
  checks.push({
    id: "default-route",
    description: `A default route points at the ISP (${DEFAULT_NEXT_HOP})`,
    pass: defaultPass,
    explanation: defaultPass
      ? "The default route is in place — gateway of last resort is set."
      : `No default route to ${DEFAULT_NEXT_HOP} yet. Use ` +
        `"ip route 0.0.0.0 0.0.0.0 ${DEFAULT_NEXT_HOP}".`,
  });

  const hqRoutePass = hasRoute(router.running.routes, HQ_ROUTE);
  checks.push({
    id: "hq-route-untouched",
    description: "The existing route to HQ (10.10.0.0/16) is unchanged",
    pass: hqRoutePass,
    explanation: hqRoutePass
      ? "The HQ route is still in place."
      : "The route to 10.10.0.0/16 via 172.16.99.1 is missing or was changed — it should be left alone.",
  });

  const savedPass = defaultPass && hasDefaultRoute(router.startup.routes);
  checks.push({
    id: "saved",
    description: "The default route is saved to startup-config",
    pass: savedPass,
    explanation: savedPass
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so the fix survives a reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
