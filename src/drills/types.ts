export interface DrillQuestion {
  id: string;
  prompt: string;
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
