<div align="center">

<img src="../icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

[한국어](../README.md) | [English](README.en.md) | [简体中文](README.zh-CN.md) | **繁體中文** | [日本語](README.ja.md) | [ไทย](README.th.md)

管理體驗團截止日期並撰寫 Naver 部落格、Instagram 與 Shorts 稿件的 Chrome 側邊欄擴充功能。

[取得 v1.0.0 版本](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip) · [介紹頁面](https://warage.github.io/ReviewPilot/) · [隱私權政策](https://warage.github.io/ReviewPilot/privacy.html)

Chrome 114 以上 · 韓文 · v1.0.0

</div>

## 主要功能

- **體驗團截止看板** — 在一個畫面管理每個活動的截止日期、頻道與提供價值；今天或明天截止的活動會顯示 D-Day 徽章。
- **匯入公告指南** — 從目前開啟的體驗團公告頁面讀取截止日期、必要關鍵字與提供內容，自動填入看板與稿件。可辨識 Revu、ReviewNote、Dinner Queen、Gangnam Matjip 等主要韓國體驗團網站。
- **撰寫稿件** — 只需輸入商家·商品名、親身體驗內容與必要關鍵字，即可產生部落格正文、5 個標題候選、10 個主題標籤、Instagram/Threads 文案以及 20 秒 Shorts/Reels 腳本。
- **SEO·低品質診斷** — 即時檢查字數、標題長度、關鍵字涵蓋、禁用詞·商業性表達與堆砌要素。
- **公示標示助手** — 插入贊助·提供·稿費標示，並產生標示橫幅（PNG · SVG）。
- **SmartEditor 複製 · 直接插入** — 保留格式複製，或直接插入 Naver 部落格編輯器。

## 支援環境

- Chrome 114 以上桌面版 Chrome（Manifest V3 · 側邊欄）
- 無需伺服器、帳號或付費

## 安裝

1. 從 [Releases](https://github.com/WaraGe/ReviewPilot/releases) 下載 `review-pilot-v1.0.0.zip` 並解壓縮。
2. 開啟 `chrome://extensions`，開啟**開發人員模式**並點選**載入未封裝的項目**。
3. 選擇包含 `manifest.json` 的資料夾。點選工具列的 ReviewPilot 圖示即可開啟側邊欄。

## 使用方式

1. 在**截止看板**新增活動，或在體驗團公告頁面點選**匯入目前頁面指南** → **儲存到看板**來填入排程與指南。請確認匯入的日期是內容截止日期。
2. 在**撰寫**分頁輸入商家·商品名、親身體驗內容、必要關鍵字與目標字數，選擇頻道（部落格 / Instagram·Threads / Shorts·Reels）後產生稿件。
3. 在**結果**分頁檢視標題·正文·主題標籤·文案·腳本，並參考檢查清單與 SEO 診斷進行修改。
4. 複製需要的部分或直接插入部落格，發布後在看板中點選**標記完成**。

更新內容見 [GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases)。

<details>
<summary>稿件產生方式（免費本機 / AI 增強）</summary>

| 方式 | 使用方式 |
| --- | --- |
| 免費本機範本 | 無需 API 金鑰，可離線且不限次數使用。反覆產生時用語可能重複。 |
| AI 增強 | 在設定中選擇 OpenAI 或 Google Gemini，並輸入自己的 API 金鑰與模型。每天有 3 次免費額度，可能產生服務商費用。 |

AI 請求失敗時可繼續以本機範本撰寫。設定中的 Pro 卡片只是即將推出提示，尚未連接付款功能。

</details>

<details>
<summary>權限與隱私</summary>

- **權限**：僅有 `sidePanel`、`activeTab`、`storage`、`scripting` 以及 OpenAI·Google Gemini API 位址。不申請讀取所有網站的權限；匯入公告與插入部落格只會在按下按鈕時作用於目前分頁。
- 活動、稿件紀錄、設定與 API 金鑰只儲存在目前的 Chrome 設定檔，不會自動同步到其他裝置。清除瀏覽器資料或更換電腦前，請用看板的 **⬇ JSON · ⬇ CSV** 備份。
- 只有直接執行 **AI 增強**時，輸入內容（商家·商品名、備註、關鍵字、指南文字、語氣範例、行業預設）才會傳送到所選服務商的 API。免費本機範本不進行任何網路通訊。
- 標示橫幅與 ICS 檔案只在瀏覽器內產生，不會傳送到任何地方。
- 詳情請參閱[隱私權政策](https://warage.github.io/ReviewPilot/privacy.html)。

</details>

<details>
<summary>說明與注意事項</summary>

- 字數·關鍵字診斷僅供參考，不保證 Naver 排名。
- 贊助、產品提供、稿費等經濟利益的標示為必需，最終發布責任由使用者承擔。AI 產生的稿件請先確認事實後再發布。
- **歷史紀錄**分頁可重新開啟、搜尋與釘選最近 30 篇稿件。更詳細的使用方式見擴充功能內的**使用說明**分頁。

</details>

<details>
<summary>開發與建置</summary>

- 無需建置流程。修改檔案後，在 `chrome://extensions` 的 ReviewPilot 卡片點選**重新載入（↻）**即可生效。
- `generator.js` 不依賴 DOM 或 Chrome API，可在 Node 中單獨測試。
- Chrome Web Store 送審文件與截圖位於 `docs/`。

</details>
