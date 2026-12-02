export interface DrillQuestion {
  id: string;
  prompt: string;
  /** Optional supporting context rendered above the prompt — a config block, a metrics row, etc. */
  context?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DrillSet {
  id: string;
  title: string;
  description: string;
  questions: DrillQuestion[];
}
