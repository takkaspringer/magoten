# Game Off 2026 応募手順

## 制作期間と資格

大会期間は日本時間 **2026年11月2日 06:37頃〜12月2日 06:37**。初回Gitコミット `14c4047` は **2026年11月19日 14:10 JST**。原版は11月に制作され、応募用のローカライズ・演出調整は締切前の12月1日に行いました。締切までの調整を含め、制作の大部分が11月のジャム期間中であることが条件です。ShipLab側の公開案内からは重複応募の可否を確定できなかったため、同大会に提出済みであれば最終提出前に運営の条件を確認してください。

- [Game Off 2026 公式大会ページ](https://itch.io/jam/game-off-2026)
- [公式FAQ](https://itch.io/jam/game-off-2026/topic/7290154/frequently-asked-questions-faq)
- [GitHub公式テーマ発表](https://github.blog/open-source/gaming/game-off-2026-the-theme-is-shift/)
- [ShipLab Hackathon 開催案内](https://connpass.com/event/410447/)

## ソースとビルド

1. 公開を承認したら、`gameoff2026-international` ブランチを公開リポジトリ `takkaspringer/magoten` に push します。提出ページには通常のリポジトリURLと、今回の版を指すコミットURLを両方載せます。Pagesワークフローは `main` から配信します。
2. Node.js 24で `npm ci`、`npm run build` を実行します。`dist/` 直下のファイル一式をZIP化します。Windowsでは `Compress-Archive -Path 'dist/*' -DestinationPath 'MAGOTEN_GameOff2026.zip'`。ZIP内の `index.html` はルートに置きます。
3. [itch.ioのダッシュボード](https://itch.io/dashboard) で新規ゲームを作り、Kind of game に **HTML** を選びます。ZIPをアップロードし、ブラウザでプレイするファイルとして選択します。Embed options で **Mobile Friendly** を有効にします。クリックでフルスクリーン起動を選ぶと縦画面を広く使えます。
4. [掲載文](ITCH-PAGE.md) の英語・日本語、SHIFTの説明、制作時期とAI利用申告を記載します。実際のゲームから撮ったカバーとスクリーンショットを設定します。提出フォームにもAI利用欄があれば同じ内容を記載します。
5. 公開前にプレビューし、タイトル、両言語、New Game、タッチ、音声、保存を確認します。第三者が公開GitHubソースを閲覧できることも確認します。アップロード方法は [itch.io公式HTML5手順](https://itch.io/docs/creators/html5)。
6. 応募資格を確認し、公開を承認したら、ゲームを公開して [大会ページ](https://itch.io/jam/game-off-2026) の **Submit your project** から選び、締切までに確定します。投票開始後の更新条件は公式FAQに従います。
