# ReviewPilot v1.0.0 — Chrome Web Store 제출 키트 (Submission Kit)

> 이 문서는 **Chrome Web Store Developer Dashboard**의 각 입력 칸에 그대로 붙여넣을 수 있도록
> 단일 목적 선언 · 권한 사유 · 개인정보/데이터 사용 고지 · 한국어/영어 스토어 문구 · 에셋 목록을 정리한 것입니다.
> 모든 내용은 `manifest.json`(v1.0.0) 및 `privacy.html`과 일치합니다.

---

## 0. 기본 정보

| 항목 | 값 |
|---|---|
| **이름 (Name)** | `ReviewPilot 리뷰파일럿 — 체험단·블로그·쇼츠 원고 생성기` |
| **짧은 이름 (Short name)** | `ReviewPilot` |
| **버전 (Version)** | `1.0.0` |
| **출시 구분** | `v1.0.0` 정식 출시 (Chrome Web Store 제출 준비 완료) — v0.5.0 기능 + 스토어 스크린샷 4종·제출 키트 |
| **매니페스트** | Manifest V3 · `minimum_chrome_version` 114 |
| **카테고리 (권장)** | 생산성(Productivity) — 도구(Tools) |
| **언어** | 한국어 (기본) · English (보조) |
| **웹사이트 / 저장소** | https://github.com/WaraGe/ReviewPilot |
| **개인정보처리방침 URL** | `https://warage.github.io/ReviewPilot/privacy.html` *(GitHub Pages `main` / `docs` 배포 후)* — 저장소 원본: `privacy.html`, `docs/privacy.html` · ※ 2026-12-22 기준 GitHub Pages가 아직 활성화되지 않았습니다(HTTP 404 · API 활성화 POST 403). CWS 제출 전 저장소 **Settings → Pages → Branch: `main` / `/docs`** 를 켜고 URL 접속을 확인하세요. |
| **지원 이슈** | https://github.com/WaraGe/ReviewPilot/issues |
| **업로드 파일** | `review-pilot-v1.0.0.zip` (`manifest.json`이 zip 루트, `docs/`·`tmp/` 제외) |
| **요금 / 수익화** | 무료. 광고·인앱 결제·구독 없음 (설정 탭의 PRO 카드는 출시 예정 안내) |
| **원격 코드 (Remote code)** | **사용 안 함 (No)** — 모든 JS/CSS/HTML은 패키지에 포함. CDN·외부 스크립트·eval 없음 |

---

## 1. 단일 목적 설명 (Single purpose description)

> Dashboard → **Privacy practices → Single purpose description**
> Chrome 정책상 한 문장으로 좁고 이해하기 쉬운 단일 목적을 적습니다.

**한국어 (붙여넣기용)**

```
ReviewPilot은 한국 블로거가 체험단(협찬) 캠페인의 마감일과 제공 가치를 관리하고, 현재 열어 둔 체험단 공고 페이지의 가이드를 읽어 네이버 블로그·인스타그램·쇼츠용 리뷰 원고를 작성·검수·복사할 수 있도록 돕는 사이드 패널 확장 프로그램입니다.
```

**English**

```
ReviewPilot is a side-panel Chrome extension with a single purpose: helping Korean bloggers manage sponsored-campaign (체험단) deadlines and draft, check, and copy review content for Naver Blog, Instagram, and YouTube Shorts. It reads the campaign guide from the current tab only when the user clicks a button, stores everything locally, and optionally sends the prompt to an AI provider chosen by the user (OpenAI or Google Gemini) using the user's own API key.
```

**한 문장 요약 (심사 참고)**: "체험단 마감 관리 + 블로그·SNS 리뷰 원고 작성 보조" — 이 두 기능은 "체험단 후기 작성"이라는 하나의 좁은 목적에 직접 속합니다.

---

## 2. 권한 사유 (Permission justifications)

> Dashboard → **Privacy practices → Permissions justification**
> `manifest.json`에 선언된 권한만 요청합니다: `sidePanel`, `activeTab`, `storage`, `scripting` + host 2개.
> **`<all_urls>` / `tabs` / `webRequest` / `cookies` / `downloads` / `management`는 요청하지 않았습니다.**

