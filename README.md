# MAGOTEN / マゴテン

**MAGOTEN: Reincarnated as a Backscratcher**

**マゴテン** · 製作者 美味しい果糖 / Created by Oishii Kato

![English title screen](docs/screenshots/en-title.png)

An ordinary human wakes up as a backscratcher. Scrape away itches, smack fleas as they land, and rescue an increasingly itchy cast across the Kingdom and Demon Realm chapters.

孫の手に転生した勇者が、背中のかゆみをこすり、着地したノミをたたくドット絵アクション。王国と魔界を巡り、背中に平和を取り戻そう。

- [Current public edition / 現行公開版](https://takkaspringer.github.io/magoten/)
- [Japanese title / 日本語タイトル](docs/screenshots/ja-title.png)
- [Boss battle / ボス戦](docs/screenshots/en-boss.png)
- [Test results / テスト結果](docs/TEST-RESULTS.md)
- [Changes / 更新履歴](CHANGELOG.md)
- [Attributions and licenses / 素材とライセンス](ASSETS.md)
- [Itch.io description / 応募紹介文](docs/ITCH-PAGE.md)
- [Submission instructions / 応募手順](docs/SUBMISSION.md)

The Game Off international build adds Japanese and English menus, dialogue and in-game cues, an animated explanation of the magonote, a new animated title and improved action feedback. The 11 rescues, two endings, records, replays and 60-second Hero Challenge are carried over from the November release.

国際版ではメニュー、会話、戦闘案内を日英で表示できます。最初に孫の手の短いアニメーションが流れます。全11ステージ、王国編・魔王編、記録、再挑戦、60秒の背中の勇者モードを収録しています。

## How to play / あそびかた

| Action / 操作 | PC | Touch / タッチ |
| --- | --- | --- |
| Move / 移動 | Arrow keys or WASD / 矢印キーかWASD | On-screen directional pad / 方向ボタン |
| Hit / たたく | Click a flea when the white landing marks appear / 白い着地マークでクリック | Tap when it lands / 着地をタップ |
| Scratch / こする | Drag back and forth over a glowing spot / 光る場所を短く往復ドラッグ | Swipe back and forth / 光る場所を往復 |
| Scratch Fever / かきかきフィーバー | F or click the button when full from Lv 5 / Lv5以降、ゲージ満タンでFかボタン | Tap the Fever button / 発動ボタン |
| Dialogue / 会話 | Next, Enter or Skip / つぎへ・Enter・スキップ | Next or Skip / つぎへ・スキップ |

The title and Options offer Japanese and English. Your locale, music, effects and reduced-motion settings are stored locally. Continue uses progress stored by the same browser on the same site. Itch.io and GitHub Pages have independent save storage.

言語はタイトルと「せってい」で変更できます。継続には同じブラウザ、同じサイトを使ってください。itch.io と GitHub Pages のセーブは別です。

## SHIFT

1. **Identity Shift** · An ordinary human is reincarnated as a backscratcher. 一人の人間が孫の手に転生する。
2. **Role Shift** · The everyday tool becomes a hero by using its one small talent. 日用品が背中をかく力で人々を救う勇者になる。
3. **World Shift** · The quest moves from village to castle and through a portal to the Demon Realm. 村から王城へ、さらに門を抜けて魔界へ進む。

## Build and run / ビルドと実行

Use Node.js 24 and npm / Node.js 24 と npm を使用。

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Serve `dist/` over HTTP. Vite emits relative asset URLs, so the same build works at a site root, under a Pages path, or inside a hosted game frame. Pages currently deploys `main`; the contest build is prepared on `gameoff2026-international`.

`dist/` をHTTPで配信してください。公開中のPagesは `main`、応募候補版は専用ブランチです。

## AI disclosure / AI利用申告

OpenAI Codex assisted in writing and editing game code, English localization, code-drawn pixel visuals and animation, synthesized sound cues, browser tests, and submission materials. The creator supplied the concept, story and creative direction. The original game was developed in November 2026 and was also a ShipLab Hackathon project.

ゲームのコード、英語ローカライズ、コード描画のドット絵・アニメーション、合成音、ブラウザ試験、応募資料の作成・修正にOpenAI Codexを使用しました。企画・物語・制作方針は制作者によるものです。原版は2026年11月に制作したShipLab Hackathon作品です。
