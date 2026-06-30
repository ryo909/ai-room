import { Engine } from "@litert-lm/core";
import type { Message } from "@litert-lm/core";
import { getGemmaVariant, MODEL_CONFIG } from "../modelConfig";
import type { GemmaModelVariant, RuntimeModelMode } from "../modelConfig";
import { ANALYSIS_SYSTEM_PROMPT, buildGemmaPrompt } from "../prompts";
import type {
  AdapterRuntimeInfo,
  AIModelAdapter,
  AnalysisResult,
  AppStatus,
} from "../types";
import { mockAdapter } from "./mockAdapter";

type GemmaProgressStatus = Extract<
  AppStatus,
  "loadingModel" | "fetchingModel" | "inferencing" | "formatting" | "reading"
>;

export type GemmaAdapterOptions = {
  variant: GemmaModelVariant;
  signal?: AbortSignal;
  onProgress?: (status: GemmaProgressStatus) => void;
  onRuntimeInfo?: (info: AdapterRuntimeInfo) => void;
};

type ControlledRun = {
  stopped: boolean;
  cancelActive: () => void;
};

class GemmaTimeoutError extends Error {
  constructor() {
    super("Gemma response timed out.");
    this.name = "GemmaTimeoutError";
  }
}

class GemmaStageError extends Error {
  constructor(
    readonly stage: "load-error" | "inference-error" | "parse-error",
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause));
    this.name = "GemmaStageError";
  }
}

const DEFAULT_KEY_POINTS = [
  "本文の中心となる内容を整理しました。",
  "本文から読み取れる背景を確認しました。",
  "判断時に確認したい注意点を整理しました。",
];

const DEFAULT_SUMMARY = [
  "中心テーマを確認する。",
  "背景と重要点を整理する。",
  "重要事項は元情報を確認する。",
];

const engineCache = new Map<GemmaModelVariant, Promise<Engine>>();
const readyEngines = new Set<GemmaModelVariant>();

function getModelUrl(variant: GemmaModelVariant): string {
  return variant === "e4b"
    ? MODEL_CONFIG.gemma.e4bModelUrl
    : MODEL_CONFIG.gemma.e2bModelUrl;
}

function getTimeoutMs(variant: GemmaModelVariant): number {
  return variant === "e4b"
    ? MODEL_CONFIG.gemma.e4bTimeoutMs
    : MODEL_CONFIG.gemma.e2bTimeoutMs;
}

function getEngine(variant: GemmaModelVariant): Promise<Engine> {
  const cached = engineCache.get(variant);
  if (cached) {
    console.info(`[gemmaLocalAdapter] Reusing ${variant.toUpperCase()} engine cache.`);
    return cached;
  }

  const startedAt = performance.now();
  console.info(`[gemmaLocalAdapter] Model load started: Gemma 4 ${variant.toUpperCase()}.`);
  const enginePromise = Engine.create(
    {
      model: getModelUrl(variant),
      mainExecutorSettings: { maxNumTokens: 8192 },
    },
    ANALYSIS_SYSTEM_PROMPT,
  )
    .then((engine) => {
      readyEngines.add(variant);
      console.info(
        `[gemmaLocalAdapter] Model load completed: Gemma 4 ${variant.toUpperCase()} (${formatLogDuration(performance.now() - startedAt)}).`,
      );
      return engine;
    })
    .catch((error) => {
      engineCache.delete(variant);
      readyEngines.delete(variant);
      throw error;
    });

  engineCache.set(variant, enginePromise);
  return enginePromise;
}

export function getGemmaEngineCacheState(): Record<GemmaModelVariant, boolean> {
  return {
    e4b: readyEngines.has("e4b"),
    e2b: readyEngines.has("e2b"),
  };
}

export async function prepareGemmaLocalModel(
  variant: GemmaModelVariant = MODEL_CONFIG.gemma.defaultModel,
): Promise<boolean> {
  try {
    await getEngine(variant);
    return true;
  } catch {
    return false;
  }
}

