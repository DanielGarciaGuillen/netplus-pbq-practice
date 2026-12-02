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

/** A non-CLI, "physical world" action (reconnect a cable, remove a rogue device, etc.). */
export interface PhysicalAction {
  id: string;
  label: string;
  device: string;
  interface: string;
  effect: "clear-physical-fault" | "clear-port-security-cause";
}

/** A non-CLI fact the learner edits directly (e.g. a DNS A record on a server with no CLI). */
export interface EditableFact {
  id: string;
  label: string;
  initialValue: string;
}

export interface Scenario {
  id: string;
  title: string;
  ticket: string;
  checklist: string[];
  hints: string[];
  devices: Record<string, DeviceInit>;
  topology: Topology;
  physicalActions?: PhysicalAction[];
  editableFacts?: EditableFact[];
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

export type GradeFn = (devices: DeviceSnapshotMap, facts: Record<string, string>) => GraderResult;