| 권한 | 사유 (한국어, Dashboard 입력용) |
|---|---|
| `sidePanel` | 체험단 마감 보드와 원고 작성 폼·결과·히스토리·사용법·설정 화면을 Chrome 사이드 패널에 표시하기 위해 사용합니다. |
| `activeTab` | 사용자가 확장 아이콘을 클릭해 사이드 패널을 연 뒤, **현재 페이지 가이드 가져오기** 또는 **블로그에 바로 넣기** 버튼을 누른 순간의 활성 탭에만 임시로 접근해 페이지 텍스트를 읽거나 네이버 블로그 글쓰기 화면에 제목·본문을 입력합니다. 백그라운드에서 탭을 읽거나 방문 기록을 수집하지 않습니다. |
| `scripting` | 위 두 버튼을 누른 순간 활성 탭에서 1회성 스크립트를 실행합니다: (1) 체험단 공고 페이지에서 제목·키워드·제공 내역·마감일·제공 가치 텍스트를 읽어 입력 폼을 채우고, (2) `blog.naver.com` 글쓰기 화면의 스마트에디터 ONE에 제목과 서식 있는 본문을 입력합니다. |
| `chrome.action` 배지 (별도 권한 아님) | `background.js`가 마감 보드(`rp.campaigns`)를 읽어 오늘·내일(D-0·D-1) 마감 미완료 캠페인 수를 확장 아이콘 배지로 표시합니다. 추가 권한을 요청하지 않으며 외부로 전송하지 않습니다. |
| `storage` | 마감 보드 캠페인(`rp.campaigns`), 원고 히스토리(`rp.history`, 최근 30개 + ★ 고정), 프리셋(`rp.presets`), 입력 폼 상태(`rp.state`), 설정·사용자 API 키(`rp.settings`), 무료 체험 사용량(`rp.usage`)을 `chrome.storage.local`에만 저장합니다. 동기화(`storage.sync`)는 사용하지 않습니다. |
| `host_permissions`: `https://api.openai.com/*` | 사용자가 **AI 고도화** 모드를 선택하고 본인 API 키를 입력해 **원고 생성하기**를 누른 경우에만 OpenAI API를 호출합니다. |
| `host_permissions`: `https://generativelanguage.googleapis.com/*` | 위와 동일하게, 사용자가 Google Gemini를 선택한 경우에만 해당 API를 호출합니다. |

**English (short answers for the dashboard)**

- `sidePanel` — Displays the ReviewPilot side panel UI (campaign board, draft form, results, history, guide, settings).
- `activeTab` — Grants temporary access to the active tab only after the user clicks the extension icon (which opens the side panel) and then clicks "Import guide from current page" or "Insert into Naver Blog". No background tab access.
- `scripting` — Runs a one-time script in the active tab on those user clicks: extracts campaign guide text for form autofill, or inserts the generated title/body into the Naver Blog SmartEditor ONE write screen (`blog.naver.com`).
- `storage` — Persists campaign board items, draft history, presets, form state, settings (including the optional user-supplied AI API key), and a local usage counter in `chrome.storage.local` only.
- `host_permissions` (`api.openai.com`, `generativelanguage.googleapis.com`) — Only called when the user explicitly runs the optional AI mode with their own API key. No `<all_urls>` access is requested.

**심사 대비 참고 — `activeTab` 동작 방식**

`background.js`는 `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`로 **툴바 아이콘 클릭 시 사이드 패널을 엽니다.** 아이콘 클릭 자체가 `activeTab` 부여 조건(직접 사용자 제스처)이며, 그 뒤 사이드 패널의 버튼 클릭 시 그 활성 탭에 `chrome.scripting.executeScript`를 1회 실행합니다. 탭을 옮기면 `activeTab` 접근은 만료되며, 사용자가 다시 아이콘을 클릭해야 합니다. (백그라운드 주입·자동 수집 없음)

---

## 3. 데이터 사용 고지 (Data usage disclosures)

