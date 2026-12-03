export interface LiveDnsQuery {
  domain: string;
  /** Which public resolver to query via DNS-over-HTTPS — defaults to Google (8.8.8.8). */
  server?: "8.8.8.8" | "1.1.1.1";
  recordType?: "A" | "AAAA" | "MX" | "TXT" | "NS" | "CNAME";
}

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohResponse {
  Status: number;
  Answer?: DohAnswer[];
}

const RECORD_TYPE_NUMBERS: Record<string, number> = {
  A: 1,
  NS: 2,
  CNAME: 5,
  MX: 15,
  TXT: 16,
  AAAA: 28,
};

function dohEndpoint(query: LiveDnsQuery): string {
  const type = query.recordType ?? "A";
  if (query.server === "1.1.1.1") {
    return `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(query.domain)}&type=${type}`;
  }
  return `https://dns.google/resolve?name=${encodeURIComponent(query.domain)}&type=${type}`;
}

/**
 * Performs a REAL DNS-over-HTTPS lookup from the browser — this is the one command in the
 * typing drill that can actually execute for real, since it's just an HTTPS fetch, not a raw
 * socket. Everything else (ping, traceroute, arp, nmap, ...) is browser-sandboxed and can't.
 */
export async function fetchLiveDnsAnswer(query: LiveDnsQuery): Promise<string[]> {
  const response = await fetch(dohEndpoint(query), {
    headers: { accept: "application/dns-json" },
  });
  if (!response.ok) throw new Error(`DNS-over-HTTPS request failed: ${response.status}`);
  const data = (await response.json()) as DohResponse;
  if (data.Status !== 0 || !data.Answer || data.Answer.length === 0) {
    return [`;; No answer received for ${query.domain} (NXDOMAIN or no record of this type)`];
  }
  const typeNumber = RECORD_TYPE_NUMBERS[query.recordType ?? "A"];
  return data.Answer.filter((a) => a.type === typeNumber || data.Answer!.length === 1).map(
    (a) => `${a.name}\t${a.TTL}\tIN\t${query.recordType ?? "A"}\t${a.data}`,
  );
}
