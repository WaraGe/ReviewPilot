/*!
 * ReviewPilot (리뷰파일럿) — generator.js  v0.4.0
 * ------------------------------------------------------------------
 * 1) 무료 로컬 템플릿 엔진 (API 키 없이 즉시 동작)
 * 2) AI 고도화 모드 (OpenAI / Google Gemini 직접 호출 · 업종 프리셋 · 내 말투 샘플)
 * 3) 실시간 가이드라인 체크리스트 분석 (글자수 / 키워드 / 표기 문구 / 표기 위치 / 명확성 / 키워드 밀도)
 * 4) 스마트에디터 ONE 서식 보존 HTML 변환 · 마감 보드 CSV/JSON 백업 유틸
 *
 * 외부 의존성 없음 · 클래식 스크립트(window.RPGen) · 모든 처리는 브라우저에서 실행
 */
(function (root) {
  'use strict';

  var VERSION = '0.4.0';
  var FREE_AI_DAILY_LIMIT = 3;

  /* ------------------------------------------------------------------
   * 상수
   * ------------------------------------------------------------------ */
  var TONES = {
    friendly: { id: 'friendly', label: '친근한 일상체', hint: '친구에게 이야기하듯 편안한 ~해요체' },
    informative: { id: 'informative', label: '꼼꼼한 정보체', hint: '방문 정보를 알차게 정리한 ~습니다체' },
    honest: { id: 'honest', label: '솔직 담백체', hint: '장점과 아쉬운 점을 균형 있게 적는 담백한 문체' }
  };

  var DISCLOSURES = {
    sponsor: {
      id: 'sponsor',
      label: '협찬 표기',
      badge: '협찬',
      long: '본 포스팅은 업체로부터 제품과 서비스를 제공받아 작성한 솔직한 협찬 후기입니다.',
      short: '협찬을 받아 솔직하게 작성했습니다.',
      regex: '(협찬|제공\\s*받|소정의\\s*원고료|대가성|광고\\s*포함|제공받아)'
    },
    self: {
      id: 'self',
      label: '내돈내산',
      badge: '내돈내산',
      long: '이 포스팅은 직접 결제해 이용한 내돈내산 솔직 후기입니다.',
      short: '내돈내산 솔직 후기입니다.',
      regex: '(내돈내산|직접\\s*(결제|구매)|제\\s*돈으로|자비\\s*구매)'
    },
    none: { id: 'none', label: '표기 안 함', badge: '', long: '', short: '', regex: '' }
  };

  var MODELS = {
    openai: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini · 빠르고 저렴 (추천)' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini · 균형형' },
      { id: 'gpt-4o', label: 'GPT-4o · 고품질' }
    ],
    gemini: [
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash · 빠르고 무료 티어 (추천)' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash · 균형형' },
      { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash · 저렴' }
    ]
  };

  var PROVIDER_LABELS = { openai: 'OpenAI', gemini: 'Google Gemini' };

  /* 업종 · 콘텐츠 프리셋 (v0.3.0) */
  var CATEGORIES = {
    general: {
      id: 'general',
      label: '기본 · 자유 후기',
      guide: '도입-방문 포인트-키워드-마무리 흐름의 자연스러운 후기 구조로 작성'
    },
    food: {
      id: 'food',
      label: '맛집 · 카페',
      guide: '메뉴·가격대·웨이팅·주차·재방문 의사 등 맛집 방문자가 궁금해하는 포인트를 자연스럽게 포함. 추측으로 가격·영업시간을 지어내지 말 것',
      tips: [
        '주차 가능 여부와 웨이팅이 있는 시간대는 방문 전에 미리 확인해 두시면 좋아요.',
        '대표 메뉴와 가격대는 메뉴판을 참고해 주문하시면 실패가 적어요.',
        '재방문 의사는 개인적인 기준이니 참고용으로만 봐 주세요.'
      ]
    },
    beauty: {
      id: 'beauty',
      label: '뷰티 · 제품',
      guide: '제형·사용감·사용 전후 차이·추천 대상 등 제품 리뷰가 갖춰야 할 정보를 구체적으로 포함. 효능을 단정적으로 지어내지 말 것',
      tips: [
        '제형과 사용감은 개인의 피부·사용 환경에 따라 다르게 느껴질 수 있어요.',
        '사용 전후 모습은 같은 위치·같은 조명에서 촬영하면 비교가 쉬워요.',
        '성분과 용량은 제품 상세 페이지 표기를 기준으로 확인해 주세요.'
      ]
    },
    stay: {
      id: 'stay',
      label: '숙소 · 여행',
      guide: '체크인·체크아웃, 객실 컨디션, 부대시설, 위치·이동 동선 등 숙소·여행 리뷰의 핵심 정보를 포함',
      tips: [
        '체크인·체크아웃 시간과 주차 가능 여부는 예약 전에 확인해 두시면 편해요.',
        '객실 위치나 층에 따라 전망이 다를 수 있으니 예약 시 미리 문의해 보세요.',
        '부대시설 이용 시간은 현장 안내를 한 번 더 확인해 주세요.'
      ]
    },
    local: {
      id: 'local',
      label: '소상공인 · 매장 홍보',
      guide: '지역 키워드와 접근성·영업시간·대표 상품 등 동네 손님이 찾을 때 필요한 정보를 자연스럽게 포함',
      tips: [
        '가까운 분들은 지도 앱에서 위치와 영업시간을 확인하고 방문해 보세요.',
        '대표 상품 외에도 계절별 메뉴가 있을 수 있으니 매장 안내를 참고해 주세요.',
        '단체 방문이나 포장이 필요하다면 미리 전화로 확인하시는 게 좋아요.'
      ]
    }
  };

  /* 사진 배치 가이드 슬롯 (v0.3.0) */
  var PHOTO_SLOTS = {
    general: ['매장·제품 대표 컷 (외관 또는 대표 이미지)', '핵심 포인트 장면 (메뉴·사용 모습)', '분위기·디테일 컷', '안내 컷 (가격·위치·주차·메뉴판)'],
    food: ['매장 외관·간판', '대표 메뉴 클로즈업', '매장 내부·분위기', '메뉴판·위치/주차 안내'],
    beauty: ['제품 전면·패키지', '제형·사용 장면', '전후 비교·디테일', '용량·가격·성분표'],
    stay: ['숙소 외관·입구', '객실 내부·침구', '부대시설·조식', '체크인 안내·위치/주차'],
    local: ['매장 외관·간판', '대표 상품·서비스', '작업·제공 장면', '가격·영업시간·위치 안내']
  };

  /* 공정위 심사지침 관점의 불명확한 표기 표현 (v0.3.0) */
  var AMBIGUOUS_DISCLOSURE = [
    { label: '체험단', re: /체험단/ },
    { label: '체험 후기', re: /체험\s*후기/ },
    { label: '~에서 보내주셨어요', re: /에서\s*보내\s*주셨/ },
    { label: '소정의 수수료 지급', re: /소정의\s*(수수료|대가)[^\n]{0,20}(지급|받을\s*수)/ }
  ];

  /* ------------------------------------------------------------------
   * 유틸리티
   * ------------------------------------------------------------------ */
  function stripSpaces(s) {
    return String(s == null ? '' : s).replace(/\s/g, '');
  }

  function countNonSpace(text) {
    return stripSpaces(text).length;
  }

  function countOccurrences(haystack, needle) {
    if (!needle) return 0;
    var count = 0;
    var idx = 0;
    while ((idx = haystack.indexOf(needle, idx)) !== -1) {
      count++;
      idx += needle.length;
    }
    return count;
  }

  function hashString(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(arr, seed) {
    if (!arr || !arr.length) return '';
    var n = Math.abs(Math.floor(Number(seed) || 0));
    return arr[n % arr.length];
  }

  function render(tpl, map) {
    return String(tpl == null ? '' : tpl).replace(/\{([^{}]+)\}/g, function (m, key) {
      return Object.prototype.hasOwnProperty.call(map, key) ? String(map[key]) : m;
    });
  }

  function trimEnd(s) {
    return String(s == null ? '' : s).replace(/[\s.,!?~…]+$/g, '').trim();
  }

  function hasFinalConsonant(word) {
    var s = String(word == null ? '' : word).replace(/[\s"'“”‘’()\[\]{}·.,!?~…:;]+$/g, '');
    if (!s) return false;
    var ch = s.charAt(s.length - 1);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28 !== 0;
    if (ch >= '0' && ch <= '9') return '013678'.indexOf(ch) !== -1;
    if (/[A-Za-z]/.test(ch)) return 'LMNRlmnr'.indexOf(ch) !== -1;
    return false;
  }

  // 한국어 조사 선택: 받침이 있으면 withFinal, 없으면 withoutFinal
  function josa(word, withFinal, withoutFinal) {
    return hasFinalConsonant(word) ? withFinal : withoutFinal;
  }

  function shortPhrase(s, max) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    return s.slice(0, Math.max(1, max - 1)).trim() + '…';
  }

  function cleanTitle(s) {
    s = String(s == null ? '' : s)
      .replace(/\s+/g, ' ')
      .replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '')
      .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '')
      .replace(/\s*[#*_`]+\s*/g, ' ')
      .trim();
    if (s.length > 80) s = s.slice(0, 79).trim() + '…';
    return s;
  }

  function joinBlocks(blocks) {
    var out = [];
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i]) out.push(blocks[i]);
    }
    return out.join('\n\n');
  }

  function splitNotes(raw) {
    if (Array.isArray(raw)) {
      return cleanList(raw);
    }
    var text = String(raw == null ? '' : raw);
    var parts = text.split(/[\n\r;,，、·•|]+/);
    return cleanList(parts);
  }

  function cleanList(arr) {
    var out = [];
    var seen = {};
    for (var i = 0; i < arr.length && out.length < 10; i++) {
      var item = trimEnd(String(arr[i] == null ? '' : arr[i]).replace(/\s+/g, ' ').replace(/^\s*(?:\d+[.)]|[-•*·])\s*/, ''));
      if (item.length < 2) continue;
      var key = item.toLowerCase();
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(item);
    }
    return out;
  }

  function parseKeywords(raw) {
    var arr;
    if (Array.isArray(raw)) arr = raw;
    else arr = String(raw == null ? '' : raw).split(/[,，、;/|\n\r]+/);
    var out = [];
    var seen = {};
    for (var i = 0; i < arr.length && out.length < 10; i++) {
      var k = String(arr[i] == null ? '' : arr[i])
        .replace(/^#+/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[.,!?~]+$/g, '');
      if (!k) continue;
      var key = k.replace(/\s+/g, '').toLowerCase();
      if (!key || seen[key]) continue;
      seen[key] = 1;
      out.push(k);
    }
    return out;
  }

  function normalizeInputs(raw) {
    raw = raw || {};
    var product = String(raw.product == null ? '' : raw.product).replace(/\s+/g, ' ').trim().slice(0, 80);
    var notesText = String(raw.notes == null ? '' : raw.notes);
    var notes = splitNotes(raw.notes);
    var keywords = parseKeywords(raw.keywords);
    var target = parseInt(raw.targetLength, 10);
    if (!target || isNaN(target)) target = 1000;
    target = Math.max(300, Math.min(3000, target));
    var disclosure = DISCLOSURES[raw.disclosure] ? raw.disclosure : 'sponsor';
    var tone = TONES[raw.tone] ? raw.tone : 'friendly';
    var category = CATEGORIES[raw.category] ? raw.category : 'general';
    var photoGuide = true;
    if (raw.photoGuide === false || raw.photoGuide === 'off' || raw.photoGuide === 'false' || raw.photoGuide === 0 || raw.photoGuide === '0') photoGuide = false;
    var styleSample = String(raw.styleSample == null ? '' : raw.styleSample).replace(/\r/g, '').trim().slice(0, 800);
    return {
      product: product,
      notesText: notesText,
      notes: notes,
      keywords: keywords,
      targetLength: target,
      disclosure: disclosure,
      tone: tone,
      category: category,
      photoGuide: photoGuide,
      styleSample: styleSample
    };
  }

  /* ------------------------------------------------------------------
   * 사진 배치 가이드 슬롯 (v0.3.0)
   * ------------------------------------------------------------------ */
  function stripPhotoGuides(text) {
    return String(text == null ? '' : text)
      .replace(/(^|\n)[ \t]*\[사진\s*\d+[^\]\n]*\][ \t]*(?=\n|$)/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function insertPhotoGuides(body, category) {
    var src = String(body == null ? '' : body);
    if (/\[사진\s*\d/.test(src)) return src;
    var paras = src.split(/\n\n/);
    if (!paras.length) return src;
    var hasTagsTail = /^\s*#/.test(paras[paras.length - 1] || '');
    var usable = paras.length - (hasTagsTail ? 1 : 0);
    if (usable < 2) return src;
    var posCandidates = [1, 3, Math.max(1, usable - 2), usable - 1];
    var positions = [];
    for (var i = 0; i < posCandidates.length; i++) {
      var p = Math.max(0, Math.min(usable - 1, posCandidates[i]));
      if (positions.indexOf(p) === -1) positions.push(p);
    }
    positions.sort(function (a, b) { return a - b; });
    var labels = PHOTO_SLOTS[category] || PHOTO_SLOTS.general;
    var out = [];
    var slotIdx = 0;
    for (var pi = 0; pi < paras.length; pi++) {
      out.push(paras[pi]);
      if (pi < usable && positions.indexOf(pi) !== -1 && slotIdx < labels.length) {
        slotIdx++;
        out.push('[사진 ' + slotIdx + ': ' + labels[slotIdx - 1] + ']');
      }
    }
    return out.join('\n\n');
  }

  /* ------------------------------------------------------------------
   * 로컬 템플릿 문장 풀
   * ------------------------------------------------------------------ */
  var GREETINGS = {
    friendly: [
      '안녕하세요! 오늘은 다녀온 곳을 솔직하게 기록해 보려고 해요 ✍️',
      '안녕하세요, 오늘도 직접 경험한 내용만 담아서 후기를 써 볼게요 :)'
    ],
    informative: [
      '안녕하세요. 이번 글에서는 직접 방문한 곳의 정보를 꼼꼼하게 정리해 드립니다.',
      '안녕하세요. 방문 전에 확인하면 좋은 내용 위주로 정리한 정보성 후기입니다.'
    ],
    honest: [
      '오늘은 직접 다녀온 곳을 과장 없이 담백하게 적어 보려고 합니다.',
      '안녕하세요. 좋았던 점과 아쉬운 점을 균형 있게 적는 솔직 후기를 써 볼게요.'
    ]
  };

  var INTRO = {
    friendly: [
      '이번에 제가 다녀온 곳은 바로 {P}예요. {kw0} 때문에 고민하다가 다녀왔는데, 결론부터 말하면 만족스러웠어요!',
      '오늘 소개할 곳은 {P예요}. {kw0} 찾고 계셨다면 이 글 끝까지 읽어보시면 도움이 될 거예요!'
    ],
    informative: [
      '이번에 방문한 곳은 {P}입니다. {kw0} 정보를 찾고 계셨다면 아래 내용을 참고해 보세요.',
      '이번 포스팅에서는 {P}의 방문 후기와 {kw0} 관련 포인트를 정리해 드립니다.'
    ],
    honest: [
      '이번에 직접 방문해 본 곳은 {P}입니다. {kw0} 기대를 크게 하지 않았는데, 좋았던 점과 아쉬운 점을 나눠서 적어 볼게요.',
      '이번에 다녀온 곳은 {P예요}. {kw0} 기대만큼 괜찮았는지 솔직하게 말씀드릴게요.'
    ]
  };

  var POINT_HEADINGS = {
    friendly: ['💡 직접 가 보니 좋았던 포인트', '💬 다녀와서 느낀 점'],
    informative: ['📌 방문 포인트 정리', '📋 확인한 주요 사항'],
    honest: ['💡 솔직하게 느낀 포인트', '🙂 좋았던 점부터 담백하게']
  };

  var NOTE_TPLS = {
    friendly: [
      '직접 경험해 보니 {n} 점이 기억에 남아요.',
      '{n} — 이건 꼭 기억해 둘 만한 포인트였어요!',
      '개인적으로는 {n} 부분이 인상적이었답니다.',
      '{n} — 방문 전에 미리 알아두시면 좋은 부분이에요.'
    ],
    informative: [
      '방문 포인트: {n}. 실제 방문 시 가장 먼저 확인해 보시면 좋은 부분입니다.',
      '확인 사항 — {n}. 참고하시면 도움이 됩니다.',
      '{n} 부분은 방문을 고려하실 때 꼭 체크해 보시길 권합니다.',
      '직접 확인한 내용으로는 {n} 점이 인상적이었습니다.'
    ],
    honest: [
      '{n} 부분은 솔직히 기억에 남아요.',
      '{n} — 방문 전에 미리 알면 좋았을 부분이에요.',
      '포인트를 꼽자면 {n} 부분이에요.',
      '{n} 점은 꼭 언급하고 싶은 포인트예요.'
    ]
  };

  var POINT_FALLBACK = {
    friendly: [
      '직접 다녀와 보니 전반적으로 편안한 분위기라 부담 없이 즐기기 좋았어요.',
      '{kw0} 고민 중이었다면 한 번쯤 가볼 만한 곳이라는 생각이 들었어요.'
    ],
    informative: [
      '방문 전 영업시간과 휴무일은 지도 앱에서 한 번 더 확인하시길 권합니다.',
      '예약 여부와 주차 가능 여부는 방문 전에 미리 확인해 두시면 좋습니다.',
      '전반적으로 기본적인 이용 정보는 공식 채널에서 확인할 수 있습니다.'
    ],
    honest: [
      '전체적으로 무난했고, 특별히 불편한 점은 없었어요.',
      '기대를 너무 높이지 않고 방문한다면 만족할 만한 곳이에요.',
      '크게 놀랄 만큼 특별하진 않지만, 기본은 갖춘 곳이라는 느낌이었어요.'
    ]
  };

  var KW_HEADINGS = {
    friendly: ['🔍 {kw0} 관련해서 한마디', '🔎 {kw0} 포인트 짚어보기'],
    informative: ['📎 {kw0} 체크포인트', '🔎 {kw0} 기준으로 살펴본 내용'],
    honest: ['🔍 {kw0} 관점에서 보면', '🔎 {kw0} 기준 솔직 평가']
  };

  var KW_TPLS = {
    friendly: [
      '제가 "{k}" 키워드로 검색하다가 알게 된 곳인데, 기대 이상으로 만족스러웠어요.',
      '혹시 "{k}" 때문에 고민 중이시라면, {P} 후회하지 않으실 거예요!',
      '"{k}"{k을를} 중요하게 보시는 분들이라면 이 글 끝까지 읽어보시면 도움이 될 거예요.',
      '"{k}" 기준으로 봐도 이번 방문은 꽤 알찼다고 생각해요.'
    ],
    informative: [
      '"{k}" 조건을 기준으로 살펴봤을 때, {P는} 충분히 고려해 볼 만한 선택지였습니다.',
      '이번 방문에서 가장 먼저 확인한 부분은 "{k}"입니다. 실제로 경험해 보니 이유를 알 수 있었습니다.',
      '"{k}"{k을를} 찾는 분들이 참고할 수 있도록 핵심 내용을 정리해 두었습니다.',
      '"{k}" 관점에서 확인한 포인트는 위의 메모 내용과 함께 참고하시면 좋습니다.'
    ],
    honest: [
      '솔직히 말하면 "{k}" 기대치는 높지 않았는데, 막상 경험해 보니 괜찮았어요.',
      '"{k}" 관점에서 보면 장점이 분명한 곳이고, 아쉬운 점도 분명히 있습니다.',
      '"{k}" 검색으로 찾아오신 분들을 위해 좋았던 점과 아쉬운 점을 나눠서 적어 볼게요.',
      '"{k}" 기준으로 봤을 때는 기대 이상이었지만, 모든 부분이 완벽하진 않았어요.'
    ]
  };

  var KEYWORD_FALLBACK = {
    friendly: '핵심만 말하면, {P는} 한 번쯤 가볼 만한 곳이에요!',
    informative: '{P}의 전반적인 정보는 위 내용을 참고해 주세요.',
    honest: '{P는} 기대를 적당히 하고 가면 만족할 만한 곳이에요.'
  };

  var NOTE_AGAIN = {
    friendly: [
      '{n} 부분은 다시 한번 강조해도 좋을 만큼 기억에 남아요.',
      '돌이켜 보면 {n} 점이 이번 방문의 가장 큰 장점이었어요.'
    ],
    informative: [
      '다시 정리하면, {n} 점은 방문 전에 미리 알아두시면 좋은 정보입니다.',
      '참고로 {n} 부분은 실제 방문 시 가장 먼저 체감한 내용이었습니다.'
    ],
    honest: [
      '한 번 더 말하자면, {n} 점은 확실히 기억에 남아요.',
      '{n} — 이 부분은 다시 한번 짚고 싶어요.'
    ]
  };

  var KW_SUMMARY = {
    friendly: '👉 {kwList} — 이번 방문에서 특히 신경 써서 챙겨본 포인트예요!',
    informative: '👉 {kwList} — 방문 전에 함께 확인해 두시면 좋은 포인트입니다.',
    honest: '👉 {kwList} — 제가 특히 꼼꼼하게 살펴본 부분이에요.'
  };

  var CHECKLIST_BLOCK = '📋 방문 전 체크리스트\n· 영업시간·휴무일 — 방문 전 지도 앱에서 최신 정보 확인\n· 예약·대기 — 피크 시간대에는 예약 가능 여부 확인\n· 주차 — 주차 가능 여부와 요금 미리 확인\n· 결제 — 카드·간편결제 사용 가능 여부 확인';

  var POOL = {
    friendly: [
      '첫인상부터 깔끔해서 기분 좋게 시작할 수 있었어요.',
      '사람이 많지 않은 시간대에 방문하면 더 여유롭게 즐길 수 있어요.',
      '사진도 예쁘게 나와서 기록용으로 남겨 두기 좋았어요.',
      '처음 가는 곳이라 살짝 긴장했는데, 생각보다 편하게 이용할 수 있었어요.',
      '가족이나 친구와 함께 가도 부담 없는 분위기였어요.',
      '방문 전에 영업시간과 휴무일을 지도 앱에서 확인해 두시면 헛걸음을 피할 수 있어요.',
      '예약이 가능한지는 미리 확인해 보시는 게 좋아요.',
      '주차 공간은 붐빌 수 있으니 대중교통을 이용하시면 더 편해요.',
      '가격대는 방문 목적에 따라 다르게 느껴질 수 있으니 메뉴를 미리 살펴보고 가세요.',
      '{kw0}{kw0을를} 찾는 분들이라면 저장해 두었다가 나중에 참고하시면 좋아요.',
      '주변에 볼거리가 많아서 일정을 함께 짜기 좋더라고요.',
      '오늘은 여기까지! 다음에도 직접 다녀온 곳을 솔직하게 공유해 드릴게요.',
      '나들이 계획 중이라면 방문 전에 공식 채널 공지도 한 번 확인해 보세요.',
      '분위기를 중요하게 생각하시는 분들이라면 특히 만족하실 거예요.',
      '무엇보다 기본이 잘 갖춰져 있어서 안심하고 방문할 수 있었어요.',
      '같이 간 일행도 대체로 만족해했답니다.'
    ],
    informative: [
      '첫인상은 깔끔하고 정돈된 느낌이었습니다.',
      '붐비는 시간대를 피해 방문하시면 비교적 여유롭게 이용하실 수 있습니다.',
      '주차 가능 여부와 요금은 방문 전에 미리 확인하시는 것을 권장합니다.',
      '영업시간과 휴무일은 지도 앱이나 공식 채널에서 최신 정보를 확인해 주세요.',
      '예약이 가능한지 여부도 함께 확인해 두시면 일정을 짜기 수월합니다.',
      '방문 목적에 따라 적합한 시간대가 다르므로, 이용 전 참고하시길 바랍니다.',
      '사진 촬영이 가능한지 여부는 현장 안내를 확인해 주세요.',
      '결제 수단과 주차 정책 등 세부 사항은 방문 전에 확인하면 좋습니다.',
      '처음 방문하시는 분들은 기본적인 정보부터 확인해 보시길 권합니다.',
      '추가 정보가 필요하시면 공식 채널이나 지도 앱의 최신 안내를 참고해 주세요.',
      '{kw0} 관련 정보를 찾고 계셨다면 이 글이 도움이 되었길 바랍니다.',
      '방문 전 체크리스트를 하나씩 확인해 보시면 준비가 수월합니다.',
      '대중교통 이용 시 접근성은 지도 앱의 길찾기 기능으로 미리 확인할 수 있습니다.',
      '가격 정보는 변동될 수 있으므로 공식 안내를 기준으로 확인해 주세요.',
      '주말 방문을 계획하고 계신다면 대기 시간을 여유 있게 잡아 두시길 권합니다.',
      '읽어 주셔서 감사합니다. 도움이 되셨다면 공감과 댓글 부탁드립니다.'
    ],
    honest: [
      '솔직히 말하면 엄청난 특별함이 있는 곳은 아니에요. 그런데 기본은 확실히 잘해요.',
      '아쉬운 점을 꼽자면, 붐비는 시간에는 조금 기다릴 수 있다는 거예요.',
      '주차 공간이 넉넉한지는 미리 확인해 보시는 게 좋아요.',
      '기대를 과하게 하지 않고 가면 오히려 만족도가 높을 거예요.',
      '재방문 의사는 솔직히 있어요. 무난하게 다시 찾기 좋아요.',
      '영업시간과 휴무일은 바뀔 수 있으니 방문 전에 확인하는 게 안전해요.',
      '사람이 적은 시간대에 가면 훨씬 편하게 즐길 수 있어요.',
      '가격 대비 만족도는 개인의 기준에 따라 다르게 느껴질 수 있어요.',
      '사진보다 실제가 더 나은 편이었어요. 이건 확실히 장점이에요.',
      '처음 방문하는 분이라면 미리 정보를 조금 찾아보고 가는 걸 추천해요.',
      '{kw0} 기준으로만 보면 무난하게 추천할 만해요.',
      '완벽한 곳을 찾는다면 조금 아쉬울 수 있지만, 일상적으로 들르기엔 충분해요.',
      '방문 전에 공식 채널 공지나 후기를 몇 개 읽어보면 도움이 돼요.',
      '장단점이 분명한 곳이라, 기대치만 잘 맞추면 괜찮은 선택이에요.',
      '다시 간다면 덜 붐비는 시간에 가볼 생각이에요.',
      '읽어 주셔서 감사합니다. 솔직한 후기가 도움이 되셨다면 공감 부탁드려요.'
    ]
  };

  var EXTRA_POOL = {
    friendly: [
      '주말에 방문한다면 오픈 시간에 맞춰 움직여 보세요. 한적할 때 가면 훨씬 여유롭게 둘러볼 수 있어요.',
      '처음 가는 곳은 지도 앱에서 위치와 입구를 미리 확인해 두면 길 찾기가 쉬워요.',
      '함께 간 사람과 취향이 달라도 무난하게 즐길 수 있는 곳이었어요.',
      '기념일이나 모임 장소로 고민 중이라면 후보에 올려볼 만해요.',
      '주차를 하실 계획이라면 방문 전에 주차 가능 여부와 요금을 꼭 확인해 주세요.',
      '가볍게 들러서 즐기기 좋아서 부담 없이 방문할 수 있었어요.',
      '저장해 두었다가 나중에 방문 계획 세울 때 참고해 보세요.',
      '오늘 후기가 도움이 되셨다면 이웃추가도 부탁드려요!'
    ],
    informative: [
      '방문 전 지도 앱에서 위치와 대중교통 경로를 미리 확인해 두시면 이동이 수월합니다.',
      '주차를 계획하고 계신다면 주차 가능 여부와 요금을 사전에 확인하시길 권합니다.',
      '운영 시간은 계절이나 요일에 따라 달라질 수 있으므로 방문 당일 다시 확인해 주세요.',
      '예약이 필요한 경우 미리 예약 후 방문하시면 대기 시간을 줄일 수 있습니다.',
      '방문 목적에 맞는 이용 방법을 공식 안내에서 확인하시면 더 편리합니다.',
      '정보가 도움이 되셨다면 저장해 두고 필요할 때 다시 확인해 보세요.',
      '추가로 궁금한 사항은 공식 채널 또는 지도 앱 안내를 참고해 주세요.',
      '이 글이 {kw0} 정보를 찾는 분들에게 도움이 되었길 바랍니다.'
    ],
    honest: [
      '기대치를 적당히 맞추고 방문하시면 만족도가 더 높을 거예요.',
      '방문 전에 지도 앱에서 위치와 운영 시간을 확인해 두면 헛걸음을 줄일 수 있어요.',
      '붐비는 시간대를 피하면 훨씬 편하게 이용할 수 있어요.',
      '주차가 필요하다면 미리 주차 가능 여부를 확인해 보세요.',
      '처음 가는 곳이라면 사진이 많은 후기를 몇 개 찾아보고 가는 것도 방법이에요.',
      '한 번 방문해 보고 취향에 맞으면 재방문해도 괜찮을 것 같아요.',
      '도움이 되셨다면 저장해 두었다가 방문 전에 다시 확인해 보세요.',
      '이 솔직 후기가 {kw0} 고민 중인 분들에게 참고가 되었으면 좋겠어요.'
    ]
  };

  var TIP_LINES = {
    friendly: [
      '참고로 주차장이 좁을 수 있으니 가까우시면 대중교통이 더 편할 수 있어요.',
      '영업 종료 전에 방문하실 거라면 미리 전화로 확인해 보시는 게 안전해요.',
      '한적한 시간대를 좋아하신다면 오픈 직후를 노려보시는 것도 방법이에요.',
      '예약 없이 방문하실 분들은 대기 시간을 여유 있게 생각해 두세요.'
    ],
    informative: [
      '주차 공간이 협소할 수 있으므로 대중교통 이용을 함께 고려해 보시길 권합니다.',
      '영업 종료 전 방문 시에는 미리 운영 여부를 확인하시는 것이 안전합니다.',
      '오픈 직후 시간대는 비교적 한적할 수 있어 이용하기 수월합니다.',
      '예약 없이 방문하실 경우 대기 시간을 여유 있게 잡아 두시면 좋습니다.'
    ],
    honest: [
      '주차 공간은 넓지 않을 수 있으니 대중교통도 함께 고려해 보세요.',
      '방문 전에 전화나 공식 채널로 영업 여부를 확인하면 헛걸음을 막을 수 있어요.',
      '붐비는 시간대는 피하고 여유 있게 움직이는 걸 추천해요.',
      '현장 사정은 바뀔 수 있으니 최신 정보를 한 번 더 확인해 주세요.'
    ]
  };

  var LONG_FILLERS = {
    friendly: [
      '처음 방문하는 분들을 위해 글을 조금 더 정리해 볼게요. 방문 전에는 공식 채널이나 지도 앱에서 운영 시간을 확인하고, 예약이 가능한지도 함께 살펴보시면 좋아요. 준비를 조금만 해 가면 훨씬 여유로운 방문이 된답니다.',
      '사진을 남길 계획이라면 비교적 한적한 시간대를 노려보세요. 붐비는 시간에는 대기나 이동이 길어질 수 있으니 시간 여유를 두고 움직이는 게 좋아요. 주변에 함께 둘러볼 곳이 있다면 일정을 묶어 잡는 것도 방법이에요.',
      '개인적으로는 혼자 방문해도, 친구나 가족과 함께 가도 괜찮은 곳이라고 느꼈어요. 상황에 따라 느끼는 점이 다를 수 있으니 이 글은 참고용으로만 봐 주세요. 그래도 방문 전에 궁금한 점이 있다면 공식 채널에 문의해 보는 게 가장 정확해요.',
      '가볍게 정리하면, 새로운 곳을 찾고 있다면 한 번쯤 후보에 올려볼 만한 곳이에요. 무난한 선택을 좋아하시는 분들께 특히 잘 맞을 것 같아요.',
      '다시 말하지만 후기는 개인의 경험에 따라 다르게 느껴질 수 있어요. 저는 이번 방문이 나름 만족스러웠답니다.'
    ],
    informative: [
      '방문을 준비하시는 분들을 위해 핵심 내용을 다시 정리해 드립니다. 운영 시간과 휴무일은 지도 앱 및 공식 채널에서 최신 정보를 확인하시고, 예약 가능 여부와 주차 정책도 함께 확인해 두시길 권합니다.',
      '이용 당일에는 예상치 못한 대기 시간이 생길 수 있으므로 일정에 여유를 두시는 것이 좋습니다. 특히 주말이나 점심·저녁 시간대에는 방문 전에 전화나 공식 채널로 운영 여부를 확인해 보시길 권장합니다.',
      '사진 촬영 가능 여부, 결제 수단, 주차 요금 등은 현장 상황에 따라 달라질 수 있습니다. 세부 사항은 방문 전에 공식 안내를 한 번 더 확인하시면 불편을 줄일 수 있습니다.',
      '이 글의 정보는 작성 시점 기준이므로, 방문 전 최신 공지 사항을 함께 확인해 주시길 바랍니다. 궁금한 점이 있다면 댓글로 남겨 주세요.',
      '정리하면, 처음 방문하시는 분들은 기본 정보를 확인한 뒤 무리 없는 일정으로 방문해 보시길 추천합니다.'
    ],
    honest: [
      '조금 더 솔직하게 덧붙이자면, 이곳은 기대를 어떻게 갖느냐에 따라 만족도가 달라질 것 같아요. 화려한 무언가를 기대하기보다는 일상 속에서 무난하게 즐길 수 있는 곳으로 생각하시면 좋습니다.',
      '방문 전 체크할 점도 있어요. 운영 시간과 휴무일은 지도 앱이나 공식 채널에서 미리 확인하는 게 안전하고, 붐비는 시간대는 가능하면 피하시는 걸 추천해요. 주차 공간이 넉넉한지도 미리 알아두시면 좋고요.',
      '개인차가 있을 수 있는 부분이라 단정적으로 말하기는 조심스럽지만, 적어도 제가 느끼기에는 기본 이상은 하는 곳이었어요. 과한 기대를 내려놓고 가면 오히려 좋은 점이 더 눈에 들어올 거예요.',
      '결론적으로 말하면, 한 번쯤 가볼 만한 곳이지만 완벽함을 기대하기보다는 장점을 중심으로 즐기시길 추천합니다.',
      '저의 솔직한 경험이 누군가에게는 참고가 되었으면 좋겠습니다.'
    ]
  };

  var CLOSING_HEADINGS = {
    friendly: ['✨ 마무리하며', '💌 마지막 한마디'],
    informative: ['📝 정리하며', '✅ 마무리'],
    honest: ['✍️ 마무리하며', '🥂 끝으로']
  };

  var CLOSING = {
    friendly: [
      '오늘은 {P} 솔직 후기였어요. {kw0} 고민 중이셨다면 한 번쯤 가볼 만한 곳이에요!',
      '도움이 되셨다면 공감과 댓글 부탁드려요 💛 다음에도 유익한 후기로 찾아올게요.'
    ],
    informative: [
      '이상으로 {P} 방문 후기를 마칩니다. {kw0} 정보를 찾고 계셨다면 도움이 되었길 바랍니다.',
      '궁금한 점은 댓글로 남겨 주시면 확인되는 대로 답변드리겠습니다. 이웃추가와 공감은 큰 힘이 됩니다.'
    ],
    honest: [
      '정리하면 {P는} {kw0} 기대하신다면 충분히 만족할 만한 곳이에요. 다만 방문 전 영업시간은 꼭 확인해 보세요.',
      '과장 없는 솔직 후기가 도움이 되셨다면 공감 한 번 눌러 주시면 감사하겠습니다.'
    ]
  };

  var TITLE_TPLS = {
    friendly: [
      function (c) { return c.P + ' 다녀왔어요! ' + c.kw0 + ' 좋아한다면 꼭 가볼 곳'; },
      function (c) { return c.kw0 + ' 추천💛 ' + c.P + ' 솔직 방문 후기'; },
      function (c) { return '주말에 다녀온 ' + c.P + ', ' + c.kw1 + ' 고민 끝!'; },
      function (c) { return c.P + ' 어땠을까? ' + (c.note0 ? c.note0 + ' 솔직 후기' : '솔직하게 남겨요'); },
      function (c) { return '[' + c.kw0 + '] ' + c.P + ' 한 번에 정리해 드려요'; },
      function (c) { return c.P + ' 방문기 | ' + c.kw0 + '·' + c.kw1 + ' 체크포인트'; },
      function (c) { return '오늘의 발견: ' + c.P + ' (feat. ' + c.kw0 + ')'; },
      function (c) { return c.P + ' 가볼 만할까? ' + (c.badge ? '[' + c.badge + '] ' : '') + '솔직 후기'; }
    ],
    informative: [
      function (c) { return c.P + ' 완벽 정리 | ' + c.kw0 + ' 방문 전 꼭 확인하세요'; },
      function (c) { return '[' + c.kw0 + '] ' + c.P + ' 정보 총정리' + (c.badge ? ' (' + c.badge + ')' : ''); },
      function (c) { return c.P + ' 이용 후기와 체크포인트 3가지'; },
      function (c) { return c.kw0 + ' 찾는다면? ' + c.P + ' 솔직 후기'; },
      function (c) { return c.P + ' 방문 정보 & 후기 한눈에 보기'; },
      function (c) { return c.kw0 + '·' + c.kw1 + ' 만족한 ' + c.P + ' 리뷰'; },
      function (c) { return c.P + ' 어때요? 장단점까지 정리했어요'; },
      function (c) { return c.P + ' 후기 — ' + c.kw0 + ' 기준으로 살펴봤습니다'; }
    ],
    honest: [
      function (c) { return c.P + ' 솔직 후기 | ' + c.kw0 + ' 기대만큼 좋았을까?'; },
      function (c) { return c.P + ' 다녀와서 적는 장점과 아쉬운 점'; },
      function (c) { return c.kw0 + ' 검색하다 찾은 ' + c.P + ', 솔직하게 말하면'; },
      function (c) { return c.P + ' 후기 — 좋았던 점과 아쉬웠던 점'; },
      function (c) { return '[' + c.kw0 + '] ' + c.P + ' 방문기' + (c.badge ? ' (' + c.badge + ')' : ''); },
      function (c) { return c.P + ', 기대와 달랐던 부분까지 솔직하게'; },
      function (c) { return c.kw0 + ', ' + c.P + '에서 제대로 느껴봤어요'; },
      function (c) { return c.P + ' 실제 경험담 | 과장 없이 적어요'; }
    ]
  };

  var IG_HOOKS = {
    friendly: [
      '✨ {kw0} 다녀왔어요! {P} 솔직 후기 📝',
      '오늘의 발견 🍀 {kw0} 좋아한다면 저장 필수! {P}',
      '다녀온 곳 기록 💌 {P} ({kw0})'
    ],
    informative: [
      '📌 {kw0} 정보 정리 | {P}',
      '{P} 방문 후기 & 체크포인트 ({kw0})',
      '[{kw0}] {P} 한눈에 보기 📋'
    ],
    honest: [
      '솔직 후기 | {P} 다녀와서 적어요',
      '{kw0} 기대만큼 좋았을까? {P} 솔직 기록',
      '과장 없이 적는 {P} 후기 ({kw0})'
    ]
  };

  var IG_INTROS = {
    friendly: '{P} 다녀온 기록을 짧게 남겨요. {kw0} 고민 중이셨다면 참고해 보세요!',
    informative: '{P} 방문 정보를 간단히 정리했습니다. {kw0} 관련 포인트를 확인해 보세요.',
    honest: '{P}에 직접 다녀와서 좋았던 점과 아쉬운 점을 솔직하게 적어요.'
  };

  var IG_FEELINGS = {
    friendly: ['오늘도 알찬 하루였어요 🌿 저장해 두고 나중에 참고해 보세요!', '솔직하게 적었으니 방문 전에 참고해 보세요 😊'],
    informative: ['방문 전에 참고하시면 좋은 정보만 간단히 담았습니다.', '자세한 후기는 블로그에 정리해 두었어요.'],
    honest: ['과장 없이 적었어요. 기대치 조절에 도움이 되길 바래요.', '좋았던 점과 아쉬운 점을 함께 적었습니다.']
  };

  var SHORTS_HOOKS = {
    friendly: [
      '"{kw0}" 찾다가 드디어 찾았어요! 20초 안에 {P} 핵심만 보여드릴게요.',
      '여기 진짜 괜찮아요! {P}, 20초 만에 핵심만 말해드릴게요.'
    ],
    informative: [
      '"{kw0}" 고민 끝! 20초로 정리하는 {P} 핵심 정보.',
      '{P} 방문 전 꼭 봐야 할 3가지, 20초 안에 정리했습니다.'
    ],
    honest: [
      '"{kw0}" 기대만큼 좋았을까? 20초 안에 솔직하게 말씀드릴게요.',
      '{P} 솔직 후기, 좋은 점과 아쉬운 점을 20초로 말해요.'
    ]
  };

  var SHORTS_END = {
    friendly: [
      '{kw0} 고민이라면 저장해 두고 가 보세요! 팔로우하면 더 많은 솔직 후기를 올려요.',
      '오늘 영상이 도움이 됐다면 저장·좋아요 한 번씩 부탁드려요! 다음엔 {kw1}도 보여드릴게요.'
    ],
    informative: [
      '{kw0} 정보가 필요할 때 다시 볼 수 있게 저장해 두세요. 팔로우하면 다음 정보도 받아볼 수 있어요.',
      '더 자세한 내용은 고정 댓글의 블로그 링크에서 확인하세요.'
    ],
    honest: [
      '{kw0} 고민 중이라면 저장해 두고 판단해 보세요. 다음에도 솔직하게 말씀드릴게요.',
      '솔직 후기가 궁금했다면 팔로우하고 다음 영상도 확인해 보세요.'
    ]
  };

  /* ------------------------------------------------------------------
   * 컨텍스트 만들기
   * ------------------------------------------------------------------ */
  function makeCtx(inputs, seed) {
    var K = inputs.keywords || [];
    var N = inputs.notes || [];
    var P = inputs.product || '이번에 소개할 곳';
    var kw0 = K[0] || P;
    var kw1 = K[1] || kw0;
    var kw2 = K[2] || kw1;
    var disc = DISCLOSURES[inputs.disclosure] || DISCLOSURES.sponsor;
    var c = {
      P: P,
      K: K,
      N: N,
      kw0: kw0,
      kw1: kw1,
      kw2: kw2,
      note0: N.length ? shortPhrase(N[0], 16) : '',
      badge: disc.badge,
      disc: disc,
      tone: inputs.tone,
      seed: seed,
      inputs: inputs,
      hashtags: []
    };
    c.map = {
      P: P,
      kw0: kw0,
      kw1: kw1,
      kw2: kw2,
      n: c.note0,
      badge: disc.badge,
      target: inputs.targetLength,
      P는: P + josa(P, '은', '는'),
      P예요: P + josa(P, '이에요', '예요'),
      kw0을를: josa(kw0, '을', '를'),
      kw1을를: josa(kw1, '을', '를'),
      kw0는: kw0 + josa(kw0, '은', '는'),
      kw1는: kw1 + josa(kw1, '은', '는'),
      kwList: K.join(' · ')
    };
    return c;
  }

  /* ------------------------------------------------------------------
   * 1) 제목 5개
   * ------------------------------------------------------------------ */
  function buildTitles(c) {
    var tpls = TITLE_TPLS[c.tone] || TITLE_TPLS.friendly;
    var count = tpls.length;
    var start = c.seed % count;
    var titles = [];
    for (var i = 0; i < count && titles.length < 5; i++) {
      var fn = tpls[(start + i) % count];
      var t = cleanTitle(fn(c));
      if (!t) continue;
      if (titles.indexOf(t) !== -1) continue;
      titles.push(t);
    }
    var pad = 1;
    while (titles.length < 5) {
      var fallback = cleanTitle(c.P + ' ' + c.kw0 + ' 후기 ' + pad);
      if (titles.indexOf(fallback) === -1) titles.push(fallback);
      pad++;
    }
    return titles;
  }

  /* ------------------------------------------------------------------
   * 2) 해시태그 10개
   * ------------------------------------------------------------------ */
  function buildHashtags(c) {
    var tags = [];
    function add(raw) {
      var t = String(raw == null ? '' : raw)
        .replace(/^#+/, '')
        .replace(/[^0-9A-Za-z가-힣]/g, '');
      if (t.length < 2) return;
      if (t.length > 20) t = t.slice(0, 20);
      var tag = '#' + t;
      var low = tag.toLowerCase();
      for (var i = 0; i < tags.length; i++) {
        if (tags[i].toLowerCase() === low) return;
      }
      tags.push(tag);
    }

    // 필수 키워드 (최대 4개)
    var K = c.K || [];
    for (var k = 0; k < K.length && k < 4; k++) add(K[k]);

    // 상품/업체명 (짧을 때만)
    var productTag = String(c.P || '').replace(/[^0-9A-Za-z가-힣]/g, '');
    if (productTag.length >= 2 && productTag.length <= 14) add(productTag);

    // 표기 기반 태그
    if (c.disc.id === 'sponsor') add('협찬후기');
    else if (c.disc.id === 'self') add('내돈내산');

    // 기본 태그
    var base = ['솔직후기', '방문후기', '블로그리뷰', '일상기록', '추천', '리뷰스타그램', '데일리', '정보공유', '기록', '일상'];
    for (var b = 0; b < base.length && tags.length < 10; b++) add(base[b]);

    // 자투리 채우기
    var extra = ['오늘의기록', '소통해요', '추천장소', '리뷰어', '일상공유', '기록일기'];
    for (var e = 0; e < extra.length && tags.length < 10; e++) add(extra[e]);
    var n = 1;
    while (tags.length < 10) {
      add('리뷰' + n);
      n++;
      if (n > 30) break;
    }
    return tags.slice(0, 10);
  }

  /* ------------------------------------------------------------------
   * 3) 블로그 본문
   * ------------------------------------------------------------------ */
  function buildOptionalUnits(c) {
    var T = c.tone;
    var units = [];
    var map = c.map;

    // 방문 전 체크리스트
    units.push([CHECKLIST_BLOCK]);

    // 키워드 추가 문장 (앞의 최대 3개 키워드 × 2문장)
    if (c.K.length) {
      var ktpls = KW_TPLS[T] || KW_TPLS.friendly;
      for (var i = 0; i < Math.min(c.K.length, 4); i++) {
        for (var j = 0; j < 2; j++) {
          var idx = (i + c.seed + 1 + j) % ktpls.length;
          units.push([render(ktpls[idx], { k: c.K[i], k을를: josa(c.K[i], '을', '를'), P: c.P, P는: c.P + josa(c.P, '은', '는'), kw0: c.kw0, kw1: c.kw1 })]);
        }
      }
    }

    // 메모 추가 문장 (최대 3개)
    for (var n = 0; n < Math.min(c.N.length, 3); n++) {
      units.push([render(pick(NOTE_AGAIN[T], c.seed + n + 1), { n: trimEnd(c.N[n]), P: c.P, kw0: c.kw0 })]);
    }

    // 말투별 문장 풀
    (POOL[T] || POOL.friendly).forEach(function (tpl) {
      units.push([render(tpl, map)]);
    });

    // 업종 프리셋 힌트 (v0.3.0)
    var cat = CATEGORIES[c.inputs.category] || CATEGORIES.general;
    if (cat && cat.tips) {
      cat.tips.forEach(function (tip) { units.push([render(tip, map)]); });
    }

    // 팁 문장
    (TIP_LINES[T] || TIP_LINES.friendly).forEach(function (tpl) {
      units.push([render(tpl, map)]);
    });

    return units;
  }

  function buildBlogBody(c) {
    var T = c.tone;
    var map = c.map;
    var blocks = [];

    blocks.push(render(pick(GREETINGS[T], c.seed), map));
    blocks.push(render(pick(INTRO[T], c.seed), map));
    if (c.disc.long) blocks.push('✔ ' + c.disc.label + ' 안내: ' + c.disc.long);

    // 포인트 블록
    var pointLines = [render(pick(POINT_HEADINGS[T], c.seed), map)];
    if (c.N.length) {
      for (var i = 0; i < c.N.length; i++) {
        pointLines.push(render(pick(NOTE_TPLS[T], c.seed + i + 1), { n: trimEnd(c.N[i]), P: c.P, kw0: c.kw0, kw1: c.kw1 }));
      }
    } else {
      (POINT_FALLBACK[T] || POINT_FALLBACK.friendly).forEach(function (tpl) {
        pointLines.push(render(tpl, map));
      });
    }
    blocks.push(pointLines.join('\n'));

    // 키워드 블록 (필수 키워드 전부 최소 1회)
    var kwLines = [render(pick(KW_HEADINGS[T], c.seed), map)];
    if (c.K.length) {
      var ktpls = KW_TPLS[T] || KW_TPLS.friendly;
      for (var k = 0; k < c.K.length; k++) {
        kwLines.push(render(ktpls[(k + c.seed) % ktpls.length], { k: c.K[k], k을를: josa(c.K[k], '을', '를'), P: c.P, P는: c.P + josa(c.P, '은', '는'), kw0: c.kw0, kw1: c.kw1 }));
      }
      if (c.K.length > 1) kwLines.push(render(KW_SUMMARY[T] || KW_SUMMARY.friendly, map));
    } else {
      kwLines.push(render(KEYWORD_FALLBACK[T] || KEYWORD_FALLBACK.friendly, map));
    }
    blocks.push(kwLines.join('\n'));

    // 마무리 + 해시태그
    var closingLines = [render(pick(CLOSING_HEADINGS[T], c.seed), map)];
    (CLOSING[T] || CLOSING.friendly).forEach(function (tpl) {
      closingLines.push(render(tpl, map));
    });
    blocks.push(closingLines.join('\n'));
    if (c.hashtags && c.hashtags.length) blocks.push(c.hashtags.join(' '));

    // 목표 글자수까지 선택 문장 삽입 (마무리 블록 앞)
    var target = c.inputs.targetLength;
    var total = countNonSpace(joinBlocks(blocks));
    var inserted = [];

    function tryUnits(list) {
      for (var ui = 0; ui < list.length && total < target; ui++) {
        var txt = list[ui].join('\n\n');
        var add = countNonSpace(txt);
        if (add <= 0) continue;
        inserted.push(txt);
        total += add;
      }
    }

    tryUnits(buildOptionalUnits(c));
    if (total < target) {
      tryUnits((LONG_FILLERS[T] || LONG_FILLERS.friendly).map(function (t) { return [t]; }));
    }
    if (total < target) {
      tryUnits((EXTRA_POOL[T] || EXTRA_POOL.friendly).map(function (t) { return [render(t, map)]; }));
    }
    // 아주 짧은 입력 + 최대 글자수 같은 예외 상황 안전장치
    var guard = 0;
    while (total < target && guard < 30) {
      var extra = pick(POOL[T], guard + c.seed);
      if (!extra) break;
      var extraRendered = render(extra, map);
      inserted.push(extraRendered);
      total += countNonSpace(extraRendered);
      guard++;
    }

    if (!inserted.length) {
      var baseOut = joinBlocks(blocks);
      return c.inputs.photoGuide ? insertPhotoGuides(baseOut, c.inputs.category) : baseOut;
    }

    var tailCount = c.hashtags && c.hashtags.length ? 2 : 1;
    var headBlocks = blocks.slice(0, blocks.length - tailCount);
    var tailBlocks = blocks.slice(blocks.length - tailCount);
    var fullOut = joinBlocks(headBlocks.concat(inserted, tailBlocks));
    return c.inputs.photoGuide ? insertPhotoGuides(fullOut, c.inputs.category) : fullOut;
  }

  /* ------------------------------------------------------------------
   * 4) 인스타그램 · 스레드 캡션
   * ------------------------------------------------------------------ */
  function buildInstagram(c) {
    var T = c.tone;
    var map = c.map;
    var lines = [];
    lines.push(render(pick(IG_HOOKS[T], c.seed), map));
    lines.push('');
    lines.push(render(IG_INTROS[T] || IG_INTROS.friendly, map));
    lines.push('');
    if (c.N.length) {
      for (var i = 0; i < Math.min(c.N.length, 3); i++) lines.push('· ' + trimEnd(c.N[i]));
    } else {
      lines.push('· ' + c.kw0 + ' 체크');
    }
    if (c.K.length > 1) lines.push('· ' + c.kw0 + ', ' + c.kw1 + ' 모두 챙겨봤어요');
    else lines.push('· ' + c.kw0 + ' 포인트 확인!');
    lines.push('');
    lines.push(pick(IG_FEELINGS[T], c.seed));
    if (c.disc.short) {
      lines.push('');
      lines.push((c.disc.id === 'sponsor' ? '📢 ' : '✍️ ') + c.disc.short);
    }
    lines.push('');
    lines.push(c.hashtags.slice(0, 8).join(' '));
    return lines.join('\n');
  }

  /* ------------------------------------------------------------------
   * 5) 20초 쇼츠 · 릴스 대본
   * ------------------------------------------------------------------ */
  function formatShortsText(product, cuts) {
    var out = [];
    out.push('🎬 20초 쇼츠/릴스 대본 — ' + product);
    out.push('');
    for (var i = 0; i < cuts.length; i++) {
      var cut = cuts[i];
      out.push('[' + cut.time + ' · ' + cut.label + ']');
      if (cut.visual) out.push('화면: ' + cut.visual);
      out.push('대사: ' + cut.line);
      if (i < cuts.length - 1) out.push('');
    }
    return out.join('\n');
  }

  function buildShorts(c) {
    var T = c.tone;
    var map = c.map;
    var hook = render(pick(SHORTS_HOOKS[T], c.seed), map);
    var cuts = [];

    var firstVisual = render(pick([
      '{P} 대표 장면 클로즈업 + 자막 "{kw0}"',
      '{P} 입구·외관(또는 대표 상품) 클로즈업 + 자막 "{kw0}"'
    ], c.seed), map);
    cuts.push({ time: '0~3초', label: '훅', visual: firstVisual, line: hook });

    var introLine = {
      friendly: '드디어 도착한 {P}! 첫 느낌부터 기분 좋았어요.',
      informative: '이번에 방문한 곳은 {P}입니다. 핵심만 빠르게 짚어볼게요.',
      honest: '직접 다녀온 {P}, 첫인상부터 솔직하게 말할게요.'
    }[T] || '드디어 도착한 {P}!';
    cuts.push({
      time: '3~7초',
      label: '컷 1 · 첫인상',
      visual: '입구·외관(또는 제품 언박싱) 천천히 보여주기',
      line: render(introLine, map)
    });

    var n0 = c.N.length ? trimEnd(c.N[0]) : '';
    var n1 = c.N.length > 1 ? trimEnd(c.N[1]) : '';
    var point1;
    if (n0) {
      point1 = {
        friendly: '제가 제일 좋았던 건 {n} 부분이었어요!',
        informative: '첫 번째 포인트는 {n}입니다.',
        honest: '좋았던 점 먼저 말하면, {n} 부분이에요.'
      }[T];
      point1 = render(point1, { n: n0, P: c.P, kw0: c.kw0 });
    } else {
      point1 = {
        friendly: '{kw0} 좋아하시는 분이라면 특히 만족하실 거예요!',
        informative: '{kw0} 기준으로 확인한 첫 번째 포인트입니다.',
        honest: '{kw0} 기대하신다면 나쁘지 않은 선택이에요.'
      }[T];
      point1 = render(point1, map);
    }
    cuts.push({
      time: '7~11초',
      label: '컷 2 · 포인트 1',
      visual: n0 ? '핵심 장면 1 (메뉴·사용 장면) 클로즈업' : '핵심 장면 1 + 키워드 자막 강조',
      line: point1
    });

    var point2;
    if (n1) {
      point2 = {
        friendly: '그리고 {n} 부분도 정말 좋았어요!',
        informative: '두 번째 포인트는 {n}입니다.',
        honest: '또 하나 장점은 {n} 부분이에요.'
      }[T];
      point2 = render(point2, { n: n1, P: c.P, kw0: c.kw0 });
    } else if (c.K.length > 1) {
      point2 = {
        friendly: '특히 {kw1} 포인트도 놓칠 수 없어요! 자세한 건 캡션에 정리해 뒀어요.',
        informative: '{kw1} 관련 내용도 함께 확인해 두세요. 자세한 정보는 캡션에 정리했습니다.',
        honest: '{kw1} 기준으로도 괜찮았어요. 단점까지 자세히는 캡션에 적었어요.'
      }[T];
      point2 = render(point2, map);
    } else {
      point2 = {
        friendly: '사진 찍기 좋은 포인트도 곳곳에 숨어 있어요!',
        informative: '방문 전 체크할 사항은 캡션에 정리해 두었습니다.',
        honest: '아쉬운 점은 캡션에 솔직하게 적어 뒀어요.'
      }[T];
      point2 = render(point2, map);
    }
    cuts.push({
      time: '11~15초',
      label: '컷 3 · 포인트 2',
      visual: '핵심 장면 2 + 번호 자막(1, 2) 오버레이',
      line: point2
    });

    var tipLine = {
      friendly: '가기 전에 영업시간이랑 주차는 꼭 확인하고 가세요!',
      informative: '방문 전 영업시간과 휴무일, 주차 가능 여부를 확인하시면 좋습니다.',
      honest: '아쉬운 점은 피크 시간엔 붐빌 수 있다는 거예요. 시간대를 피해서 가세요.'
    }[T] || '가기 전에 영업시간은 꼭 확인하세요!';
    cuts.push({
      time: '15~18초',
      label: '컷 4 · 팁 / 아쉬운 점',
      visual: '텍스트 자막 오버레이 + 현장 모습 짧게',
      line: tipLine
    });

    var endLine = render(pick(SHORTS_END[T], c.seed), map);
    if (c.disc.id === 'sponsor') endLine += ' (협찬)';
    else if (c.disc.id === 'self') endLine += ' #내돈내산';
    cuts.push({
      time: '18~20초',
      label: '컷 5 · 마무리',
      visual: '엔딩 컷 + 저장·팔로우 유도 자막',
      line: endLine
    });

    return { hook: hook, cuts: cuts, text: formatShortsText(c.P, cuts) };
  }

  /* ------------------------------------------------------------------
   * 로컬 생성 진입점
   * ------------------------------------------------------------------ */
  function generateLocal(rawInputs, seed) {
    var inputs = normalizeInputs(rawInputs);
    var s = typeof seed === 'number' && isFinite(seed) ? Math.abs(Math.floor(seed)) : Math.floor(Math.random() * 1000000);
    var c = makeCtx(inputs, s);
    c.hashtags = buildHashtags(c);
    var titles = buildTitles(c);
    var blogBody = buildBlogBody(c);
    var instagram = buildInstagram(c);
    var shorts = buildShorts(c);
    return {
      titles: titles,
      blogBody: blogBody,
      hashtags: c.hashtags.slice(),
      instagram: instagram,
      shorts: shorts,
      meta: {
        mode: 'local',
        engine: 'ReviewPilot 로컬 템플릿 v' + VERSION,
        seed: s,
        targetLength: inputs.targetLength,
        tone: inputs.tone,
        disclosure: inputs.disclosure
      }
    };
  }

  /* ------------------------------------------------------------------
   * AI 고도화 모드 — 프롬프트 · 응답 정규화
   * ------------------------------------------------------------------ */
  function buildAiMessages(rawInputs, variant, sourceContext) {
    var inputs = normalizeInputs(rawInputs);
    var tone = TONES[inputs.tone] || TONES.friendly;
    var disc = DISCLOSURES[inputs.disclosure] || DISCLOSURES.sponsor;
    var kwList = inputs.keywords.length ? inputs.keywords.join(', ') : '(없음 — 업체/상품명에서 자연스럽게 도출)';
    var discInstruction;
    if (inputs.disclosure === 'sponsor') {
      discInstruction = '협찬 — 본문 앞부분에 "' + DISCLOSURES.sponsor.long + '" 같은 협찬/제공 문구를 반드시 포함. "체험단", "체험 후기", "~에서 보내주셨어요"처럼 불명확한 표현 대신 "○○에서 제품·서비스를 제공받아 작성한 후기입니다"처럼 명확하게 쓸 것';
    } else if (inputs.disclosure === 'self') {
      discInstruction = '내돈내산 — 본문 앞부분에 "직접 결제해 이용한 내돈내산 후기"라는 취지의 문구를 반드시 포함';
    } else {
      discInstruction = '표기 없음 — 별도의 협찬/내돈내산 문구를 넣지 말 것';
    }
    var category = CATEGORIES[inputs.category] || CATEGORIES.general;

    var system = [
      '당신은 한국어 네이버 블로그 체험단 후기, 인스타그램 캡션, 유튜브 쇼츠 대본을 10년 넘게 써 온 전문 카피라이터입니다.',
      '과장된 광고 문구나 허위 사실을 지어내지 말고, 제공된 입력과 메모에 근거해서만 자연스럽고 읽기 쉬운 한국어 원고를 쓰세요.',
      '출력은 반드시 요청한 JSON 객체 하나만 반환하세요. 마크다운 코드블록이나 설명 문장을 덧붙이지 마세요.'
    ].join('\n');

    var lines = [
      '아래 조건으로 ReviewPilot 원고를 작성해 주세요.',
      '',
      '[입력 정보]',
      '- 업체/상품명: ' + (inputs.product || '(미입력)'),
      '- 방문/사용 포인트 메모: ' + (inputs.notes || '(메모 없음 — 일반적인 방문 후기 흐름으로 작성)'),
      '- 필수 키워드(모두 본문에 자연스럽게 각 2회 이상 포함): ' + kwList,
      '- 목표 글자수: 공백 제외 ' + inputs.targetLength + '자 이상 (최대 ' + (inputs.targetLength + 80) + '자)',
      '- 협찬/표기: ' + discInstruction,
      '- 말투: ' + tone.label + ' (' + tone.hint + ')',
      '- 업종 프리셋: ' + category.label + ' — ' + category.guide,
      '- 버전: ' + (variant ? '이전 버전과 다른 제목·문장 구성으로 새롭게 작성' : '첫 번째 버전')
    ];

    if (inputs.styleSample) {
      lines.push('');
      lines.push('[사용자의 기존 글 말투 샘플 — 내용은 베끼지 말고 문체(종결어미·문장 길이·이모지 빈도·문단 호흡)만 참고]');
      lines.push(inputs.styleSample);
    }

    if (sourceContext && sourceContext.text) {
      lines.push('');
      lines.push('[참고 — 현재 페이지에서 가져온 캠페인 가이드]');
      lines.push(String(sourceContext.site ? '사이트: ' + sourceContext.site + '\n' : '') + String(sourceContext.text).slice(0, 3000));
    }

    lines = lines.concat([
      '',
      '[작성 규칙]',
      '1. blogBody: 네이버 블로그 스마트에디터에 그대로 붙여넣을 수 있는 일반 텍스트. 마크다운 문법(#, **, -) 금지, 이모지 소제목 정도만 허용. 공백 제외 ' + inputs.targetLength + '자 이상. 필수 키워드를 본문 전체에 자연스럽게 각 2~4회 포함하되 과도한 반복(키워드 스터핑) 금지. 도입-포인트-키워드-마무리 구조. 협찬/내돈내산 문구는 제목 또는 본문 첫 부분에 명확히. 사진 슬롯([사진 N: ...])은 쓰지 말 것(앱이 자동 삽입).',
      '2. titles: 클릭을 부르는 제목 후보 정확히 5개. 각각 다른 앵글, 20~45자, 필수 키워드 최소 1개 포함, 최소 1개에는 표기 배지([' + (disc.badge || '솔직후기') + ']) 포함. 번호나 따옴표 없이 제목만.',
      '3. hashtags: #으로 시작하는 해시태그 정확히 10개 (공백 없는 한 토큰, 중복 금지).',
      '4. instagram: 인스타그램/스레드 캡션. 첫 줄 훅 + 짧은 본문 + 표기 문구 + 해시태그 5~8개 포함, 450자 이내.',
      '5. shortsHook: 유튜브 쇼츠/릴스 20초 영상의 첫 3초 훅 대사 한 문장.',
      '6. shortsScript: 총 20초 분량의 컷별 대본 배열 5~6개. 각 항목은 {"time":"0~3초","visual":"화면 설명","line":"대사"}. 시간의 합이 20초가 되도록.',
      '7. 입력에 없는 사실(정확한 가격, 주소, 영업시간, 수상 이력 등)을 지어내지 마세요. 필요한 정보는 "확인해 보세요" 같은 안내로 처리하세요.',
      '',
      '[출력 JSON 스키마]',
      '{"titles":["...","...","...","...","..."],"blogBody":"...","hashtags":["#...","#...","#...","#...","#...","#...","#...","#...","#...","#..."],"instagram":"...","shortsHook":"...","shortsScript":[{"time":"0~3초","visual":"...","line":"..."}]}'
    ]);

    return { system: system, user: lines.join('\n') };
  }

  function parseAiJson(text) {
    if (!text || !String(text).trim()) throw new Error('AI가 빈 응답을 반환했어요.');
    var s = String(text).trim();
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    var start = s.indexOf('{');
    var end = s.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) {
      throw new Error('AI 응답에서 JSON 형식을 찾지 못했어요.');
    }
    try {
      return JSON.parse(s.slice(start, end + 1));
    } catch (e) {
      throw new Error('AI 응답 JSON을 해석하지 못했어요. 다시 생성해 주세요.');
    }
  }

  function normalizeHashtags(raw, fallback) {
    var tags = [];
    function pushTag(item) {
      var t = String(item == null ? '' : item).replace(/^#+/, '').replace(/[^0-9A-Za-z가-힣_]/g, '');
      if (t.length < 2) return;
      if (t.length > 20) t = t.slice(0, 20);
      var tag = '#' + t;
      for (var i = 0; i < tags.length; i++) {
        if (tags[i].toLowerCase() === tag.toLowerCase()) return;
      }
      if (tags.length < 10) tags.push(tag);
    }
    if (Array.isArray(raw)) {
      raw.forEach(pushTag);
    } else if (typeof raw === 'string') {
      raw.split(/[\s,]+/).forEach(pushTag);
    }
    if (Array.isArray(fallback)) fallback.forEach(pushTag);
    var n = 1;
    while (tags.length < 10) {
      pushTag('리뷰' + n);
      n++;
      if (n > 40) break;
    }
    return tags.slice(0, 10);
  }

  function normalizeCuts(raw) {
    var arr = [];
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length && arr.length < 8; i++) {
        var item = raw[i];
        if (typeof item === 'string') {
          var s = item.trim();
          if (s) arr.push({ time: '', visual: '', line: s });
        } else if (item && typeof item === 'object') {
          var time = String(item.time || item.range || item.timestamp || '').trim();
          var visual = String(item.visual || item.scene || item.screen || item.caption || '').trim();
          var line = String(item.line || item.script || item.dialog || item.text || item.narration || '').trim();
          if (line || visual) arr.push({ time: time, visual: visual, line: line });
        }
      }
    }
    var defaults = ['0~3초', '3~7초', '7~11초', '11~15초', '15~18초', '18~20초', '20~24초', '24~28초'];
    for (var j = 0; j < arr.length; j++) {
      if (!arr[j].time) arr[j].time = defaults[j] || ((j * 4) + '~' + ((j + 1) * 4) + '초');
    }
    return arr;
  }

  function normalizeAiResult(rawText, rawInputs, meta) {
    var inputs = normalizeInputs(rawInputs);
    var obj = parseAiJson(rawText);
    var localSeed = hashString(inputs.product + '|ai|' + inputs.tone + '|' + Date.now());
    var local = generateLocal(rawInputs, localSeed);

    // titles
    var titles = [];
    if (Array.isArray(obj.titles)) {
      for (var i = 0; i < obj.titles.length && titles.length < 5; i++) {
        var tt = cleanTitle(obj.titles[i]);
        if (tt && titles.indexOf(tt) === -1) titles.push(tt);
      }
    }
    for (var li = 0; li < local.titles.length && titles.length < 5; li++) {
      if (titles.indexOf(local.titles[li]) === -1) titles.push(local.titles[li]);
    }

    // blogBody
    var blogBody = String(obj.blogBody || obj.blog || obj.body || '').trim();
    if (!blogBody) throw new Error('AI 응답에 블로그 본문(blogBody)이 없어요. 다시 생성해 주세요.');

    var hashtags = normalizeHashtags(obj.hashtags, local.hashtags);
    var instagram = String(obj.instagram || obj.instagramCaption || obj.caption || '').trim() || local.instagram;

    var shortsHook = String(obj.shortsHook || obj.hook || '').trim();
    var cuts = normalizeCuts(obj.shortsScript || obj.shorts || obj.cuts);
    var shorts;
    if (cuts.length >= 3) {
      if (/^\s*0\s*[-~–—]\s*3\s*초?/.test(cuts[0].time)) {
        cuts[0].label = '훅';
        if (shortsHook) cuts[0].line = shortsHook;
        else shortsHook = cuts[0].line;
      } else {
        cuts.unshift({
          time: '0~3초',
          label: '훅',
          visual: '대표 장면 클로즈업 + 자막',
          line: shortsHook || cuts[0].line
        });
        shortsHook = cuts[0].line;
      }
      for (var ci = 1; ci < cuts.length; ci++) {
        if (!cuts[ci].label) cuts[ci].label = '컷 ' + ci;
      }
      shorts = { hook: shortsHook || cuts[0].line, cuts: cuts, text: formatShortsText(inputs.product, cuts) };
    } else {
      shorts = local.shorts;
    }

    // 표기 문구 누락 시 자동 보완 (본문 첫 부분에 삽입)
    var disclosureAppended = false;
    var disc = DISCLOSURES[inputs.disclosure];
    if (disc && disc.id !== 'none') {
      var re = new RegExp(disc.regex);
      if (!re.test([blogBody, instagram, shorts.text].join('\n'))) {
        blogBody = '✔ ' + disc.label + ' 안내: ' + disc.long + '\n\n' + blogBody;
        disclosureAppended = true;
      }
      if (!re.test(instagram)) {
        instagram += '\n\n' + disc.short;
      }
    }

    // 사진 배치 가이드 슬롯 자동 삽입 (v0.3.0)
    if (inputs.photoGuide && !/\[사진\s*\d/.test(blogBody)) {
      blogBody = insertPhotoGuides(blogBody, inputs.category);
    }

    return {
      titles: titles,
      blogBody: blogBody,
      hashtags: hashtags,
      instagram: instagram,
      shorts: shorts,
      meta: {
        mode: 'ai',
        provider: meta && meta.provider ? meta.provider : 'openai',
        model: meta && meta.model ? meta.model : '',
        engine: 'AI 고도화',
        disclosureAppended: disclosureAppended
      }
    };
  }

  /* ------------------------------------------------------------------
   * AI API 호출 (OpenAI / Gemini)
   * ------------------------------------------------------------------ */
  function fetchWithTimeout(url, options, timeoutMs) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
    var opts = {};
    for (var k in options) { if (Object.prototype.hasOwnProperty.call(options, k)) opts[k] = options[k]; }
    opts.signal = ctrl.signal;
    return fetch(url, opts).then(
      function (res) { clearTimeout(timer); return res; },
      function (err) { clearTimeout(timer); throw err; }
    );
  }

  function httpError(res, label) {
    var detail = '';
    return res.text().then(function (text) {
      try {
        var data = JSON.parse(text);
        if (data) {
          if (data.error) {
            detail = typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error));
          } else if (data.message) {
            detail = String(data.message);
          }
        }
      } catch (e) {
        detail = String(text || '');
      }
      detail = String(detail || '').replace(/\s+/g, ' ').slice(0, 220);
      var status = res.status;
      if (label === 'OpenAI' && (status === 401 || status === 403)) {
        return 'OpenAI API 키가 올바르지 않거나 권한이 없어요. 설정 탭에서 키를 다시 확인해 주세요.';
      }
      if (label === 'Gemini' && (status === 400 || status === 401 || status === 403)) {
        if (/API key|API_KEY|permission|not valid|invalid/i.test(detail)) {
          return 'Gemini API 키가 올바르지 않거나 권한이 없어요. 설정 탭에서 키를 다시 확인해 주세요.';
        }
      }
      if (status === 429) {
        return label + ' 사용 한도(쿼터)를 초과했어요. 잠시 후 다시 시도하거나 설정에서 다른 모델을 선택해 주세요.';
      }
      if (status === 404) {
        return '선택한 모델을 찾을 수 없어요' + (detail ? ' (' + detail + ')' : '') + '. 설정 탭에서 다른 모델을 선택해 주세요.';
      }
      if (status >= 500) {
        return label + ' 서버가 잠시 불안정해요. 잠시 후 다시 시도해 주세요.';
      }
      return label + ' 요청에 실패했어요 (HTTP ' + status + ')' + (detail ? ': ' + detail : '');
    });
  }

  function callOpenAi(opts) {
    var url = 'https://api.openai.com/v1/chat/completions';
    var body = {
      model: opts.model || 'gpt-4o-mini',
      temperature: 0.85,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: opts.system },
        { role: 'user', content: opts.user }
      ]
    };
    return fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + opts.apiKey
      },
      body: JSON.stringify(body)
    }, 60000).then(function (res) {
      if (!res.ok) return httpError(res, 'OpenAI').then(function (msg) { throw new Error(msg); });
      return res.json().catch(function () { throw new Error('OpenAI 응답을 읽지 못했어요. 다시 시도해 주세요.'); });
    }, function (err) {
      if (err && err.name === 'AbortError') throw new Error('AI 응답이 너무 오래 걸려요. 잠시 후 다시 시도해 주세요.');
      throw new Error('OpenAI에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
    }).then(function (data) {
      var content = '';
      if (data && data.choices && data.choices[0] && data.choices[0].message) {
        content = data.choices[0].message.content || '';
      }
      if (!content) throw new Error('OpenAI가 빈 응답을 반환했어요. 다시 시도해 주세요.');
      return content;
    });
  }

  function callGemini(opts) {
    var model = opts.model || 'gemini-2.0-flash';
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    var body = {
      system_instruction: { parts: [{ text: opts.system }] },
      contents: [{ role: 'user', parts: [{ text: opts.user }] }],
      generationConfig: {
        temperature: 0.85,
        responseMimeType: 'application/json',
        maxOutputTokens: 8192
      }
    };
    return fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': opts.apiKey
      },
      body: JSON.stringify(body)
    }, 60000).then(function (res) {
      if (!res.ok) return httpError(res, 'Gemini').then(function (msg) { throw new Error(msg); });
      return res.json().catch(function () { throw new Error('Gemini 응답을 읽지 못했어요. 다시 시도해 주세요.'); });
    }, function (err) {
      if (err && err.name === 'AbortError') throw new Error('AI 응답이 너무 오래 걸려요. 잠시 후 다시 시도해 주세요.');
      throw new Error('Gemini(Google)에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
    }).then(function (data) {
      if (data && data.promptFeedback && data.promptFeedback.blockReason) {
        throw new Error('Gemini가 요청을 차단했어요 (' + data.promptFeedback.blockReason + '). 입력 내용을 조금 바꿔 다시 시도해 주세요.');
      }
      var parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      var textOut = '';
      if (Array.isArray(parts)) {
        for (var i = 0; i < parts.length; i++) {
          if (parts[i] && typeof parts[i].text === 'string') textOut += parts[i].text;
        }
      }
      if (!textOut) {
        var fr = data && data.candidates && data.candidates[0] && data.candidates[0].finishReason;
        throw new Error('Gemini가 빈 응답을 반환했어요' + (fr ? ' (' + fr + ')' : '') + '. 다시 시도해 주세요.');
      }
      return textOut;
    });
  }

  function callAi(opts) {
    if (!opts || !opts.apiKey) return Promise.reject(new Error('API 키가 입력되지 않았어요. 설정 탭에서 키를 입력해 주세요.'));
    if (opts.provider === 'gemini') return callGemini(opts);
    return callOpenAi(opts);
  }

  /* ------------------------------------------------------------------
   * 스마트에디터 ONE 서식 보존 HTML 변환 (v0.3.0)
   * ------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isRichHeadingLine(line) {
    if (!line || line.length > 46) return false;
    if (/^(✔|📢|👉|\[사진|·|•|-)/.test(line)) return false;
    var c0 = line.charCodeAt(0);
    var emoji = (c0 >= 0xD800 && c0 <= 0xDBFF) || (c0 >= 0x2600 && c0 <= 0x27BF) || (c0 >= 0x2B00 && c0 <= 0x2BFF);
    if (emoji) return true;
    return line.length <= 32 && /[:：]$/.test(line);
  }

  function blogBodyToRichHtml(body) {
    var text = String(body == null ? '' : body).replace(/\r/g, '');
    var blocks = text.split(/\n\s*\n/);
    var out = [];
    for (var b = 0; b < blocks.length; b++) {
      var block = String(blocks[b] || '').trim();
      if (!block) continue;
      if (/^(\s*#[^\s#]+\s*)+$/.test(block)) {
        out.push('<p style="margin:18px 0 0;font-size:15px;line-height:1.7;color:#2563eb;word-break:break-all;">' + escapeHtml(block) + '</p>');
        continue;
      }
      var lines = block.split('\n');
      var paraBuf = [];
      var flushPara = function () {
        if (!paraBuf.length) return;
        out.push('<p style="margin:0 0 14px;font-size:16px;line-height:1.85;letter-spacing:-0.2px;color:#333d4b;">' + paraBuf.map(escapeHtml).join('<br>') + '</p>');
        paraBuf = [];
      };
      for (var i = 0; i < lines.length; i++) {
        var line = String(lines[i] || '').trim();
        if (!line) continue;
        if (/^✔/.test(line) || /^📢/.test(line)) {
          flushPara();
          out.push('<blockquote style="margin:12px 0 16px;padding:12px 14px;background:#f1f8f4;border-left:4px solid #03c75a;border-radius:6px;font-size:15px;line-height:1.7;color:#1f3d2b;">' + escapeHtml(line) + '</blockquote>');
        } else if (/^\[사진\s*\d+/.test(line)) {
          flushPara();
          out.push('<div style="margin:16px 0;padding:20px 12px;border:1.5px dashed #b6c2cf;border-radius:10px;text-align:center;color:#64748b;background:#f8fafc;font-size:14px;">📷 ' + escapeHtml(line) + '</div>');
        } else if (/^👉/.test(line)) {
          flushPara();
          out.push('<p style="margin:12px 0;font-size:16px;line-height:1.8;"><strong>' + escapeHtml(line) + '</strong></p>');
        } else if (/^[·•]\s*/.test(line)) {
          flushPara();
          out.push('<p style="margin:4px 0;font-size:15.5px;line-height:1.75;color:#333d4b;">• ' + escapeHtml(line.replace(/^[·•]\s*/, '')) + '</p>');
        } else if (isRichHeadingLine(line)) {
          flushPara();
          out.push('<h3 style="margin:24px 0 10px;font-size:19px;font-weight:700;line-height:1.4;color:#111827;">' + escapeHtml(line) + '</h3>');
        } else {
          paraBuf.push(line);
        }
      }
      flushPara();
    }
    return out.join('\n');
  }

  /* ------------------------------------------------------------------
   * 공정위 심사지침 스마트 검수 보조 (v0.3.0)
   * ------------------------------------------------------------------ */
  function standardDisclosureText(rawInputs) {
    var inputs = normalizeInputs(rawInputs);
    if (inputs.disclosure === 'sponsor') {
      var p = inputs.product || '업체';
      return '✔ 협찬 안내: ' + p + '에서 제품·서비스를 무료로 제공받아 작성한 솔직한 후기입니다.';
    }
    if (inputs.disclosure === 'self') {
      return '✔ 내돈내산 안내: 이 포스팅은 직접 결제해 이용한 내돈내산 솔직 후기입니다.';
    }
    return '';
  }

  function replaceAmbiguousWording(text) {
    var s = String(text == null ? '' : text);
    s = s.replace(/체험단\s*후기/g, '협찬 후기');
    s = s.replace(/체험\s*후기/g, '협찬 후기');
    s = s.replace(/체험단/g, '협찬');
    s = s.replace(/에서\s*보내\s*주셨어요/g, '에서 제품·서비스를 제공받았어요');
    s = s.replace(/에서\s*보내\s*주셨[^\n.!?]*/g, '에서 제품·서비스를 제공받았어요');
    s = s.replace(/소정의\s*(?:수수료|대가)[^\n]{0,20}(?:지급|받을\s*수)[^\n.!?]*/g, '소정의 원고료를 제공받아 작성했습니다');
    return s;
  }

  /* ------------------------------------------------------------------
   * 마감 보드 CSV · JSON 백업 유틸 (v0.3.0)
   * ------------------------------------------------------------------ */
  var CAMPAIGN_CSV_COLUMNS = ['id', 'title', 'due', 'channel', 'platform', 'value', 'keywords', 'note', 'done', 'createdAt', 'updatedAt', 'completedAt'];

  function csvEscape(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function campaignsToCsv(campaigns) {
    var rows = [CAMPAIGN_CSV_COLUMNS.join(',')];
    (campaigns || []).forEach(function (c) {
      if (!c) return;
      rows.push(CAMPAIGN_CSV_COLUMNS.map(function (k) {
        var v = k === 'done' ? (c.done ? 'true' : 'false') : c[k];
        return csvEscape(v == null ? '' : v);
      }).join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function parseCsv(text) {
    var s = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    var rows = [];
    var row = [];
    var cur = '';
    var inQ = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (inQ) {
        if (ch === '"') {
          if (s.charAt(i + 1) === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ',') {
        row.push(cur); cur = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && s.charAt(i + 1) === '\n') i++;
        row.push(cur); cur = ''; rows.push(row); row = [];
      } else {
        cur += ch;
      }
    }
    if (cur.length || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) {
      return r.some(function (v) { return String(v).trim() !== ''; });
    });
  }

  function csvToCampaigns(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return [];
    var header = rows[0].map(function (h) { return String(h).trim(); });
    var out = [];
    for (var r = 1; r < rows.length; r++) {
      var obj = {};
      for (var c = 0; c < header.length; c++) obj[header[c]] = rows[r][c] != null ? rows[r][c] : '';
      if (obj.done != null) obj.done = /^(true|1|y|yes|완료)$/i.test(String(obj.done).trim());
      if (obj.value != null) obj.value = Number(String(obj.value).replace(/[^0-9.-]/g, '')) || 0;
      ['createdAt', 'updatedAt', 'completedAt'].forEach(function (k) {
        if (obj[k] != null) obj[k] = Number(obj[k]) || 0;
      });
      out.push(obj);
    }
    return out;
  }

  function parseCampaignBackup(text) {
    var s = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    if (!s) return [];
    if (s.charAt(0) === '{' || s.charAt(0) === '[') {
      var data = JSON.parse(s);
      var arr = Array.isArray(data) ? data : (data && Array.isArray(data.campaigns) ? data.campaigns : null);
      if (!arr) throw new Error('백업 파일에서 캠페인 목록을 찾지 못했어요.');
      return arr;
    }
    return csvToCampaigns(s);
  }

  /* ------------------------------------------------------------------
   * 체험단 가이드 스마트 파싱 · 서브 키워드 추천 (v0.4.0)
   *   레뷰 · 강남맛집 · 디너의여왕 · 서울오빠 · 미블 캠페인 상세 페이지에서
   *   마감일(리뷰/콘텐츠 등록 기간 끝)과 제공 가치(원)를 찾아내고,
   *   검색 유입용 롱테일 서브 키워드 5개를 제안합니다.
   * ------------------------------------------------------------------ */
  var PLATFORMS = {
    revu: { key: 'revu', label: '레뷰', hosts: ['revu.net'], dueHints: ['콘텐츠 등록 기간', '콘텐츠 등록일', '리뷰 기간'] },
    gangnam: { key: 'gangnam', label: '강남맛집', hosts: ['gangnamfood.kr', 'gangnammatzip.net', 'gangnam-review.net'], dueHints: ['리뷰 기간', '리뷰 등록 기간', '콘텐츠 등록 기간'] },
    dinnerqueen: { key: 'dinnerqueen', label: '디너의여왕', hosts: ['dinnerqueen.net'], dueHints: ['리뷰 기간'] },
    seoulouba: { key: 'seoulouba', label: '서울오빠', hosts: ['seoulouba.co.kr', 'seouloppa.co.kr'], dueHints: ['리뷰등록 기간'] },
    mrblog: { key: 'mrblog', label: '미블', hosts: ['mrblog.net'], dueHints: ['리뷰기간', '콘텐츠 등록기간'] },
    naverblog: { key: 'naverblog', label: '네이버 블로그', hosts: ['blog.naver.com', 'm.blog.naver.com'], dueHints: [] },
    generic: { key: 'generic', label: '', hosts: [], dueHints: [] }
  };

  function hostFromUrl(url) {
    var s = String(url == null ? '' : url).trim().toLowerCase();
    if (!s) return '';
    s = s.replace(/^[a-z]+:\/\//, '');
    var cut = s.search(/[\/?#]/);
    if (cut !== -1) s = s.slice(0, cut);
    s = s.split(':')[0].replace(/^www\./, '');
    return s;
  }

  function detectPlatform(url, host) {
    var h = String(host || hostFromUrl(url) || '').toLowerCase().replace(/^www\./, '');
    if (!h) return 'generic';
    var keys = Object.keys(PLATFORMS);
    for (var i = 0; i < keys.length; i++) {
      var p = PLATFORMS[keys[i]];
      for (var j = 0; j < p.hosts.length; j++) {
        var ph = p.hosts[j];
        if (h === ph || h.slice(-(ph.length + 1)) === '.' + ph) return p.key;
      }
    }
    return 'generic';
  }

  function platformLabel(key) {
    return (PLATFORMS[key] && PLATFORMS[key].label) || '';
  }

  var DATE_TOKEN_SRC = '(20\\d{2})\\s*[.\\-\\/]\\s*(\\d{1,2})\\s*[.\\-\\/]\\s*(\\d{1,2})|(\\d{2})\\s*[.\\-\\/]\\s*(\\d{1,2})\\s*[.\\-\\/]\\s*(\\d{1,2})|(\\d{1,2})\\s*월\\s*(\\d{1,2})\\s*일|(\\d{1,2})\\s*[.\\-\\/]\\s*(\\d{1,2})';

  function pad2n(n) { return n < 10 ? '0' + n : String(n); }

  function isoFromYMD(y, mo, da) {
    if (!y || mo < 1 || mo > 12 || da < 1 || da > 31) return '';
    var d = new Date(y, mo - 1, da);
    if (isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return '';
    return y + '-' + pad2n(mo) + '-' + pad2n(da);
  }

  function todayDate(todayStr) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(todayStr || ''));
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function dateTokens(text) {
    var out = [];
    var re = new RegExp(DATE_TOKEN_SRC, 'g');
    var m;
    var guard = 0;
    while ((m = re.exec(text)) !== null && guard < 400) {
      guard++;
      var y = null;
      var mo = 0;
      var da = 0;
      if (m[1]) { y = parseInt(m[1], 10); mo = parseInt(m[2], 10); da = parseInt(m[3], 10); }
      else if (m[4]) { y = 2000 + parseInt(m[4], 10); mo = parseInt(m[5], 10); da = parseInt(m[6], 10); }
      else if (m[7]) { mo = parseInt(m[7], 10); da = parseInt(m[8], 10); }
      else if (m[9]) { mo = parseInt(m[9], 10); da = parseInt(m[10], 10); }
      else continue;
      if (mo < 1 || mo > 12 || da < 1 || da > 31) continue;
      out.push({ index: m.index, end: m.index + m[0].length, year: y, month: mo, day: da });
    }
    return out;
  }

  function resolveTokenDate(tok, today, minDate) {
    var baseYear = today.getFullYear();
    if (tok.year != null) return isoFromYMD(tok.year, tok.month, tok.day);
    var y = baseYear;
    var cand = new Date(y, tok.month - 1, tok.day);
    var minD = minDate || new Date(today.getTime() - 120 * 86400000);
    if (cand.getTime() < minD.getTime()) y = baseYear + 1;
    return isoFromYMD(y, tok.month, tok.day);
  }

  function isRangeGap(gap) {
    var g = String(gap || '').replace(/\s+/g, '');
    return /^(?:~|∼|〜|-|–|—|부터|to)$/i.test(g);
  }

  function pickDueFromWindow(win, today) {
    var toks = dateTokens(win);
    if (!toks.length) return '';
    // 1) 날짜 범위(시작 ~ 끝)가 있으면 마지막 범위의 '끝'을 마감일로
    var lastRangeStart = null;
    var lastRangeEnd = null;
    for (var i = 0; i < toks.length - 1; i++) {
      var gap = win.slice(toks[i].end, toks[i + 1].index);
      if (gap.length <= 8 && isRangeGap(gap)) {
        lastRangeStart = toks[i];
        lastRangeEnd = toks[i + 1];
      }
    }
    if (lastRangeEnd) {
      var sISO = resolveTokenDate(lastRangeStart, today, null);
      var minD = null;
      if (sISO) minD = new Date(Number(sISO.slice(0, 4)), Number(sISO.slice(5, 7)) - 1, Number(sISO.slice(8, 10)));
      return resolveTokenDate(lastRangeEnd, today, minD);
    }
    // 2) 단일 날짜면 창의 마지막 날짜
    return resolveTokenDate(toks[toks.length - 1], today, null);
  }

  function extractDueDate(rawText, todayStr) {
    var text = String(rawText == null ? '' : rawText).replace(/\u00a0/g, ' ').replace(/\r/g, '');
    if (!text) return '';
    var today = todayDate(todayStr);
    var m;
    // 1순위: 리뷰/후기/콘텐츠 등록(작성·제출) 기간 · 마감일 · 기한
    var labelSrc = '(?:리뷰|후기|콘텐츠|게시물|포스팅)\\s*(?:등록|작성|제출|업로드|게시)?\\s*(?:기간|마감일?|마감|기한|데드라인|등록일|제출일|일정)|(?:등록|제출|업로드)\\s*(?:기간|마감일?|마감|기한|데드라인|등록일|제출일)';
    var labelRe = new RegExp(labelSrc, 'g');
    var guard = 0;
    while ((m = labelRe.exec(text)) !== null && guard < 60) {
      guard++;
      var start = m.index + m[0].length;
      var win = text.slice(start, start + 260);
      // 창 안에 다음 '신청/모집/접수 기간'이 시작되면 그 앞까지만 본다
      var cut = win.search(/(?:신청|모집|접수)\s*(?:기간|마감)/);
      if (cut > 0) win = win.slice(0, cut);
      var res = pickDueFromWindow(win, today);
      if (res) return res;
    }
    // 2순위: 명시적 마감 라벨 (마감일 · 제출 마감 · 등록 마감 …)
    var labelRe2 = /(?:최종\s*)?(?:제출|등록|작성|리뷰|후기|콘텐츠|게시물)\s*마감(?:일|일자)?|마감일(?:자)?|데드라인/g;
    guard = 0;
    while ((m = labelRe2.exec(text)) !== null && guard < 60) {
      guard++;
      var start2 = m.index + m[0].length;
      var win2 = text.slice(start2, start2 + 160);
      var res2 = pickDueFromWindow(win2, today);
      if (res2) return res2;
    }
    // 3순위: "12월 22일까지 제출", "26.12.22 마감" 같은 문장 (신청/모집 마감은 제외)
    var toks = dateTokens(text);
    for (var i = 0; i < toks.length; i++) {
      var after = text.slice(toks[i].end, toks[i].end + 24);
      var before = text.slice(Math.max(0, toks[i].index - 16), toks[i].index);
      if (/(?:신청|모집|접수)\s*$/.test(before)) continue;
      if (/(?:까지\s*(?:리뷰|후기|콘텐츠|제출|등록|작성|게시)|(?:리뷰|후기|콘텐츠|제출|등록|작성)\s*마감)/.test(after)) {
        return resolveTokenDate(toks[i], today, null);
      }
      if (/^\s*마감/.test(after)) return resolveTokenDate(toks[i], today, null);
    }
    return '';
  }

  function extractOfferValue(rawText) {
    var s = String(rawText == null ? '' : rawText).replace(/\u00a0/g, ' ');
    if (!s) return 0;
    var best = 0;
    function consider(v) {
      v = Math.round(Number(v) || 0);
      if (v >= 1000 && v <= 5000000 && v > best) best = v;
    }
    var m;
    var re1 = /(\d+(?:\.\d+)?)\s*만\s*원/g;
    while ((m = re1.exec(s)) !== null) consider(parseFloat(m[1]) * 10000);
    var re2 = /(\d{1,3})\.(\d{3})\s*원/g;
    while ((m = re2.exec(s)) !== null) consider(parseInt(m[1], 10) * 1000 + parseInt(m[2], 10));
    var re3 = /(\d{1,3}(?:,\d{3})+|\d{3,})\s*원/g;
    while ((m = re3.exec(s)) !== null) consider(parseInt(m[1].replace(/,/g, ''), 10));
    return best;
  }

  var SUB_KEYWORD_SUFFIXES = {
    general: ['주차', '후기', '메뉴 추천', '솔직후기', '재방문', '추천', '방문후기', '가격', '영업시간', '예약'],
    food: ['주차', '후기', '메뉴 추천', '솔직후기', '재방문', '웨이팅', '분위기', '가격', '예약', '방문후기'],
    beauty: ['후기', '솔직후기', '가격', '효과', '재방문', '주차', '추천', '사용법', '방문후기', '예약'],
    stay: ['후기', '솔직후기', '조식', '주차', '가격', '재방문', '예약', '추천', '방문후기', '위치'],
    local: ['주차', '후기', '메뉴 추천', '솔직후기', '재방문', '영업시간', '가격', '추천', '예약', '방문후기']
  };

  function deriveSubKeywordBase(product) {
    var s = String(product == null ? '' : product).replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:\[[^\]]{1,14}\]\s*)+/, '');
    s = s.replace(/["'“”‘’]/g, '');
    s = s.replace(/\s*(?:체험단|캠페인|리뷰단|서포터즈)\s*$/i, '');
    s = s.replace(/\s+\d+\s*차\s*$/i, '');
    s = s.trim();
    if (s.length > 16) s = s.slice(0, 16).trim();
    return s;
  }

  function recommendSubKeywords(product, keywordsRaw, category) {
    var kws = parseKeywords(keywordsRaw);
    var base = kws.length ? String(kws[0]) : deriveSubKeywordBase(product);
    base = String(base || '').replace(/\s+/g, ' ').trim();
    if (!base) return [];
    if (base.length > 16) base = base.slice(0, 16).trim();
    var cat = CATEGORIES[category] ? category : 'general';
    var suffixes = SUB_KEYWORD_SUFFIXES[cat] || SUB_KEYWORD_SUFFIXES.general;
    var seen = {};
    var baseKey = stripSpaces(base).toLowerCase();
    seen[baseKey] = 1;
    for (var i = 0; i < kws.length; i++) seen[stripSpaces(kws[i]).toLowerCase()] = 1;
    var out = [];
    for (var j = 0; j < suffixes.length && out.length < 5; j++) {
      var suf = suffixes[j];
      var sufKey = stripSpaces(suf).toLowerCase();
      if (baseKey.slice(-sufKey.length) === sufKey) continue;
      var cand = base + ' ' + suf;
      if (cand.length > 32) continue;
      var key = stripSpaces(cand).toLowerCase();
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(cand);
    }
    return out;
  }

  /* ------------------------------------------------------------------
   * 가이드라인 체크리스트 분석
   * ------------------------------------------------------------------ */
  function analyzeDraft(draft, rawInputs) {
    draft = draft || {};
    var inputs = normalizeInputs(rawInputs);
    var rawBody = String(draft.blogBody == null ? '' : draft.blogBody);
    var body = stripPhotoGuides(rawBody);
    var nonSpaceCount = countNonSpace(body);
    var target = inputs.targetLength;

    // 해시태그 토큰은 키워드 포함 횟수에서 제외
    var bodyNoTags = body.replace(/#[0-9A-Za-z가-힣_]+/g, ' ');
    var bodyNorm = stripSpaces(bodyNoTags).toLowerCase();
    var keywords = inputs.keywords.map(function (k) {
      var needle = stripSpaces(k).toLowerCase();
      var count = countOccurrences(bodyNorm, needle);
      var density = (nonSpaceCount > 0 && needle.length) ? Math.round(((count * needle.length) / nonSpaceCount) * 1000) / 10 : 0;
      return { keyword: k, count: count, density: density, ok: count >= 1 };
    });

    var existingTitles = [];
    if (Array.isArray(draft.titles)) {
      for (var t = 0; t < draft.titles.length; t++) {
        if (String(draft.titles[t] || '').trim().length > 0) existingTitles.push(draft.titles[t]);
      }
    }
    var existingTags = [];
    if (Array.isArray(draft.hashtags)) {
      for (var h = 0; h < draft.hashtags.length; h++) {
        if (String(draft.hashtags[h] || '').trim().length > 0) existingTags.push(draft.hashtags[h]);
      }
    }

    var shortsText = draft.shorts && draft.shorts.text ? draft.shorts.text : '';
    var combined = [body, String(draft.instagram || ''), String(shortsText), existingTitles.join(' ')].join('\n');
    var disc = DISCLOSURES[inputs.disclosure] || DISCLOSURES.sponsor;
    var disclosure = {
      mode: inputs.disclosure,
      label: disc.label,
      applicable: inputs.disclosure !== 'none',
      ok: true,
      found: false,
      positionOk: true,
      position: 'none'
    };
    if (disclosure.applicable) {
      var dRe = new RegExp(disc.regex);
      disclosure.found = dRe.test(combined);
      if (disclosure.found) {
        var titleHas = false;
        for (var ti = 0; ti < existingTitles.length; ti++) {
          if (new RegExp(disc.regex).test(String(existingTitles[ti] || ''))) { titleHas = true; break; }
        }
        var bodyMatch = new RegExp(disc.regex).exec(body);
        var frontHas = false;
        if (bodyMatch) {
          frontHas = countNonSpace(body.slice(0, bodyMatch.index)) <= 220;
        }
        disclosure.position = titleHas ? 'title' : (frontHas ? 'front' : 'late');
        disclosure.positionOk = titleHas || frontHas;
        disclosure.ok = disclosure.found;
      } else {
        disclosure.positionOk = false;
        disclosure.ok = false;
      }
    }

    // 불명확한 표기 표현 검사 (공정위 심사지침 관점)
    var ambiguity = { applicable: inputs.disclosure !== 'none', ok: true, phrases: [] };
    if (ambiguity.applicable) {
      var scan = combined.replace(/#[0-9A-Za-z가-힣_]+/g, ' ');
      if (inputs.product) scan = scan.split(inputs.product).join(' ');
      if (inputs.product) scan = scan.split(stripSpaces(inputs.product)).join(' ');
      var seenLabels = {};
      for (var ai = 0; ai < AMBIGUOUS_DISCLOSURE.length; ai++) {
        var item = AMBIGUOUS_DISCLOSURE[ai];
        if (item.re.test(scan) && !seenLabels[item.label]) {
          seenLabels[item.label] = 1;
          ambiguity.phrases.push(item.label);
        }
      }
      ambiguity.ok = ambiguity.phrases.length === 0;
    }

    // 키워드 밀도 (키워드 스터핑 경고)
    var worst = null;
    keywords.forEach(function (k) {
      if (!worst || k.density > worst.density || (k.density === worst.density && k.count > worst.count)) worst = k;
    });
    var stuffing = {
      applicable: keywords.length > 0,
      ok: true,
      maxCount: worst ? worst.count : 0,
      maxDensity: worst ? worst.density : 0,
      worst: worst ? worst.keyword : '',
      warnings: []
    };
    if (stuffing.applicable) {
      keywords.forEach(function (k) {
        if (k.count >= 15 || k.density >= 12) {
          stuffing.warnings.push({ keyword: k.keyword, count: k.count, density: k.density });
        }
      });
      stuffing.ok = stuffing.warnings.length === 0;
    }

    var lengthOk = nonSpaceCount >= target;
    var titlesOk = existingTitles.length >= 5;
    var hashtagsOk = existingTags.length >= 10;

    var checks = [lengthOk, titlesOk, hashtagsOk];
    keywords.forEach(function (k) { checks.push(k.ok); });
    if (disclosure.applicable) {
      checks.push(disclosure.found);
      if (disclosure.found) checks.push(disclosure.positionOk);
      checks.push(ambiguity.ok);
    }
    if (stuffing.applicable) checks.push(stuffing.ok);
    var passedCount = 0;
    for (var c = 0; c < checks.length; c++) { if (checks[c]) passedCount++; }

    return {
      nonSpaceCount: nonSpaceCount,
      rawNonSpaceCount: countNonSpace(rawBody),
      target: target,
      lengthOk: lengthOk,
      lengthDiff: nonSpaceCount - target,
      progressPct: target > 0 ? Math.min(100, Math.round((nonSpaceCount / target) * 100)) : 100,
      keywords: keywords,
      allKeywordsOk: keywords.every(function (k) { return k.ok; }),
      missingKeywords: keywords.filter(function (k) { return !k.ok; }).map(function (k) { return k.keyword; }),
      disclosure: disclosure,
      ambiguity: ambiguity,
      stuffing: stuffing,
      titleCount: existingTitles.length,
      titlesOk: titlesOk,
      hashtagCount: existingTags.length,
      hashtagsOk: hashtagsOk,
      passedCount: passedCount,
      totalCount: checks.length,
      allOk: passedCount === checks.length
    };
  }

  /* ------------------------------------------------------------------
   * Export
   * ------------------------------------------------------------------ */
  var api = {
    VERSION: VERSION,
    FREE_AI_DAILY_LIMIT: FREE_AI_DAILY_LIMIT,
    TONES: TONES,
    DISCLOSURES: DISCLOSURES,
    MODELS: MODELS,
    PROVIDER_LABELS: PROVIDER_LABELS,
    // helpers
    stripSpaces: stripSpaces,
    countNonSpace: countNonSpace,
    countOccurrences: countOccurrences,
    josa: josa,
    parseKeywords: parseKeywords,
    splitNotes: splitNotes,
    normalizeInputs: normalizeInputs,
    stripPhotoGuides: stripPhotoGuides,
    insertPhotoGuides: insertPhotoGuides,
    blogBodyToRichHtml: blogBodyToRichHtml,
    standardDisclosureText: standardDisclosureText,
    replaceAmbiguousWording: replaceAmbiguousWording,
    campaignsToCsv: campaignsToCsv,
    parseCsv: parseCsv,
    csvToCampaigns: csvToCampaigns,
    parseCampaignBackup: parseCampaignBackup,
    // v0.4.0 — 스마트 가이드 파싱 · 서브 키워드 추천
    hostFromUrl: hostFromUrl,
    detectPlatform: detectPlatform,
    platformLabel: platformLabel,
    extractDueDate: extractDueDate,
    extractOfferValue: extractOfferValue,
    recommendSubKeywords: recommendSubKeywords,
    // constants
    CATEGORIES: CATEGORIES,
    PHOTO_SLOTS: PHOTO_SLOTS,
    AMBIGUOUS_DISCLOSURE: AMBIGUOUS_DISCLOSURE,
    PLATFORMS: PLATFORMS,
    SUB_KEYWORD_SUFFIXES: SUB_KEYWORD_SUFFIXES,
    // engine
    generateLocal: generateLocal,
    buildAiMessages: buildAiMessages,
    normalizeAiResult: normalizeAiResult,
    parseAiJson: parseAiJson,
    callAi: callAi,
    analyzeDraft: analyzeDraft,
    formatShortsText: formatShortsText,
    buildTitles: buildTitles,
    buildHashtags: buildHashtags
  };

  root.RPGen = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
