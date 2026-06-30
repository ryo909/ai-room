import type { AnalysisResult } from "../ai/types";
import { Icon } from "./Icon";

type BoardCardProps = {
  variant: string;
  icon: string;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
};

function BoardCard({ variant, icon, title, children, wide }: BoardCardProps) {
  return (
    <article className={`analysis-card ${variant} ${wide ? "wide" : ""}`}>
      <h3><span aria-hidden="true">{icon}</span>{title}</h3>
      <div className="card-content">{children}</div>
    </article>
  );
}

type AnalysisBoardProps = {
  result: AnalysisResult | null;
  onUseSample: () => void;
  runtimeNotice: string | null;
  noticeTone: "gemma" | "mock" | "fallback";
  elapsedMs: number | null;
};

function formatDuration(milliseconds: number): string {
  const seconds = milliseconds / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}秒`;
  return `${Math.floor(seconds / 60)}分${Math.floor(seconds % 60)}秒`;
}

export function AnalysisBoard({ result, onUseSample, runtimeNotice, noticeTone, elapsedMs }: AnalysisBoardProps) {
  return (
    <section className="panel analysis-board" aria-live="polite">
      <div className="board-heading">
        <h2><span className="section-icon"><Icon name="bulb" /></span>AI解説室の解説ボード</h2>
        {result && <span className="ready-badge"><Icon name="check" size={14} />解説完了</span>}
      </div>
      {runtimeNotice && (
        <div className={`runtime-notice ${noticeTone}`} role="status">
          <span>{runtimeNotice}</span>
          {elapsedMs !== null && <strong>処理時間：{formatDuration(elapsedMs)}</strong>}
        </div>
      )}
      {!result ? (
        <div className="empty-state">
          <div className="empty-illustration" aria-hidden="true"><Icon name="note" size={30} /></div>
          <p>文章を貼り付けて「解説をスタート」を押すと、<br />ここにAIの解説が表示されます。</p>
          <p className="empty-subtext">サンプルを使うと、AIが段階的に文章を読み解く様子を確認できます。</p>
          <button type="button" className="empty-sample-button" onClick={onUseSample}>
            <Icon name="sparkles" size={15} />サンプルを使ってみる
          </button>
        </div>
      ) : (
        <div className="analysis-grid" key={result.headline}>
          <BoardCard variant="blue" icon="💬" title="一言要約"><p>{result.headline}</p></BoardCard>
          <BoardCard variant="mint" icon="★" title="重要ポイント"><ul>{result.keyPoints.map((item) => <li key={item}>{item}</li>)}</ul></BoardCard>
          <BoardCard variant="orange" icon="☀" title="やさしい解説"><p>{result.easyExplanation}</p></BoardCard>
          <BoardCard variant="sky" icon="▤" title="背景説明"><p>{result.background}</p></BoardCard>
          <BoardCard variant="purple" icon="✦" title="私の見解"><p>{result.opinion}</p></BoardCard>
          <BoardCard variant="yellow" icon="!" title="注意点"><p>{result.caution}</p></BoardCard>
          <BoardCard variant="green" icon="✓" title="本日のまとめ"><ul>{result.summary.map((item) => <li key={item}>{item}</li>)}</ul></BoardCard>
          <BoardCard variant="closing" icon="🎓" title="締めコメント" wide><p>{result.closingLine}</p></BoardCard>
        </div>
      )}
    </section>
  );
}
