import { afterEach, describe, it, vi } from "vitest";

import { fetchLiveDnsAnswer } from "@/drills/typing/liveDns";

describe("fetchLiveDnsAnswer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("queries Google's DoH endpoint by default and formats the answer", async ({ expect }) => {
    expect.assertions(2);
    const fetchMock = vi.fn(async (_url: string) => ({
      ok: true,
      json: async () => ({
        Status: 0,
        Answer: [{ name: "example.com.", type: 1, TTL: 300, data: "93.184.216.34" }],
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const lines = await fetchLiveDnsAnswer({ domain: "example.com" });

    expect(fetchMock.mock.calls[0]?.[0]).toContain("dns.google");
    expect(lines[0]).toContain("93.184.216.34");
  });

  it("queries Cloudflare when server is 1.1.1.1", async ({ expect }) => {
    expect.assertions(1);
    const fetchMock = vi.fn(async (_url: string) => ({
      ok: true,
      json: async () => ({
        Status: 0,
        Answer: [{ name: "example.com.", type: 1, TTL: 300, data: "93.184.216.34" }],
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await fetchLiveDnsAnswer({ domain: "example.com", server: "1.1.1.1" });

    expect(fetchMock.mock.calls[0]?.[0]).toContain("cloudflare-dns.com");
  });

  it("reports no answer when the resolver returns none", async ({ expect }) => {
    expect.assertions(1);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ Status: 3 }) })),
    );

    const lines = await fetchLiveDnsAnswer({ domain: "no-such-domain.invalid" });

    expect(lines[0]).toContain("No answer");
  });

  it("throws when the HTTP request itself fails", async ({ expect }) => {
    expect.assertions(1);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 500 })),
    );

    await expect(fetchLiveDnsAnswer({ domain: "example.com" })).rejects.toThrow();
  });
});