> Dashboard → **Privacy practices → Data usage**
> `privacy.html`·`privacy-en` 섹션과 동일한 내용으로, 아래 권장 체크 상태를 그대로 반영합니다.

**수집 여부 체크리스트 (Limits & Limited Use 인증 전 데이터 유형)**

| 데이터 유형 | 체크 | 근거 |
|---|---|---|
| Personally identifiable information (개인식별정보) | ☐ 미체크 | 이름·이메일·전화번호 등을 수집하지 않음 (사용자가 메모에 자유롭게 적는 내용은 로컬 저장일 뿐 개발자에게 전송되지 않음) |
| Health information | ☐ 미체크 | — |
| Financial and payment information | ☐ 미체크 | 결제 정보 없음 |
| Authentication information | ☐ 미체크 | 확장 자체 로그인 없음. 선택적 AI API 키는 `chrome.storage.local`에만 저장되며 개발자에게 전송되지 않음 |
| Personal communications | ☐ 미체크 | 이메일·메신저 내용을 읽지 않음 |
| Location | ☐ 미체크 | 위치 정보를 수집하지 않음 |
| Web history | ☐ 미체크 | 방문 기록을 읽지 않음 (`tabs` 권한 없음) |
| User activity | ☐ 미체크 | 클릭·입력 통계를 수집하지 않음 |
| Website content | **☑ 체크 (권장)** | 사용자가 **현재 페이지 가이드 가져오기**를 누른 순간 활성 탭의 페이지 텍스트를 읽어 로컬 저장소에 저장하고(선택적 AI 모드 시에만 프롬프트 일부로 사용자 선택 제공자에게 전송), **블로그에 바로 넣기**로 `blog.naver.com` 글쓰기 화면에 입력함. 개발자 서버 없음 |

> ⚠️ **판단 근거**: "Website content"를 체크하지 않으면 현재 페이지 텍스트를 읽는 기능(가이드 가져오기)과 `privacy.html` 고지가 서로 어긋날 수 있으므로, 정확한 공개를 위해 체크합니다. 다른 항목은 해당 없음.
> AI 모드 전송은 **사용자가 직접 입력한 API 키로 브라우저가 제공자(OpenAI/Google)에게 직접 보내는 것**이며, 개발자는 중간 서버를 운영하지 않습니다.

**인증 문구 (Limited Use)**
- ☑ "I certify that my extension complies with the Chrome Web Store User Data Policy, including the Limited Use requirements."
- ☑ "I certify that my extension does not use remote code."
- 개인정보처리방침 URL: `https://warage.github.io/ReviewPilot/privacy.html`
- 방침 내 포함 문구: *"The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements."*

---

## 4. 스토어 등록정보 문구 (Store listing)

### 4.1 한국어

**제목 (최대 45자)**

```
ReviewPilot 리뷰파일럿 — 체험단 마감 보드 · 블로그 원고 생성기
```

**요약 (Summary, 최대 132자)**

```
체험단 마감 보드와 네이버 블로그·인스타·쇼츠 원고 생성 사이드패널. 가이드 자동 감지, SEO·저품질 진단, 공정위 표기 배너, D-Day 배지, ICS 내보내기.
```

**상세 설명 (Description)**

