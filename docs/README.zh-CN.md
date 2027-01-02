<div align="center">

<img src="../icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

[한국어](../README.md) | [English](README.en.md) | **简体中文** | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md) | [ไทย](README.th.md)

管理体验团截止日期并撰写 Naver 博客、Instagram 和 Shorts 稿件的 Chrome 侧边栏扩展程序。

[获取 v1.0.0 版本](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip) · [介绍页面](https://warage.github.io/ReviewPilot/) · [隐私政策](https://warage.github.io/ReviewPilot/privacy.html)

Chrome 114 及以上 · 韩语 · v1.0.0

</div>

## 主要功能

- **体验团截止看板** — 在一个界面管理每个活动的截止日期、渠道和提供价值；今天或明天截止的活动会显示 D-Day 徽章。
- **导入公告指南** — 从当前打开的体验团公告页面读取截止日期、必需关键词和提供内容，自动填入看板和稿件。可识别 Revu、ReviewNote、Dinner Queen、Gangnam Matjip 等主要韩国体验团网站。
- **撰写稿件** — 只需输入商家·商品名、亲身体验内容和必需关键词，即可生成博客正文、5 个标题候选、10 个话题标签、Instagram/Threads 文案以及 20 秒 Shorts/Reels 脚本。
- **SEO·低质量诊断** — 实时检查字数、标题长度、关键词覆盖、违禁词·商业性表达和堆砌要素。
- **公示标识助手** — 插入赞助·提供·稿费标识，并生成标识横幅（PNG · SVG）。
- **SmartEditor 复制 · 直接插入** — 保留格式复制，或直接插入 Naver 博客编辑器。

## 支持环境

- Chrome 114 及以上桌面版 Chrome（Manifest V3 · 侧边栏）
- 无需服务器、账号或付费

## 安装

1. 从 [Releases](https://github.com/WaraGe/ReviewPilot/releases) 下载 `review-pilot-v1.0.0.zip` 并解压。
2. 打开 `chrome://extensions`，开启**开发者模式**并点击**加载已解压的扩展程序**。
3. 选择包含 `manifest.json` 的文件夹。点击工具栏的 ReviewPilot 图标即可打开侧边栏。

## 使用方法

1. 在**截止看板**中添加活动，或在体验团公告页面点击**导入当前页面指南** → **保存到看板**来填入日程和指南。请确认导入的日期是评测内容截止日期。
2. 在**撰写**标签输入商家·商品名、亲身体验内容、必需关键词和目标字数，选择渠道（博客 / Instagram·Threads / Shorts·Reels）后生成稿件。
3. 在**结果**标签查看标题·正文·话题标签·文案·脚本，并参考检查清单和 SEO 诊断进行修改。
4. 复制需要的部分或直接插入博客，发布后在看板中点击**标记完成**。

更新内容见 [GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases)。

<details>
<summary>稿件生成方式（免费本地 / AI 增强）</summary>

| 方式 | 使用方法 |
| --- | --- |
| 免费本地模板 | 无需 API 密钥，离线且不限次数使用。反复生成时表达可能重复。 |
| AI 增强 | 在设置中选择 OpenAI 或 Google Gemini，并输入自己的 API 密钥和模型。每天有 3 次免费额度，可能产生服务商费用。 |

AI 请求失败时可以继续用本地模板撰写。设置中的 Pro 卡片只是即将推出提示，尚未接入支付功能。

</details>

<details>
<summary>权限与隐私</summary>

- **权限**：仅有 `sidePanel`、`activeTab`、`storage`、`scripting` 以及 OpenAI·Google Gemini API 地址。不申请读取所有网站的权限；导入公告和插入博客只在按下按钮时对当前标签页生效。
- 活动、稿件记录、设置和 API 密钥只保存在当前 Chrome 配置文件中，不会自动同步到其他设备。清除浏览器数据或更换电脑前，请用看板的 **⬇ JSON · ⬇ CSV** 备份。
- 只有直接运行 **AI 增强**时，输入内容（商家·商品名、备注、关键词、指南文本、语气样本、行业预设）才会发送到所选的提供方 API。免费本地模板不进行任何网络通信。
- 标识横幅和 ICS 文件仅在浏览器内生成，不会发送到任何地方。
- 详情请参阅[隐私政策](https://warage.github.io/ReviewPilot/privacy.html)。

</details>

<details>
<summary>说明与注意事项</summary>

- 字数·关键词诊断仅供参考，不保证 Naver 排名靠前。
- 赞助、产品提供、稿费等经济利益的标识是必需的，最终发布责任由用户承担。AI 生成的稿件请先核实事实再发布。
- **历史记录**标签可重新打开、搜索和固定最近 30 篇稿件。更详细的使用方法见扩展内的**使用说明**标签。

</details>

<details>
<summary>开发与构建</summary>

- 无需构建步骤。修改文件后，在 `chrome://extensions` 的 ReviewPilot 卡片上点击**刷新（↻）**即可生效。
- `generator.js` 不依赖 DOM 或 Chrome API，可在 Node 中单独测试。
- Chrome Web Store 提交文档和截图位于 `docs/`。

</details>
