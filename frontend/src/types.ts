
export interface Check {
  id: string;
  label: string;
  points: number;
  max: number;
  hit: boolean;
  detail: string;
}

export interface VerdictResult {
  verdict: "phishing" | "suspicious" | "safe";
  score: number;
  confidence: number;
  aiUsed: boolean;
  checks: Check[];
  reasons: string[];
}
