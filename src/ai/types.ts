export type AppStatus =
  | "idle"
  | "loadingModel"
  | "fetchingModel"
  | "inferencing"
  | "formatting"
  | "reading"
  | "extracting"
  | "explaining"
  | "thinking"
  | "summarizing"
  | "complete"
  | "error";

export type AnalysisResult = {
  headline: string;
  keyPoints: string[];
  easyExplanation: string;
  background: string;
  opinion: string;
  caution: string;
  summary: string[];
  closingLine: string;
};

export interface AIModelAdapter {
  analyzeText(inputText: string): Promise<AnalysisResult>;
}

export type AdapterRuntimeInfo = {
  provider: "mock" | "gemma-local";
  usedMockFallback: boolean;
  activeModel: "e4b" | "e2b" | null;
  attemptedModels: ("e4b" | "e2b")[];
  fallbackReason?: "load-error" | "inference-error" | "parse-error" | "timeout";
  detail?: string;
};
