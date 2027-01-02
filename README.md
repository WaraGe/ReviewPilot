<div align="center">

<img src="icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

**한국어** | [English](docs/README.en.md) | [简体中文](docs/README.zh-CN.md) | [繁體中文](docs/README.zh-TW.md) | [日本語](docs/README.ja.md) | [ไทย](docs/README.th.md)

체험단 마감일을 관리하고 네이버 블로그·인스타그램·쇼츠 원고를 쓰는 Chrome 사이드 패널 확장 프로그램입니다.

[릴리스 v1.0.0 받기](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip) · [소개 페이지](https://warage.github.io/ReviewPilot/) · [개인정보처리방침](https://warage.github.io/ReviewPilot/privacy.html)

Chrome 114 이상 · 한국어 · v1.0.0

</div>

## 주요 기능

- **체험단 마감 보드** — 캠페인별 마감일·채널·제공 가치를 한 화면에서 관리하고, 오늘·내일 마감은 D-Day 배지로 표시합니다.
- **공고 가이드 가져오기** — 열고 있는 체험단 공고에서 마감일·필수 키워드·제공 내역을 읽어 보드와 원고에 채웁니다. 레뷰·리뷰노트·디너의여왕·강남맛집 등 주요 사이트를 인식합니다.
- **원고 쓰기** — 업체·상품명, 직접 경험한 내용, 필수 키워드만 넣으면 블로그 본문, 제목 후보 5개, 해시태그 10개, 인스타·스레드 캡션, 20초 쇼츠·릴스 대본을 만듭니다.
- **SEO·저품질 진단** — 글자 수, 제목 길이, 키워드 반영, 금칙어·상업성 표현, 도배 요소를 실시간으로 점검합니다.
- **공정위 표기 도우미** — 협찬·제공·원고료 표기를 넣고, 표기 배너(PNG·SVG)를 만들어 줍니다.
- **스마트에디터 복사 · 바로 넣기** — 서식을 유지한 채 복사하거나 네이버 블로그 편집기에 바로 넣습니다.

## 지원 환경

- Chrome 114 이상 데스크톱 Chrome (Manifest V3 · 사이드 패널)
- 별도 서버·계정·결제 없음

## 설치

1. [릴리스](https://github.com/WaraGe/ReviewPilot/releases)에서 `review-pilot-v1.0.0.zip`을 받아 압축을 풉니다.
2. `chrome://extensions`에서 **개발자 모드**를 켜고 **압축해제된 확장 프로그램 로드**를 누릅니다.
3. `manifest.json`이 있는 폴더를 선택합니다. 도구 모음의 ReviewPilot 아이콘을 누르면 사이드 패널이 열립니다.

## 사용법

1. **마감 보드**에서 캠페인을 추가하거나, 체험단 공고 페이지에서 **현재 페이지 가이드 가져오기** → **보드에 저장**으로 일정과 가이드를 채웁니다. 가져온 날짜가 리뷰 등록 마감일인지 확인하세요.
2. **작성** 탭에서 업체·상품명, 직접 경험한 내용, 필수 키워드, 목표 글자 수를 입력하고 채널(블로그 / 인스타·스레드 / 쇼츠·릴스)을 고른 뒤 원고를 만듭니다.
3. **결과** 탭에서 제목·본문·해시태그·캡션·대본을 확인하고, 체크리스트와 SEO 진단을 참고해 고칩니다.
4. 필요한 부분을 복사하거나 블로그에 바로 넣고, 게시한 뒤 보드에서 **완료 처리**합니다.

변경 이력은 [GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases)에서 확인할 수 있습니다.

<details>
<summary>원고 생성 방식 (무료 로컬 / AI 고도화)</summary>

| 방식 | 사용 방법 |
| --- | --- |
| 무료 로컬 템플릿 | API 키 없이 오프라인에서 횟수 제한 없이 사용합니다. 반복 생성하면 표현이 겹칠 수 있습니다. |
| AI 고도화 | 설정에서 OpenAI 또는 Google Gemini를 선택하고 본인 API 키와 모델을 입력합니다. 하루 3회 무료 한도가 있으며 제공자 요금이 별도로 발생할 수 있습니다. |

AI 요청이 실패하면 로컬 템플릿으로 계속 작성할 수 있습니다. 설정의 Pro 카드는 출시 예정 안내이며 결제 기능은 연결되어 있지 않습니다.

</details>

<details>
<summary>권한과 개인정보</summary>

- **권한**: `sidePanel`, `activeTab`, `storage`, `scripting`과 OpenAI·Google Gemini API 주소뿐입니다. 모든 사이트를 읽는 권한은 요청하지 않으며, 공고 가져오기와 블로그 삽입은 버튼을 눌렀을 때 현재 탭에만 동작합니다.
- 캠페인, 원고 기록, 설정과 API 키는 현재 Chrome 프로필에만 저장되고 다른 기기로 자동 동기화되지 않습니다. 브라우저 데이터를 지우거나 PC를 옮기기 전에 보드의 **⬇ JSON · ⬇ CSV**로 백업하세요.
- **AI 고도화**를 직접 실행할 때에만 입력 내용(업체·상품명, 메모, 키워드, 가이드 텍스트, 말투 샘플, 업종 프리셋)이 선택한 제공자 API로 전송됩니다. 무료 로컬 템플릿은 네트워크 통신을 하지 않습니다.
- 표기 배너와 ICS 파일은 브라우저 안에서만 만들어지며 어디에도 전송되지 않습니다.
- 자세한 내용은 [개인정보처리방침](https://warage.github.io/ReviewPilot/privacy.html)을 참고하세요.

</details>

<details>
<summary>참고와 주의사항</summary>

- 글자 수·키워드 진단은 참고용이며 네이버 상위 노출을 보장하지 않습니다.
- 협찬·제품 제공·원고료 등 경제적 이해관계 표기는 필수이며 최종 게시 책임은 사용자에게 있습니다. AI가 만든 원고는 사실 관계를 확인한 뒤 게시하세요.
- 최근 원고 30개는 **히스토리** 탭에서 다시 열고 검색·고정할 수 있습니다. 더 자세한 사용법은 확장의 **사용법** 탭에 있습니다.

</details>

<details>
<summary>개발과 빌드</summary>

- 빌드 과정이 없습니다. 파일을 고친 뒤 `chrome://extensions`의 ReviewPilot 카드에서 **새로고침(↻)**을 누르면 바로 반영됩니다.
- `generator.js`는 DOM·Chrome API에 의존하지 않아 Node 등에서 단독으로 시험할 수 있습니다.
- Chrome Web Store 제출용 문서와 스크린샷은 `docs/`에 있습니다.

</details>
