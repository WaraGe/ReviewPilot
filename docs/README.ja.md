<div align="center">

<img src="../icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

[한국어](../README.md) | [English](README.en.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | **日本語** | [ไทย](README.th.md)

体験団（체험단）の締め切りを管理し、Naver ブログ・Instagram・YouTube Shorts の原稿を書く Chrome サイドパネル拡張です。

[v1.0.0 リリースを入手](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip) · [紹介ページ](https://warage.github.io/ReviewPilot/) · [プライバシーポリシー](https://warage.github.io/ReviewPilot/privacy.html)

Chrome 114 以上 · 韓国語 · v1.0.0

</div>

## 主な機能

- **体験団の締め切りボード** — キャンペーンごとの締め切り・チャンネル・提供価値を 1 画面で管理し、今日・明日締め切りは D-Day バッジで表示します。
- **募集ページのガイドを取り込み** — 開いている体験団の募集ページから締め切り・必須キーワード・提供内容を読み取り、ボードと原稿に反映します。Revu・ReviewNote・Dinner Queen・Gangnam Matjip などの主要サイトに対応しています。
- **原稿作成** — 店舗・商品名、実際の体験内容、必須キーワードを入れるだけで、ブログ本文、タイトル候補 5 つ、ハッシュタグ 10 個、Instagram/Threads のキャプション、20 秒の Shorts/Reels 台本を作ります。
- **SEO・低品質診断** — 文字数、タイトル長、キーワードの反映、禁止語・商業的な表現、繰り返し表現をリアルタイムで確認します。
- **景品表示の補助** — スポンサー・提供・原稿料の表記を入れ、表記バナー（PNG · SVG）を作成します。
- **SmartEditor コピー · 直接挿入** — 書式を保ったままコピーしたり、Naver ブログのエディターへ直接挿入したりできます。

## 動作環境

- Chrome 114 以上のデスクトップ版 Chrome（Manifest V3 · サイドパネル）
- サーバー・アカウント・課金は不要

## インストール

1. [Releases](https://github.com/WaraGe/ReviewPilot/releases) から `review-pilot-v1.0.0.zip` をダウンロードして解凍します。
2. `chrome://extensions` を開き、**デベロッパーモード** をオンにして **パッケージ化されていない拡張機能を読み込む** を押します。
3. `manifest.json` があるフォルダーを選びます。ツールバーの ReviewPilot アイコンを押すとサイドパネルが開きます。

## 使い方

1. **締め切りボード** でキャンペーンを追加するか、体験団の募集ページで **現在のページのガイドを取り込む** → **ボードに保存** を押して日程とガイドを入れます。取り込んだ日付が原稿の締め切り日か確認してください。
2. **作成** タブで店舗・商品名、実際の体験内容、必須キーワード、目標文字数を入力し、チャンネル（ブログ / Instagram・Threads / Shorts・Reels）を選んで原稿を作ります。
3. **結果** タブでタイトル・本文・ハッシュタグ・キャプション・台本を確認し、チェックリストと SEO 診断を参考に直します。
4. 必要な部分をコピーするかブログに直接挿入し、公開後にボードで **完了にする** を押します。

変更内容は [GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases) で確認できます。

<details>
<summary>原稿の作成方式（無料ローカル / AI）</summary>

| 方式 | 使い方 |
| --- | --- |
| 無料ローカルテンプレート | API キーなしでオフラインでも回数制限なしに使えます。繰り返し生成すると表現が重なることがあります。 |
| AI | 設定で OpenAI または Google Gemini を選び、自分の API キーとモデルを入力します。1 日 3 回の無料枠があり、提供元の料金が別途かかることがあります。 |

AI のリクエストに失敗してもローカルテンプレートで続けられます。設定の Pro カードは近日公開の案内で、決済機能は接続されていません。

</details>

<details>
<summary>権限とプライバシー</summary>

- **権限**: `sidePanel`、`activeTab`、`storage`、`scripting` と OpenAI・Google Gemini API のアドレスのみです。すべてのサイトを読む権限は要求せず、ガイドの取り込みとブログへの挿入はボタンを押したときだけ現在のタブに働きます。
- キャンペーン、原稿履歴、設定、API キーは現在の Chrome プロファイルにだけ保存され、他の端末へ自動同期されません。ブラウザーのデータを消したり PC を替えたりする前に、ボードの **⬇ JSON · ⬇ CSV** でバックアップしてください。
- **AI** モードを自分で実行したときだけ、入力内容（店舗・商品名、メモ、キーワード、ガイド文、口調サンプル、業種プリセット）が選んだ提供元 API へ送信されます。無料ローカルテンプレートは通信しません。
- 表記バナーと ICS ファイルはブラウザー内だけで作られ、どこにも送信されません。
- 詳しくは[プライバシーポリシー](https://warage.github.io/ReviewPilot/privacy.html)をご覧ください。

</details>

<details>
<summary>注意事項</summary>

- 文字数・キーワード診断は参考用で、Naver の上位表示を保証するものではありません。
- スポンサー・商品提供・原稿料などの経済的利益の表記は必須で、最終的な公開の責任は利用者にあります。AI の原稿は事実を確認してから公開してください。
- **履歴** タブで最近の原稿 30 件を開き直し、検索・固定できます。詳しい使い方は拡張内の **使い方** タブにあります。

</details>

<details>
<summary>開発とビルド</summary>

- ビルド手順はありません。ファイルを編集したら `chrome://extensions` の ReviewPilot カードで **再読み込み（↻）** を押すと反映されます。
- `generator.js` は DOM・Chrome API に依存しないので、Node などで単独にテストできます。
- Chrome Web Store 提出用の文書とスクリーンショットは `docs/` にあります。

</details>
