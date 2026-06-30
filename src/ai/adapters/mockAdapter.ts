import type { AIModelAdapter, AnalysisResult } from "../types";

type DetectedTopic =
  | "AI活用"
  | "教育"
  | "ビジネス"
  | "テクノロジー"
  | "リスク・注意点"
  | "一般";

type TopicRule = {
  topic: Exclude<DetectedTopic, "一般">;
  keywords: string[];
};

type TopicContent = Pick<
  AnalysisResult,
  "headline" | "keyPoints" | "opinion" | "summary" | "closingLine"
> & {
  easyCore: string;
  background: string;
};

const topicRules: TopicRule[] = [
  {
    topic: "AI活用",
    keywords: ["AI", "生成AI", "人工知能", "チャット", "自動化", "業務支援", "Gemma", "LLM"],
  },
  {
    topic: "教育",
    keywords: ["教育", "学習", "教師", "生徒", "授業", "教材", "学校"],
  },
  {
    topic: "ビジネス",
    keywords: ["業務", "社内", "顧客", "営業", "資料", "会議", "効率化", "導入"],
  },
  {
    topic: "テクノロジー",
    keywords: ["技術", "システム", "ツール", "開発", "データ", "API", "アプリ"],
  },
  {
    topic: "リスク・注意点",
    keywords: ["リスク", "懸念", "問題", "誤り", "確認", "安全", "個人情報", "情報漏洩"],
  },
];

const cautionKeywords = [
  "リスク",
  "懸念",
  "問題",
  "誤り",
  "誤った",
  "確認",
  "安全",
  "個人情報",
  "情報漏洩",
  "漏洩",
];

const topicContents: Record<DetectedTopic, TopicContent> = {
  AI活用: {
    headline: "この文章の中心は、AIを活用して情報整理や業務支援の役割を広げることです。",
    keyPoints: [
      "AIは文章を読み取り、要点整理や下書き作成を支援できる。",
      "業務効率化が期待できる一方、人間による確認が必要。",
      "AIを使う範囲と確認する範囲を分けることが重要。",
    ],
    easyCore: "難しい文章や作業をAIがいったん整理し、人が判断しやすい形に変える",
    background:
      "生成AIは、質問への回答だけでなく、要約・分類・下書きなど作業の途中を支える用途へ広がっています。",
    opinion:
      "私の見方では、AIにすべてを任せるより、情報整理の最初の一歩を任せて人が仕上げる使い方に価値があります。",
    summary: ["AIは情報整理を支援できる。", "活用範囲を決めることが大切。", "重要な確認は人が担う。"],
    closingLine:
      "今日のポイントは、AIを“答える道具”ではなく、“整理して伝えるパートナー”として使う視点です。",
  },
  教育: {
    headline: "この文章の中心は、AIやデジタル技術が学び方・教え方を変えつつあることです。",
    keyPoints: [
      "AIは理解度に合わせた説明や教材作成の支援に使える。",
      "学習効率の向上が期待できる一方、考える力をどう育てるかが課題。",
      "AIを答えを出す道具ではなく、考える補助として使う視点が重要。",
    ],
    easyCore: "一人ひとりの学びに合わせてAIが説明や練習を手伝い、先生と生徒の学習を支える",
    background:
      "教育現場では、個別に説明を変えたり教材準備を補助したりするデジタル活用が進んでいます。",
    opinion:
      "本文から読み取れる範囲では、AIの答えをそのまま渡すのではなく、考えるきっかけを増やす使い方が大切です。",
    summary: ["AIは個別の学びを支援できる。", "教材や説明づくりに活用できる。", "考える過程を残すことが重要。"],
    closingLine:
      "今日のポイントは、AIを“答えを出す機械”ではなく、“学びを支える相棒”として使うことです。",
  },
  ビジネス: {
    headline: "この文章の中心は、業務の進め方を見直し、効率化と確認体制を両立させることです。",
    keyPoints: [
      "小さな業務から試すことで導入しやすい。",
      "資料作成、議事録、メール文面などは活用しやすい領域。",
      "最終判断や重要確認は人間が担う必要がある。",
    ],
    easyCore: "毎日の仕事を整理して機械に任せやすい部分を見つけ、人は判断が必要な仕事に集中する",
    background:
      "企業では、定型的な資料作成や情報共有から新しいツールを試し、効果を確かめながら導入範囲を広げる動きがあります。",
    opinion:
      "私の見方では、最初から大きく変えるより、効果を測りやすい小さな業務から試すほうが現実的です。",
    summary: ["小さな業務から試す。", "定型作業は効率化しやすい。", "最終判断は人が行う。"],
    closingLine:
      "今日のポイントは、AIに任せる作業と、人が確認する作業を分けることです。",
  },
  テクノロジー: {
    headline: "この文章の中心は、新しい技術やシステムを使って情報や作業の流れを改善することです。",
    keyPoints: [
      "技術は目的に合わせて選ぶことが重要。",
      "既存の仕組みとの連携や使いやすさが導入効果を左右する。",
      "小さく検証し、問題を確認しながら改善する必要がある。",
    ],
    easyCore: "新しい技術を入れるだけでなく、実際の使い方に合うよう少しずつ試して整える",
    background:
      "システムやアプリの活用では、機能の多さだけでなく、既存データとの連携や運用のしやすさが重視されています。",
    opinion:
      "私の見方では、技術そのものの新しさより、利用者が無理なく使えて改善を続けられる設計が重要です。",
    summary: ["技術は目的から選ぶ。", "連携と使いやすさを確認する。", "小さく試して改善する。"],
    closingLine:
      "今日のポイントは、新しい技術を“入れること”より、“使い続けられる形にすること”です。",
  },
  "リスク・注意点": {
    headline: "この文章の中心は、便利さだけでなく、誤りや安全面のリスクを確認しながら活用することです。",
    keyPoints: [
      "想定されるリスクを事前に洗い出す必要がある。",
      "重要な情報や外部共有には確認手順が欠かせない。",
      "問題が起きた場合の対応範囲と責任を明確にすることが重要。",
    ],
    easyCore: "便利な仕組みを安心して使うために、間違いや情報の扱い方を先に確認しておく",
    background:
      "新しい仕組みを導入する際は、精度だけでなく、情報管理や確認体制を含めた運用ルールが求められます。",
    opinion:
      "本文から読み取れる範囲では、利用を止めるのではなく、確認手順と扱ってよい情報を明確にすることが大切です。",
    summary: ["リスクを事前に確認する。", "重要情報には確認手順を設ける。", "安全な利用範囲を決める。"],
    closingLine:
      "今日のポイントは、便利さと安全性をセットで考え、確認できる仕組みを用意することです。",
  },
  一般: {
    headline: "この文章の中心は、伝えたい内容を整理し、重要な点と注意点をわかりやすく捉えることです。",
    keyPoints: [
      "文章の冒頭から中心となる話題を確認できる。",
      "期待される変化と、その理由を分けて読むと理解しやすい。",
      "重要な内容は元の文章に戻って確認する必要がある。",
    ],
    easyCore: "文章の大事な部分を先に見つけ、背景と注意点に分けて理解する",
    background:
      "情報を正しく共有するには、結論だけでなく、その背景や前提も一緒に整理することが大切です。",
    opinion:
      "私の見方では、短くまとめるだけでなく、次に何を確認すべきかが見える整理に価値があります。",
    summary: ["中心テーマを押さえる。", "背景と注意点を分ける。", "重要事項は元情報を確認する。"],
    closingLine:
      "今日のポイントは、文章を“読む”だけでなく、“要点・背景・注意点に分けて捉える”ことです。",
  },
};

