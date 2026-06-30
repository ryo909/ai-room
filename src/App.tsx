import { useEffect, useRef, useState } from "react";
import type { AnalysisResult, AdapterRuntimeInfo, AppStatus } from "./ai/types";
import { getAIAdapter } from "./ai/getAIAdapter";
import {
  getGemmaEngineCacheState,
  warmupGemmaModel,
} from "./ai/adapters/gemmaLocalAdapter";
import {
  getRuntimeModelLabel,
  MODEL_CONFIG,
} from "./ai/modelConfig";
import type { RuntimeModelMode } from "./ai/modelConfig";
import { Sidebar } from "./components/Sidebar";
import { CharacterPanel } from "./components/CharacterPanel";
import { HeaderActions } from "./components/HeaderActions";
import { InputPanel } from "./components/InputPanel";
import { ProgressSteps } from "./components/ProgressSteps";
import { AnalysisBoard } from "./components/AnalysisBoard";
import { Icon } from "./components/Icon";

const SAMPLE_TEXT = "生成AIを活用した業務支援ツールが増えています。従来のAIチャットは、ユーザーが質問を入力し、その回答を受け取る使い方が中心でした。しかし最近では、AIが文章を読み取り、要点を整理し、次に必要な作業を提案するような使い方が広がっています。これにより、社内資料の要約、会議メモの整理、顧客対応文の作成など、さまざまな場面で業務効率化が期待されています。一方で、AIが誤った内容をもっともらしく出力する可能性もあり、重要な判断には人間による確認が必要です。";
const mockStages: AppStatus[] = ["reading", "extracting", "explaining", "thinking", "summarizing"];
const workingStatuses: AppStatus[] = [
  "loadingModel",
  "fetchingModel",
  "inferencing",
  "formatting",
  ...mockStages,
];
const delay = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

type NoticeTone = "gemma" | "mock" | "fallback";
type WarmupStatus = "idle" | "warming" | "ready" | "error" | "not-needed";
type WarmupEntry = {
  status: WarmupStatus;
  elapsedMs?: number;
  error?: string;
};
type WarmupStateByModel = Partial<Record<RuntimeModelMode, WarmupEntry>>;

