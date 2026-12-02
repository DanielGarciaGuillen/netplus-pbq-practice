import { describe, it } from "vitest";

import { maskToPrefixLength, networkAddress } from "@/engine/ip";

describe("maskToPrefixLength", () => {
  it("converts common masks to CIDR prefix lengths", ({ expect }) => {
    expect.assertions(4);
    expect(maskToPrefixLength("255.255.255.0")).toBe(24);
    expect(maskToPrefixLength("255.255.255.252")).toBe(30);
    expect(maskToPrefixLength("255.255.0.0")).toBe(16);
    expect(maskToPrefixLength("0.0.0.0")).toBe(0);
  });
});

describe("networkAddress", () => {
  it("computes the network address from an IP/mask pair", ({ expect }) => {
    expect.assertions(2);
    expect(networkAddress("10.40.0.1", "255.255.255.0")).toBe("10.40.0.0");
    expect(networkAddress("203.0.113.2", "255.255.255.252")).toBe("203.0.113.0");
  });
});
