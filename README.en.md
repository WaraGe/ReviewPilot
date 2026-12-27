<div align="center">

# ReviewPilot

[한국어](README.md) · **English**

Manage review deadlines and draft Naver Blog posts, Instagram captions and YouTube Shorts scripts in a Chrome side panel. Keep the campaign brief and required keywords in view while you write.

## Install

<div align="left">

1. In Chrome 114 or later, extract `review-pilot-v1.0.0.zip` from [Releases](https://github.com/WaraGe/ReviewPilot/releases) or clone the repository.
2. Open `chrome://extensions`, enable **Developer mode** and choose **Load unpacked**.
3. Select the folder containing `manifest.json`. Click the ReviewPilot icon to open the side panel.

</div>

## From a brief to a published review

<div align="left">

1. Add the campaign to the deadline board. When importing a brief from the current page, check that the date is the publication deadline, not the application deadline. You can export dates as an ICS calendar file.
2. Start a draft with the product name, your own experience, required keywords and target length. Use category presets and photo suggestions as needed.
3. Review the titles, body, hashtags, caption and script. Treat keyword and length checks as guidance. Disclose any products, payments or services you received.
4. Copy the sections you need or insert them into Naver Blog. If formatting changes, paste manually. Mark the campaign complete after publishing.

</div>

History keeps the last 30 drafts. Open the guide in Settings for more examples.

## Writing modes

| Mode | How it works |
| --- | --- |
| Local templates | Unlimited offline drafts without a key. Repeated drafts may share wording. |
| AI | Choose OpenAI or Google Gemini in Settings and supply your own key and model. The v1.0.0 trial allows three requests a day. Provider charges may apply. |

If a request fails, switch to local templates. The Pro card previews a future option. Billing is inactive.

## Privacy

Campaigns, drafts, settings and API keys stay in the current Chrome profile without automatic cross-device sync. Import and insertion use the active tab. Reopen the extension on the target tab if necessary.

Only explicit AI requests send the product name, notes, keywords, brief, writing sample and category preset to the selected provider. See the [privacy policy](privacy.html).

<details>
<summary>Development and testing</summary>

Reload the extension in `chrome://extensions` after editing. No build step is required. Test `generator.js` independently in Node.

<div align="left">

```js
// Node example
const RPGen = require('./generator.js');
const draft = RPGen.generateLocal({ product: 'Seongsu Pasta', notes: 'Cozy atmosphere', keywords: 'pasta, date night', targetLength: 1000, disclosure: 'sponsor', tone: 'friendly', category: 'food', photoGuide: true }, 7);
console.log(RPGen.analyzeDraft(draft, { product: 'Seongsu Pasta', keywords: 'pasta, date night', targetLength: 1000, disclosure: 'sponsor', tone: 'friendly' }));
console.log(RPGen.blogBodyToRichHtml(draft.blogBody));
```

</div>

</details>

See the [earlier README](https://github.com/WaraGe/ReviewPilot/blob/b4c301a6d2fb6b115470acd99349cfea5e5f4944/README.md) for detailed examples and v1.0.0 test results.

</div>
