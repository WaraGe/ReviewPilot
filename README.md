<div align="center">

# ReviewPilot (리뷰파일럿)

**한국어** · [English](README.en.md)

체험단 마감일을 관리하고 네이버 블로그, 인스타그램, 유튜브 쇼츠 원고를 작성하는 Chrome 확장 프로그램입니다. 공고에서 가져온 가이드와 필수 키워드를 원고 옆에서 확인할 수 있습니다.

## 설치

Chrome 114 이상에서 사용합니다.

<div align="left">

1. [릴리스](https://github.com/WaraGe/ReviewPilot/releases)에서 `review-pilot-v1.0.0.zip`을 받아 압축을 풀거나 저장소를 복제합니다.
2. `chrome://extensions`에서 **개발자 모드 → 압축해제된 확장 프로그램 로드**를 선택합니다.
3. `manifest.json`이 있는 폴더를 선택합니다. 도구 모음의 ReviewPilot 아이콘을 누르면 사이드 패널이 열립니다.

</div>

## 공고에서 원고까지

<div align="left">

1. **마감 보드**에 캠페인을 추가합니다. 공고를 열고 **현재 페이지 가이드 가져오기**를 사용했다면 모집 마감일과 리뷰 등록 마감일이 섞이지 않았는지 확인하세요. 일정을 ICS 파일로 내보낼 수도 있습니다.
2. **원고 쓰기**에서 상품명, 직접 경험한 내용, 필수 키워드와 목표 글자 수를 입력합니다. 업종별 프리셋과 사진 가이드를 활용해 초안을 만듭니다.
3. **결과**에서 제목, 본문, 해시태그, 인스타그램 캡션과 쇼츠 대본을 검토합니다. 글자 수와 키워드 진단은 참고용입니다. 협찬·제품 제공·원고료 등 실제 제공받은 내용을 확인해 표시하세요.
4. 필요한 부분을 복사하거나 네이버 블로그에 바로 넣습니다. 편집기에서 서식이 달라지면 직접 붙여넣으세요. 게시 후 보드에서 **완료 처리**합니다.

</div>

최근 원고 30개는 **히스토리**에서 다시 열 수 있습니다. 자세한 기능은 **설정 → 사용법 가이드 열기**에서 확인하세요.

## 원고 생성 방식

| 방식 | 사용 방법 |
| --- | --- |
| 로컬 템플릿 | API 키 없이 오프라인에서 횟수 제한 없이 사용합니다. 반복 생성하면 표현이 겹칠 수 있습니다. |
| AI 고도화 | 설정에서 OpenAI 또는 Google Gemini를 선택하고 본인 API 키와 모델을 입력합니다. v1.0.0의 체험 한도는 하루 3회이며 제공자 요금이 별도로 발생할 수 있습니다. |

AI 요청이 실패하면 로컬 템플릿으로 계속 작성할 수 있습니다. 설정의 Pro 카드는 출시 예정 안내이며 결제 기능은 연결되어 있지 않습니다.

## 개인정보와 권한

<div align="left">

- 캠페인, 원고 기록, 설정과 API 키는 현재 Chrome 프로필에 저장됩니다. 다른 기기로 자동 동기화되지 않습니다.
- 공고 가져오기와 블로그 삽입은 현재 탭에 접근합니다. 동작하지 않으면 대상 탭에서 확장 아이콘을 다시 누르세요.

</div>

<div align="left">

- **AI 모드 데이터 전송**: `AI 고도화` 모드를 직접 실행했을 때에만 입력 내용(업체/상품명, 메모, 키워드, 가이드 텍스트 3,000자 이내, 내 말투 학습 샘플 800자 이내, 업종 프리셋)이 선택한 제공자(OpenAI 또는 Google Gemini) API로 전송됩니다. `무료 로컬 템플릿` 모드는 네트워크 통신을 전혀 하지 않습니다.

</div>

자세한 내용은 [개인정보처리방침](privacy.html)을 참고하세요.

<details>
<summary>개발 및 테스트</summary>

<div align="left">

- 빌드 과정 없음: 파일을 수정한 뒤 `chrome://extensions` → ReviewPilot 카드의 **새로고침(↻)** 을 누르면 즉시 반영됩니다.
- `generator.js` 는 DOM/Chrome API에 의존하지 않는 순수 스크립트(`window.RPGen`)라서 Node·QuickJS 등에서 단독 테스트할 수 있습니다.
  ```js
  // 예시 (Node가 있는 환경)
  const RPGen = require('./generator.js');
  const draft = RPGen.generateLocal({ product: '성수 파스타', notes: '분위기 좋음', keywords: '강남 파스타, 데이트 추천', targetLength: 1000, disclosure: 'sponsor', tone: 'friendly', category: 'food', photoGuide: true }, 7);
  console.log(RPGen.analyzeDraft(draft, { product: '성수 파스타', keywords: '강남 파스타, 데이트 추천', targetLength: 1000, disclosure: 'sponsor', tone: 'friendly' }));
  console.log(RPGen.blogBodyToRichHtml(draft.blogBody));
  ```

</div>

</details>

기능별 사용 예시와 v1.0.0 검증 기록은 [이전 README 전문](https://github.com/WaraGe/ReviewPilot/blob/b4c301a6d2fb6b115470acd99349cfea5e5f4944/README.md)에서 볼 수 있습니다.

</div>