function App() {
  const [inputText, setInputText] = useState("");
  const [status, setStatus] = useState<AppStatus>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [modelMode, setModelMode] = useState<RuntimeModelMode>(MODEL_CONFIG.defaultRuntimeMode);
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<NoticeTone>("gemma");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [warmupStates, setWarmupStates] = useState<WarmupStateByModel>({
    mock: { status: "not-needed" },
    "gemma-e2b": { status: "idle" },
    "gemma-e4b": { status: "idle" },
  });
  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const isWorking = workingStatuses.includes(status);

  useEffect(() => () => {
    abortRef.current?.abort();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
  }, []);

  const startTimer = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    startedAtRef.current = performance.now();
    setElapsedMs(0);
    timerRef.current = window.setInterval(() => {
      setElapsedMs(performance.now() - startedAtRef.current);
    }, 250);
  };

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedMs(performance.now() - startedAtRef.current);
  };

  const handleInputChange = (value: string) => {
    setInputText(value);
    if (error) setError("");
    if (status === "error") setStatus("idle");
  };

  const handleSample = () => {
    setInputText(SAMPLE_TEXT);
    setError("");
    if (status === "error") setStatus("idle");
  };

  const handleModelModeChange = (mode: RuntimeModelMode) => {
    setModelMode(mode);
    setResult(null);
    setRuntimeNotice(null);
    setStatus("idle");
    setElapsedMs(0);

    if (mode !== "mock") {
      const cache = getGemmaEngineCacheState();
      const variant = mode === "gemma-e2b" ? "e2b" : "e4b";
      if (cache[variant]) {
        setWarmupStates((current) => ({
          ...current,
          [mode]: { status: "ready", elapsedMs: current[mode]?.elapsedMs ?? 0 },
        }));
      }
    }
  };

  const handleWarmup = async () => {
    if (modelMode === "mock") {
      setWarmupStates((current) => ({
        ...current,
        mock: { status: "not-needed" },
      }));
      return;
    }

    const targetMode = modelMode;
    setWarmupStates((current) => ({
      ...current,
      [targetMode]: { status: "warming" },
    }));
    const warmupResult = await warmupGemmaModel(targetMode);
    setWarmupStates((current) => ({
      ...current,
      [targetMode]: warmupResult.ok
        ? { status: "ready", elapsedMs: warmupResult.elapsedMs }
        : {
            status: "error",
            elapsedMs: warmupResult.elapsedMs,
            error: warmupResult.error,
          },
    }));
  };

  const validateInput = (): string | null => {
    const normalized = inputText.trim();
    if (!normalized) {
      setResult(null);
      setError("解説する文章を入力してください。");
      setStatus("error");
      return null;
    }
    if (inputText.length > MODEL_CONFIG.maxInputChars) {
      setResult(null);
      setError(`文章は${MODEL_CONFIG.maxInputChars.toLocaleString()}字以内にしてください。`);
      setStatus("error");
      return null;
    }
    return normalized;
  };

  const applyRuntimeNotice = (
    info: AdapterRuntimeInfo,
    requestedMode: RuntimeModelMode,
  ) => {
    if (info.usedMockFallback) {
      setNoticeTone("fallback");
      setRuntimeNotice(
        info.fallbackReason === "timeout"
          ? "Gemmaの応答が時間内に完了しなかったため、デモ安定モードで表示しています。"
          : "Gemma接続に失敗したため、デモ安定モードで表示しています。",
      );
      return;
    }
    if (info.provider === "mock") {
      setNoticeTone("mock");
      setRuntimeNotice("デモ安定モードによるサンプル解析結果です。");
      return;
    }

    const variant = info.activeModel ?? (requestedMode === "gemma-e2b" ? "e2b" : "e4b");
    setNoticeTone("gemma");
    setRuntimeNotice(`Gemma 4 ${variant.toUpperCase()}によるブラウザ内解析結果です。`);
  };

  const runAnalysis = async (requestedMode: RuntimeModelMode, normalized: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++runIdRef.current;
    let runtimeInfo: AdapterRuntimeInfo = {
      provider: requestedMode === "mock" ? "mock" : "gemma-local",
      usedMockFallback: false,
      activeModel: null,
      attemptedModels: [],
    };

    setError("");
    setResult(null);
    setRuntimeNotice(null);
    startTimer();

    try {
      if (requestedMode !== "mock") {
        setStatus("loadingModel");
        await delay(250);
        if (runId !== runIdRef.current) return;
      }

      const adapter = getAIAdapter(requestedMode, {
        signal: controller.signal,
        onProgress: (nextStatus) => {
          if (runId === runIdRef.current) setStatus(nextStatus);
        },
        onRuntimeInfo: (info) => {
          runtimeInfo = info;
        },
      });

      const analysisPromise = adapter.analyzeText(normalized);
      if (requestedMode === "mock") {
        for (const stage of mockStages) {
          if (runId !== runIdRef.current) return;
          setStatus(stage);
          await delay(180);
        }
      }

      const analysis = await analysisPromise;
      if (runId !== runIdRef.current) return;
      setResult(analysis);
      if (requestedMode !== "mock") {
        const cache = getGemmaEngineCacheState();
        const variant = requestedMode === "gemma-e2b" ? "e2b" : "e4b";
        if (cache[variant]) {
          setWarmupStates((current) => ({
            ...current,
            [requestedMode]: {
              status: "ready",
              elapsedMs: current[requestedMode]?.elapsedMs ?? performance.now() - startedAtRef.current,
            },
          }));
        }
      }
      applyRuntimeNotice(runtimeInfo, requestedMode);
      setStatus("complete");
      stopTimer();
    } catch (caughtError) {
      if (runId !== runIdRef.current) return;
      if (caughtError instanceof DOMException && caughtError.name === "AbortError") return;
      console.error(caughtError);
      setError("解説の作成に失敗しました。デモ安定モードでもう一度お試しください。");
      setStatus("error");
      stopTimer();
    } finally {
      if (runId === runIdRef.current) abortRef.current = null;
    }
  };

  const handleAnalyze = () => {
    const normalized = validateInput();
    if (normalized) void runAnalysis(modelMode, normalized);
  };

  const handleUseStableMode = () => {
    const normalized = inputText.trim();
    if (!normalized) return;
    runIdRef.current += 1;
    abortRef.current?.abort();
    setModelMode("mock");
    void runAnalysis("mock", normalized);
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <CharacterPanel status={status} />
      <main className="main-content">
        <HeaderActions />
        <InputPanel
          value={inputText}
          status={status}
          error={error}
          modelMode={modelMode}
          elapsedMs={elapsedMs}
          warmupStatus={warmupStates[modelMode]?.status ?? "idle"}
          warmupElapsedMs={warmupStates[modelMode]?.elapsedMs}
          warmupError={warmupStates[modelMode]?.error}
          onChange={handleInputChange}
          onSample={handleSample}
          onAnalyze={handleAnalyze}
          onModelModeChange={handleModelModeChange}
          onUseStableMode={handleUseStableMode}
          onWarmup={() => void handleWarmup()}
        />
        <ProgressSteps status={status} />
        <AnalysisBoard
          result={result}
          onUseSample={handleSample}
          runtimeNotice={runtimeNotice}
          noticeTone={noticeTone}
          elapsedMs={result ? elapsedMs : null}
        />
        <footer className="app-footer">
          <p><Icon name="shield" size={17} />本解説は貼り付けられた本文をもとにAIが要約・整理したものです。最新情報や正確性が重要な内容は、信頼できる情報源をご確認ください。</p>
          <span>選択モデル：{getRuntimeModelLabel(modelMode)}</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