export async function warmupGemmaModel(
  modelMode: Extract<RuntimeModelMode, "gemma-e2b" | "gemma-e4b">,
): Promise<{
  ok: boolean;
  modelLabel: string;
  elapsedMs: number;
  error?: string;
}> {
  const startedAt = performance.now();
  const variant = getGemmaVariant(modelMode);
  const modelLabel = variant ? `Gemma 4 ${variant.toUpperCase()}` : "Gemma";
  console.info(`[gemmaLocalAdapter] Warmup started: ${modelLabel}.`);

  try {
    if (!variant) throw new Error("Warmup requires a Gemma model mode.");
    await getEngine(variant);
    const elapsedMs = performance.now() - startedAt;
    console.info(
      `[gemmaLocalAdapter] Warmup completed: ${modelLabel} (${formatLogDuration(elapsedMs)}).`,
    );
    return { ok: true, modelLabel, elapsedMs };
  } catch (error) {
    const elapsedMs = performance.now() - startedAt;
    const detail = error instanceof Error ? error.message : String(error);
    console.warn(`[gemmaLocalAdapter] Warmup failed: ${modelLabel}.`, error);
    return { ok: false, modelLabel, elapsedMs, error: detail };
  }
}

function getResponseText(response: Message): string {
  if (typeof response.content === "string") return response.content;
  if (!Array.isArray(response.content)) return "";
  return response.content
    .filter((item) => item.type === "text" && typeof item.text === "string")
    .map((item) => item.text)
    .join("");
}

function extractJsonText(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  throw new Error("No JSON object found in Gemma output.");
}

function repairJsonText(jsonText: string): string {
  let repaired = "";
  let insideString = false;
  let escaped = false;

  for (const character of jsonText) {
    if (escaped) {
      repaired += character;
      escaped = false;
    } else if (character === "\\" && insideString) {
      repaired += character;
      escaped = true;
    } else if (character === '"') {
      insideString = !insideString;
      repaired += character;
    } else if (insideString && /[\n\r\t]/.test(character)) {
      repaired += " ";
    } else {
      repaired += character;
    }
  }
  return repaired.replace(/,\s*([}\]])/g, "$1");
}

function parseGemmaJson(rawText: string): unknown {
  const jsonText = extractJsonText(rawText);
  console.info("[gemmaLocalAdapter] Extracted JSON:", jsonText);
  try {
    const parsed = JSON.parse(jsonText);
    console.info("[gemmaLocalAdapter] JSON parse succeeded.");
    return parsed;
  } catch (firstError) {
    console.warn("[gemmaLocalAdapter] Initial JSON parse failed. Trying repair.", firstError);
    try {
      const parsed = JSON.parse(repairJsonText(jsonText));
      console.info("[gemmaLocalAdapter] JSON repair and parse succeeded.");
      return parsed;
    } catch (repairError) {
      console.warn("[gemmaLocalAdapter] JSON parse failed after repair.", repairError);
      throw repairError;
    }
  }
}

