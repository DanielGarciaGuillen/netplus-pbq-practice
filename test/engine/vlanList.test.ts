import { describe, it } from "vitest";

import { formatVlanList, parseVlanList, vlanListsEqual } from "@/engine/vlanList";

describe("parseVlanList", () => {
  it("parses a comma-separated list as discrete VLANs", ({ expect }) => {
    expect.assertions(1);
    expect(parseVlanList("10,20,99")).toEqual([10, 20, 99]);
  });

  it("treats a dash as an inclusive range — the classic PBQ trap", ({ expect }) => {
    expect.assertions(1);
    // "10-20,99" must NOT equal {10,20,99}: the dash opens every VLAN from 10 through 20.
    expect(parseVlanList("10-20,99")).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 99]);
  });

  it("de-duplicates and sorts", ({ expect }) => {
    expect.assertions(1);
    expect(parseVlanList("99,10,20,10")).toEqual([10, 20, 99]);
  });

  it("ignores empty segments", ({ expect }) => {
    expect.assertions(1);
    expect(parseVlanList("10,,20")).toEqual([10, 20]);
  });

  it("rejects a malformed segment instead of silently dropping it", ({ expect }) => {
    expect.assertions(2);
    // A typo like "20.99" (period instead of comma) must fail the whole list, not quietly
    // become just [10] — real IOS rejects the entire command.
    expect(parseVlanList("10,20.99")).toBeNull();
    expect(parseVlanList("abc")).toBeNull();
  });
});

describe("formatVlanList", () => {
  it("renders a sorted comma-separated list", ({ expect }) => {
    expect.assertions(1);
    expect(formatVlanList([99, 10, 20])).toBe("10,20,99");
  });
});

describe("vlanListsEqual", () => {
  it("is true for the same VLANs in a different order", ({ expect }) => {
    expect.assertions(1);
    expect(vlanListsEqual([99, 10, 20], [10, 20, 99])).toBe(true);
  });

  it("is false when a range trap expanded the list", ({ expect }) => {
    expect.assertions(1);
    expect(vlanListsEqual(parseVlanList("10-20,99") ?? [], [10, 20, 99])).toBe(false);
  });
});
