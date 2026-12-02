export interface VlsmSegment {
  id: string;
  label: string;
  hostsNeeded: number;
}

export interface VlsmAnswer {
  network: string;
  prefix: number;
  first: string;
  last: string;
  broadcast: string;
}

export interface VlsmExercise {
  id: string;
  title: string;
  description: string;
  baseNetwork: string;
  segments: VlsmSegment[];
}

export type VlsmUserAnswers = Record<string, Partial<VlsmAnswer>>;

export interface VlsmCheck {
  segmentId: string;
  label: string;
  pass: boolean;
  explanation: string;
}

export interface VlsmResult {
  checks: VlsmCheck[];
  passed: boolean;
}
