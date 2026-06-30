import type { AppStatus } from "../ai/types";
import { Icon } from "./Icon";

const steps = [
  { status: "reading", label: "本文を読み取り中", detail: "中心テーマを確認" },
  { status: "extracting", label: "重要ポイントを整理中", detail: "要点をピックアップ" },
  { status: "explaining", label: "やさしい解説を作成中", detail: "言葉をかみくだく" },
  { status: "thinking", label: "見解を生成中", detail: "読み取れる範囲で考察" },
  { status: "summarizing", label: "まとめを準備中", detail: "今日のポイントを整理" },
] as const;

const progressOrder: AppStatus[] = ["idle", "reading", "extracting", "explaining", "thinking", "summarizing", "complete"];

export function ProgressSteps({ status }: { status: AppStatus }) {
  const currentIndex = status === "error" || status === "loadingModel" || status === "fetchingModel"
    ? -1
    : status === "inferencing"
      ? 1
      : status === "formatting"
        ? 5
        : progressOrder.indexOf(status);
  return (
    <section className="panel progress-panel" aria-label="解説の進行状況">
      {steps.map((step, index) => {
        const stepOrder = index + 1;
        const complete = currentIndex > stepOrder;
        const active = currentIndex === stepOrder;
        return (
          <div className={`progress-step ${active ? "active" : ""} ${complete ? "done" : ""}`} key={step.status}>
            <span className="step-number">{complete ? <Icon name="check" size={15} /> : index + 1}</span>
            <span className="step-label">{step.label}</span>
            <span className="step-detail">{step.detail}</span>
            {index < steps.length - 1 && <span className="step-line" aria-hidden="true" />}
          </div>
        );
      })}
    </section>
  );
}