```
체험단 마감도, 블로그 원고도 10초면 끝.

ReviewPilot(리뷰파일럿)은 체험단·협찬 캠페인을 관리하고 네이버 블로그 · 인스타그램 · 유튜브 쇼츠용 리뷰 원고를 빠르게 완성하는 사이드 패널 확장 프로그램입니다.

🗂️ 마감 보드
- 캠페인별 마감일 · 채널 · 체험단 사이트 · 제공 가치(원) · 필수 키워드 · 메모를 한곳에
- 남은 건수, 가장 급한 D-day, 이번 달/전체 제공 가치 요약
- 전체 / 작성 전 / 완료 필터, 가까운 마감순 자동 정렬
- JSON / CSV 백업·가져오기, 이번 달 제공 가치 리포트

📈 SEO · 저품질 방지 진단 (v0.5.0)
- 공백 포함/제외 글자수, 제목 길이(32자 권장)와 제목별 글자 수, 제목 키워드 포함 여부
- 해시태그 본문 반영 여부, 사진 슬롯 수(권장 4개 이상)
- 금칙어·과다 상업성 표현(최저가·1위·100%·무조건 등)과 도배·홍보 요소(외부 링크·반복 문장·연락처)
- 공정위 표기: 첫 해시태그(#협찬) 인정, 조건부·영문-only·모순 표기 경고

🖼️ 공정위 표기 배너 · 문구 생성기 (v0.5.0)
- 방문형·배송형·원고료·페이백·할인·내돈내산 프리셋으로 공정위 표기 배너 PNG/SVG 생성·다운로드, 문구 복사
- 이미지와 파일은 브라우저에서만 생성되며 외부로 전송되지 않음

⏰ 마감 D-Day 배지 · 📅 ICS 캘린더 (v0.5.0)
- 오늘·내일 마감(D-0·D-1) 작성 전 캠페인 수를 확장 아이콘에 빨간 배지로 표시
- 마감 보드의 미완료 캠페인을 종일 일정 + 하루 전 알림이 담긴 .ics로 내보내기

📋 체험단 가이드 스마트 감지 (v0.4.0)
- 레뷰(revu.net) · 리뷰노트 · 강남맛집 · 디너의여왕 · 포포몬 · 서울오빠 · 미블 · 스토리앤 · 츄블 외 14개 체험단 플랫폼에서 업체명 · 필수 키워드 · 제공 내역 · 참여 포인트를 읽어 자동 입력 (v0.5.0 도메인 확장)
- 리뷰/콘텐츠 등록 기간의 끝 날짜로 마감일 자동 감지 (신청 기간·발표일 제외)
- 제공 내역 금액(2만원 식사권 → 20,000원 등)을 제공 가치로 자동 감지
- 보드에 저장하면 마감일 · 제공 가치 · 체험단 사이트까지 함께 기록
- 드래그해 선택한 문구도 우선 반영

✨ 연관 서브 키워드 추천 (v0.4.0)
- 업체/키워드와 업종에 맞는 롱테일 키워드 5개 제안 (예: ○○ 주차, ○○ 후기, ○○ 메뉴 추천, ○○ 솔직후기, ○○ 재방문)
- 칩을 누르면 필수 키워드에 바로 추가, 중복 추가 방지

✍️ 원고 생성
- 무료 로컬 템플릿: API 키 없이 무제한·즉시 생성 (네트워크 통신 없음)
- AI 고도화(선택): 본인 OpenAI / Google Gemini API 키로 더 자연스러운 원고, 하루 3회 무료 체험
- 네이버 블로그 본문, 클릭 유도 제목 5개, 해시태그 10개, 인스타·스레드 캡션, 20초 쇼츠·릴스 6컷 대본
- 말투 3종 · 목표 글자수 800/1,000/1,500자 · 업종 프리셋 5종 · 내 말투 학습 샘플 · 프리셋 저장
- 사진 배치 가이드 [사진 1]~[사진 4] 슬롯 자동 삽입(끄기 가능)

📝 스마트에디터 ONE 서식 복사 · 바로 넣기
- 소제목·인용구·사진 슬롯 서식이 살아 있는 HTML로 복사 → 스마트에디터에 Ctrl+V
- 네이버 블로그 글쓰기 탭(blog.naver.com)을 열어 두면 제목·본문을 바로 입력
- 에디터 구조를 못 찾으면 직접 입력 / 서식 복사 안내를 화면에 표시

✅ 실시간 가이드라인 · 공정위 스마트 검수
- 공백 제외 글자수, 필수 키워드 포함 횟수, 협찬/내돈내산 문구, 제목 5개·해시태그 10개
- 표기 위치(제목 또는 본문 앞부분 220자 이내), 표현 명확성(‘체험단·체험 후기’ 경고), 키워드 밀도(스터핑 경고)
- ‘표준 문구로 보완’ 원클릭 적용

🕘 히스토리 검색 · ★ 고정 (v0.4.0)
- 최근 원고 30개 자동 저장, 업체명·제목·키워드·본문 실시간 검색
- ★ 고정한 원고는 30개가 넘어도 맨 위에 유지, ‘★ 고정만 보기’ 필터

🔒 개인정보 · 보안
- 개발자 서버 없음 · 광고/분석/추적 없음 · 데이터 판매 없음
- 모든 데이터는 chrome.storage.local(이 브라우저)에만 저장
- 현재 페이지 접근은 사용자가 버튼을 누른 순간의 활성 탭에만 (activeTab)
- AI 모드는 사용자가 직접 실행할 때에만 입력 내용을 선택한 제공자 API로 전송
- 설정 → 모든 데이터 초기화로 즉시 삭제 가능

Chrome 114 이상 · Manifest V3 · 외부 의존성 0
개인정보처리방침: https://warage.github.io/ReviewPilot/privacy.html
```

