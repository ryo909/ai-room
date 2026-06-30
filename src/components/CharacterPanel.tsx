import type { AppStatus } from "../ai/types";

export const statusMessages: Record<AppStatus, string> = {
  idle: "ニュースやメモを貼ってください。一緒にわかりやすく整理します。",
  loadingModel: "AIモデルを準備しています。初回は少し時間がかかります。",
  fetchingModel: "モデルを受け取っています。待っている間も、ここで進み具合をお知らせします。",
  inferencing: "Gemmaが本文を読み取り、解説を考えています。",
  formatting: "解説をカードに表示できる形へ整えています。",
  reading: "まずは本文の中心テーマを探します。",
  extracting: "重要そうなポイントを整理しています。",
  explaining: "専門的な内容を、やさしく言い換えます。",
  thinking: "本文から読み取れる範囲で、私の見方をまとめます。",
  summarizing: "最後に、今日のポイントをまとめます。",
  complete: "解説がまとまりました。今日のポイントを確認してみましょう。",
  error: "うまく読み取れませんでした。文章を少し短くして、もう一度試してください。",
};

const workingStatuses: AppStatus[] = ["loadingModel", "fetchingModel", "inferencing", "formatting", "reading", "extracting", "explaining", "thinking", "summarizing"];

export function CharacterPanel({ status }: { status: AppStatus }) {
  const isWorking = workingStatuses.includes(status);
  return (
    <section className={`character-panel ${isWorking ? "is-working" : ""}`} aria-live="polite">
      <div className="speech-bubble" key={status}>{statusMessages[status]}</div>
      <div className="robot-aura">
        <img src="./assets/ai_robot.png" alt="解説を案内するAIロボット" />
      </div>
      <div className="character-floor" aria-hidden="true" />
    </section>
  );
}