function normalizeText(value: unknown, fallback: string, maxLength: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  const normalized = text || fallback;
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength - 1)}…`
    : normalized;
}

function normalizeList(value: unknown, defaults: string[], maxItemLength: number): string[] {
  const values = Array.isArray(value)
    ? value
        .map((item) => normalizeText(item, "", maxItemLength))
        .filter(Boolean)
        .slice(0, 3)
    : [];
  while (values.length < 3) values.push(defaults[values.length]);
  return values;
}

function normalizeAnalysisResult(value: unknown): AnalysisResult {
  const obj = value && typeof value === "object"
    ? (value as Partial<AnalysisResult>)
    : {};
  return {
    headline: normalizeText(obj.headline, "本文の中心内容を整理しました。", 70),
    keyPoints: normalizeList(obj.keyPoints, DEFAULT_KEY_POINTS, 90),
    easyExplanation: normalizeText(obj.easyExplanation, "本文の内容をやさしく整理しました。", 260),
    background: normalizeText(obj.background, "本文から読み取れる背景を整理しました。", 220),
    opinion: normalizeText(obj.opinion, "本文から読み取れる範囲で見解をまとめました。", 200),
    caution: normalizeText(obj.caution, "本文の範囲には限界があります。重要な内容は元情報を確認してください。", 180),
    summary: normalizeList(obj.summary, DEFAULT_SUMMARY, 60),
    closingLine: normalizeText(obj.closingLine, "今日のポイントを確認して、次の判断に活かしましょう。", 90),
  };
}

function createAbortError(): DOMException {
  return new DOMException("Gemma run was cancelled.", "AbortError");
}

function runWithControls<T>(
  operation: (control: ControlledRun) => Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  const control: ControlledRun = { stopped: false, cancelActive: () => undefined };

  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      signal?.removeEventListener("abort", handleAbort);
      callback();
    };
    const handleAbort = () => {
      control.stopped = true;
      control.cancelActive();
      finish(() => reject(createAbortError()));
    };
    const timeoutId = window.setTimeout(() => {
      control.stopped = true;
      control.cancelActive();
      finish(() => reject(new GemmaTimeoutError()));
    }, timeoutMs);

    if (signal?.aborted) {
      handleAbort();
      return;
    }
    signal?.addEventListener("abort", handleAbort, { once: true });

    operation(control).then(
      (value) => finish(() => resolve(value)),
      (error) => finish(() => reject(error)),
    );
  });
}

async function runGemmaAnalysis(
  inputText: string,
  options: GemmaAdapterOptions,
  control: ControlledRun,
): Promise<AnalysisResult> {
  const { variant, onProgress } = options;
  console.info(`[gemmaLocalAdapter] Selected model: Gemma 4 ${variant.toUpperCase()}.`);

  if (!readyEngines.has(variant)) onProgress?.("fetchingModel");
  let engine: Engine;
  try {
    engine = await getEngine(variant);
  } catch (error) {
    throw new GemmaStageError("load-error", error);
  }
  if (control.stopped) throw createAbortError();

  onProgress?.("inferencing");
  console.info(`[gemmaLocalAdapter] Inference started: Gemma 4 ${variant.toUpperCase()}.`);
  let rawText: string;
  try {
    const conversation = await engine.createConversation({
      preface: { messages: [{ role: "system", content: ANALYSIS_SYSTEM_PROMPT }] },
      sessionConfig: {
        maxOutputTokens: 1200,
        samplerParams: { temperature: 0.2, k: 20, p: 0.9 },
      },
    });
    control.cancelActive = () => conversation.cancel();
    const response = await conversation.sendMessage(buildGemmaPrompt(inputText));
    rawText = getResponseText(response);
    if (!rawText.trim()) throw new Error("Gemma returned an empty response.");
  } catch (error) {
    if (control.stopped) throw createAbortError();
    throw new GemmaStageError("inference-error", error);
  }
  if (control.stopped) throw createAbortError();

  console.info("[gemmaLocalAdapter] Raw output:", rawText);
  onProgress?.("formatting");
  try {
    return normalizeAnalysisResult(parseGemmaJson(rawText));
  } catch (error) {
    throw new GemmaStageError("parse-error", error);
  }
}

function formatLogDuration(milliseconds: number): string {
  return milliseconds < 60_000
    ? `${(milliseconds / 1000).toFixed(1)}s`
    : `${Math.floor(milliseconds / 60_000)}m ${Math.round((milliseconds % 60_000) / 1000)}s`;
}

export function createGemmaLocalAdapter(options: GemmaAdapterOptions): AIModelAdapter {
  return {
    async analyzeText(inputText: string): Promise<AnalysisResult> {
      const startedAt = performance.now();
      const { variant, onProgress, onRuntimeInfo } = options;
      try {
        const result = await runWithControls(
          (control) => runGemmaAnalysis(inputText, options, control),
          getTimeoutMs(variant),
          options.signal,
        );
        const info: AdapterRuntimeInfo = {
          provider: "gemma-local",
          usedMockFallback: false,
          activeModel: variant,
          attemptedModels: [variant],
        };
        onRuntimeInfo?.(info);
        console.info("[gemmaLocalAdapter] Fallback: no.");
        console.info(`[gemmaLocalAdapter] Total time: ${formatLogDuration(performance.now() - startedAt)}.`);
        return result;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;

        const fallbackReason = error instanceof GemmaTimeoutError
          ? "timeout"
          : error instanceof GemmaStageError
            ? error.stage
            : "inference-error";
        console.warn("[gemmaLocalAdapter] Falling back to mockAdapter.", error);
        onProgress?.("reading");
        const result = await mockAdapter.analyzeText(inputText);
        const info: AdapterRuntimeInfo = {
          provider: "gemma-local",
          usedMockFallback: true,
          activeModel: null,
          attemptedModels: [variant],
          fallbackReason,
          detail: error instanceof Error ? error.message : String(error),
        };
        onRuntimeInfo?.(info);
        console.info(`[gemmaLocalAdapter] Fallback: yes (${fallbackReason}).`);
        console.info(`[gemmaLocalAdapter] Total time: ${formatLogDuration(performance.now() - startedAt)}.`);
        return result;
      }
    },
  };
}

export const gemmaLocalAdapter = createGemmaLocalAdapter({
  variant: MODEL_CONFIG.gemma.defaultModel,
});
