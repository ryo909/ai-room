import { MODEL_CONFIG, RUNTIME_MODEL_OPTIONS } from "../ai/modelConfig";
import type { RuntimeModelMode } from "../ai/modelConfig";
import type { AppStatus } from "../ai/types";
import { Icon } from "./Icon";

type Props = {
  value: string;
  status: AppStatus;
  error: string;
  modelMode: RuntimeModelMode;
  elapsedMs: number;
  warmupStatus: "idle" | "warming" | "ready" | "error" | "not-needed";
  warmupElapsedMs?: number;
  warmupError?: string;
  onChange: (value: string) => void;
  onSample: () => void;
  onAnalyze: () => void;
  onModelModeChange: (mode: RuntimeModelMode) => void;
  onUseStableMode: () => void;
  onWarmup: () => void;
};

const workingStatuses: AppStatus[] = [
  "loadingModel",
  "fetchingModel",
  "inferencing",
  "formatting",
  "reading",
  "extracting",
  "explaining",
  "thinking",
  "summarizing",
];

function formatDuration(milliseconds: number): string {
  const seconds = milliseconds / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}秒`;
  return `${Math.floor(seconds / 60)}分${Math.floor(seconds % 60)}秒`;
}

function getStatusCopy(status: AppStatus, mode: RuntimeModelMode) {
  const modelName = mode === "gemma-e2b" ? "Gemma 4 E2B" : "Gemma 4 E4B";
  switch (status) {
    case "loadingModel":
      return { title: "AIモデルを準備中", detail: `${modelName}を準備しています。初回は数分かかる場合があります。` };
    case "fetchingModel":
      return { title: "モデルファイルを取得中", detail: "ブラウザや通信環境によって時間がかかります。画面はそのままでお待ちください。" };
    case "inferencing":
      return { title: "推論中", detail: "Gemmaが本文を読み取り、解説を作成しています。" };
    case "formatting":
      return { title: "JSONを整形中", detail: "解説カードへ安全に表示できる形に整えています。" };
    default:
      return { title: "デモ安定モードで解析中", detail: "軽量なサンプル解析で解説を準備しています。" };
  }
}

function getButtonLabel(status: AppStatus): string {
  if (status === "loadingModel" || status === "fetchingModel") return "モデルを準備中…";
  if (status === "inferencing") return "Gemmaで推論中…";
  if (status === "formatting") return "JSONを整形中…";
  return "解説を作成中…";
}

function getWarmupLabel(
  status: Props["warmupStatus"],
  modelMode: RuntimeModelMode,
): string {
  if (status === "warming") return "準備中…";
  if (status === "ready") return `${modelMode === "gemma-e2b" ? "Gemma E2B" : "Gemma E4B"} 準備済み`;
  if (status === "not-needed" || modelMode === "mock") return "デモ安定モードでは準備不要です";
  if (status === "error") return "準備に失敗しました";
  return "モデルを事前準備";
}

export function InputPanel({
  value,
  status,
  error,
  modelMode,
  elapsedMs,
  warmupStatus,
  warmupElapsedMs,
  warmupError,
  onChange,
  onSample,
  onAnalyze,
  onModelModeChange,
  onUseStableMode,
  onWarmup,
}: Props) {
  const isWorking = workingStatuses.includes(status);
  const isOver = value.length > MODEL_CONFIG.maxInputChars;
  const statusCopy = getStatusCopy(status, modelMode);

  return (
    <section className="panel input-panel">
      <div className="input-heading-row">
        <h2><span className="section-icon"><Icon name="pen" /></span>知りたいことを入力してください</h2>
        <div className="model-tools">
          <label className="model-selector">
            <span>使用モデル</span>
            <select
              value={modelMode}
              onChange={(event) => onModelModeChange(event.target.value as RuntimeModelMode)}
              disabled={isWorking}
              aria-label="使用モデルを選択"
            >
              {RUNTIME_MODEL_OPTIONS.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}：{option.description}
                </option>
              ))}
            </select>
          </label>
          <div className="warmup-control">
            <button
              type="button"
              className={`warmup-button ${warmupStatus}`}
              onClick={onWarmup}
              disabled={
                isWorking ||
                warmupStatus === "warming" ||
                warmupStatus === "ready" ||
                modelMode === "mock"
              }
              title={warmupError}
            >
              {warmupStatus === "warming" && <span className="spinner warmup-spinner" />}
              {getWarmupLabel(warmupStatus, modelMode)}
            </button>
            <span className="warmup-help">
              初回のみモデル取得に時間がかかる場合があります。発表前に準備しておくとスムーズです。
              {warmupElapsedMs !== undefined && warmupStatus !== "warming" && (
                <strong> 準備時間：{formatDuration(warmupElapsedMs)}</strong>
              )}
              {warmupStatus === "error" && (
                <em> デモ安定モードへの切り替えをご利用ください。</em>
              )}
            </span>
          </div>
        </div>
      </div>
      <div className={`textarea-wrap ${isOver ? "invalid" : ""}`}>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="例：生成AIを活用した業務支援ツールが増えています。従来のAIチャットは..."
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "input-error" : undefined}
          disabled={isWorking}
        />
        <span className={`char-count ${isOver ? "over" : ""}`}>{value.length.toLocaleString()} / {MODEL_CONFIG.maxInputChars.toLocaleString()}字</span>
      </div>
      <div className="input-footer">
        <div>
          <button type="button" className="secondary-button" onClick={onSample} disabled={isWorking}>サンプルを使う</button>
          {error && <p id="input-error" className="error-message" role="alert">{error}</p>}
        </div>
        <button type="button" className="primary-button" onClick={onAnalyze} disabled={isWorking}>
          {isWorking ? <span className="spinner" /> : <Icon name="send" size={18} />}
          {isWorking ? getButtonLabel(status) : "解説をスタート"}
        </button>
      </div>
      {isWorking && (
        <div className="model-loading-note" role="status">
          <span className="status-orbit" aria-hidden="true"><span /></span>
          <span className="model-status-copy">
            <strong>{statusCopy.title}</strong>
            <span>{statusCopy.detail}</span>
          </span>
          <span className="live-elapsed">経過 {formatDuration(elapsedMs)}</span>
          {modelMode !== "mock" && (
            <button type="button" className="stable-mode-button" onClick={onUseStableMode}>
              デモ安定モードで表示
            </button>
          )}
        </div>
      )}
    </section>
  );
}
