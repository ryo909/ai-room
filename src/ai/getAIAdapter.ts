import { createGemmaLocalAdapter } from "./adapters/gemmaLocalAdapter";
import { mockAdapter } from "./adapters/mockAdapter";
import { getGemmaVariant } from "./modelConfig";
import type { RuntimeModelMode } from "./modelConfig";
import type { AdapterRuntimeInfo, AIModelAdapter, AppStatus } from "./types";

type AdapterHooks = {
  signal?: AbortSignal;
  onProgress?: (status: AppStatus) => void;
  onRuntimeInfo?: (info: AdapterRuntimeInfo) => void;
};

export function getAIAdapter(
  mode: RuntimeModelMode,
  hooks: AdapterHooks = {},
): AIModelAdapter {
  const variant = getGemmaVariant(mode);
  if (variant) {
    return createGemmaLocalAdapter({
      variant,
      signal: hooks.signal,
      onProgress: hooks.onProgress,
      onRuntimeInfo: hooks.onRuntimeInfo,
    });
  }

  return {
    async analyzeText(inputText) {
      const result = await mockAdapter.analyzeText(inputText);
      hooks.onRuntimeInfo?.({
        provider: "mock",
        usedMockFallback: false,
        activeModel: null,
        attemptedModels: [],
      });
      return result;
    },
  };
}
