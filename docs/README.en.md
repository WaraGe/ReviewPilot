<div align="center">

<img src="../icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

[한국어](../README.md) | **English** | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md) | [ไทย](README.th.md)

A Chrome side-panel extension that manages sponsored review deadlines and drafts Naver Blog, Instagram and YouTube Shorts posts.

[Get release v1.0.0](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip) · [Overview page](https://warage.github.io/ReviewPilot/) · [Privacy policy](https://warage.github.io/ReviewPilot/privacy.html)

Chrome 114 or later · Korean · v1.0.0

</div>

## Features

- **Deadline board** — manage the deadline, channel and offered value of each campaign in one place; campaigns due today or tomorrow get a D-Day badge.
- **Import a campaign brief** — read the deadline, required keywords and offer from the campaign page you have open and fill the board and draft. Recognizes major Korean review sites such as Revu, ReviewNote, Dinner Queen and Gangnam Matjip.
- **Draft writing** — enter the product, your own experience and the required keywords to get a blog body, five title options, ten hashtags, an Instagram/Threads caption and a 20-second Shorts/Reels script.
- **SEO and low-quality checks** — check length, title length, keyword coverage, banned or promotional wording and spam patterns in real time.
- **Disclosure helper** — insert sponsorship, product or fee disclosure wording and generate a disclosure banner (PNG · SVG).
- **SmartEditor copy and insert** — copy with formatting, or insert straight into the Naver Blog editor.

## Requirements

- Desktop Chrome 114 or later (Manifest V3, Side Panel)
- No server, account or payment

## Install

1. Download `review-pilot-v1.0.0.zip` from [Releases](https://github.com/WaraGe/ReviewPilot/releases) and extract it.
2. Open `chrome://extensions`, turn on **Developer mode** and click **Load unpacked**.
3. Select the folder containing `manifest.json`. Click the ReviewPilot icon in the toolbar to open the side panel.

## How to use

1. Add a campaign in the **Board** tab, or on a campaign page use **Import guide from this page** → **Save to board** to fill the deadline and brief. Check that the imported date is the content deadline.
2. In the **Write** tab, enter the product, your own experience, required keywords and target length, choose a channel (Blog / Instagram·Threads / Shorts·Reels) and generate a draft.
3. In the **Result** tab, review the titles, body, hashtags, caption and script and adjust them using the checklist and SEO checks.
4. Copy the parts you need or insert them into Naver Blog, then mark the campaign **Done** on the board.

See [GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases) for changes.

<details>
<summary>Writing modes (free local / AI)</summary>

| Mode | How it works |
| --- | --- |
| Free local templates | Works offline without a key, with no limit. Repeated drafts may share wording. |
| AI | Choose OpenAI or Google Gemini in Settings and enter your own API key and model. There is a free limit of three requests a day; provider charges may apply. |

If an AI request fails, you can continue with local templates. The Pro card in Settings previews a future option; billing is not connected.

</details>

<details>
<summary>Permissions and privacy</summary>

- **Permissions**: only `sidePanel`, `activeTab`, `storage`, `scripting` and the OpenAI/Google Gemini API hosts. It does not request access to all sites; importing a brief and inserting into a blog act only on the current tab when you press the button.
- Campaigns, drafts, settings and API keys stay in the current Chrome profile and are not synced to other devices. Back up the board with **⬇ JSON · ⬇ CSV** before clearing browser data or moving to another PC.
- Only when you run **AI** mode are your inputs (product, notes, keywords, brief text, tone sample and category preset) sent to the provider you chose. Free local templates make no network requests.
- Disclosure banners and ICS files are made inside the browser and sent nowhere.
- See the [privacy policy](https://warage.github.io/ReviewPilot/privacy.html) for details.

</details>

<details>
<summary>Notes</summary>

- Length and keyword checks are guidance and do not guarantee Naver ranking.
- You must disclose sponsorships, free products and fees; publishing is your own responsibility. Verify facts in AI drafts before publishing.
- The **History** tab keeps, searches and pins the last 30 drafts. The **Guide** tab inside the extension has more detail.

</details>

<details>
<summary>Development and build</summary>

- There is no build step. After editing a file, click **Reload (↻)** on the ReviewPilot card in `chrome://extensions`.
- `generator.js` has no DOM or Chrome API dependency and can be tested on its own in Node.
- Chrome Web Store submission documents and screenshots are in `docs/`.

</details>
