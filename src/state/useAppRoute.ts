import { useCallback, useEffect, useState } from "react";

export type AppMode = "scenarios" | "drills" | "typing" | "exercises";

export interface AppRoute {
  mode: AppMode;
  scenarioId: string;
  drillSetId: string;
}

const MODES: readonly AppMode[] = ["scenarios", "drills", "typing", "exercises"];

function isAppMode(value: string | null): value is AppMode {
  return !!value && (MODES as readonly string[]).includes(value);
}

/**
 * Builds the URL hash for a route — e.g. "#scenarios?scenario=vlan-fix&drill=protocols-and-ports".
 * No router library: this is a static GitHub Pages site, and a hash never reaches the server, so
 * it can't 404 on refresh. Both selections are always encoded (not just the active mode's) so
 * switching modes and back doesn't lose the other one's selection.
 */
export function buildRouteHash(route: AppRoute): string {
  const params = new URLSearchParams({ scenario: route.scenarioId, drill: route.drillSetId });
  return `#${route.mode}?${params.toString()}`;
}

/** Parses "#mode?scenario=...&drill=..." (or an empty/garbage hash) into a full route, falling
 * back to `defaults` field-by-field so a partial or stale link never produces an invalid mode. */
export function parseRouteHash(hash: string, defaults: AppRoute): AppRoute {
  const withoutLeadingHash = hash.replace(/^#\/?/, "");
  const [modeToken, queryString] = withoutLeadingHash.split("?");
  const params = new URLSearchParams(queryString ?? "");
  return {
    mode: isAppMode(modeToken ?? null) ? (modeToken as AppMode) : defaults.mode,
    scenarioId: params.get("scenario") ?? defaults.scenarioId,
    drillSetId: params.get("drill") ?? defaults.drillSetId,
  };
}

/**
 * Drives the app's current mode/scenario/drill-set selection from the URL hash, so a refresh (or
 * a bookmarked/shared link) lands back on the same exercise instead of always resetting to the
 * first scenario.
 */
export function useAppRoute(defaults: AppRoute): {
  route: AppRoute;
  navigate: (patch: Partial<AppRoute>) => void;
} {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRouteHash(window.location.hash, defaults),
  );

  // Keeps the address bar in sync with `route` — covers both navigate() and the initial load,
  // where the hash may have been empty/partial and needs to be filled in once resolved.
  useEffect(() => {
    const nextHash = buildRouteHash(route);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
    }
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute((prev) => parseRouteHash(window.location.hash, prev));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((patch: Partial<AppRoute>) => {
    setRoute((prev) => ({ ...prev, ...patch }));
  }, []);

  return { route, navigate };
}