const wait = (milliseconds: number) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

const normalizeText = (inputText: string) => inputText.trim().replace(/\s+/g, " ");

const countOccurrences = (inputText: string, keyword: string) => {
  const source = inputText.toLocaleLowerCase("ja");
  const target = keyword.toLocaleLowerCase("ja");
  if (!target) return 0;

  let count = 0;
  let position = 0;
  while ((position = source.indexOf(target, position)) !== -1) {
    count += 1;
    position += target.length;
  }
  return count;
};

function detectTopic(inputText: string): DetectedTopic {
  let detectedTopic: DetectedTopic = "一般";
  let highestScore = 0;

  topicRules.forEach((rule) => {
    const score = rule.keywords.reduce(
      (total, keyword) => total + countOccurrences(inputText, keyword),
      0,
    );
    if (score > highestScore) {
      highestScore = score;
      detectedTopic = rule.topic;
    }
  });

  return detectedTopic;
}

function extractKeywords(inputText: string): string[] {
  const allKeywords = topicRules.flatMap((rule) => rule.keywords);
  return [...new Set(allKeywords.filter((keyword) => countOccurrences(inputText, keyword) > 0))];
}

function createShortReference(inputText: string): string {
  const normalized = normalizeText(inputText);
  if (!normalized) return "入力された文章";

  const referenceLimit = 100;
  if (normalized.length <= referenceLimit) return normalized;

  const candidate = normalized.slice(0, referenceLimit);
  const sentenceEnd = Math.max(
    candidate.lastIndexOf("。"),
    candidate.lastIndexOf("！"),
    candidate.lastIndexOf("？"),
  );
  return sentenceEnd >= 50
    ? candidate.slice(0, sentenceEnd + 1)
    : `${candidate}…`;
}

function buildMockResult(inputText: string): AnalysisResult {
  const normalized = normalizeText(inputText);
  const topic = detectTopic(normalized);
  const keywords = extractKeywords(normalized);
  const shortReference = createShortReference(normalized);
  const content = topicContents[topic];
  const keywordSummary = keywords.slice(0, 3).join("・") || "文章の中心テーマ";
  const hasStrongCaution = cautionKeywords.some(
    (keyword) => countOccurrences(normalized, keyword) > 0,
  );

  return {
    headline: content.headline,
    keyPoints: [...content.keyPoints],
    easyExplanation: `つまりこれは、「${content.easyCore}」という話です。本文では「${shortReference}」と説明されています。`,
    background: `貼り付けられた文章（${normalized.length.toLocaleString()}字）では、${keywordSummary}に関する内容が中心です。${content.background}`,
    opinion: content.opinion,
    caution: hasStrongCaution
      ? "本文でも触れられているように、AIやシステムの出力は常に正しいとは限りません。特に重要な判断、個人情報の取り扱い、外部共有では、人間による確認が必要です。"
      : "この解説は貼り付けられた本文の範囲で整理しています。正確性が重要な判断や外部共有では、元情報を確認してください。",
    summary: [...content.summary],
    closingLine: content.closingLine,
  };
}

export const mockAdapter: AIModelAdapter = {
  async analyzeText(inputText: string): Promise<AnalysisResult> {
    await wait(800);
    return buildMockResult(inputText);
  },
};
