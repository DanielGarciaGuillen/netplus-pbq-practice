import type { DeviceInit } from "../engine";

export interface TopologyNode {
  id: string;
  label: string;
  kind: "switch" | "router" | "pc" | "server";
  x: number;
  y: number;
}

export interface TopologyLink {
  from: string;
  to: string;
  label?: string;
}

export interface Topology {
  nodes: TopologyNode[];
  links: TopologyLink[];
}

export interface Scenario {
  id: string;
  title: string;
  ticket: string;
  checklist: string[];
  hints: string[];
  devices: Record<string, DeviceInit>;
  topology: Topology;
}

export interface GraderCheck {
  id: string;
  description: string;
  pass: boolean;
  explanation: string;
}

export interface GraderResult {
  checks: GraderCheck[];
  passed: boolean;
}

export type DeviceSnapshotMap = Record<string, import("../engine").DeviceState>;
