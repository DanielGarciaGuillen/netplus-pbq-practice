import { describe, it } from "vitest";

import { buildRouteHash, parseRouteHash } from "@/state/useAppRoute";

const DEFAULTS = { mode: "scenarios" as const, scenarioId: "vlan-fix", drillSetId: "protocols" };

describe("buildRouteHash / parseRouteHash", () => {
  it("round-trips a full route through the hash", ({ expect }) => {
    expect.assertions(1);
    const route = { mode: "typing" as const, scenarioId: "trunk-mismatch", drillSetId: "ipv6" };
    expect(parseRouteHash(buildRouteHash(route), DEFAULTS)).toEqual(route);
  });

  it("falls back to defaults for an empty hash", ({ expect }) => {
    expect.assertions(1);
    expect(parseRouteHash("", DEFAULTS)).toEqual(DEFAULTS);
  });

  it("falls back to the default mode for an invalid mode token, keeping other fields", ({
    expect,
  }) => {
    expect.assertions(1);
    const route = parseRouteHash("#bogus-mode?scenario=foo&drill=bar", DEFAULTS);
    expect(route).toEqual({ mode: "scenarios", scenarioId: "foo", drillSetId: "bar" });
  });

  it("falls back to default ids when the query string is missing them", ({ expect }) => {
    expect.assertions(1);
    expect(parseRouteHash("#drills", DEFAULTS)).toEqual({
      mode: "drills",
      scenarioId: DEFAULTS.scenarioId,
      drillSetId: DEFAULTS.drillSetId,
    });
  });

  it("encodes a scenario/drill id that contains special characters", ({ expect }) => {
    expect.assertions(1);
    const route = { mode: "scenarios" as const, scenarioId: "foo bar/baz", drillSetId: "qux" };
    expect(parseRouteHash(buildRouteHash(route), DEFAULTS)).toEqual(route);
  });
});