### 4.2 English

**Title (max 45 chars)**

```
ReviewPilot — Campaign Board & Blog Drafts
```

**Summary (max 132 chars)**

```
Side panel for Korean sponsored-campaign (체험단) deadlines and Naver Blog, Instagram, Shorts review drafts. Auto-grabs deadline and offer value, suggests sub-keywords, pastes into Naver SmartEditor.
```

**Description**

```
ReviewPilot is a Manifest V3 side-panel extension for Korean bloggers who write sponsored reviews (체험단).

WHAT IT DOES
- Campaign deadline board: keep campaign title, due date, channel, platform, offer value (KRW), required keywords and notes in one place. Filter by all / to-do / done, auto-sort by nearest deadline, and back up or restore JSON/CSV.
- SEO / low-quality-risk diagnostics (reference only): space-included and non-space character counts, title length (>32 chars flagged) with per-title counts, hashtag presence in body, photo-slot count, banned/hyped commercial phrases, and link/contact/repeated-sentence spam checks.
- Compliance disclosure banner: pick a campaign type (visit/service, delivery/product, fee, payback, discount, self-paid) and download a clean PNG/SVG banner or copy the disclosure text. Generated locally in the browser.
- D-Day badge & ICS export: the toolbar icon shows the number of pending campaigns due today or tomorrow (D-0/D-1), and the board exports pending deadlines as an .ics calendar with a one-day-before reminder.
- Smart guide grabber: reads product name, required keywords, offer details, mission, review deadline and offer value from 18 Korean campaign platforms including 레뷰(revu.net), 리뷰노트(reviewnote.co.kr), 강남맛집(xn--939au0g4vj8sq.net), 디너의여왕(dinnerqueen.net), 포포몬(popomon.com), 서울오빠(seoulouba.co.kr), 미블(mrblog.net), 스토리앤(storyn.kr) and 츄블(chuble.net). One click saves them to the board.
- Long-tail sub-keyword recommender: generates 5 practical Korean sub-keywords (e.g. parking, review, menu recommendation, honest review, revisit) and lets you tap a chip to add it to the required keywords.
- Draft generator: free local template engine (no API key, unlimited, zero network calls) or optional AI mode with your own OpenAI / Google Gemini API key (3 free trials per day). Produces a Naver Blog body, 5 title ideas, 10 hashtags, an Instagram/Threads caption and a 20-second Shorts/Reels script.
- SmartEditor ONE rich copy & direct insert: copy styled HTML (headings, quotes, photo slots) for Ctrl+V into Naver SmartEditor ONE, or insert the title and body directly into the open blog.naver.com write tab. Clear fallback guidance is shown when the editor cannot be found.
- Real-time guideline & disclosure checker: non-space character count, required keyword counts, sponsorship/self-paid disclosure presence, disclosure position, ambiguous wording and keyword-stuffing warnings.
- History search & pinning: keeps up to 30 recent drafts, searchable by product, title, keyword or body; pin drafts with ★ so they survive beyond 30 items.

PRIVACY
- No developer server, no ads, no analytics, no data sale.
- Everything is stored only in chrome.storage.local on your device.
- Page access uses activeTab only after you click the extension icon and press "Import guide" or "Insert into Naver Blog".
- Optional AI mode sends your prompt directly from the browser to the provider you choose using your own API key.
- Delete everything anytime via Settings → Reset all data.

Privacy policy: https://warage.github.io/ReviewPilot/privacy.html
Requires Chrome 114+ · Manifest V3 · No external dependencies.
```

