import type { VlsmAnswer, VlsmExercise } from "../types";

export const vlsmExercise: VlsmExercise = {
  id: "vlsm-library",
  title: "Quillmir Library — subnet 192.168.40.0/24 with VLSM",
  description:
    "Split 192.168.40.0/24 for Quillmir Library. Host counts include the router interface. " +
    "Size the largest segment first, leave no gaps, and use a /30 for the point-to-point link.",
  baseNetwork: "192.168.40.0/24",
  segments: [
    { id: "wifi", label: "Public Wi-Fi", hostsNeeded: 100 },
    { id: "staff", label: "Staff", hostsNeeded: 50 },
    { id: "kiosks", label: "Kiosks/printers", hostsNeeded: 20 },
    { id: "archive", label: "Archive link", hostsNeeded: 2 },
  ],
};

export const vlsmAnswerKey: Record<string, VlsmAnswer> = {
  wifi: {
    network: "192.168.40.0",
    prefix: 25,
    first: "192.168.40.1",
    last: "192.168.40.126",
    broadcast: "192.168.40.127",
  },
  staff: {
    network: "192.168.40.128",
    prefix: 26,
    first: "192.168.40.129",
    last: "192.168.40.190",
    broadcast: "192.168.40.191",
  },
  kiosks: {
    network: "192.168.40.192",
    prefix: 27,
    first: "192.168.40.193",
    last: "192.168.40.222",
    broadcast: "192.168.40.223",
  },
  archive: {
    network: "192.168.40.224",
    prefix: 30,
    first: "192.168.40.225",
    last: "192.168.40.226",
    broadcast: "192.168.40.227",
  },
};
