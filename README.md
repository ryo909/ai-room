# AI解説室

貼り付けた文章を、AIが要約・解説・見解まで整理するWebデモです。

## 機能

- 貼り付け本文の要約
- 重要ポイント抽出
- やさしい解説
- 背景説明
- AIの見解
- 注意点
- 本日のまとめ
- Gemma E4B / E2B / デモ安定モード切り替え
- 事前ウォームアップ
- GitHub Pages公開

## 注意

このアプリはWeb検索やURL本文取得を行いません。
貼り付けられた本文だけをもとにAIが整理します。
正確性が重要な内容は、必ず元情報や信頼できる情報源を確認してください。

Gemmaモデルは外部URLからブラウザへ読み込みます。初回は数分かかる場合があるため、発表前に「モデルを事前準備」を実行してください。巨大な `.litertlm` モデルファイルはリポジトリに含めません。

## ローカル起動

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
```

## プレビュー

```bash
npm run preview
```

## 公開

`main` ブランチへのpushを契機に、GitHub ActionsでGitHub Pagesへ自動デプロイします。

公開URL: https://ryo909.github.io/ai-room/

## 開発用設定

Vite環境変数で初期モデルを変更できます。

```text
VITE_AI_PROVIDER=mock | gemma-local
VITE_GEMMA_MODEL=e2b | e4b
```