---

## 5. 스토어 에셋 (Assets)

| 에셋 | 규격 | 파일 | 비고 |
|---|---|---|---|
| 스토어 아이콘 | 128×128 PNG | `icons/icon128.png` | 확장 아이콘과 동일 |
| 작은 프로모션 타일 | 440×280 PNG | `docs/promo/promo-440x280.png` | Dashboard → Additional fields → Small promo tile |
| 큰 프로모션 타일 (스크린샷 겸용) | 1280×800 PNG | `docs/promo/promo-1280x800.png` | Screenshots 섹션(최대 5장) 및 Large promo tile |
| 개인정보처리방침 페이지 | HTML | `privacy.html` (확장 내) / `docs/privacy.html` (GitHub Pages) | CWS Privacy policy URL 필수 |
| 스크린샷 1 — 원고 생성·가이드 감지 | 1280×800 PNG (24-bit RGB) | `docs/screenshots/screenshot-1-writer.png` | 원고 생성 + 스마트에디터 ONE 서식 복사/바로 넣기 + 가이드 자동 감지 |
| 스크린샷 2 — SEO·공정위 검수 | 1280×800 PNG (24-bit RGB) | `docs/screenshots/screenshot-2-seo.png` | 실시간 SEO·저품질 방지 진단 + 공정위 스마트 검수기 |
| 스크린샷 3 — 공정위 표기 배너 | 1280×800 PNG (24-bit RGB) | `docs/screenshots/screenshot-3-banner.png` | 공정위 표기 배너·문구 생성기 (PNG/SVG 저장) |
| 스크린샷 4 — 마감 보드·D-Day·ICS | 1280×800 PNG (24-bit RGB) | `docs/screenshots/screenshot-4-board.png` | 체험단 마감 보드 + D-Day 배지 + ICS 캘린더 내보내기 |

> `docs/promo/`·`docs/screenshots/` 이미지들은 **확장 `.zip`에 포함하지 않습니다.** (스토어 업로드용이며 GitHub 저장소 `docs/`에만 커밋)

**프로모션 타일 다시 만들기**: `python3 tmp/make_promo.py` · **스토어 스크린샷 4종 다시 만들기**: `python3 tmp/make_screenshots.py` (PIL · Noto Sans CJK KR 사용, 스크립트는 작업 워크스페이스 `tmp/`에만 보관)

---

## 6. 제출 전 체크리스트

- [x] `manifest.json` version `1.0.0`, description 132자 이내 (92자) · CSP `extension_pages` 명시
- [x] `manifest.json`이 zip 루트에 위치, `docs/`·`tmp/` 제외
- [x] `privacy.html` 작성 (한국어 + English · 데이터 표 · 권한 표 · Limited Use 문구) 및 `guide.html`·`docs/index.html`·`README.md`·사이드 패널에서 링크
- [x] `docs/privacy.html` GitHub Pages용 사본
- [x] 단일 목적·권한 사유 문서 (`docs/store-listing.md`)
- [x] 프로모션 타일 440×280 / 1280×800 PNG
- [x] 스토어 스크린샷 4종 (1280×800 · 24-bit RGB PNG · 알파 없음) — `docs/screenshots/`
- [x] 원격 코드 없음 · `<all_urls>` 없음 · `eval`/동적 스크립트 로딩 없음
- [ ] GitHub Pages 활성화 (`Settings → Pages → Branch: main / docs`) 후 개인정보처리방침 URL 접속 확인 — API POST는 403(권한 없음), 저장소 화면에서 1회 수동 활성화 필요
- [ ] Dashboard에 `review-pilot-v1.0.0.zip` 업로드 → 스토어 등록정보·권한 사유·데이터 사용 고지 입력(스크린샷 4종 `docs/screenshots/` 업로드) → 심사 제출
- [x] 스토어 스크린샷 4종 1280×800 24-bit RGB PNG 준비 완료 (`docs/screenshots/screenshot-1-writer.png` ~ `screenshot-4-board.png`)

