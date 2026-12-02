import type { DrillSet } from "./types";

const VERDICT_OPTIONS = [
  "Bandwidth saturation",
  "Physical-layer errors on a stable link",
  "Interface flapping",
  "Jitter above the voice target",
  "No issue found",
];

export const monitoringConsoleDrill: DrillSet = {
  id: "monitoring-console",
  title: "Reading the monitoring console",
  description:
    "Talis Ridge Outdoor Supplies' targets: one-way latency < 150 ms, jitter < 30 ms, loss < 1%. " +
    "Compare each metric to its own baseline first, then pick the verdict.",
  questions: [
    {
      id: "r-edge-isp",
      context:
        "R-Edge Gi0/1 (ISP uplink): outbound utilization 98% vs. a 40% baseline. NetFlow shows " +
        "backup01's HTTPS traffic is 84% of total bytes on the link.",
      prompt: "What's the verdict for R-Edge Gi0/1?",
      options: VERDICT_OPTIONS,
      correctIndex: 0,
      explanation:
        "98% vs. a 40% baseline, with one host's backup traffic dominating the link, is classic " +
        "bandwidth saturation — not a hardware or config fault.",
    },
    {
      id: "sw-w2-camera",
      context:
        "SW-W2 Gi1/7 (dock camera): 9%/1% utilization, 3,412 CRC errors/hr, 0 interface flaps.",
      prompt: "What's the verdict for SW-W2 Gi1/7?",
      options: VERDICT_OPTIONS,
      correctIndex: 1,
      explanation:
        "Low utilization rules out saturation, and zero flaps rules out flapping — a high CRC " +
        "rate on an otherwise-stable link points to a physical-layer problem (bad cable/connector).",
    },
    {
      id: "sw-core-uplink",
      context:
        "SW-Core Gi1/48 (uplink): 28 flaps/hr, 0 CRC errors, syslog shows repeated up/down pairs.",
      prompt: "What's the verdict for SW-Core Gi1/48?",
      options: VERDICT_OPTIONS,
      correctIndex: 2,
      explanation:
        "Zero CRC errors rules out a physical cabling fault — repeated up/down log pairs with no " +
        "errors is the signature of interface flapping, not a stable-but-noisy link.",
    },
    {
      id: "voice-probe",
      context: "Voice probe: round-trip time 118 ms (~59 ms one-way), loss 0.2%, jitter 41 ms.",
      prompt: "What's the verdict for the voice probe?",
      options: VERDICT_OPTIONS,
      correctIndex: 3,
      explanation:
        "One-way latency and loss are both within target, but jitter at 41 ms exceeds the 30 ms " +
        "voice target — that's the one metric actually out of spec here.",
    },
    {
      id: "sw-core-file-server",
      context:
        "SW-Core Gi1/12 (file server): 23%/26% utilization vs. a 25%/27% baseline, no errors.",
      prompt: "What's the verdict for SW-Core Gi1/12?",
      options: VERDICT_OPTIONS,
      correctIndex: 4,
      explanation:
        'Current numbers are at or below baseline with no errors — "no issue found" is a real, ' +
        "correct answer, not a cop-out.",
    },
  ],
};
