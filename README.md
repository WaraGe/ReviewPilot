<div align="center">

**한국어** | [English](docs/README.en.md) | [简体中文](docs/README.zh-CN.md) | [繁體中文](docs/README.zh-TW.md) | [日本語](docs/README.ja.md) | [ไทย](docs/README.th.md)

<img src="icons/icon128.png" width="96" alt="ReviewPilot">

# ReviewPilot

**체험단 마감일을 관리하고 네이버 블로그·인스타그램·쇼츠 원고를 쓰는 Chrome 사이드 패널 확장 프로그램입니다.**

Chrome 114+ · v1.0.0

[![릴리스 v1.0.0 받기](https://img.shields.io/badge/%EB%A6%B4%EB%A6%AC%EC%8A%A4_v1.0.0_%EB%B0%9B%EA%B8%B0-7C3AED?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/WaraGe/ReviewPilot/releases/download/v1.0.0/review-pilot-v1.0.0.zip)　[![소개 페이지](https://img.shields.io/badge/%EC%86%8C%EA%B0%9C_%ED%8E%98%EC%9D%B4%EC%A7%80-GitHub_Pages-087B76?style=for-the-badge&logo=githubpages&logoColor=white)](https://warage.github.io/ReviewPilot/)　[![개인정보처리방침](https://img.shields.io/badge/%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8-6B7280?style=for-the-badge&logo=googledocs&logoColor=white)](https://warage.github.io/ReviewPilot/privacy.html)

[화면](#looks) · [주요 기능](#features) · [설치](#install) · [사용법](#usage) · [변경 이력](https://github.com/WaraGe/ReviewPilot/releases)

</div>

체험단 공고 페이지에서 마감일·필수 키워드·제공 내역을 읽어 **마감 보드**와 원고에 채우고, 업체·상품명과 직접 경험한 내용만 넣으면 **네이버 블로그 본문·제목 5개·해시태그 10개·인스타·스레드 캡션·20초 쇼츠 대본**을 한 번에 만들어 줍니다. API 키 없이 무료 로컬 템플릿으로 바로 쓸 수 있고, 원하면 본인 API 키로 AI 고도화 모드를 쓸 수 있습니다.

<a id="looks"></a>

## 화면

<div align="center">

<table align="center">
  <tr>
    <td align="center"><img src="docs/screenshots/screenshot-1-writer.png" width="420" alt="ReviewPilot 원고 쓰기 화면"><br><sub>마감 가이드를 읽고 10분 컷 블로그 원고까지</sub></td>
    <td align="center"><img src="docs/screenshots/screenshot-2-seo.png" width="420" alt="ReviewPilot SEO·저품질 진단 화면"><br><sub>실시간 SEO·저품질 진단 + 공정위 스마트 검수기</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/screenshot-3-banner.png" width="420" alt="ReviewPilot 공정위 표기 배너 화면"><br><sub>공정위 표기 배너, 문구까지 자동으로</sub></td>
    <td align="center"><img src="docs/screenshots/screenshot-4-board.png" width="420" alt="ReviewPilot 마감 보드 화면"><br><sub>체험단 마감도 D-Day 배지와 ICS로 놓치지 않게</sub></td>
  </tr>
</table>

<sub>Chrome Web Store 스크린샷 4종 (1280×800) · [소개 페이지](https://warage.github.io/ReviewPilot/)에서도 볼 수 있습니다</sub>

<details>
<summary>스토어 홍보 이미지 보기</summary>

<img src="docs/promo/promo-1280x800.png" width="560" alt="ReviewPilot 스토어 홍보 이미지 1280×800">

<sub>docs/promo/promo-1280x800.png · promo-440x280.png</sub>

</details>

</div>

<a id="features"></a>

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| **체험단 마감 보드** | 캠페인별 마감일·채널·제공 가치를 한 화면에서 관리하고, 오늘·내일 마감은 D-Day 배지로 표시합니다. 남은 건수·가장 급한 마감·이번 달 제공 가치를 요약하고 `전체 / 작성 전 / 완료` 필터로 봅니다. |
| **공고 가이드 가져오기** | 열고 있는 체험단 공고에서 마감일·필수 키워드·제공 내역·제공 가치를 읽어 보드와 원고에 채웁니다. 레뷰·리뷰노트·디너의여왕·강남맛집·서울오빠·미블 등 주요 사이트와 포포몬·츄블·스토리앤·포블로그 등 다양한 체험단 플랫폼을 인식합니다. |
| **원고 쓰기** | 업체·상품명, 직접 경험한 내용, 필수 키워드만 넣으면 블로그 본문, 제목 후보 5개, 해시태그 10개, 인스타·스레드 캡션, 20초 쇼츠·릴스 대본을 만듭니다. 업종 프리셋 5종과 내 말투 학습, 프리셋 저장을 지원합니다. |
| **SEO·저품질 진단** | 글자 수, 제목 길이(32자 초과 경고), 키워드 반영, 금칙어·상업성 표현, 도배·홍보 요소를 실시간으로 점검합니다. |
| **공정위 표기 도우미** | 협찬·제공·원고료 표기를 점검하고, 캠페인 유형에 맞는 표기 배너(PNG·SVG)와 문구를 만들어 줍니다. |
| **스마트에디터 복사 · 바로 넣기** | 소제목·인용구·사진 슬롯이 살아 있는 서식으로 복사하거나 네이버 블로그 편집기에 제목·본문을 바로 넣습니다. |
| **D-Day 아이콘 배지 · ICS** | 오늘·내일 마감인 작성 전 캠페인 수를 확장 아이콘에 빨간 숫자로 표시하고, 미완료 캠페인을 하루 전 알림이 담긴 `.ics` 일정으로 내보냅니다. |
| **보관과 백업** | 최근 원고 30개(+★ 고정)를 검색·다시 열기, 마감 보드 JSON·CSV 백업·가져오기, 환율·테마(라이트/다크/자동). |

<details>
<summary><b>체험단 공고 가이드 가져오기 자세히</b></summary>

1. 체험단 캠페인 페이지나 상세 페이지를 엽니다.
2. 툴바의 **ReviewPilot 아이콘**을 눌러 사이드 패널을 엽니다.
3. **현재 페이지 가이드 가져오기**를 누르면 페이지 제목 → 업체/상품명, `필수 키워드`·`검색키워드`·해시태그 → 필수 키워드, `제공 내역`·`참여 포인트`·미션 힌트 → 메모, 리뷰/콘텐츠 등록 기간의 끝 날짜 → 마감일, 제공 내역 금액 → 제공 가치로 채워집니다.
4. 내용을 확인한 뒤 **보드에 저장**을 누르면 감지된 마감일·제공 가치·플랫폼이 함께 저장됩니다. 빠진 항목만 **마감 보드 → 수정**에서 채우면 됩니다.

> 마감일·제공 가치는 페이지에 해당 라벨과 날짜·금액이 있을 때만 감지하며 확인되지 않으면 비워 둡니다(추측하지 않음). 신청 기간·모집 기간·발표일은 마감일로 잡지 않습니다.

</details>

<details>
<summary><b>실시간 체크리스트 · SEO 진단 항목</b></summary>

원고를 수정할 때마다 결과 탭 체크리스트가 즉시 다시 계산됩니다.

| 항목 | 내용 |
| --- | --- |
| 글자수 | 목표 글자수 대비 현재 글자수(공백 제외·포함)와 진행 바 |
| 필수 키워드 | 키워드별 본문 포함 횟수 (해시태그 토큰 제외, 띄어쓰기 무시) |
| 표기 검수 | 협찬·내돈내산 문구 포함 여부, 표기 위치(제목·본문 앞 220자·첫 해시태그), 표현 명확성, 키워드 밀도 |
| 제목·해시태그 | 제목 후보 5개와 제목 길이(32자 초과 경고), 제목 키워드 포함, 해시태그 10개와 본문 반영 |
| SEO·저품질 | 사진 슬롯 수(권장 4개 이상), 금칙어·상업성 표현(최저가·1위·100%·무조건 등), 도배·홍보 요소(외부 링크 3개 이상·반복 문장·연락처) |

</details>

## 지원 환경

- Chrome 114 이상 데스크톱 Chrome (Manifest V3 · 사이드 패널)
- 별도 서버·계정·결제 없음 · 빌드 도구 불필요(외부 npm 패키지 0개)
- 데이터 저장: 현재 Chrome 프로필의 `chrome.storage.local`

<a id="install"></a>

## 설치

1. [릴리스](https://github.com/WaraGe/ReviewPilot/releases)에서 `review-pilot-v1.0.0.zip`을 받아 압축을 풉니다.
2. `chrome://extensions`에서 **개발자 모드**를 켜고 **압축해제된 확장 프로그램 로드**를 누릅니다.
3. `manifest.json`이 있는 폴더를 선택합니다. 도구 모음의 ReviewPilot 아이콘을 누르면 사이드 패널이 열립니다.
   - 아이콘이 보이지 않으면 퍼즐 조각 아이콘 → ReviewPilot 옆의 📌(고정)을 누릅니다.
   - 저장소를 클론했다면 저장소 루트가 곧 확장 프로그램 폴더입니다.

<a id="usage"></a>

## 사용법

1. **마감 보드**에서 캠페인을 추가하거나, 체험단 공고 페이지에서 **현재 페이지 가이드 가져오기** → **보드에 저장**으로 일정과 가이드를 채웁니다. 가져온 날짜가 리뷰 등록 마감일인지 확인하세요.
2. **작성** 탭에서 업체·상품명, 직접 경험한 내용, 필수 키워드, 목표 글자 수를 입력하고 채널(블로그 / 인스타·스레드 / 쇼츠·릴스)을 고른 뒤 원고를 만듭니다. **연관 서브 키워드 추천**으로 롱테일 키워드 5개를 받아 추가할 수 있습니다.
3. **결과** 탭에서 제목·본문·해시태그·캡션·대본을 확인하고, 체크리스트와 SEO 진단을 참고해 고칩니다.
4. 필요한 부분을 복사하거나 블로그에 바로 넣고, 게시한 뒤 보드에서 **완료 처리**합니다.

<details>
<summary><b>마감 보드 · 백업 · 히스토리</b></summary>

- **요약 바** — 남은 캠페인, 가장 급한 마감(`오늘 마감`, `D-1`, …), 이번 달 제공 가치, 총 제공 가치, 작성 완료.
- **카드 버튼** — 체크박스로 완료/작성 전 전환, **원고 쓰기**로 작성 탭에 업체·키워드·메모·채널을 자동 입력, **수정**에서 필드 편집(삭제는 두 번 눌러야 실행).
- **백업 도구** — `⬇ JSON`(전체 백업), `⬇ CSV`(스프레드시트용), `📅 ICS`(미완료 마감을 종일 일정+하루 전 알림으로 내보내기), `⬆ 가져오기`(JSON·CSV 복원, 중복 ID는 건너뜀).
- **히스토리** — 최근 원고 30개 자동 저장, 업체명·제목·키워드·본문 검색, ★ 고정(30개가 넘어도 유지)과 **고정만 보기**.
- **작성 탭 입력** — 방문/사용 포인트(쉼표·줄바꿈으로 나눠 쓰면 문장으로 풀어 줌), 업종 프리셋(맛집·카페 / 뷰티·제품 / 숙소·여행 / 소상공인·매장 홍보), 사진 배치 가이드(자동 삽입 / 넣지 않음), 내 말투 학습 샘플(최대 800자).

</details>

<details>
<summary><b>원고 생성 방식 (무료 로컬 / AI 고도화)</b></summary>

| 방식 | 사용 방법 |
| --- | --- |
| **무료 로컬 템플릿** | API 키 없이 오프라인에서 횟수 제한 없이 사용합니다. 반복 생성하면 표현이 겹칠 수 있습니다. |
| **AI 고도화** | 설정에서 OpenAI 또는 Google Gemini를 선택하고 본인 API 키와 모델을 입력합니다. 하루 3회 무료 한도가 있으며 제공자 요금이 별도로 발생할 수 있습니다. |

AI 요청이 실패하면 알림 배너의 **무료 로컬 템플릿으로 생성**으로 바로 대체할 수 있습니다. 설정의 Pro 카드는 출시 예정 안내이며 결제 기능은 연결되어 있지 않습니다.

</details>

<details>
<summary><b>권한과 개인정보</b></summary>

- **권한**: `sidePanel`, `activeTab`, `storage`, `scripting`과 OpenAI·Google Gemini API 주소뿐입니다. 모든 사이트를 읽는 권한은 요청하지 않으며, 공고 가져오기와 블로그 삽입은 버튼을 눌렀을 때 현재 탭에만 동작합니다.
- 캠페인, 원고 기록, 설정과 API 키는 현재 Chrome 프로필에만 저장되고 다른 기기로 자동 동기화되지 않습니다. 브라우저 데이터를 지우거나 PC를 옮기기 전에 보드의 **⬇ JSON · ⬇ CSV**로 백업하세요.
- **AI 고도화**를 직접 실행할 때에만 입력 내용(업체·상품명, 메모, 키워드, 가이드 텍스트, 말투 샘플, 업종 프리셋)이 선택한 제공자 API로 전송됩니다. 무료 로컬 템플릿은 네트워크 통신을 하지 않습니다.
- 표기 배너와 ICS 파일은 브라우저 안에서만 만들어지며 어디에도 전송되지 않습니다. 외부 페이지에서 읽은 텍스트는 프롬프트 인젝션 가드를 거칩니다.
- 자세한 내용은 [개인정보처리방침](https://warage.github.io/ReviewPilot/privacy.html)을 참고하세요.

</details>

## 자주 묻는 질문

<details>
<summary><b>가이드 가져오기가 안 돼요</b></summary>

`chrome://` 같은 내부 페이지나 PDF 뷰어에서는 동작하지 않습니다. 일반 웹페이지를 연 직후 툴바의 ReviewPilot 아이콘을 한 번 눌러 다시 시도하고, 그래도 안 되면 페이지를 새로고침한 뒤 다시 열어 보세요.

</details>

<details>
<summary><b>글자수와 키워드 포함 횟수는 어떻게 세나요?</b></summary>

글자수는 블로그 본문에서 공백을 제외한 글자 수로 계산하며, 목표보다 짧으면 “N자 더 쓰면 목표에 도달해요”라고 안내합니다. 키워드 포함 횟수는 본문에서 띄어쓰기를 무시하고 세며, 해시태그 토큰(`#키워드`)은 횟수에서 제외합니다.

</details>

<details>
<summary><b>마감 보드 데이터는 어디에 저장되나요?</b></summary>

캠페인은 `chrome.storage.local`의 `rp.campaigns`에 저장되며 이 브라우저 밖으로 전송되지 않습니다. 기기를 바꾸거나 재설치할 때를 대비해 **⬇ JSON / ⬇ CSV / 📅 ICS**로 백업하고 **⬆ 가져오기**로 복원하세요.

</details>

<details>
<summary><b>AI 생성이 실패해요</b></summary>

API 키 오류·한도 초과·네트워크 문제일 수 있습니다. 알림 배너의 **무료 로컬 템플릿으로 생성**을 누르면 같은 입력으로 바로 무료 원고를 만들 수 있습니다. 404 모델 오류가 나면 설정 탭에서 다른 모델을 선택하세요.

</details>

<details>
<summary><b>확장 아이콘을 눌러도 사이드 패널이 안 열려요</b></summary>

Chrome 114 이상인지 확인하고, `chrome://extensions`에서 ReviewPilot 카드의 **새로고침(↻)**을 눌러 주세요.

</details>

<details>
<summary><b>참고와 주의사항</b></summary>

- 글자 수·키워드 진단은 참고용이며 네이버 상위 노출을 보장하지 않습니다. 네이버는 글자수·사진 수·키워드 횟수의 공식 기준을 공개한 적이 없습니다.
- 협찬·제품 제공·원고료 등 경제적 이해관계 표기는 필수이며 최종 게시 책임은 사용자에게 있습니다. AI가 만든 원고는 사실 관계를 확인한 뒤 게시하세요.
- 글자 수·표기 진단과 더 자세한 사용법은 확장의 **사용법** 탭과 [가이드](https://warage.github.io/ReviewPilot/)에 있습니다.

</details>

## 변경 이력

[GitHub Releases](https://github.com/WaraGe/ReviewPilot/releases) — 버전별 변경 사항과 이전 zip

<details>
<summary><b>개발과 빌드</b></summary>

- 빌드 과정이 없습니다. 파일을 고친 뒤 `chrome://extensions`의 ReviewPilot 카드에서 **새로고침(↻)**을 누르면 바로 반영됩니다.
- `generator.js`는 DOM·Chrome API에 의존하지 않아 Node 등에서 단독으로 시험할 수 있습니다.
- Chrome Web Store 제출용 문서와 스크린샷은 `docs/`에 있습니다. ([제출 키트](docs/store-listing.md) · [스토어 목록](docs/index.html))

</details>