---

## 7. 참고 자료 (Research notes)

**체험단 플랫폼별 실제 페이지에서 확인한 라벨 구조 (2026-12 확인)**

| 플랫폼 | 호스트 | 주요 라벨 / 구조 | 마감일 라벨 |
|---|---|---|---|
| 레뷰 | `revu.net` | 제공내역, 콘텐츠 미션, 필수 키워드, 해시태그, 방문기간·예약 가능기간, 콘텐츠 등록 | 콘텐츠 등록 기간 / 콘텐츠 등록일 |
| 강남맛집 | `gangnamfood.kr`, `gangnammatzip.net`, `gangnam-review.net` | 제공내역, 가이드라인, 리뷰기간, 필수 키워드 | 리뷰 기간 / 리뷰 등록 기간 |
| 디너의여왕 | `dinnerqueen.net` | 제공 내역, 참여 전 필수 확인사항, 방문 및 예약, 방문 위치, 캠페인 미션(필수), 해시태그 | 리뷰 기간 (신청 기간·발표 날짜와 함께 표시) |
| 서울오빠 | `seoulouba.co.kr` (brief의 `seouloppa.co.kr`도 매핑) | 제공내역, 검색키워드 → 필수 키워드, 해시태그, 캠페인 미션(필수)·(상세), 리뷰등록 기간, 캠페인 종료 | 리뷰등록 기간 |
| 미블 | `mrblog.net` | 제공내역, 제목키워드, 선택키워드, 캠페인미션, 캠페인추가정보, 리뷰기간, 선정발표 | 리뷰기간 / 콘텐츠 등록기간 |
| 리뷰노트 (v0.5.0) | `reviewnote.co.kr` | 제공내역, 필수 키워드, 리뷰 기간/콘텐츠 등록 기간 | 리뷰 기간 / 콘텐츠 등록 기간 |
| 강남맛집 한글 도메인 (v0.5.0) | `xn--939au0g4vj8sq.net` | 기존 강남맛집 라벨과 동일 | 리뷰 기간 / 리뷰 등록 기간 |
| 포포몬·츄블·스토리앤·리뷰플레이스 등 (v0.5.0) | `popomon.com`, `chuble.net`, `storyn.kr`, `reviewplace.co.kr`, `cloudreview.co.kr`, `ringble.co.kr`, `modan.kr`, `odiya.kr`, `stylec.co.kr`, `4blog.net`, `ddok.it`, `from-blog.com`, `cometoplay.kr` | 공통 라벨(필수 키워드·제공 내역·리뷰 기간) 범용 파싱 + 플랫폼 이름 표시 | 리뷰 기간 / 콘텐츠 등록 기간 |

**네이버 블로그 스마트에디터 ONE 구조 (2025~2026)**

- 글쓰기 URL: `blog.naver.com/{blogId}?Redirect=Write` → `iframe#mainFrame` (`PostWriteForm.naver`)
- 제목: `div.se-component.se-documentTitle` 내부 `.se-title-text` / `.se-title-input` (`contenteditable`)
- 본문: `.se-main-container` → `.se-component.se-text` → `.se-component-content` → `.se-section-text` → `.se-module-text` → `p.se-text-paragraph`
- 일부 환경에서는 클릭 시 숨은 같은 출처 `iframe`의 `body[contenteditable]`로 포커스가 이동하며, `.se-placeholder`는 빈 값이므로 텍스트로 세지 않음
- 삽입 전략: `execCommand('insertHTML')` 우선 → 실패 시 `innerHTML` 직접 삽입 → 그래도 실패 시 평문 → 화면 안내(서식 복사 + Ctrl+V)

**Chrome Web Store MV3 심사 요건 (참고 문서)**

- Fill out the privacy fields — https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- Extensions quality guidelines FAQ (single purpose 정의) — https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq
- Program Policies (Privacy Policy / Limited Use / Use of Permissions) — https://developer.chrome.com/docs/webstore/program-policies/policies
- Troubleshooting CWS violations (excessive permissions, activeTab) — https://developer.chrome.com/docs/webstore/troubleshooting
