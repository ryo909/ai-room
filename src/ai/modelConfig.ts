export type ModelProvider = "mock" | "gemma-local";
export type GemmaModelVariant = "e4b" | "e2b";
export type RuntimeModelMode = "mock" | "gemma-e2b" | "gemma-e4b";

const providerFromEnv = import.meta.env.VITE_AI_PROVIDER;
const gemmaModelFromEnv = import.meta.env.VITE_GEMMA_MODEL;
const e4bModelUrlFromEnv = import.meta.env.VITE_GEMMA_E4B_MODEL_URL;
const e2bModelUrlFromEnv = import.meta.env.VITE_GEMMA_E2B_MODEL_URL;
const e4bTimeoutFromEnv = Number(import.meta.env.VITE_GEMMA_E4B_TIMEOUT_MS);
const e2bTimeoutFromEnv = Number(import.meta.env.VITE_GEMMA_E2B_TIMEOUT_MS);

const provider: ModelProvider =
  providerFromEnv === "mock" || providerFromEnv === "gemma-local"
    ? providerFromEnv
    : "gemma-local";

const defaultGemmaModel: GemmaModelVariant =
  gemmaModelFromEnv === "e2b" ? "e2b" : "e4b";

const defaultRuntimeMode: RuntimeModelMode =
  provider === "mock"
    ? "mock"
    : defaultGemmaModel === "e2b"
      ? "gemma-e2b"
      : "gemma-e4b";

export const RUNTIME_MODEL_OPTIONS: ReadonlyArray<{
  value: RuntimeModelMode;
  label: string;
  description: string;
}> = [
  { value: "mock", label: "デモ安定モード", description: "高速・確実" },
  { value: "gemma-e2b", label: "Gemma E2B", description: "軽量AI" },
  { value: "gemma-e4b", label: "Gemma E4B", description: "高品質AI" },
];

export const MODEL_CONFIG = {
  provider,
  defaultRuntimeMode,
  modelName: "gemma-4-e4b",
  fallbackModelName: "gemma-4-e2b",
  maxInputChars: 2000,
  gemma: {
    defaultModel: defaultGemmaModel,
    e4bModelUrl:
      e4bModelUrlFromEnv ||
      "https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/main/gemma-4-E4B-it-web.litertlm",
    e2bModelUrl:
      e2bModelUrlFromEnv ||
      "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/main/gemma-4-E2B-it-web.litertlm",
    maxOutputChars: 2200,
    e4bTimeoutMs:
      Number.isFinite(e4bTimeoutFromEnv) && e4bTimeoutFromEnv > 0
        ? e4bTimeoutFromEnv
        : 5 * 60 * 1000,
    e2bTimeoutMs:
      Number.isFinite(e2bTimeoutFromEnv) && e2bTimeoutFromEnv > 0
        ? e2bTimeoutFromEnv
        : 3 * 60 * 1000,
  },
} as const;

export function getGemmaVariant(mode: RuntimeModelMode): GemmaModelVariant | null {
  if (mode === "gemma-e4b") return "e4b";
  if (mode === "gemma-e2b") return "e2b";
  return null;
}

export function getRuntimeModelLabel(mode: RuntimeModelMode): string {
  return RUNTIME_MODEL_OPTIONS.find((option) => option.value === mode)?.label ?? mode;
}
