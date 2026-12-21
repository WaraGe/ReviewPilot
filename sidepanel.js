/*!
 * ReviewPilot (리뷰파일럿) — sidepanel.js  v0.4.0
 * 사이드 패널 UI: 마감 보드 ↔ 작성 → 생성 → 실시간 체크리스트 → 복사 → 히스토리/사용법/설정
 */
(function () {
  'use strict';

  var Gen = window.RPGen;
  var APP_VERSION = (Gen && Gen.VERSION) || '0.1.0';

  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function clone(obj) {
    if (obj == null) return obj;
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function formatNum(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function makeObj(key, value) {
    var o = {};
    o[key] = value;
    return o;
  }
  function shortText(s, max) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    return s.slice(0, Math.max(1, max - 1)).trim() + '…';
  }
  function formatDateTime(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    return (d.getMonth() + 1) + '. ' + d.getDate() + '. (' + days[d.getDay()] + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function todayISO(offsetDays) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (offsetDays || 0));
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function formatWon(n) {
    return formatNum(n) + '원';
  }
  function isValidISODate(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  }
  function diffDays(dueStr) {
    if (!isValidISODate(dueStr)) return null;
    var parts = String(dueStr).split('-').map(Number);
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var due = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(due.getTime())) return null;
    return Math.round((due.getTime() - now.getTime()) / 86400000);
  }
  function ddayBadge(c) {
    if (c && c.done) return { text: '완료', cls: 'b-green' };
    var d = diffDays(c && c.due);
    if (d === null) return { text: '일정 미정', cls: 'b-muted' };
    if (d < 0) return { text: 'D+' + Math.abs(d) + ' 지남', cls: 'b-red' };
    if (d === 0) return { text: '오늘 마감', cls: 'b-red' };
    if (d === 1) return { text: 'D-1', cls: 'b-red' };
    if (d <= 3) return { text: 'D-' + d, cls: 'b-amber' };
    return { text: 'D-' + d, cls: 'b-muted' };
  }

  /* ------------------------------------------------------------------
   * 마감 보드 캠페인 모델 (chrome.storage.local — rp.campaigns)
   * ------------------------------------------------------------------ */
  function newCampaignId(now) {
    return 'c_' + (now || Date.now()).toString(36) + '_' + Math.floor(Math.random() * 46656).toString(36);
  }
  function findCampaign(id) {
    if (!id) return null;
    for (var i = 0; i < state.campaigns.length; i++) {
      if (state.campaigns[i] && state.campaigns[i].id === id) return state.campaigns[i];
    }
    return null;
  }
  function sanitizeCampaigns(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < raw.length; i++) {
      var c = raw[i];
      if (!c || typeof c !== 'object') continue;
      var title = String(c.title || '').trim().slice(0, 80);
      if (!title) continue;
      var id = String(c.id || '').trim() || newCampaignId(Date.now() + i);
      if (seen[id]) id = newCampaignId(Date.now() + i) + '_' + out.length;
      seen[id] = 1;
      out.push({
        id: id,
        title: title,
        due: isValidISODate(c.due) ? String(c.due) : '',
        channel: CHANNELS.indexOf(c.channel) !== -1 ? c.channel : CHANNELS[0],
        platform: String(c.platform || '').trim().slice(0, 40),
        value: Math.max(0, Math.round(Number(c.value) || 0)),
        keywords: String(c.keywords || '').trim().slice(0, 200),
        note: String(c.note || '').trim().slice(0, 1200),
        done: !!c.done,
        completedAt: Number(c.completedAt) || 0,
        createdAt: Number(c.createdAt) || Date.now(),
        updatedAt: Number(c.updatedAt) || 0
      });
    }
    return out;
  }
  function sortedCampaigns() {
    return state.campaigns.slice().sort(function (a, b) {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      var da = a.due || '9999-12-31';
      var db = b.due || '9999-12-31';
      if (da !== db) return da < db ? -1 : 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  /* ------------------------------------------------------------------
   * 저장소 / 기본값
   * ------------------------------------------------------------------ */
  var STORAGE = {
    settings: 'rp.settings',
    usage: 'rp.usage',
    state: 'rp.state',
    history: 'rp.history',
    campaigns: 'rp.campaigns',
    presets: 'rp.presets'
  };
  var MAX_HISTORY = 30;
  var MAX_PRESETS = 20;
  var CHANNELS = ['네이버 블로그', '인스타 · 스레드', '쇼츠 · 릴스'];
  var BOARD_FILTERS = ['all', 'todo', 'done'];
  var historyQuery = '';
  var historyPinnedOnly = false;
  var subKeywordList = [];
  var guideMeta = { due: '', value: 0 };

  var DEFAULT_SETTINGS = {
    mode: 'local',
    provider: 'openai',
    apiKeys: { openai: '', gemini: '' },
    models: { openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' },
    theme: 'auto'
  };
  var DEFAULT_INPUTS = {
    product: '',
    notes: '',
    keywords: '',
    channel: '네이버 블로그',
    targetLength: 1000,
    disclosure: 'sponsor',
    tone: 'friendly',
    category: 'general',
    photoGuide: true,
    styleSample: ''
  };

  var state = {
    settings: clone(DEFAULT_SETTINGS),
    usage: { date: '', aiCount: 0 },
    inputs: clone(DEFAULT_INPUTS),
    output: null,
    history: [],
    campaigns: [],
    presets: [],
    activeCampaignId: null,
    boardFilter: 'all',
    sourceContext: null,
    activeTab: 'write',
    seed: 1,
    generating: false
  };

  function safeGet(keys) {
    return new Promise(function (resolve) {
      try {
        var p = chrome.storage.local.get(keys, function (items) {
          resolve(items || {});
        });
        // Chrome 114+ 콜백/프로미스 모두 지원 — 콜백이 오지 않는 환경 대비
        if (p && typeof p.then === 'function') {
          p.then(function (items) { resolve(items || {}); }, function () { resolve({}); });
        }
      } catch (err) {
        resolve({});
      }
    });
  }
  function safeSet(obj) {
    try {
      var p = chrome.storage.local.set(obj);
      if (p && typeof p.catch === 'function') {
        p.catch(function (err) { console.warn('[ReviewPilot] 저장 실패:', err); });
      }
    } catch (err) {
      console.warn('[ReviewPilot] 저장 오류:', err);
    }
  }

  function mergeSettings(raw) {
    var d = clone(DEFAULT_SETTINGS);
    if (!raw || typeof raw !== 'object') return d;
    if (raw.mode === 'local' || raw.mode === 'ai') d.mode = raw.mode;
    if (raw.provider === 'openai' || raw.provider === 'gemini') d.provider = raw.provider;
    if (raw.apiKeys && typeof raw.apiKeys === 'object') {
      d.apiKeys.openai = String(raw.apiKeys.openai || '');
      d.apiKeys.gemini = String(raw.apiKeys.gemini || '');
    }
    if (typeof raw.apiKey === 'string' && raw.apiKey) {
      if (d.provider === 'gemini' && !d.apiKeys.gemini) d.apiKeys.gemini = raw.apiKey;
      if (d.provider === 'openai' && !d.apiKeys.openai) d.apiKeys.openai = raw.apiKey;
    }
    if (raw.models && typeof raw.models === 'object') {
      if (raw.models.openai) d.models.openai = String(raw.models.openai);
      if (raw.models.gemini) d.models.gemini = String(raw.models.gemini);
    }
    if (raw.theme === 'auto' || raw.theme === 'light' || raw.theme === 'dark') d.theme = raw.theme;
    return d;
  }

  function mergeInputs(raw) {
    var d = clone(DEFAULT_INPUTS);
    if (!raw || typeof raw !== 'object') return d;
    if (typeof raw.product === 'string') d.product = raw.product.slice(0, 80);
    if (typeof raw.notes === 'string') d.notes = raw.notes;
    if (typeof raw.keywords === 'string') d.keywords = raw.keywords;
    else if (Array.isArray(raw.keywords)) d.keywords = Gen.parseKeywords(raw.keywords).join(', ');
    if (CHANNELS.indexOf(raw.channel) !== -1) d.channel = raw.channel;
    var t = parseInt(raw.targetLength, 10);
    if (t === 800 || t === 1000 || t === 1500) d.targetLength = t;
    if (raw.disclosure === 'sponsor' || raw.disclosure === 'self' || raw.disclosure === 'none') d.disclosure = raw.disclosure;
    if (Gen.TONES && Gen.TONES[raw.tone]) d.tone = raw.tone;
    if (Gen.CATEGORIES && Gen.CATEGORIES[raw.category]) d.category = raw.category;
    if (raw.photoGuide === false || raw.photoGuide === 'off' || raw.photoGuide === 'false' || raw.photoGuide === 0 || raw.photoGuide === '0') d.photoGuide = false;
    else if (raw.photoGuide === true || raw.photoGuide === 'on' || raw.photoGuide === 'true' || raw.photoGuide === 1 || raw.photoGuide === '1') d.photoGuide = true;
    if (typeof raw.styleSample === 'string') d.styleSample = raw.styleSample.slice(0, 800);
    return d;
  }

  function sanitizePresets(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < raw.length && out.length < MAX_PRESETS; i++) {
      var p = raw[i];
      if (!p || typeof p !== 'object') continue;
      var name = String(p.name || '').trim().slice(0, 30);
      if (!name || seen[name]) continue;
      seen[name] = 1;
      var target = parseInt(p.targetLength, 10);
      if (target !== 800 && target !== 1000 && target !== 1500) target = 1000;
      out.push({
        id: String(p.id || '') || ('p_' + Date.now().toString(36) + '_' + out.length),
        name: name,
        category: (Gen.CATEGORIES && Gen.CATEGORIES[p.category]) ? p.category : 'general',
        tone: (Gen.TONES && Gen.TONES[p.tone]) ? p.tone : 'friendly',
        targetLength: target,
        disclosure: (p.disclosure === 'sponsor' || p.disclosure === 'self' || p.disclosure === 'none') ? p.disclosure : 'sponsor',
        photoGuide: p.photoGuide !== false && p.photoGuide !== 'off',
        styleSample: String(p.styleSample || '').slice(0, 800)
      });
    }
    return out;
  }

  function sanitizeHistory(raw) {
    if (!Array.isArray(raw)) return [];
    var valid = [];
    var seen = {};
    for (var i = 0; i < raw.length; i++) {
      var e = raw[i];
      if (!e || typeof e !== 'object' || !e.result || !e.result.blogBody) continue;
      if (!e.id || seen[e.id]) e.id = 'd_' + Date.now().toString(36) + '_' + i;
      seen[e.id] = 1;
      e.pinned = !!e.pinned;
      valid.push(e);
    }
    if (valid.length <= MAX_HISTORY) return valid;
    // 30개가 넘으면 ★ 고정 항목을 먼저 보존하고, 남은 자리를 최신 항목으로 채운다
    var pinnedIds = {};
    var pinnedCount = 0;
    for (var p = 0; p < valid.length; p++) {
      if (valid[p].pinned && pinnedCount < MAX_HISTORY) {
        pinnedIds[valid[p].id] = 1;
        pinnedCount++;
      }
    }
    var slots = Math.max(0, MAX_HISTORY - pinnedCount);
    var keptUnpinned = 0;
    for (var j = 0; j < valid.length && keptUnpinned < slots; j++) {
      if (valid[j].pinned) continue;
      pinnedIds[valid[j].id] = 1;
      keptUnpinned++;
    }
    return valid.filter(function (entry) { return !!pinnedIds[entry.id]; });
  }

  function trimHistory(list) {
    list = (list || []).filter(function (e) { return e && typeof e === 'object'; });
    if (list.length <= MAX_HISTORY) return list;
    var pinned = list.filter(function (e) { return !!e.pinned; }).slice(0, MAX_HISTORY);
    var pinnedIds = {};
    pinned.forEach(function (e) { pinnedIds[e.id] = 1; });
    var slots = Math.max(0, MAX_HISTORY - pinned.length);
    var unpinnedKept = 0;
    var keepIds = {};
    pinned.forEach(function (e) { keepIds[e.id] = 1; });
    for (var i = 0; i < list.length && unpinnedKept < slots; i++) {
      if (list[i].pinned) continue;
      keepIds[list[i].id] = 1;
      unpinnedKept++;
    }
    return list.filter(function (e) { return !!keepIds[e.id]; });
  }

  function persistNow() {
    safeSet(makeObj(STORAGE.state, {
      inputs: state.inputs,
      output: state.output,
      sourceContext: state.sourceContext || null,
      activeCampaignId: state.activeCampaignId || null,
      activeTab: state.activeTab,
      seed: state.seed
    }));
  }
  function saveHistory() { safeSet(makeObj(STORAGE.history, state.history)); }
  function saveSettings() { safeSet(makeObj(STORAGE.settings, state.settings)); }
  function saveUsage() { safeSet(makeObj(STORAGE.usage, currentUsage())); }
  function saveCampaigns() { safeSet(makeObj(STORAGE.campaigns, state.campaigns)); }
  function savePresets() { safeSet(makeObj(STORAGE.presets, state.presets)); }

  var persistTimer = null;
  function schedulePersist() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      persistTimer = null;
      persistNow();
      saveHistory();
    }, 350);
  }
  var settingsTimer = null;
  function scheduleSettingsSave() {
    if (settingsTimer) clearTimeout(settingsTimer);
    settingsTimer = setTimeout(function () {
      settingsTimer = null;
      saveSettings();
    }, 300);
  }

  /* ------------------------------------------------------------------
   * 사용량 (무료 AI 체험 하루 3회)
   * ------------------------------------------------------------------ */
  function currentUsage() {
    var today = todayKey();
    if (!state.usage || state.usage.date !== today) {
      state.usage = { date: today, aiCount: 0 };
    }
    return state.usage;
  }
  function bumpUsage() {
    var u = currentUsage();
    u.aiCount = (u.aiCount || 0) + 1;
    saveUsage();
  }
  function renderUsage() {
    var u = currentUsage();
    var limit = Gen.FREE_AI_DAILY_LIMIT;
    var el = $('usageAiCount');
    if (!el) return;
    el.textContent = u.aiCount + ' / ' + limit + '회';
    el.className = u.aiCount >= limit ? 'usage-card-err' : '';
    var bar = $('usageBar');
    if (bar) {
      bar.style.width = Math.min(100, Math.round((u.aiCount / limit) * 100)) + '%';
      bar.className = 'progress-bar ' + (u.aiCount >= limit ? 'is-warn' : 'is-ok');
    }
  }

  /* ------------------------------------------------------------------
   * 테마
   * ------------------------------------------------------------------ */
  function applyTheme() {
    var theme = state.settings.theme || 'auto';
    document.documentElement.setAttribute('data-theme', theme);
    var btn = $('themeToggle');
    if (!btn) return;
    var icons = { auto: '🌓', light: '☀️', dark: '🌙' };
    var labels = { auto: '테마: 자동', light: '테마: 라이트', dark: '테마: 다크' };
    btn.textContent = icons[theme];
    btn.title = labels[theme] + ' (클릭해서 변경)';
    btn.setAttribute('aria-label', labels[theme]);
  }
  function cycleTheme() {
    var order = ['auto', 'light', 'dark'];
    var idx = order.indexOf(state.settings.theme);
    if (idx === -1) idx = 0;
    state.settings.theme = order[(idx + 1) % order.length];
    applyTheme();
    saveSettings();
    if (state.settings.theme === 'auto') toast('테마: 자동 (기기 설정에 맞춤)');
    else if (state.settings.theme === 'light') toast('테마: 라이트');
    else toast('테마: 다크');
  }

  /* ------------------------------------------------------------------
   * 토스트 / 알림 배너
   * ------------------------------------------------------------------ */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2300);
  }

  var noticeActionFn = null;
  function showNotice(text, action, kind) {
    var b = $('noticeBanner');
    if (!b) return;
    b.classList.remove('hidden');
    b.classList.toggle('banner-error', kind === 'error');
    $('noticeText').textContent = text;
    var act = $('noticeAction');
    noticeActionFn = action && typeof action.onClick === 'function' ? action.onClick : null;
    if (noticeActionFn) {
      act.classList.remove('hidden');
      act.textContent = action.label || '확인';
    } else {
      act.classList.add('hidden');
      act.textContent = '';
    }
  }
  function hideNotice() {
    var b = $('noticeBanner');
    if (b) b.classList.add('hidden');
    noticeActionFn = null;
  }

  /* ------------------------------------------------------------------
   * 폼 · 세그먼트 UI
   * ------------------------------------------------------------------ */
  function syncSegmented(id, value) {
    var el = $(id);
    if (!el) return;
    var val = String(value);
    qsa('.seg-btn, .tone-btn', el).forEach(function (b) {
      var active = b.getAttribute('data-value') === val;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function bindSegmented(id, onSelect) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('click', function (e) {
      var target = e.target;
      var btn = target && target.closest ? target.closest('.seg-btn, .tone-btn') : null;
      if (!btn || !el.contains(btn)) return;
      var value = btn.getAttribute('data-value');
      if (value == null) return;
      onSelect(value);
    });
  }

  function renderKeywordPreview() {
    var wrap = $('keywordPreview');
    if (!wrap) return;
    var kws = Gen.parseKeywords($('keywords') ? $('keywords').value : '');
    wrap.innerHTML = '';
    kws.forEach(function (k) {
      var chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.textContent = '#' + k.replace(/\s+/g, '');
      wrap.appendChild(chip);
    });
    if (kws.length) {
      var more = document.createElement('span');
      more.className = 'tag-chip tag-chip-more';
      more.textContent = '필수 키워드 ' + kws.length + '개';
      wrap.appendChild(more);
    }
  }

  /* ------------------------------------------------------------------
   * 연관 서브 키워드 추천 (v0.4.0)
   * ------------------------------------------------------------------ */
  function kwKey(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase();
  }

  function renderSubKeywordChips() {
    var wrap = $('subKeywordChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    var current = Gen.parseKeywords($('keywords') ? $('keywords').value : '').map(kwKey);
    subKeywordList.forEach(function (kw) {
      var btn = document.createElement('button');
      btn.type = 'button';
      var added = current.indexOf(kwKey(kw)) !== -1;
      btn.className = 'subkw-chip' + (added ? ' added' : '');
      btn.setAttribute('data-subkw', kw);
      btn.setAttribute('aria-label', kw + (added ? ' — 이미 필수 키워드에 추가됨' : ' — 필수 키워드에 추가'));
      btn.title = added ? '이미 필수 키워드에 추가됨' : '눌러서 필수 키워드에 추가';
      btn.disabled = added;
      btn.textContent = (added ? '✓ ' : '+ ') + kw;
      wrap.appendChild(btn);
    });
    var help = $('subKeywordHelp');
    if (help) {
      if (!subKeywordList.length) {
        help.textContent = '업체/상품명이나 필수 키워드를 입력한 뒤 버튼을 누르면 검색 유입용 롱테일 키워드 5개를 만들어요. 칩을 누르면 필수 키워드에 바로 추가됩니다.';
      } else {
        help.textContent = '칩을 누르면 필수 키워드에 추가돼요. 다시 누르지 않아도 돼요 ✓';
      }
    }
  }

  function generateSubKeywords() {
    var product = $('product') ? $('product').value : '';
    var keywords = $('keywords') ? $('keywords').value : '';
    var category = state.inputs.category || 'general';
    var list = Gen.recommendSubKeywords ? Gen.recommendSubKeywords(product, keywords, category) : [];
    subKeywordList = list || [];
    renderSubKeywordChips();
    if (!subKeywordList.length) {
      toast('업체/상품명이나 필수 키워드를 먼저 입력해 주세요');
      return;
    }
    toast('연관 서브 키워드 ' + subKeywordList.length + '개를 추천했어요 — 칩을 눌러 추가하세요');
  }

  function addSubKeyword(kw) {
    kw = String(kw || '').replace(/\s+/g, ' ').trim();
    if (!kw) return;
    var input = $('keywords');
    if (!input) return;
    var kws = Gen.parseKeywords(input.value);
    for (var i = 0; i < kws.length; i++) {
      if (kwKey(kws[i]) === kwKey(kw)) {
        toast('이미 필수 키워드에 있어요');
        renderSubKeywordChips();
        return;
      }
    }
    if (kws.length >= 10) {
      toast('필수 키워드는 최대 10개까지 넣을 수 있어요');
      return;
    }
    kws.push(kw);
    input.value = kws.join(', ');
    state.inputs.keywords = input.value;
    renderKeywordPreview();
    renderSubKeywordChips();
    flashEl(input);
    schedulePersist();
    toast('「' + kw + '」를 필수 키워드에 추가했어요');
  }

  function renderCategoryOptions() {
    var sel = $('categorySelect');
    if (!sel) return;
    var cats = Gen.CATEGORIES || {};
    var cur = (Gen.CATEGORIES && Gen.CATEGORIES[state.inputs.category]) ? state.inputs.category : 'general';
    sel.innerHTML = '';
    Object.keys(cats).forEach(function (key) {
      var opt = document.createElement('option');
      opt.value = key;
      opt.textContent = cats[key].label || key;
      sel.appendChild(opt);
    });
    sel.value = cur;
  }

  function renderPresets() {
    renderCategoryOptions();
    var sel = $('presetSelect');
    if (!sel) return;
    var prevValue = sel.value;
    sel.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    ph.textContent = state.presets.length ? ('— 저장한 프리셋 ' + state.presets.length + '개 —') : '— 저장한 프리셋 없음 —';
    sel.appendChild(ph);
    state.presets.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      sel.appendChild(opt);
    });
    if (prevValue && state.presets.some(function (p) { return p.id === prevValue; })) sel.value = prevValue;
    else sel.value = '';
    var delBtn = $('deletePresetBtn');
    if (delBtn) delBtn.disabled = !sel.value;
  }

  function fillForm() {
    $('product').value = state.inputs.product || '';
    $('notes').value = state.inputs.notes || '';
    $('keywords').value = state.inputs.keywords || '';
    syncSegmented('channel', state.inputs.channel || CHANNELS[0]);
    syncSegmented('targetLength', state.inputs.targetLength);
    syncSegmented('disclosure', state.inputs.disclosure);
    syncSegmented('tone', state.inputs.tone);
    syncSegmented('photoGuide', state.inputs.photoGuide === false ? 'off' : 'on');
    if ($('styleSample')) $('styleSample').value = state.inputs.styleSample || '';
    renderCategoryOptions();
    if ($('categorySelect')) $('categorySelect').value = state.inputs.category || 'general';
    renderKeywordPreview();
    subKeywordList = [];
    renderSubKeywordChips();
    clearProductError();
  }

  function readFormInputs() {
    return {
      product: $('product').value.trim(),
      notes: $('notes').value,
      keywords: $('keywords').value,
      channel: state.inputs.channel || CHANNELS[0],
      targetLength: state.inputs.targetLength,
      disclosure: state.inputs.disclosure,
      tone: state.inputs.tone,
      category: state.inputs.category || 'general',
      photoGuide: state.inputs.photoGuide !== false,
      styleSample: ($('styleSample') ? $('styleSample').value : (state.inputs.styleSample || '')).slice(0, 800)
    };
  }

  function showProductError() {
    $('product').classList.add('input-error');
    $('productError').classList.remove('hidden');
  }
  function clearProductError() {
    $('product').classList.remove('input-error');
    $('productError').classList.add('hidden');
  }

  function flashEl(el) {
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 1000);
  }

  /* ------------------------------------------------------------------
   * 모드 · 설정 렌더링
   * ------------------------------------------------------------------ */
  function providerLabel(provider) {
    return (Gen.PROVIDER_LABELS && Gen.PROVIDER_LABELS[provider]) || provider || 'AI';
  }

  function renderModeBar() {
    var isAi = state.settings.mode === 'ai';
    syncSegmented('modeSwitch', state.settings.mode);
    var provider = state.settings.provider;
    var pLabel = providerLabel(provider);
    var hint;
    if (isAi) {
      var key = String(state.settings.apiKeys[provider] || '').trim();
      var u = currentUsage();
      if (!key) {
        hint = '⚠️ ' + pLabel + ' API 키를 설정 탭에서 입력해 주세요';
      } else if (u.aiCount >= Gen.FREE_AI_DAILY_LIMIT) {
        hint = pLabel + ' ' + state.settings.models[provider] + ' · 오늘 무료 AI 체험 ' + u.aiCount + '/' + Gen.FREE_AI_DAILY_LIMIT + '회 사용 완료 (로컬 모드는 무제한)';
      } else {
        hint = pLabel + ' ' + state.settings.models[provider] + ' · 오늘 무료 AI 체험 ' + u.aiCount + '/' + Gen.FREE_AI_DAILY_LIMIT + '회 사용';
      }
    } else {
      hint = 'API 키 없이 무제한 무료 · 즉시 생성';
    }
    $('modeHint').textContent = hint;
    if (!state.generating) {
      $('generateLabel').textContent = isAi ? '✨ AI로 원고 생성하기' : '✨ 원고 생성하기';
    }
    $('generateBtn').classList.toggle('is-ai', isAi);
  }

  function renderSettings() {
    syncSegmented('settingMode', state.settings.mode);
    syncSegmented('settingProvider', state.settings.provider);
    var provider = state.settings.provider;
    var input = $('apiKeyInput');
    input.value = state.settings.apiKeys[provider] || '';
    input.type = 'password';
    input.placeholder = provider === 'openai' ? 'sk-...' : 'AIza...';
    $('toggleKeyBtn').textContent = '👁';

    var models = Gen.MODELS[provider] || [];
    var sel = $('modelSelect');
    sel.innerHTML = '';
    models.forEach(function (m) {
      var opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label || m.id;
      sel.appendChild(opt);
    });
    var cur = state.settings.models[provider];
    var exists = models.some(function (m) { return m.id === cur; });
    if (cur && !exists) {
      var extra = document.createElement('option');
      extra.value = cur;
      extra.textContent = cur;
      sel.appendChild(extra);
    }
    sel.value = cur || (models[0] ? models[0].id : '');

    $('keyHelp').textContent = provider === 'openai'
      ? '키는 chrome.storage.local에만 저장되며, 원고 생성 시 OpenAI 서버로만 전송돼요. (발급: platform.openai.com → API keys)'
      : '키는 chrome.storage.local에만 저장되며, 원고 생성 시 Google Gemini 서버로만 전송돼요. (발급: aistudio.google.com → Get API key)';

    $('appVersion').textContent = 'v' + APP_VERSION;
    renderUsage();
  }

  function setMode(mode) {
    if (mode !== 'local' && mode !== 'ai') return;
    state.settings.mode = mode;
    saveSettings();
    syncSegmented('modeSwitch', mode);
    syncSegmented('settingMode', mode);
    renderModeBar();
    if (mode === 'ai') {
      var key = String(state.settings.apiKeys[state.settings.provider] || '').trim();
      if (!key) {
        showNotice('AI 고도화 모드를 선택했어요. 설정 탭에서 ' + providerLabel(state.settings.provider) + ' API 키를 입력하면 AI가 원고를 써 줘요. (무료 체험 하루 ' + Gen.FREE_AI_DAILY_LIMIT + '회)', {
          label: '설정 탭으로 가기',
          onClick: function () { switchTab('settings'); $('apiKeyInput').focus(); }
        });
      } else {
        hideNotice();
      }
    } else {
      hideNotice();
    }
  }

  /* ------------------------------------------------------------------
   * 탭 전환
   * ------------------------------------------------------------------ */
  var TAB_NAMES = ['write', 'board', 'result', 'history', 'guide', 'settings'];
  function switchTab(name, silent) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'write';
    state.activeTab = name;
    qsa('.tab').forEach(function (t) {
      var active = t.getAttribute('data-tab') === name;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    TAB_NAMES.forEach(function (n) {
      var panel = $('tab-' + n);
      if (panel) panel.classList.toggle('active', n === name);
    });
    if (!silent) {
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
      schedulePersist();
    }
    if (name === 'board') renderBoard();
    if (name === 'history') renderHistory();
    if (name === 'result') updateChecklist();
    if (name === 'settings') renderSettings();
    renderActiveCampaign();
  }

  /* ------------------------------------------------------------------
   * 마감 보드 렌더링 · 모달 · 활성 캠페인
   * ------------------------------------------------------------------ */
  function syncBoardFilterPills() {
    qsa('.board-pill').forEach(function (p) {
      var active = p.getAttribute('data-filter') === state.boardFilter;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function setBoardFilter(filter) {
    if (BOARD_FILTERS.indexOf(filter) === -1) filter = 'all';
    state.boardFilter = filter;
    syncBoardFilterPills();
    renderBoard();
  }

  function buildBoardItem(c) {
    var b = ddayBadge(c);
    var item = document.createElement('div');
    item.className = 'board-item' + (c.done ? ' done' : '');
    item.setAttribute('data-id', c.id);

    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'board-check';
    check.setAttribute('data-board-toggle', c.id);
    check.setAttribute('aria-label', c.done ? '완료 해제' : '완료 표시');
    check.setAttribute('aria-pressed', c.done ? 'true' : 'false');
    check.textContent = c.done ? '✓' : '';
    item.appendChild(check);

    var body = document.createElement('div');
    body.className = 'board-item-body';

    var top = document.createElement('div');
    top.className = 'board-item-top';
    var title = document.createElement('div');
    title.className = 'board-item-title';
    title.textContent = c.title;
    var badge = document.createElement('span');
    badge.className = 'badge ' + b.cls;
    badge.textContent = b.text;
    top.appendChild(title);
    top.appendChild(badge);
    body.appendChild(top);

    var metaParts = [];
    if (c.due) metaParts.push('📅 ' + c.due);
    if (c.channel) metaParts.push('📣 ' + c.channel);
    if (c.platform) metaParts.push('🏷️ ' + c.platform);
    if (Number(c.value) > 0) metaParts.push('💰 ' + formatWon(c.value));
    if (metaParts.length) {
      var meta = document.createElement('div');
      meta.className = 'board-item-meta';
      metaParts.forEach(function (m) {
        var s = document.createElement('span');
        s.textContent = m;
        meta.appendChild(s);
      });
      body.appendChild(meta);
    }

    var kws = Gen.parseKeywords ? Gen.parseKeywords(c.keywords) : String(c.keywords || '').split(',').map(function (v) { return v.trim(); }).filter(Boolean);
    if (kws.length) {
      var kwWrap = document.createElement('div');
      kwWrap.className = 'board-kws';
      kws.slice(0, 5).forEach(function (k) {
        var chip = document.createElement('span');
        chip.className = 'board-kw';
        chip.textContent = '#' + String(k).replace(/\s+/g, '');
        kwWrap.appendChild(chip);
      });
      body.appendChild(kwWrap);
    }

    if (c.note) {
      var note = document.createElement('div');
      note.className = 'board-note';
      note.textContent = shortText(c.note, 140);
      body.appendChild(note);
    }

    var actions = document.createElement('div');
    actions.className = 'board-item-actions';
    var writeBtn = document.createElement('button');
    writeBtn.type = 'button';
    writeBtn.className = 'btn btn-soft btn-sm';
    writeBtn.setAttribute('data-board-write', c.id);
    writeBtn.textContent = '✏️ 원고 쓰기';
    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-sm board-edit-btn';
    editBtn.setAttribute('data-board-edit', c.id);
    editBtn.textContent = '수정';
    actions.appendChild(writeBtn);
    actions.appendChild(editBtn);
    body.appendChild(actions);

    item.appendChild(body);
    return item;
  }

  function monthKeyOf(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  function renderBoard() {
    var all = sortedCampaigns();
    var pending = all.filter(function (c) { return !c.done; });
    var done = all.filter(function (c) { return c.done; });
    var totalValue = all.reduce(function (sum, c) { return sum + (Number(c.value) || 0); }, 0);
    var thisMonth = monthKeyOf(Date.now());
    var monthValue = done.reduce(function (sum, c) {
      var mk = monthKeyOf(c.completedAt || c.updatedAt);
      return sum + (mk === thisMonth ? (Number(c.value) || 0) : 0);
    }, 0);

    var tabBadge = $('boardCount');
    if (tabBadge) tabBadge.textContent = String(pending.length);
    if ($('boardPendingCount')) $('boardPendingCount').textContent = String(pending.length);
    if ($('boardDoneCount')) $('boardDoneCount').textContent = done.length + '건';
    if ($('boardTotalValue')) $('boardTotalValue').textContent = formatWon(totalValue);
    if ($('boardMonthValue')) $('boardMonthValue').textContent = formatWon(monthValue);

    var nearestEl = $('boardNearest');
    var subEl = $('boardNearestSub');
    if (nearestEl) {
      if (pending.length === 0) {
        nearestEl.textContent = all.length ? '모두 완료' : '-';
        if (subEl) subEl.textContent = all.length ? '밀린 리뷰가 없어요! 🎉' : '등록된 마감 일정이 없어요';
      } else {
        var first = pending[0];
        nearestEl.textContent = ddayBadge(first).text;
        if (subEl) subEl.textContent = '다음 마감: ' + shortText(first.title, 22);
      }
    }

    var shown = all.filter(function (c) {
      if (state.boardFilter === 'todo') return !c.done;
      if (state.boardFilter === 'done') return !!c.done;
      return true;
    });

    var list = $('boardList');
    if (!list) return;
    list.innerHTML = '';
    var empty = $('boardEmpty');
    if (all.length === 0) {
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');
    if (shown.length === 0) {
      var none = document.createElement('div');
      none.className = 'empty-state board-filter-empty';
      var t = document.createElement('p');
      t.className = 'empty-title';
      t.textContent = state.boardFilter === 'done' ? '아직 완료한 캠페인이 없어요' : '작성 전 캠페인이 없어요';
      none.appendChild(t);
      list.appendChild(none);
      return;
    }
    shown.forEach(function (c) { list.appendChild(buildBoardItem(c)); });
  }

  function renderActiveCampaign() {
    var bar = $('activeCampaignBar');
    if (!bar) return;
    var c = state.activeCampaignId ? findCampaign(state.activeCampaignId) : null;
    var show = !!c && (state.activeTab === 'write' || state.activeTab === 'result');
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    $('activeCampaignTitle').textContent = c.title;
    var parts = [];
    if (c.due) parts.push(c.due + ' (' + ddayBadge(c).text + ')');
    if (c.channel) parts.push(c.channel);
    parts.push(c.done ? '완료됨' : '작성 전');
    $('activeCampaignMeta').textContent = parts.join(' · ');
    var doneBtn = $('activeCampaignDoneBtn');
    if (doneBtn) {
      doneBtn.textContent = c.done ? '✅ 완료됨' : '✅ 완료 처리';
      doneBtn.disabled = !!c.done;
    }
  }

  function toggleCampaignDone(id, forceDone) {
    var c = findCampaign(id);
    if (!c) return;
    c.done = (forceDone == null) ? !c.done : !!forceDone;
    c.completedAt = c.done ? Date.now() : 0;
    c.updatedAt = Date.now();
    saveCampaigns();
    renderBoard();
    renderActiveCampaign();
    if (c.done) toast('「' + shortText(c.title, 18) + '」 완료로 표시했어요 ✓');
    else toast('「' + shortText(c.title, 18) + '」 작성 전으로 돌렸어요');
  }

  function markActiveCampaignDone() {
    var c = state.activeCampaignId ? findCampaign(state.activeCampaignId) : null;
    if (!c) { toast('활성 캠페인이 없어요'); return; }
    if (c.done) { toast('이미 완료된 캠페인이에요'); return; }
    toggleCampaignDone(c.id, true);
  }

  function clearActiveCampaign() {
    if (!state.activeCampaignId) return;
    state.activeCampaignId = null;
    persistNow();
    renderActiveCampaign();
    toast('활성 캠페인 연결을 해제했어요');
  }

  function startCampaignDraft(id) {
    var c = findCampaign(id);
    if (!c) return;
    state.activeCampaignId = c.id;
    state.inputs.product = c.title;
    state.inputs.keywords = c.keywords || '';
    state.inputs.notes = c.note || '';
    state.inputs.channel = CHANNELS.indexOf(c.channel) !== -1 ? c.channel : CHANNELS[0];
    fillForm();
    persistNow();
    renderBoard();
    switchTab('write');
    toast('「' + shortText(c.title, 18) + '」 원고를 쓸 준비가 됐어요');
  }

  function platformFromSource() {
    var site = state.sourceContext && state.sourceContext.site ? String(state.sourceContext.site) : '';
    site = site.replace(/^www\./i, '').replace(/\s+/g, ' ').trim();
    return site.slice(0, 40);
  }

  function saveToBoard() {
    var product = $('product').value.trim();
    if (!product) {
      showProductError();
      $('product').focus();
      toast('업체/상품명을 먼저 입력해 주세요');
      return;
    }
    clearProductError();
    var keywords = $('keywords').value.trim();
    var notes = $('notes').value.trim();
    var channel = CHANNELS.indexOf(state.inputs.channel) !== -1 ? state.inputs.channel : CHANNELS[0];
    var platform = platformFromSource();
    var existing = state.activeCampaignId ? findCampaign(state.activeCampaignId) : null;
    var dueGuess = (guideMeta && isValidISODate(guideMeta.due)) ? guideMeta.due : '';
    var valueGuess = Math.max(0, Math.round(Number(guideMeta && guideMeta.value) || 0));
    if (existing && !existing.done) {
      existing.title = product.slice(0, 80);
      existing.keywords = keywords.slice(0, 200);
      existing.note = notes.slice(0, 1200);
      existing.channel = channel;
      if (platform && !existing.platform) existing.platform = platform;
      if (dueGuess && !existing.due) existing.due = dueGuess;
      if (valueGuess && !existing.value) existing.value = valueGuess;
      existing.updatedAt = Date.now();
      saveCampaigns();
      renderBoard();
      renderActiveCampaign();
      var updExtra = [];
      if (dueGuess && existing.due === dueGuess) updExtra.push('마감일 ' + dueGuess);
      if (valueGuess && existing.value === valueGuess) updExtra.push('제공 가치 ' + formatWon(valueGuess));
      toast('「' + shortText(existing.title, 18) + '」 보드 정보를 업데이트했어요' + (updExtra.length ? ' (' + updExtra.join(', ') + ')' : ''));
      return;
    }
    var now = Date.now();
    var c = {
      id: newCampaignId(now),
      title: product.slice(0, 80),
      due: dueGuess,
      channel: channel,
      platform: platform,
      value: valueGuess,
      keywords: keywords.slice(0, 200),
      note: notes.slice(0, 1200),
      done: false,
      completedAt: 0,
      createdAt: now,
      updatedAt: now
    };
    state.campaigns.push(c);
    state.activeCampaignId = c.id;
    saveCampaigns();
    persistNow();
    renderBoard();
    renderActiveCampaign();
    var newExtra = [];
    if (dueGuess) newExtra.push('마감일 ' + dueGuess);
    if (valueGuess) newExtra.push('제공 가치 ' + formatWon(valueGuess));
    toast(newExtra.length
      ? '마감 보드에 저장했어요 — ' + newExtra.join(' · ') + ' 자동 입력'
      : '마감 보드에 저장했어요 — 마감일·제공 가치는 보드 탭에서 입력하세요');
  }

  function resetBoardDeleteArm() {
    boardDeleteArmId = '';
    if (boardDeleteArmTimer) { clearTimeout(boardDeleteArmTimer); boardDeleteArmTimer = null; }
    var btn = $('boardDeleteBtn');
    if (btn) {
      btn.textContent = '삭제';
      btn.classList.remove('btn-danger-armed');
    }
  }

  var boardDeleteArmId = '';
  var boardDeleteArmTimer = null;

  function clearCTitleError() {
    var inp = $('cTitle');
    if (inp) inp.classList.remove('input-error');
    var err = $('cTitleError');
    if (err) err.classList.add('hidden');
  }

  function openBoardModal(c) {
    resetBoardDeleteArm();
    $('boardModalTitle').textContent = c ? '캠페인 수정' : '새 캠페인 등록';
    $('cId').value = c ? c.id : '';
    $('cTitle').value = c ? c.title : '';
    $('cDue').value = c ? (c.due || '') : todayISO(3);
    $('cChannel').value = c && CHANNELS.indexOf(c.channel) !== -1 ? c.channel : CHANNELS[0];
    $('cPlatform').value = c ? (c.platform || '') : platformFromSource();
    $('cValue').value = c && Number(c.value) ? String(c.value) : '';
    $('cKeywords').value = c ? (c.keywords || '') : '';
    $('cNote').value = c ? (c.note || '') : '';
    $('boardDeleteBtn').classList.toggle('hidden', !c);
    clearCTitleError();
    $('boardModal').classList.remove('hidden');
    $('boardModal').setAttribute('aria-hidden', 'false');
    try { $('cTitle').focus(); } catch (e) { /* noop */ }
  }

  function closeBoardModal() {
    var m = $('boardModal');
    if (m) {
      m.classList.add('hidden');
      m.setAttribute('aria-hidden', 'true');
    }
    resetBoardDeleteArm();
  }

  function saveBoardModal() {
    var title = $('cTitle').value.trim();
    if (!title) {
      $('cTitle').classList.add('input-error');
      $('cTitleError').classList.remove('hidden');
      try { $('cTitle').focus(); } catch (e) { /* noop */ }
      return;
    }
    var existingId = $('cId').value;
    var prev = existingId ? findCampaign(existingId) : null;
    var now = Date.now();
    var dueVal = $('cDue').value;
    var channelVal = $('cChannel').value;
    var obj = {
      id: prev ? prev.id : newCampaignId(now),
      title: title.slice(0, 80),
      due: isValidISODate(dueVal) ? dueVal : '',
      channel: CHANNELS.indexOf(channelVal) !== -1 ? channelVal : CHANNELS[0],
      platform: $('cPlatform').value.trim().slice(0, 40),
      value: Math.max(0, Math.round(Number($('cValue').value) || 0)),
      keywords: $('cKeywords').value.trim().slice(0, 200),
      note: $('cNote').value.trim().slice(0, 1200),
      done: prev ? !!prev.done : false,
      completedAt: prev ? (prev.completedAt || 0) : 0,
      createdAt: prev ? (prev.createdAt || now) : now,
      updatedAt: now
    };
    if (prev) {
      for (var i = 0; i < state.campaigns.length; i++) {
        if (state.campaigns[i] && state.campaigns[i].id === prev.id) {
          state.campaigns[i] = obj;
          break;
        }
      }
    } else {
      state.campaigns.push(obj);
    }
    if (state.activeCampaignId === obj.id) {
      state.inputs.product = obj.title;
      state.inputs.keywords = obj.keywords;
      state.inputs.notes = obj.note;
      state.inputs.channel = obj.channel;
      fillForm();
      persistNow();
    }
    saveCampaigns();
    closeBoardModal();
    renderBoard();
    renderActiveCampaign();
    toast(prev ? '캠페인을 수정했어요' : '마감 보드에 캠페인을 추가했어요');
  }

  function deleteBoardModal() {
    var id = $('cId').value;
    if (!id) return;
    var btn = $('boardDeleteBtn');
    if (boardDeleteArmId !== id) {
      boardDeleteArmId = id;
      if (btn) {
        btn.textContent = '한 번 더 누르면 삭제';
        btn.classList.add('btn-danger-armed');
      }
      if (boardDeleteArmTimer) clearTimeout(boardDeleteArmTimer);
      boardDeleteArmTimer = setTimeout(function () {
        resetBoardDeleteArm();
      }, 3200);
      return;
    }
    state.campaigns = state.campaigns.filter(function (c) { return c.id !== id; });
    if (state.activeCampaignId === id) {
      state.activeCampaignId = null;
      persistNow();
    }
    saveCampaigns();
    closeBoardModal();
    renderBoard();
    renderActiveCampaign();
    toast('캠페인을 삭제했어요');
  }

  function maybePromptCampaignDone(kind) {
    if (['blogBody', 'blogRich', 'instagram', 'shorts', 'titles', 'hashtags', 'title', 'shortsHook'].indexOf(kind) === -1) return;
    var c = state.activeCampaignId ? findCampaign(state.activeCampaignId) : null;
    if (!c || c.done) return;
    showNotice('📌 「' + shortText(c.title, 16) + '」 원고를 복사했어요. 붙여넣기를 마쳤으면 보드에서 완료로 표시해 주세요.', {
      label: '완료로 표시',
      onClick: function () {
        hideNotice();
        toggleCampaignDone(c.id, true);
      }
    });
  }

  /* ------------------------------------------------------------------
   * 결과 렌더링
   * ------------------------------------------------------------------ */
  function renderResult() {
    var out = state.output;
    if (!out || !out.result) {
      $('resultEmpty').classList.remove('hidden');
      $('resultBody').classList.add('hidden');
      $('resultDot').classList.add('hidden');
      return;
    }
    var r = out.result;
    var inputs = out.inputs || {};
    $('resultEmpty').classList.add('hidden');
    $('resultBody').classList.remove('hidden');
    $('resultDot').classList.remove('hidden');

    var badge = $('resultModeBadge');
    var meta = r.meta || {};
    if (meta.mode === 'ai') {
      badge.className = 'chip chip-ai';
      badge.textContent = '✨ AI 고도화 · ' + providerLabel(meta.provider) + (meta.model ? ' ' + meta.model : '');
    } else {
      badge.className = 'chip chip-accent';
      var toneInfo = Gen.TONES && Gen.TONES[inputs.tone];
      badge.textContent = '무료 로컬 템플릿' + (toneInfo ? ' · ' + toneInfo.label : '');
    }
    $('resultTime').textContent = formatDateTime(out.createdAt) + ' 생성';

    if (out.sourceContext && (out.sourceContext.title || out.sourceContext.site)) {
      $('resultSource').classList.remove('hidden');
      $('resultSource').textContent = '📋 페이지 가이드 참고: ' + (out.sourceContext.site ? out.sourceContext.site + ' · ' : '') + (out.sourceContext.title || '');
    } else {
      $('resultSource').classList.add('hidden');
    }

    // 제목 후보 (직접 수정 가능)
    var list = $('titlesList');
    list.innerHTML = '';
    (r.titles || []).forEach(function (title, idx) {
      var li = document.createElement('li');
      li.className = 'title-item';
      var num = document.createElement('span');
      num.className = 'title-num';
      num.textContent = String(idx + 1);
      var txt = document.createElement('div');
      txt.className = 'title-text';
      txt.setAttribute('contenteditable', 'true');
      txt.setAttribute('spellcheck', 'false');
      txt.setAttribute('role', 'textbox');
      txt.setAttribute('aria-label', '제목 후보 ' + (idx + 1));
      txt.setAttribute('data-title-index', String(idx));
      txt.textContent = title;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn copy-btn-mini';
      btn.setAttribute('data-copy', 'title');
      btn.setAttribute('data-title-index', String(idx));
      btn.textContent = '복사';
      li.appendChild(num);
      li.appendChild(txt);
      li.appendChild(btn);
      list.appendChild(li);
    });

    // 해시태그
    var hw = $('hashtagsWrap');
    hw.innerHTML = '';
    (r.hashtags || []).forEach(function (tag) {
      var s = document.createElement('span');
      s.className = 'chip-tag';
      s.textContent = tag;
      hw.appendChild(s);
    });

    $('blogBody').value = r.blogBody || '';
    $('instagram').value = r.instagram || '';
    $('shortsHookText').textContent = r.shorts && r.shorts.hook ? r.shorts.hook : '';
    $('shortsText').value = r.shorts && r.shorts.text ? r.shorts.text : '';

    updateChecklist();
  }

  function setRowState(rowId, icoId, ok) {
    var row = $(rowId);
    if (row) {
      row.classList.toggle('ok', !!ok);
      row.classList.toggle('warn', !ok);
    }
    var ico = $(icoId);
    if (ico) ico.textContent = ok ? '✅' : '⚠️';
  }

  function updateChecklist() {
    var out = state.output;
    if (!out || !out.result) return;
    var info = Gen.analyzeDraft(out.result, out.inputs);

    // 1) 글자수
    $('nsCount').textContent = formatNum(info.nonSpaceCount);
    $('targetCount').textContent = formatNum(info.target);
    setRowState('row-length', 'lengthIco', info.lengthOk);
    var bar = $('lengthBar');
    bar.style.width = Math.max(0, Math.min(100, info.progressPct)) + '%';
    bar.className = 'progress-bar ' + (info.lengthOk ? 'is-ok' : 'is-warn');
    $('lengthNote').textContent = info.lengthOk
      ? ('목표 달성! +' + formatNum(info.lengthDiff) + '자' + (info.lengthDiff > 300 ? ' · 조금 길어요, 다듬어 보세요' : ''))
      : (formatNum(Math.abs(info.lengthDiff)) + '자 더 쓰면 목표에 도달해요');

    // 2) 필수 키워드
    var wrap = $('keywordChecks');
    wrap.innerHTML = '';
    var title = document.createElement('div');
    title.className = 'check-group-title';
    if (!info.keywords.length) {
      var l0 = document.createElement('span');
      l0.textContent = '필수 키워드';
      var r0 = document.createElement('span');
      r0.textContent = '미입력';
      title.appendChild(l0);
      title.appendChild(r0);
      wrap.appendChild(title);
      var empty = document.createElement('div');
      empty.className = 'check-empty';
      empty.textContent = '필수 키워드를 입력하면 본문 포함 횟수를 실시간으로 확인해 드려요.';
      wrap.appendChild(empty);
    } else {
      var left = document.createElement('span');
      left.textContent = '필수 키워드 포함';
      var right = document.createElement('span');
      var okCount = 0;
      info.keywords.forEach(function (k) { if (k.ok) okCount++; });
      right.textContent = okCount + ' / ' + info.keywords.length + ' 포함';
      title.appendChild(left);
      title.appendChild(right);
      wrap.appendChild(title);
      info.keywords.forEach(function (k) {
        var row = document.createElement('div');
        row.className = 'kw-row ' + (k.ok ? 'ok' : 'warn');
        var name = document.createElement('span');
        name.className = 'kw-name';
        var ico = document.createElement('span');
        ico.className = 'check-ico';
        ico.textContent = k.ok ? '✅' : '⚠️';
        var kt = document.createElement('span');
        kt.textContent = k.keyword;
        name.appendChild(ico);
        name.appendChild(kt);
        var cnt = document.createElement('span');
        cnt.className = 'kw-count ' + (k.ok ? 'ok' : 'warn');
        var b = document.createElement('b');
        b.textContent = String(k.count);
        cnt.appendChild(document.createTextNode('본문 '));
        cnt.appendChild(b);
        cnt.appendChild(document.createTextNode('회'));
        row.appendChild(name);
        row.appendChild(cnt);
        wrap.appendChild(row);
      });
    }

    // 3) 협찬/내돈내산 문구
    var d = info.disclosure;
    var dRow = $('row-disclosure');
    if (!d.applicable) {
      $('disclosureIco').textContent = '➖';
      $('disclosureLabelText').textContent = '표기 문구';
      $('disclosureDetail').textContent = '표기 안 함 (선택)';
      dRow.className = 'check-row check-row-skip';
    } else {
      var isSponsor = d.mode === 'sponsor';
      $('disclosureIco').textContent = d.found ? '✅' : '⚠️';
      $('disclosureLabelText').textContent = isSponsor ? '협찬 문구' : '내돈내산 문구';
      $('disclosureDetail').textContent = d.found ? '포함됨' : '문구를 찾지 못했어요 — 추가해 주세요';
      dRow.className = 'check-row ' + (d.found ? 'ok' : 'warn');
    }

    // 4) 제목 · 해시태그
    $('titleCount').textContent = String(info.titleCount);
    setRowState('row-titles', 'titlesIco', info.titlesOk);
    $('hashtagCount').textContent = String(info.hashtagCount);
    setRowState('row-hashtags', 'hashtagsIco', info.hashtagsOk);

    // 4-1) 표기 위치 (v0.3.0)
    var posRow = $('row-disclosure-position');
    if (posRow) {
      if (!d.applicable || !d.found) {
        posRow.classList.add('hidden');
      } else {
        posRow.classList.remove('hidden');
        var posOk = !!d.positionOk;
        posRow.className = 'check-row check-row-sub ' + (posOk ? 'ok' : 'warn');
        if ($('disclosurePosIco')) $('disclosurePosIco').textContent = posOk ? '✅' : '⚠️';
        if ($('disclosurePosDetail')) {
          $('disclosurePosDetail').textContent = d.position === 'title' ? '제목에 포함' : (d.position === 'front' ? '본문 앞부분에 포함' : '제목·본문 앞부분에 없음');
        }
        if ($('disclosurePosNote')) $('disclosurePosNote').textContent = posOk ? '' : '협찬 표기는 제목이나 본문 첫 부분(약 220자 이내)에 있어야 해요.';
      }
    }

    // 4-2) 표현 명확성 (v0.3.0)
    var amb = info.ambiguity || { applicable: false, ok: true, phrases: [] };
    var clarRow = $('row-clarity');
    if (clarRow) {
      if (!amb.applicable) {
        clarRow.classList.add('hidden');
      } else {
        clarRow.classList.remove('hidden');
        clarRow.className = 'check-row check-row-sub ' + (amb.ok ? 'ok' : 'warn');
        if ($('clarityIco')) $('clarityIco').textContent = amb.ok ? '✅' : '⚠️';
        if ($('clarityDetail')) $('clarityDetail').textContent = amb.ok ? '명확한 표기' : ('불명확한 표현 ' + amb.phrases.length + '개');
        if ($('clarityNote')) {
          $('clarityNote').textContent = amb.ok ? '' : ("'" + amb.phrases.join("', '") + "' 같은 모호한 표현 대신 \"제공받아 작성한 후기입니다\"처럼 명확하게 써 주세요.");
        }
      }
    }

    // 4-3) 키워드 밀도 (v0.3.0)
    var st = info.stuffing || { applicable: false, ok: true, warnings: [] };
    var denRow = $('row-keyword-density');
    if (denRow) {
      if (!st.applicable) {
        denRow.classList.add('hidden');
      } else {
        denRow.classList.remove('hidden');
        denRow.className = 'check-row check-row-sub ' + (st.ok ? 'ok' : 'warn');
        if ($('densityIco')) $('densityIco').textContent = st.ok ? '✅' : '⚠️';
        if ($('densityDetail')) $('densityDetail').textContent = '최대 ' + st.maxCount + '회 · ' + st.maxDensity + '%';
        if ($('densityNote')) {
          if (st.ok) $('densityNote').textContent = '';
          else {
            var w = (st.warnings && st.warnings[0]) || { keyword: st.worst, count: st.maxCount, density: st.maxDensity };
            $('densityNote').textContent = "'" + w.keyword + "' " + w.count + '회(' + w.density + '%) — 반복이 많아 키워드 스터핑으로 보일 수 있어요. 다른 표현으로 바꿔 보세요.';
          }
        }
      }
    }

    // 표준 문구 보완 버튼
    var fixWrap = $('disclosureFixWrap');
    if (fixWrap) {
      var needFix = d.applicable && (!d.found || !d.positionOk || !amb.ok);
      fixWrap.classList.toggle('hidden', !needFix);
    }

    // 5) 요약
    var pill = $('checklistSummary');
    var need = info.totalCount - info.passedCount;
    if (need <= 0) {
      pill.className = 'pill ok';
      pill.textContent = '모두 통과 🎉';
    } else {
      pill.className = 'pill warn';
      pill.textContent = need + '개 보완 필요';
    }
  }

  function fixDisclosure() {
    var out = state.output;
    if (!out || !out.result) return;
    var std = Gen.standardDisclosureText(out.inputs);
    if (!std) { toast('표기 안 함 모드예요'); return; }
    var r = out.result;
    var body = Gen.replaceAmbiguousWording($('blogBody').value || r.blogBody || '');
    if (body.indexOf(std) === -1) body = std + '\n\n' + body;
    r.blogBody = body;
    $('blogBody').value = body;
    if (r.instagram) {
      var ig = Gen.replaceAmbiguousWording($('instagram').value || r.instagram);
      r.instagram = ig;
      $('instagram').value = ig;
    }
    if (r.shorts) {
      var st = Gen.replaceAmbiguousWording($('shortsText').value || r.shorts.text || '');
      r.shorts.text = st;
      $('shortsText').value = st;
      if (r.shorts.hook) r.shorts.hook = Gen.replaceAmbiguousWording(r.shorts.hook);
    }
    if (Array.isArray(r.titles)) {
      r.titles = r.titles.map(function (t) { return Gen.replaceAmbiguousWording(t); });
      var list = $('titlesList');
      if (list) {
        var tEls = qsa('.title-text', list);
        for (var i = 0; i < tEls.length; i++) {
          if (r.titles[i] != null) tEls[i].textContent = r.titles[i];
        }
      }
    }
    updateChecklist();
    schedulePersist();
    toast('표준 표기 문구를 적용했어요');
  }

  /* ------------------------------------------------------------------
   * 원고 생성 (로컬 / AI)
   * ------------------------------------------------------------------ */
  function setGenerating(flag, label) {
    state.generating = !!flag;
    var btn = $('generateBtn');
    btn.disabled = !!flag;
    $('generateSpinner').classList.toggle('hidden', !flag);
    if (flag) {
      $('generateLabel').textContent = label || '생성 중...';
    } else {
      $('generateLabel').textContent = state.settings.mode === 'ai' ? '✨ AI로 원고 생성하기' : '✨ 원고 생성하기';
    }
  }

  function commitResult(inputs, result, sourceCtx) {
    var now = new Date();
    var entry = {
      id: 'd_' + now.getTime().toString(36) + '_' + Math.floor(Math.random() * 46656).toString(36),
      createdAt: now.toISOString(),
      inputs: clone(inputs),
      result: result,
      sourceContext: result && result.meta && result.meta.mode === 'ai' && sourceCtx ? clone(sourceCtx) : null
    };
    state.output = entry;
    state.history = trimHistory([entry].concat(state.history.filter(function (h) { return h && h.id !== entry.id; })));
    persistNow();
    saveHistory();
    renderResult();
    renderHistory();
    renderModeBar();
    renderUsage();
    renderSettings();
    switchTab('result');
    var isAi = result && result.meta && result.meta.mode === 'ai';
    toast(isAi ? 'AI 원고가 완성됐어요 ✨' : '원고가 완성됐어요 ✨');
  }

  async function generate(opts) {
    opts = opts || {};
    if (state.generating) return;

    var sourceInputs;
    var ctxForAi;
    if (opts.fromOutput && state.output && state.output.inputs) {
      sourceInputs = clone(state.output.inputs);
      ctxForAi = state.output.sourceContext || state.sourceContext || null;
    } else {
      sourceInputs = readFormInputs();
      ctxForAi = state.sourceContext || null;
    }

    if (!String(sourceInputs.product || '').trim()) {
      switchTab('write');
      showProductError();
      $('product').focus();
      toast('업체/상품명을 먼저 입력해 주세요');
      return;
    }
    clearProductError();
    hideNotice();

    state.seed = (state.seed + 1) % 100000;
    var seed = (Math.floor(Math.random() * 1000000000) ^ (state.seed * 2654435761)) >>> 0;
    var mode = state.settings.mode;

    // ---- 무료 로컬 템플릿 모드
    if (mode !== 'ai') {
      setGenerating(true, '원고를 쓰고 있어요...');
      await sleep(140);
      try {
        var localResult = Gen.generateLocal(sourceInputs, seed);
        setGenerating(false);
        commitResult(sourceInputs, localResult, null);
      } catch (err) {
        setGenerating(false);
        showNotice('원고 생성 중 문제가 생겼어요: ' + (err && err.message ? err.message : '알 수 없는 오류'), null, 'error');
      }
      return;
    }

    // ---- AI 고도화 모드
    var provider = state.settings.provider;
    var pLabel = providerLabel(provider);
    var key = String(state.settings.apiKeys[provider] || '').trim();
    if (!key) {
      showNotice('AI 고도화 모드를 쓰려면 ' + pLabel + ' API 키가 필요해요. 설정 탭에서 키를 입력하거나, 지금 바로 무료 로컬 템플릿으로 생성해 보세요.', {
        label: '설정 탭으로 가기',
        onClick: function () { switchTab('settings'); $('apiKeyInput').focus(); }
      });
      return;
    }
    var usage = currentUsage();
    if (usage.aiCount >= Gen.FREE_AI_DAILY_LIMIT) {
      showNotice('오늘 무료 AI 체험 ' + Gen.FREE_AI_DAILY_LIMIT + '회를 모두 사용했어요. 무료 로컬 템플릿은 계속 무제한으로 쓸 수 있어요. (Pro 출시 후 AI 무제한 이용 가능)', {
        label: '무료 로컬 템플릿으로 생성',
        onClick: function () {
          setMode('local');
          try {
            var fallbackResult = Gen.generateLocal(sourceInputs, seed);
            commitResult(sourceInputs, fallbackResult, null);
          } catch (e) {
            generate();
          }
        }
      });
      return;
    }

    setGenerating(true, 'AI가 원고를 쓰고 있어요...');
    try {
      var variant = state.seed % 2 === 1;
      var msgs = Gen.buildAiMessages(sourceInputs, variant, ctxForAi);
      var model = state.settings.models[provider];
      var raw = await Gen.callAi({
        provider: provider,
        apiKey: key,
        model: model,
        system: msgs.system,
        user: msgs.user
      });
      var aiResult = Gen.normalizeAiResult(raw, sourceInputs, { provider: provider, model: model });
      bumpUsage();
      setGenerating(false);
      commitResult(sourceInputs, aiResult, ctxForAi);
    } catch (err) {
      setGenerating(false);
      var emsg = err && err.message ? err.message : '알 수 없는 오류가 발생했어요.';
      showNotice('AI 생성에 실패했어요. ' + emsg + ' 무료 로컬 템플릿으로 대신 생성해 드릴까요?', {
        label: '무료 로컬 템플릿으로 생성',
        onClick: function () {
          setMode('local');
          if (sourceInputs) {
            var localResult = Gen.generateLocal(sourceInputs, seed);
            commitResult(sourceInputs, localResult, null);
          } else {
            generate();
          }
        }
      }, 'error');
    }
  }

  /* ------------------------------------------------------------------
   * 복사
   * ------------------------------------------------------------------ */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function getCopyText(kind, titleIndex) {
    var out = state.output;
    if (!out || !out.result) return '';
    var r = out.result;
    if (kind === 'blogBody') return $('blogBody').value || r.blogBody || '';
    if (kind === 'instagram') return $('instagram').value || r.instagram || '';
    if (kind === 'shorts') return $('shortsText').value || (r.shorts && r.shorts.text) || '';
    if (kind === 'shortsHook') return (r.shorts && r.shorts.hook) || $('shortsHookText').textContent || '';
    if (kind === 'hashtags') return (r.hashtags || []).join(' ');
    if (kind === 'titles') {
      return (r.titles || []).map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');
    }
    if (kind === 'title') {
      var idx = parseInt(titleIndex, 10);
      if (isNaN(idx)) idx = 0;
      return (r.titles && r.titles[idx]) || '';
    }
    return '';
  }

  function flashCopied(btn) {
    if (btn.getAttribute('data-original-text') == null) {
      btn.setAttribute('data-original-text', btn.textContent);
    }
    btn.classList.add('copied');
    btn.textContent = '복사됨 ✓';
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(function () {
      btn.classList.remove('copied');
      btn.textContent = btn.getAttribute('data-original-text') || '복사';
    }, 1400);
  }

  async function copyText(text, btn, kind) {
    if (!text) {
      toast('복사할 내용이 없어요');
      return;
    }
    var ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) ok = legacyCopy(text);
    if (!ok) {
      toast('복사에 실패했어요. 텍스트를 직접 선택해서 복사해 주세요.');
      return;
    }
    if (btn) flashCopied(btn);
    maybePromptCampaignDone(kind);
  }

  async function copyRichText(html, plain, btn, kind) {
    if (!plain && !html) {
      toast('복사할 내용이 없어요');
      return;
    }
    var ok = false;
    var usedRich = false;
    try {
      if (navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined' && typeof Blob !== 'undefined') {
        var item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
        ok = true;
        usedRich = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      try {
        var holder = document.createElement('div');
        holder.setAttribute('contenteditable', 'true');
        holder.innerHTML = html;
        holder.style.position = 'fixed';
        holder.style.left = '-9999px';
        holder.style.top = '0';
        document.body.appendChild(holder);
        var range = document.createRange ? document.createRange() : null;
        var sel = window.getSelection ? window.getSelection() : null;
        if (range && sel) {
          range.selectNodeContents(holder);
          sel.removeAllRanges();
          sel.addRange(range);
          ok = !!(document.execCommand && document.execCommand('copy'));
          usedRich = ok;
        }
        document.body.removeChild(holder);
      } catch (e2) {
        ok = false;
      }
    }
    if (!ok) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(plain);
          ok = true;
        }
      } catch (e3) {
        ok = false;
      }
    }
    if (!ok) ok = legacyCopy(plain);
    if (!ok) {
      toast('복사에 실패했어요. 텍스트를 직접 선택해서 복사해 주세요.');
      return;
    }
    if (btn) flashCopied(btn);
    toast(usedRich ? '스마트에디터용 서식으로 복사했어요 ✓' : '복사했어요 (서식은 지원되지 않아 텍스트로 복사)');
    maybePromptCampaignDone(kind);
  }

  async function copyBlogRich(btn) {
    var out = state.output;
    if (!out || !out.result) { toast('복사할 내용이 없어요'); return; }
    var body = $('blogBody').value || out.result.blogBody || '';
    if (!body.trim()) { toast('복사할 내용이 없어요'); return; }
    var html = Gen.blogBodyToRichHtml(body);
    await copyRichText(html, body, btn, 'blogRich');
  }

  /* ------------------------------------------------------------------
   * 네이버 블로그 스마트에디터 바로 넣기 (v0.4.0 · activeTab)
   *   ※ rpInsertNaverBlog는 chrome.scripting.executeScript로 직렬화되어 페이지에 주입됩니다.
   *     바깥 스코프의 어떤 변수/함수도 참조하면 안 됩니다.
   *   스마트에디터 ONE 구조 (2025~2026 기준)
   *     - 글쓰기 화면: blog.naver.com/{blogId}?Redirect=Write → iframe#mainFrame(PostWriteForm.naver)
   *     - 제목: div.se-component.se-documentTitle 안의 .se-title-text / .se-title-input (contenteditable)
   *     - 본문: .se-main-container 안의 .se-component-content / .se-text-paragraph (contenteditable)
   *             또는 포커스 시 활성화되는 숨은 contenteditable iframe body
   * ------------------------------------------------------------------ */
  function rpInsertNaverBlog(payload) {
    payload = payload || {};
    var title = String(payload.title || '');
    var html = String(payload.html || '');
    var plain = String(payload.plain || '');

    function textOf(el) {
      try { return String(el && el.textContent ? el.textContent : '').replace(/\s+/g, ''); } catch (e) { return ''; }
    }
    function htmlOf(el) {
      try { return String(el && el.innerHTML != null ? el.innerHTML : ''); } catch (e) { return ''; }
    }
    function isHiddenEl(el) {
      try {
        if (!el) return true;
        var w = el.ownerDocument && el.ownerDocument.defaultView;
        var st = w && w.getComputedStyle ? w.getComputedStyle(el) : null;
        if (st && (st.display === 'none' || st.visibility === 'hidden')) return true;
        return false;
      } catch (e) { return false; }
    }
    function closestTitle(el) {
      try {
        if (!el || !el.closest) return false;
        return !!el.closest('.se-documentTitle, [class*="se-title"], [data-a11y-title="제목"]');
      } catch (e) { return false; }
    }

    // 1) 같은 출처 iframe(중첩 포함)까지 문서 수집
    var docs = [];
    var seenDocs = [];
    function addDoc(d, depth) {
      if (!d || depth > 3) return;
      for (var i = 0; i < seenDocs.length; i++) if (seenDocs[i] === d) return;
      seenDocs.push(d);
      docs.push(d);
      var frames;
      try { frames = d.querySelectorAll('iframe'); } catch (e) { frames = []; }
      for (var fi = 0; fi < frames.length && fi < 10; fi++) {
        try {
          var fd = frames[fi].contentDocument;
          if (!fd || !fd.body) continue;
          var meta = String(frames[fi].id || '') + ' ' + String(frames[fi].name || '') + ' ' + String(frames[fi].src || '') + ' ' + String(fd.title || '') + ' ' + String((fd.location && fd.location.href) || '');
          var hasSe = false;
          try { hasSe = !!(fd.querySelector('[contenteditable="true"]') || fd.querySelector('.se-title-text, .se-title-input, .se-main-container, .se-component-content')); } catch (e1) { hasSe = false; }
          if (/smart|editor|se-|mainFrame|postwrite|blog|write/i.test(meta) || hasSe) addDoc(fd, depth + 1);
        } catch (e2) { /* cross-origin iframe */ }
      }
    }
    addDoc(document, 0);
    // 숨은 contenteditable 편집 프레임(body.isContentEditable)도 후보에 포함
    try {
      var topFrames = document.querySelectorAll('iframe');
      for (var af = 0; af < topFrames.length && af < 12; af++) {
        try {
          var afd = topFrames[af].contentDocument;
          if (afd && afd.body && (afd.body.isContentEditable || afd.designMode === 'on')) addDoc(afd, 1);
        } catch (e3) { /* noop */ }
      }
    } catch (e4) { /* noop */ }

    function queryFirst(d, sels) {
      for (var i = 0; i < sels.length; i++) {
        try {
          var el = d.querySelector(sels[i]);
          if (el) return el;
        } catch (e) { /* noop */ }
      }
      return null;
    }
    function queryEditables(d) {
      var out = [];
      try {
        var list = d.querySelectorAll('[contenteditable="true"]');
        for (var i = 0; i < list.length; i++) out.push(list[i]);
      } catch (e) { /* noop */ }
      return out;
    }

    var titleSels = [
      'div.se-documentTitle .se-title-text',
      '.se-component.se-documentTitle .se-title-text',
      '.se-title-text',
      '.se-title-input',
      '.se-documentTitle [contenteditable="true"]',
      '[class*="se-title"] [contenteditable="true"]',
      '[class*="se-title"][contenteditable="true"]',
      '[data-a11y-title="제목"] [contenteditable="true"]',
      '[data-a11y-title="제목"]',
      'input[placeholder*="제목"]',
      'textarea[placeholder*="제목"]'
    ];
    var bodySels = [
      '.se-main-container .se-component-content[contenteditable="true"]',
      '.se-component-content[contenteditable="true"]',
      '.se-content [contenteditable="true"]',
      '.se-text-paragraph[contenteditable="true"]',
      '[class*="se-content"] [contenteditable="true"]',
      'div.se-editable[contenteditable="true"]',
      'div.se2_inputarea[contenteditable="true"]'
    ];

    var titleEl = null;
    var bodyEl = null;

    // 1) SE 전용 셀렉터(엄격) 1차 탐색 — 오탐을 줄이기 위해 제목/본문 구조를 먼저 확인
    for (var di = 0; di < docs.length; di++) {
      var d = docs[di];
      if (!titleEl) {
        var te = queryFirst(d, titleSels);
        if (te) {
          // span.se-title-text 처럼 실제 편집 노드가 아니면 가까운 contenteditable 호스트로 이동
          try {
            if (te.tagName !== 'INPUT' && te.tagName !== 'TEXTAREA' && te.getAttribute && te.getAttribute('contenteditable') !== 'true' && te.closest) {
              var host = te.closest('[contenteditable="true"]');
              if (host) te = host;
            }
          } catch (e5) { /* noop */ }
          titleEl = te;
        }
      }
      if (!bodyEl) {
        var be = queryFirst(d, bodySels);
        if (be && closestTitle(be)) be = null;
        if (be) bodyEl = be;
      }
      if (titleEl && bodyEl) break;
    }

    // 1-2) SE 셀렉터로 못 찾았으면 일반 contenteditable 후보(role="textbox" 등)까지 넓혀 재탐색
    if (!bodyEl) {
      var looseBodySels = ['div[role="textbox"][contenteditable="true"]', '[class*="se"] [contenteditable="true"]'];
      for (var di2 = 0; di2 < docs.length && !bodyEl; di2++) {
        var d2 = docs[di2];
        if (!titleEl) {
          var te2 = queryFirst(d2, titleSels);
          if (te2) titleEl = te2;
        }
        var be2 = queryFirst(d2, looseBodySels);
        if (be2 && (closestTitle(be2) || be2 === titleEl || isHiddenEl(be2))) be2 = null;
        if (!be2) {
          // contenteditable 후보 중 제목이 아니고 가장 큰(화면 높이 + 글자 수) 영역을 본문으로
          var cands = queryEditables(d2);
          var best = null;
          var bestScore = -1;
          for (var ci = 0; ci < cands.length; ci++) {
            var c = cands[ci];
            if (c === titleEl || closestTitle(c) || isHiddenEl(c)) continue;
            var score = 0;
            try { score = (c.offsetHeight || 0) * 1000 + textOf(c).length; } catch (e6) { score = 0; }
            if (c === d2.body && (d2.body.isContentEditable || d2.designMode === 'on')) score += 1;
            if (score > bestScore) { bestScore = score; best = c; }
          }
          be2 = best || (d2.body && (d2.body.isContentEditable || d2.designMode === 'on') ? d2.body : null);
        }
        if (be2) bodyEl = be2;
      }
    }

    // 2) 본문 편집 영역이 아직 안 보이면 에디터 본문을 한 번 클릭해 편집 모드를 깨운 뒤 재탐색
    if (!bodyEl) {
      for (var retry = 0; retry < docs.length && !bodyEl; retry++) {
        var dd = docs[retry];
        var wake = queryFirst(dd, ['.se-content', '.se-main-container', '.se-component.se-text', '.se-text-paragraph']);
        if (!wake) continue;
        try {
          var wwin = (wake.ownerDocument && wake.ownerDocument.defaultView) || (typeof window !== 'undefined' ? window : null);
          var ME = (wwin && wwin.MouseEvent) || (typeof MouseEvent !== 'undefined' ? MouseEvent : null);
          if (ME && wake.dispatchEvent) {
            wake.dispatchEvent(new ME('mousedown', { bubbles: true, cancelable: true, view: wwin }));
            wake.dispatchEvent(new ME('mouseup', { bubbles: true, cancelable: true, view: wwin }));
            wake.dispatchEvent(new ME('click', { bubbles: true, cancelable: true, view: wwin }));
          }
        } catch (e7) { /* noop */ }
        var cands2 = queryEditables(dd);
        for (var cj = 0; cj < cands2.length; cj++) {
          if (cands2[cj] !== titleEl && !closestTitle(cands2[cj]) && !isHiddenEl(cands2[cj])) { bodyEl = cands2[cj]; break; }
        }
        if (!bodyEl && dd.body && (dd.body.isContentEditable || dd.designMode === 'on')) bodyEl = dd.body;
      }
    }

    function fireInput(el) {
      try {
        var w = (el.ownerDocument && el.ownerDocument.defaultView) || (typeof window !== 'undefined' ? window : null);
        var Ev = (w && w.Event) || (typeof Event !== 'undefined' ? Event : null);
        if (!Ev || !el.dispatchEvent) return;
        el.dispatchEvent(new Ev('input', { bubbles: true }));
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.dispatchEvent(new Ev('change', { bubbles: true }));
      } catch (e) { /* noop */ }
    }

    var titleSet = false;
    var titleMethod = 'none';
    if (titleEl && title) {
      try {
        var tdoc = titleEl.ownerDocument || document;
        var twin = tdoc.defaultView || (typeof window !== 'undefined' ? window : null);
        if (titleEl.tagName === 'INPUT' || titleEl.tagName === 'TEXTAREA') {
          titleEl.value = title;
          titleSet = true;
          titleMethod = 'value';
        } else {
          if (titleEl.focus) titleEl.focus();
          var tr = tdoc.createRange ? tdoc.createRange() : null;
          var tsel = (twin && twin.getSelection) ? twin.getSelection() : null;
          if (tr && tsel) {
            try { tr.selectNodeContents(titleEl); tsel.removeAllRanges(); tsel.addRange(tr); } catch (e8) { /* noop */ }
          }
          if (tdoc.execCommand) {
            try { tdoc.execCommand('delete', false, null); } catch (e9) { /* noop */ }
            try {
              if (tdoc.execCommand('insertText', false, title)) { titleSet = true; titleMethod = 'insertText'; }
            } catch (e10) { /* noop */ }
          }
          var tWant = title.replace(/\s+/g, '');
          var tGot = textOf(titleEl);
          if (!titleSet || (tWant && tGot.indexOf(tWant.slice(0, Math.min(8, tWant.length))) === -1)) {
            titleEl.textContent = title;
            titleSet = true;
            titleMethod = 'textContent';
          }
          fireInput(titleEl);
        }
      } catch (e11) {
        titleSet = false;
      }
    }

    var bodyDone = false;
    var bodyMethod = 'none';
    if (bodyEl && (html || plain)) {
      try {
        var bdoc = bodyEl.ownerDocument || document;
        var bwin = bdoc.defaultView || (typeof window !== 'undefined' ? window : null);
        var isCE = (bodyEl.getAttribute && bodyEl.getAttribute('contenteditable') === 'true') || bodyEl.isContentEditable || bodyEl.tagName === 'BODY';
        if (bodyEl.focus) bodyEl.focus();
        if (isCE) {
          var br = bdoc.createRange ? bdoc.createRange() : null;
          var bsel = (bwin && bwin.getSelection) ? bwin.getSelection() : null;
          if (br && bsel) {
            try { br.selectNodeContents(bodyEl); bsel.removeAllRanges(); bsel.addRange(br); } catch (e12) { /* noop */ }
          }
        }
        var beforeText = textOf(bodyEl);
        var beforeHtml = htmlOf(bodyEl);
        var execOk = false;
        if (bdoc.execCommand && html) {
          try { execOk = !!bdoc.execCommand('insertHTML', false, html); } catch (e13) { execOk = false; }
        }
        var afterText = textOf(bodyEl);
        var afterHtml = htmlOf(bodyEl);
        var changed = (afterHtml !== beforeHtml) || (afterText.length > beforeText.length) || (afterText.length > 0 && beforeText.length === 0);
        if (execOk && changed) {
          bodyDone = true;
          bodyMethod = 'insertHTML';
        }
        if (!bodyDone && html) {
          // execCommand가 막힌 환경(최신 크롬·에디터): DOM에 직접 삽입
          try { bodyEl.innerHTML = html; } catch (e14) { /* noop */ }
          bodyDone = (textOf(bodyEl).length > 0) || (htmlOf(bodyEl).length > 0);
          if (bodyDone) bodyMethod = 'innerHTML';
        }
        if (!bodyDone && plain) {
          try { bodyEl.textContent = plain; } catch (e15) { /* noop */ }
          bodyDone = textOf(bodyEl).length > 0;
          if (bodyDone) bodyMethod = 'textContent';
        }
        fireInput(bodyEl);
      } catch (e16) {
        bodyDone = false;
      }
    }

    return {
      ok: !!(titleSet || bodyDone),
      titleSet: titleSet,
      titleMethod: titleMethod,
      titleFound: !!titleEl,
      editorFound: !!bodyEl,
      bodyInserted: bodyDone,
      method: bodyMethod,
      plainLen: textOf(bodyEl).length,
      docCount: docs.length,
      host: (typeof location !== 'undefined' && location && location.hostname) ? location.hostname : ''
    };
  }

  function naverBlockedMessage() {
    return '네이버 블로그 글쓰기 화면(blog.naver.com)을 열어 두고 눌러 주세요. 지금 탭에서는 바로 넣을 수 없어요. 또는 [서식 복사] 후 스마트에디터에 Ctrl+V로 붙여넣어도 돼요.';
  }

  async function insertIntoNaverBlog() {
    var out = state.output;
    if (!out || !out.result) {
      toast('먼저 원고를 생성해 주세요');
      return;
    }
    var body = $('blogBody').value || out.result.blogBody || '';
    if (!body.trim()) {
      toast('블로그 본문이 비어 있어요');
      return;
    }
    var title = (out.result.titles && out.result.titles[0]) || out.inputs.product || '';
    var html = Gen.blogBodyToRichHtml(body);
    var btn = $('insertBlogBtn');
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    try {
      var tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tabs || !tabs.length) tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') throw new Error('NO_TAB');
      var url = String(tab.url || '');
      if (url && !/blog\.naver\.com/i.test(url)) {
        showNotice(naverBlockedMessage());
        toast('네이버 블로그 글쓰기 탭에서 눌러 주세요');
        return;
      }
      var results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: rpInsertNaverBlog,
        args: [{ title: title, html: html, plain: body }]
      });
      var res = results && results[0] ? results[0].result : null;
      if (res && res.ok) {
        hideNotice();
        var plainFallback = res.method === 'innerHTML' || res.method === 'textContent';
        if (res.bodyInserted && res.titleSet) {
          toast(plainFallback
            ? '제목·본문을 넣었어요 — 서식이 일부 다를 수 있어요'
            : '네이버 블로그에 제목·본문을 넣었어요 ✓');
          maybePromptCampaignDone('blogBody');
          if (plainFallback) {
            showNotice('스마트에디터 구조를 인식하지 못해 본문을 단순 서식으로 넣었어요. 미리보기에서 모양을 확인하고, 다르면 [서식 복사]를 누른 뒤 본문에 Ctrl+V로 다시 붙여넣어 주세요.');
          }
        } else if (res.bodyInserted) {
          toast(plainFallback
            ? '본문을 넣었어요 — 제목은 직접 입력해 주세요'
            : '네이버 블로그 본문을 넣었어요 (제목은 직접 입력해 주세요)');
          maybePromptCampaignDone('blogBody');
          if (plainFallback || !res.titleFound) {
            showNotice('본문은 넣었어요. 제목 칸을 찾지 못했으니 제목은 직접 입력해 주세요. 서식이 다르면 [서식 복사] 후 Ctrl+V로 다시 붙여넣으세요.');
          }
        } else if (res.titleSet) {
          showNotice('제목은 넣었지만 본문 영역을 찾지 못했어요. [서식 복사]를 누른 뒤 스마트에디터 본문을 클릭하고 Ctrl+V로 붙여넣어 주세요.');
          toast('제목만 넣었어요 — 본문은 서식 복사 후 붙여넣어 주세요');
        } else {
          showNotice('블로그 에디터를 찾지 못했어요. 글쓰기 화면이 완전히 열린 뒤 다시 시도하거나, [서식 복사]를 누른 뒤 스마트에디터 본문을 클릭하고 Ctrl+V로 붙여넣어 주세요.');
          toast('에디터를 찾지 못했어요 — 서식 복사 후 붙여넣기 해주세요');
        }
      } else {
        showNotice('블로그 에디터를 찾지 못했어요. [서식 복사]를 누른 뒤 스마트에디터 본문을 클릭하고 Ctrl+V로 붙여넣어 주세요.');
        toast('에디터를 찾지 못했어요 — 서식 복사 후 붙여넣기 해주세요');
      }
    } catch (err) {
      var msg = String(err && err.message ? err.message : '');
      if (/cannot be scripted|cannot access|permission|No tab/i.test(msg)) {
        showNotice('이 페이지에는 입력할 수 없어요. 네이버 블로그 글쓰기 탭을 열고 다시 시도해 주세요.');
      } else {
        showNotice('바로 넣기에 실패했어요. [서식 복사] 후 스마트에디터에 Ctrl+V로 붙여넣어 주세요.');
      }
      toast('바로 넣기에 실패했어요');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------
   * 히스토리
   * ------------------------------------------------------------------ */
  function makeSep() {
    var s = document.createElement('span');
    s.className = 'meta-sep';
    s.textContent = '·';
    return s;
  }

  function historyMatches(entry, query) {
    if (!query) return true;
    var needle = String(query).replace(/\s+/g, '').toLowerCase();
    if (!needle) return true;
    var parts = [];
    var r = entry.result || {};
    var inp = entry.inputs || {};
    parts.push(inp.product || '', inp.keywords || '', inp.channel || '', inp.notes || '');
    if (Array.isArray(r.titles)) parts.push(r.titles.join(' '));
    if (Array.isArray(r.hashtags)) parts.push(r.hashtags.join(' '));
    if (r.blogBody) parts.push(String(r.blogBody).slice(0, 2000));
    return parts.join(' ').replace(/\s+/g, '').toLowerCase().indexOf(needle) !== -1;
  }

  function renderHistory() {
    var total = state.history.length;
    var countEl = $('historyCount');
    if (countEl) countEl.textContent = String(total);
    var list = $('historyList');
    if (!list) return;
    list.innerHTML = '';
    var emptyEl = $('historyEmpty');
    var noMatchEl = $('historyNoMatch');
    if (!total) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (noMatchEl) noMatchEl.classList.add('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    var shown = state.history.filter(function (entry) {
      if (!entry || !entry.result) return false;
      if (historyPinnedOnly && !entry.pinned) return false;
      return historyMatches(entry, historyQuery);
    });
    // ★ 고정 항목을 먼저, 나머지는 최신순 그대로
    var ordered = shown.filter(function (h) { return !!h.pinned; }).concat(shown.filter(function (h) { return !h.pinned; }));
    if (noMatchEl) noMatchEl.classList.toggle('hidden', ordered.length > 0);
    ordered.forEach(function (entry) {
      if (!entry || !entry.result) return;
      var info = Gen.analyzeDraft(entry.result, entry.inputs || {});
      var item = document.createElement('div');
      item.className = 'history-item' + (entry.pinned ? ' pinned' : '');
      item.setAttribute('data-id', entry.id || '');

      var top = document.createElement('div');
      top.className = 'history-top';
      var h = document.createElement('h4');
      h.className = 'history-title';
      h.textContent = (entry.result.titles && entry.result.titles[0]) || (entry.inputs && entry.inputs.product) || '제목 없음';
      top.appendChild(h);
      var pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'icon-btn history-pin' + (entry.pinned ? ' pinned' : '');
      pinBtn.textContent = entry.pinned ? '★' : '☆';
      pinBtn.title = entry.pinned ? '고정 해제' : '맨 위에 고정 (30개가 넘어도 유지)';
      pinBtn.setAttribute('aria-label', pinBtn.title);
      pinBtn.setAttribute('aria-pressed', entry.pinned ? 'true' : 'false');
      pinBtn.setAttribute('data-history-action', 'pin');
      pinBtn.setAttribute('data-id', entry.id || '');
      top.appendChild(pinBtn);
      item.appendChild(top);

      var meta = document.createElement('div');
      meta.className = 'history-meta';
      var isAi = entry.result.meta && entry.result.meta.mode === 'ai';
      var chip = document.createElement('span');
      chip.className = 'chip ' + (isAi ? 'chip-ai' : 'chip-accent');
      chip.textContent = isAi ? '✨ AI' : '로컬';
      meta.appendChild(chip);
      if (entry.pinned) {
        var pinChip = document.createElement('span');
        pinChip.className = 'chip chip-pin';
        pinChip.textContent = '★ 고정';
        meta.appendChild(pinChip);
      }
      var t = document.createElement('span');
      t.textContent = formatDateTime(entry.createdAt);
      meta.appendChild(t);
      meta.appendChild(makeSep());
      var c = document.createElement('span');
      c.textContent = '공백 제외 ' + formatNum(info.nonSpaceCount) + '자';
      meta.appendChild(c);
      meta.appendChild(makeSep());
      var s = document.createElement('span');
      s.textContent = info.allOk ? '✅ 체크 통과' : ('⚠️ ' + (info.totalCount - info.passedCount) + '개 보완');
      meta.appendChild(s);
      item.appendChild(meta);

      var actions = document.createElement('div');
      actions.className = 'history-actions';
      var loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn btn-soft btn-sm';
      loadBtn.textContent = '불러오기';
      loadBtn.setAttribute('data-history-action', 'load');
      loadBtn.setAttribute('data-id', entry.id || '');
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-sm history-delete';
      delBtn.textContent = '🗑 삭제';
      delBtn.setAttribute('data-history-action', 'delete');
      delBtn.setAttribute('data-id', entry.id || '');
      actions.appendChild(loadBtn);
      actions.appendChild(delBtn);
      item.appendChild(actions);
      list.appendChild(item);
    });
  }

  function findHistory(id) {
    for (var i = 0; i < state.history.length; i++) {
      if (state.history[i] && state.history[i].id === id) return state.history[i];
    }
    return null;
  }

  function loadHistory(id) {
    var entry = findHistory(id);
    if (!entry) return;
    state.output = entry;
    state.inputs = mergeInputs(entry.inputs);
    state.sourceContext = entry.sourceContext || null;
    fillForm();
    renderResult();
    persistNow();
    switchTab('result');
    toast('히스토리에서 원고를 불러왔어요');
  }

  function deleteHistory(id) {
    var before = state.history.length;
    state.history = state.history.filter(function (h) { return h && h.id !== id; });
    if (state.history.length === before) return;
    if (state.output && state.output.id === id) {
      state.output = null;
      renderResult();
    }
    saveHistory();
    persistNow();
    renderHistory();
    toast('히스토리에서 삭제했어요');
  }

  function toggleHistoryPin(id) {
    var entry = findHistory(id);
    if (!entry) return;
    entry.pinned = !entry.pinned;
    entry.pinnedAt = entry.pinned ? Date.now() : 0;
    state.history = trimHistory(state.history);
    saveHistory();
    renderHistory();
    toast(entry.pinned ? '히스토리에 고정했어요 ★ (30개가 넘어도 유지돼요)' : '히스토리 고정을 해제했어요');
  }

  function handleHistoryClick(e) {
    var target = e.target;
    var btn = target && target.closest ? target.closest('[data-history-action]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var action = btn.getAttribute('data-history-action');
    if (action === 'load') loadHistory(id);
    else if (action === 'delete') deleteHistory(id);
    else if (action === 'pin') toggleHistoryPin(id);
  }

  // 두 번 누르기 확인 버튼 (실수로 삭제/초기화하지 않도록)
  function armButton(btn, normalText, armedText, action) {
    if (btn._armed) {
      btn._armed = false;
      if (btn._armTimer) clearTimeout(btn._armTimer);
      btn.textContent = normalText;
      btn.classList.remove('btn-danger-armed');
      action();
      return;
    }
    btn._armed = true;
    btn.textContent = armedText;
    btn.classList.add('btn-danger-armed');
    btn._armTimer = setTimeout(function () {
      btn._armed = false;
      btn.textContent = normalText;
      btn.classList.remove('btn-danger-armed');
    }, 3200);
  }

  function resetAllData() {
    try {
      var p = chrome.storage.local.remove([STORAGE.settings, STORAGE.usage, STORAGE.state, STORAGE.history, STORAGE.campaigns, STORAGE.presets]);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) { /* noop */ }
    state.settings = clone(DEFAULT_SETTINGS);
    state.usage = { date: '', aiCount: 0 };
    state.inputs = clone(DEFAULT_INPUTS);
    state.output = null;
    state.history = [];
    state.campaigns = [];
    state.presets = [];
    state.activeCampaignId = null;
    state.boardFilter = 'all';
    state.sourceContext = null;
    state.seed = 1;
    historyQuery = '';
    historyPinnedOnly = false;
    subKeywordList = [];
    guideMeta = { due: '', value: 0 };
    if ($('historySearch')) $('historySearch').value = '';
    if ($('historyPinnedOnly')) $('historyPinnedOnly').checked = false;
    closeBoardModal();
    syncBoardFilterPills();
    applyTheme();
    fillForm();
    renderPresets();
    renderModeBar();
    renderResult();
    renderHistory();
    renderBoard();
    renderSettings();
    renderUsage();
    var gs = $('guideSource');
    if (gs) { gs.innerHTML = ''; gs.classList.add('hidden'); }
    hideNotice();
    setGenerating(false);
    switchTab('write');
    toast('모든 데이터를 초기화했어요');
  }

  /* ------------------------------------------------------------------
   * 현재 페이지 가이드 가져오기 (v0.4.0 — 체험단 플랫폼별 스마트 파싱)
   *   ※ 아래 함수는 chrome.scripting.executeScript로 직렬화되어 페이지에 주입됩니다.
   *     바깥 스코프의 어떤 변수/함수도 참조하면 안 됩니다. (완전히 독립적으로 작성)
   *   대상: 레뷰(revu.net) · 강남맛집 · 디너의여왕(dinnerqueen.net) ·
   *         서울오빠(seoulouba.co.kr) · 미블(mrblog.net) 캠페인 상세 페이지
   * ------------------------------------------------------------------ */
  function rpGrabPageInfo() {
    function metaContent(selector) {
      try {
        var el = document.querySelector(selector);
        return el && el.content ? String(el.content) : '';
      } catch (e) { return ''; }
    }
    function norm(s) {
      return String(s == null ? '' : s).replace(/[ \t\u00a0]+/g, ' ').trim();
    }
    function platformForHost(h) {
      h = String(h || '').toLowerCase();
      if (/(^|\.)revu\.net$/.test(h)) return '레뷰';
      if (/(^|\.)(gangnamfood\.kr|gangnammatzip\.net|gangnam-review\.net)$/.test(h)) return '강남맛집';
      if (/(^|\.)dinnerqueen\.net$/.test(h)) return '디너의여왕';
      if (/(^|\.)(seoulouba\.co\.kr|seouloppa\.co\.kr)$/.test(h)) return '서울오빠';
      if (/(^|\.)mrblog\.net$/.test(h)) return '미블';
      if (/(^|\.)blog\.naver\.com$/.test(h)) return '네이버 블로그';
      return '';
    }

    var sel = '';
    try { sel = window.getSelection ? String(window.getSelection()) : ''; } catch (e) { sel = ''; }
    sel = norm(sel).slice(0, 4000);

    var title = norm(document.title || '');
    var host = String(location.hostname || '').replace(/^www\./, '');
    var site = norm(metaContent('meta[property="og:site_name"]')) || host;
    var description = norm(metaContent('meta[name="description"]') || metaContent('meta[property="og:description"]'));
    var url = String(location.href || '');
    var platformLabel = platformForHost(host) || platformForHost(site.replace(/\s+/g, ''));

    var root = null;
    try {
      root = document.querySelector('main, article, [role="main"], #content, .content, .campaign-detail, .detail-content, .campaign-info, .post-content, .se-main-container');
    } catch (e) { root = null; }
    if (!root) root = document.body;
    var raw = '';
    if (root) raw = typeof root.innerText === 'string' ? root.innerText : String(root.textContent || '');
    if (!raw && document.body) raw = String(document.body.textContent || '');

    var lines = raw.split(/\n+/);
    var clean = [];
    var seen = {};
    for (var i = 0; i < lines.length && clean.length < 300; i++) {
      var line = norm(lines[i]);
      if (!line) continue;
      if (seen[line] && line.length < 30) continue;
      seen[line] = 1;
      clean.push(line);
    }

    // 플랫폼별 구조화 영역(키워드·해시태그·제공내역·미션 박스)에서 텍스트 보강
    var extraBoxes = ['[class*="keyword"]', '[class*="hash"]', '[class*="tag-list"]', '[class*="mission"]', '[class*="provide"]', '[class*="offer"]', '[class*="benefit"]', '[class*="review-info"]', '[class*="campaign-info"]', '[class*="guide"]'];
    var extraParts = [];
    for (var eb = 0; eb < extraBoxes.length && extraParts.length < 14; eb++) {
      try {
        var boxList = document.querySelectorAll(extraBoxes[eb]);
        for (var bi = 0; bi < boxList.length && bi < 4 && extraParts.length < 14; bi++) {
          var bt = norm(typeof boxList[bi].innerText === 'string' ? boxList[bi].innerText : String(boxList[bi].textContent || ''));
          if (bt.length < 2 || bt.length > 600) continue;
          if (extraParts.indexOf(bt) !== -1) continue;
          extraParts.push(bt);
          if (!seen[bt] || bt.length >= 30) {
            seen[bt] = 1;
            clean.push(bt);
          }
        }
      } catch (eBox) { /* noop */ }
    }
    var fullText = clean.join('\n');

    // 제목에서 사이트명 꼬리·머리표 제거 (예: "[서울 구로] 향미촌 | 디너의여왕", "캠페인명 | 레뷰")
    var cleanTitle = title;
    var parts = title.split(/\s+[-|–—:]\s+/);
    if (parts.length > 1) {
      var best = parts[0];
      for (var p = 1; p < parts.length; p++) {
        if (parts[p].length > best.length && parts[p].length < 80) best = parts[p];
      }
      cleanTitle = best;
    }
    cleanTitle = cleanTitle.replace(/^(?:\[[^\]]{1,14}\]\s*)+/, '').trim();
    cleanTitle = cleanTitle.replace(/\s*(?:캠페인|체험단)\s*$/i, '').replace(/\s+\d+\s*차\s*$/i, '').trim();

    var sourceText = (sel ? sel + '\n' : '') + fullText;
    if (sourceText.length > 12000) sourceText = sourceText.slice(0, 12000);

    function findLabel(labels) {
      for (var li = 0; li < labels.length; li++) {
        var re = new RegExp('(?:' + labels[li] + ')\\s*(?:[:：|]|\\n)\\s*([^\\n]{1,240})');
        var mm = sourceText.match(re);
        if (mm && mm[1]) {
          var v = norm(mm[1]).replace(/^[:：|\s]+/, '');
          if (v.length >= 2 && !/^(?:제공|참여|방문|미션|안내)$/.test(v)) return v.slice(0, 220);
        }
        // "제공내역 2만원 식사권" 처럼 콜론 없이 같은 줄에 이어지는 경우
        var re2 = new RegExp('(?:' + labels[li] + ')[ \\t]+([^\\n]{2,240})');
        var mm2 = sourceText.match(re2);
        if (mm2 && mm2[1]) {
          var v2 = norm(mm2[1]);
          if (v2.length >= 2) return v2.slice(0, 220);
        }
      }
      return '';
    }

    var brand = findLabel(['업체명', '업체\\s*명', '상품명', '캠페인명', '브랜드명', '제공\\s*업체', '업체\\s*이름']);
    var offer = findLabel(['제공\\s*내역', '제공\\s*내용', '제공\\s*품목', '제공\\s*물품', '제공품', '제공\\s*혜택', '제공\\s*상품', '제공\\s*서비스', '체험\\s*상품', '체험\\s*내역']);
    var mission = findLabel(['캠페인\\s*미션\\s*\\(\\s*필수\\s*\\)', '캠페인\\s*미션', '콘텐츠\\s*미션', '방문\\s*후기\\s*포인트', '참여\\s*포인트', '작성\\s*가이드', '참여\\s*내용', '요청\\s*사항', '후기\\s*포인트', '리뷰\\s*미션', '미션', '가이드\\s*라인', '가이드라인']);
    var visit = findLabel(['방문\\s*(?:및\\s*)?예약', '방문\\s*위치', '체험\\s*시간', '매장\\s*정보', '방문\\s*기간', '체험\\s*기간']);
    var extra = findLabel(['캠페인\\s*미션\\s*\\(\\s*상세\\s*\\)', '캠페인\\s*추가\\s*정보', '추가\\s*안내\\s*사항', '참여\\s*전\\s*필수\\s*확인\\s*사항', '유의\\s*사항', '주의\\s*사항']);

    var keywords = [];
    var kwStop = /^(?:필수|선택|제목|본문|검색|해시|태그|키워드|작성|방법|예시|복사|블로그|인스타그램|인스타|유튜브|네이버|캠페인|미션|제공|내역|기간|안내|주의|확인|리뷰|후기|가이드|체험단|협찬|내돈내산|방문형|배송형|릴스|클립|기자단|제품|이벤트|광고|레뷰|미블|디너의여왕|강남맛집|서울오빠|revu|reviewpilot|dinnerqueen|mrblog|blog|naver)$/i;
    function addKeyword(rawKw) {
      var k = String(rawKw == null ? '' : rawKw).replace(/^#+/, '').replace(/^[\s\-·•*]+/, '').replace(/[.。]+$/, '').trim();
      k = k.replace(/\(.*?\)/g, '').replace(/（.*?）/g, '').replace(/\s+/g, ' ').trim();
      if (k.length < 2 || k.length > 24) return;
      if (/[:：]/.test(k)) return;
      if (kwStop.test(k)) return;
      if (!/[가-힣A-Za-z]/.test(k)) return;
      var key = k.replace(/\s+/g, '').toLowerCase();
      for (var q = 0; q < keywords.length; q++) {
        if (keywords[q].replace(/\s+/g, '').toLowerCase() === key) return;
      }
      if (keywords.length < 10) keywords.push(k);
    }
    function addKeywordList(rawText) {
      var t = norm(rawText);
      if (!t) return;
      var chunks = t.split(/[,，、·•\/|\n]+/);
      for (var ci = 0; ci < chunks.length; ci++) {
        var chunk = String(chunks[ci] || '').trim();
        if (!chunk) continue;
        if (chunk.indexOf('#') !== -1) {
          var hparts = chunk.split(/#/);
          for (var hp = 0; hp < hparts.length; hp++) addKeyword(hparts[hp]);
        } else {
          addKeyword(chunk);
        }
      }
    }

    var kwLabelSrc = '필수\\s*키워드|필수키워드|포함\\s*키워드|검색\\s*키워드|제목\\s*키워드|본문\\s*키워드|노출\\s*키워드|키워드|해시\\s*태그|해시태그';
    var m;
    // 1) "필수 키워드 : 제주 타이벡 감귤" 처럼 같은 줄에 콜론으로 이어지는 경우
    var kwInlineRe = new RegExp('(?:' + kwLabelSrc + ')\\s*[:：|]\\s*([^\\n]{2,160})', 'g');
    while ((m = kwInlineRe.exec(sourceText)) !== null && keywords.length < 10) {
      addKeywordList(m[1]);
    }
    // 2) "검색키워드" 처럼 라벨만 한 줄에 있고 값이 다음 줄에 있는 경우
    var kwLabelOnlyRe = new RegExp('^(?:' + kwLabelSrc + ')\\s*$');
    var kwLineArr = sourceText.split(/\n/);
    var anyLabelRe = new RegExp('^(?:' + kwLabelSrc + ')|[:：]');
    for (var kli = 0; kli < kwLineArr.length && keywords.length < 10; kli++) {
      var kln = norm(kwLineArr[kli]);
      if (!kwLabelOnlyRe.test(kln)) continue;
      for (var klj = kli + 1; klj < kwLineArr.length && klj <= kli + 2; klj++) {
        var knxt = norm(kwLineArr[klj]);
        if (!knxt) continue;
        if (anyLabelRe.test(knxt)) break;
        addKeywordList(knxt);
        break;
      }
    }
    // 키워드 박스에서 추가 수집 (라벨 없이 칩/버튼으로 렌더링된 경우)
    for (var eb2 = 0; eb2 < extraParts.length && keywords.length < 10; eb2++) {
      var box = extraParts[eb2];
      if (box.length > 160 || /[:：]/.test(box)) continue;
      if (/#/.test(box) || /,|、|·/.test(box)) addKeywordList(box);
    }
    var tagRe = /#([가-힣A-Za-z0-9_]{2,20})/g;
    while ((m = tagRe.exec(sourceText)) !== null && keywords.length < 10) addKeyword(m[1]);
    var titleAndDesc = title + ' ' + description;
    while ((m = tagRe.exec(titleAndDesc)) !== null && keywords.length < 10) addKeyword(m[1]);

    // 미션 안의 글자수·사진/영상/해시태그 개수 힌트
    var hints = [];
    var hintPatterns = [/(\d[\d,]*)\s*자\s*(?:이상|↑|~|미만)/g, /(?:사진|이미지)\s*(\d+)\s*장/g, /(?:영상|동영상)\s*(\d+)\s*개/g, /(?:해시태그|태그)\s*(\d+)\s*개/g];
    for (var hi = 0; hi < hintPatterns.length; hi++) {
      var hm;
      while ((hm = hintPatterns[hi].exec(sourceText)) !== null && hints.length < 8) {
        var hint = norm(hm[0]);
        if (hints.indexOf(hint) === -1) hints.push(hint);
      }
    }

    return {
      ok: true,
      url: url,
      host: host,
      site: site,
      platformLabel: platformLabel,
      title: title,
      cleanTitle: cleanTitle,
      description: description,
      selection: sel,
      text: sourceText.slice(0, 8000),
      keywords: keywords.slice(0, 8),
      brand: brand,
      offer: offer,
      mission: mission,
      visit: visit,
      extra: extra,
      hints: hints.slice(0, 6)
    };
  }

  function cleanProductName(raw) {
    var s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:\[[^\]]{1,14}\]\s*)+/, '');
    s = s.replace(/\s*[-|–—:]\s*(?:네이버\s*블로그|NAVER|레뷰|REVU|강남맛집|디너의여왕|서울오빠|서울오빠\s*체험단|미블|애드픽|링블|포블로그)\s*$/i, '');
    s = s.replace(/\s*(?:캠페인|체험단)\s*$/i, '');
    s = s.replace(/\s+\d+\s*차\s*$/i, '');
    s = s.replace(/^[\"'“”‘’]+|[\"'“”‘’]+$/g, '');
    s = s.trim();
    if (s.length > 70) s = s.slice(0, 69).trim() + '…';
    return s;
  }

  function excerptFromText(text, max) {
    var lines = String(text || '').split(/\n+/);
    var picked = [];
    var total = 0;
    for (var i = 0; i < lines.length; i++) {
      var l = String(lines[i] || '').replace(/\s+/g, ' ').trim();
      if (l.length < 12) continue;
      if (/^(로그인|회원가입|메뉴|홈|공지사항|이용약관|개인정보|고객센터|검색|뒤로가기|찜하기|공유하기)/.test(l)) continue;
      if (picked.indexOf(l) !== -1) continue;
      picked.push(l);
      total += l.length;
      if (total >= max || picked.length >= 5) break;
    }
    var out = picked.join(' ');
    if (out.length > max) out = out.slice(0, max).trim() + '…';
    return out;
  }

  function formatShortDue(iso) {
    if (!isValidISODate(iso)) return '';
    return iso.slice(5, 7) + '.' + iso.slice(8, 10);
  }

  function applyGuide(info) {
    var filled = [];

    // 0) 마감일 · 제공 가치 자동 감지 (v0.4.0)
    var fullText = ((info.selection ? info.selection + '\n' : '') + (info.text || ''));
    var due = '';
    var offerValue = 0;
    try {
      if (Gen.extractDueDate) due = Gen.extractDueDate(fullText) || '';
      if (Gen.extractOfferValue) {
        offerValue = Gen.extractOfferValue(info.offer || '');
        if (!offerValue) offerValue = Gen.extractOfferValue(fullText);
      }
    } catch (eMeta) { due = ''; offerValue = 0; }
    guideMeta = { due: due, value: offerValue };

    // 1) 업체/상품명
    var productGuess = cleanProductName(info.brand || info.cleanTitle || info.title || '');
    if (productGuess) {
      if ($('product').value.trim() !== productGuess) {
        $('product').value = productGuess;
        flashEl($('product'));
        filled.push('업체명');
      }
      state.inputs.product = $('product').value;
      clearProductError();
    }

    // 2) 필수 키워드
    var kwList = (info.keywords || []).filter(function (k) { return k && k.length >= 2; }).slice(0, 8);
    if (kwList.length) {
      $('keywords').value = kwList.join(', ');
      state.inputs.keywords = $('keywords').value;
      renderKeywordPreview();
      flashEl($('keywords'));
      filled.push('키워드 ' + kwList.length + '개');
    }

    // 3) 방문/사용 포인트 (제공 내역 · 미션 · 방문/예약 · 안내 · 힌트)
    var parts = [];
    function pushPart(label, value) {
      var v = String(value || '').replace(/\s+/g, ' ').trim();
      if (!v) return;
      for (var pi = 0; pi < parts.length; pi++) {
        if (parts[pi].indexOf(v) !== -1) return;
      }
      parts.push(label + v);
    }
    if (info.offer) pushPart('제공 내역: ', info.offer);
    if (info.mission) pushPart('참여 포인트: ', info.mission);
    if (info.hints && info.hints.length) pushPart('미션 힌트: ', info.hints.join(', '));
    if (info.visit) pushPart('방문/예약: ', info.visit);
    if (info.extra) pushPart('안내: ', info.extra);
    if (info.selection && info.selection.length >= 10) pushPart('선택한 문구: ', info.selection);
    else if (info.description && info.description.length >= 15 && !info.offer && !info.mission && !info.visit) pushPart('', info.description);
    if (!parts.length) {
      var ex = excerptFromText(info.text, 280);
      if (ex) parts.push(ex);
    }
    var noteText = parts.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1100);
    if (noteText) {
      var notesEl = $('notes');
      var existing = notesEl.value.trim();
      var head = noteText.slice(0, 24);
      if (!existing) notesEl.value = noteText;
      else if (existing.indexOf(head) === -1) notesEl.value = (existing + '\n' + noteText).slice(0, 1200);
      state.inputs.notes = notesEl.value;
      flashEl(notesEl);
      filled.push('포인트 메모');
    }

    if (due) filled.push('마감 ' + formatShortDue(due));
    if (offerValue) filled.push('제공 가치 ' + formatWon(offerValue));
    // 키워드 추천 칩은 새 가이드 기준으로 다시 시작
    subKeywordList = [];
    renderSubKeywordChips();

    // AI 모드 참고용 페이지 컨텍스트
    var platformName = info.platformLabel || info.site || info.host || '';
    state.sourceContext = {
      url: info.url || '',
      site: platformName,
      title: info.title || '',
      due: due,
      value: offerValue,
      text: ((info.selection ? info.selection + '\n' : '') + (info.text || '')).slice(0, 3000)
    };

    // 출처 표시
    var src = $('guideSource');
    src.innerHTML = '';
    src.classList.remove('hidden');
    var line1 = document.createElement('div');
    line1.textContent = '📋 ' + (platformName || '현재 페이지') + ' · ' + shortText(info.cleanTitle || info.title || '', 44);
    var line2 = document.createElement('small');
    line2.textContent = filled.length ? (filled.join(', ') + ' 자동 입력 완료') : '자동으로 채울 내용을 찾지 못했어요 — 직접 입력해 주세요';
    if (!kwList.length) line2.textContent += ' · 키워드는 페이지에서 못 찾았어요';
    src.appendChild(line1);
    src.appendChild(line2);
    if (due || offerValue) {
      var line3 = document.createElement('small');
      line3.className = 'guide-meta';
      var metaBits = [];
      if (due) metaBits.push('🗓️ 마감 ' + due);
      if (offerValue) metaBits.push('💰 제공 가치 ' + formatWon(offerValue));
      line3.textContent = metaBits.join(' · ') + ' — 보드에 저장하면 함께 기록돼요';
      src.appendChild(line3);

      // 정보 카드: 마감일·제공 가치를 바로 확인하고 필요하면 지울 수 있게 안내만 (값은 보드 저장 시 반영)
    }

    schedulePersist();
    if (filled.length) toast('가이드를 가져왔어요 (' + filled.join(', ') + ')');
    else toast('페이지를 읽었지만 자동으로 채울 내용이 없어요');
  }

  function explainScriptError(err) {
    var m = String(err && err.message ? err.message : err || '');
    if (/cannot be scripted|cannot access|permission|host permission|extensions gallery|chrome:\/\/|chrome-extension:\/\//i.test(m)) {
      return '이 페이지에서는 가이드를 읽을 수 없어요. 레뷰·네이버 블로그 같은 일반 웹페이지를 열고 다시 시도해 주세요. (페이지를 연 직후라면 브라우저 툴바의 ReviewPilot 아이콘을 한 번 눌러 주세요)';
    }
    return '가이드를 가져오지 못했어요: ' + m.slice(0, 100);
  }

  async function fetchGuide() {
    var btn = $('fetchGuideBtn');
    if (btn.disabled) return;
    btn.disabled = true;
    var origHtml = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span> 페이지 읽는 중...';
    try {
      var tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tabs || !tabs.length) tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') throw new Error('NO_TAB');
      var results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: rpGrabPageInfo
      });
      var info = results && results[0] ? results[0].result : null;
      if (!info || !info.ok) throw new Error('EMPTY');
      applyGuide(info);
    } catch (err) {
      var message = String(err && err.message ? err.message : '');
      if (message === 'NO_TAB' || /No tab/i.test(message)) {
        message = '활성 탭을 찾을 수 없어요. 페이지가 열린 탭에서 다시 시도해 주세요.';
      } else {
        message = explainScriptError(err);
      }
      showNotice(message, null, 'error');
      toast('가이드를 가져오지 못했어요');
    } finally {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }

  /* ------------------------------------------------------------------
   * 프리셋 (v0.3.0 — rp.presets)
   * ------------------------------------------------------------------ */
  function applyPresetById(id) {
    for (var i = 0; i < state.presets.length; i++) {
      var p = state.presets[i];
      if (p && p.id === id) {
        state.inputs.category = p.category;
        state.inputs.tone = p.tone;
        state.inputs.targetLength = p.targetLength;
        state.inputs.disclosure = p.disclosure;
        state.inputs.photoGuide = p.photoGuide !== false;
        state.inputs.styleSample = p.styleSample || '';
        fillForm();
        persistNow();
        toast('프리셋 「' + p.name + '」을 적용했어요');
        return;
      }
    }
  }

  function saveCurrentAsPreset() {
    var nameEl = $('presetName');
    var name = nameEl ? nameEl.value.trim().slice(0, 30) : '';
    if (!name) {
      toast('프리셋 이름을 입력해 주세요');
      if (nameEl) nameEl.focus();
      return;
    }
    var style = ($('styleSample') ? $('styleSample').value : (state.inputs.styleSample || '')).slice(0, 800);
    state.inputs.styleSample = style;
    var preset = {
      id: 'p_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 46656).toString(36),
      name: name,
      category: state.inputs.category || 'general',
      tone: state.inputs.tone || 'friendly',
      targetLength: state.inputs.targetLength || 1000,
      disclosure: state.inputs.disclosure || 'sponsor',
      photoGuide: state.inputs.photoGuide !== false,
      styleSample: style
    };
    var replaced = false;
    for (var i = 0; i < state.presets.length; i++) {
      if (state.presets[i] && state.presets[i].name === name) {
        preset.id = state.presets[i].id;
        state.presets[i] = preset;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      if (state.presets.length >= MAX_PRESETS) state.presets.shift();
      state.presets.push(preset);
    }
    savePresets();
    renderPresets();
    if ($('presetSelect')) $('presetSelect').value = preset.id;
    if ($('deletePresetBtn')) $('deletePresetBtn').disabled = false;
    if (nameEl) nameEl.value = '';
    toast(replaced ? '프리셋을 업데이트했어요' : '프리셋 「' + name + '」을 저장했어요');
  }

  function deleteSelectedPreset() {
    var sel = $('presetSelect');
    var id = sel ? sel.value : '';
    if (!id) {
      toast('삭제할 프리셋을 선택해 주세요');
      return;
    }
    var before = state.presets.length;
    state.presets = state.presets.filter(function (p) { return p && p.id !== id; });
    if (state.presets.length === before) return;
    savePresets();
    renderPresets();
    toast('프리셋을 삭제했어요');
  }

  /* ------------------------------------------------------------------
   * 마감 보드 백업 · 복원 (v0.3.0 — JSON / CSV)
   * ------------------------------------------------------------------ */
  function readFileText(file) {
    if (!file) return Promise.resolve('');
    if (typeof file.text === 'function') return file.text();
    return new Promise(function (resolve, reject) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { reject(new Error('파일을 읽지 못했어요.')); };
        fr.readAsText(file);
      } catch (e) { reject(e); }
    });
  }

  function downloadFile(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) { /* noop */ }
      }, 1500);
      return true;
    } catch (e) {
      try {
        var a2 = document.createElement('a');
        a2.href = 'data:' + mime + ';charset=utf-8,' + encodeURIComponent(content);
        a2.download = filename;
        document.body.appendChild(a2);
        a2.click();
        document.body.removeChild(a2);
        return true;
      } catch (e2) {
        return false;
      }
    }
  }

  function exportBoardJson() {
    var payload = {
      app: 'ReviewPilot',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      campaignCount: state.campaigns.length,
      campaigns: state.campaigns
    };
    var ok = downloadFile('review-pilot-campaigns-' + todayKey() + '.json', JSON.stringify(payload, null, 2), 'application/json');
    toast(ok ? '마감 보드 JSON 백업을 내려받았어요 (' + state.campaigns.length + '건)' : '내보내기에 실패했어요');
  }

  function exportBoardCsv() {
    var csv = Gen.campaignsToCsv(state.campaigns);
    var ok = downloadFile('review-pilot-campaigns-' + todayKey() + '.csv', csv, 'text/csv');
    toast(ok ? '마감 보드 CSV를 내려받았어요 (' + state.campaigns.length + '건)' : '내보내기에 실패했어요');
  }

  async function importBoardFile(file) {
    if (!file) return;
    try {
      var text = await readFileText(file);
      var parsed = Gen.parseCampaignBackup(text);
      var incoming = sanitizeCampaigns(parsed);
      if (!incoming.length) {
        toast('가져올 캠페인이 없어요');
        return;
      }
      var existingIds = {};
      state.campaigns.forEach(function (c) { if (c && c.id) existingIds[c.id] = 1; });
      var added = 0;
      var skipped = 0;
      var now = Date.now();
      incoming.forEach(function (c, idx) {
        if (c.id && existingIds[c.id]) { skipped++; return; }
        if (!c.id) c.id = newCampaignId(now + idx);
        existingIds[c.id] = 1;
        state.campaigns.push(c);
        added++;
      });
      saveCampaigns();
      renderBoard();
      renderActiveCampaign();
      toast('캠페인 ' + added + '건을 가져왔어요' + (skipped ? ' (중복 ' + skipped + '건 건너뜀)' : ''));
    } catch (err) {
      toast('가져오기에 실패했어요: ' + (err && err.message ? String(err.message).slice(0, 60) : '파일 형식을 확인해 주세요'));
    }
  }

  /* ------------------------------------------------------------------
   * 이벤트 바인딩
   * ------------------------------------------------------------------ */
  function bindEvents() {
    // 탭 · 헤더
    qsa('.tab').forEach(function (t) {
      t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
    });
    $('themeToggle').addEventListener('click', cycleTheme);
    $('goWriteBtn').addEventListener('click', function () { switchTab('write'); });

    // 가이드 가져오기 · 보드에 저장
    $('fetchGuideBtn').addEventListener('click', fetchGuide);
    $('saveToBoardBtn').addEventListener('click', saveToBoard);

    // 마감 보드
    $('boardAddBtn').addEventListener('click', function () { openBoardModal(null); });
    $('boardEmptyAddBtn').addEventListener('click', function () { openBoardModal(null); });
    $('boardList').addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var toggle = target.closest('[data-board-toggle]');
      if (toggle) { toggleCampaignDone(toggle.getAttribute('data-board-toggle')); return; }
      var write = target.closest('[data-board-write]');
      if (write) { startCampaignDraft(write.getAttribute('data-board-write')); return; }
      var edit = target.closest('[data-board-edit]');
      if (edit) openBoardModal(findCampaign(edit.getAttribute('data-board-edit')));
    });
    qsa('.board-pill').forEach(function (p) {
      p.addEventListener('click', function () { setBoardFilter(p.getAttribute('data-filter')); });
    });
    $('boardExportJsonBtn').addEventListener('click', exportBoardJson);
    $('boardExportCsvBtn').addEventListener('click', exportBoardCsv);
    $('boardImportBtn').addEventListener('click', function () {
      var f = $('boardImportFile');
      if (f) f.click();
    });
    $('boardImportFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      var input = this;
      if (f) {
        Promise.resolve(importBoardFile(f)).then(function () { try { input.value = ''; } catch (e) { /* noop */ } });
      }
    });

    // 보드 모달
    $('boardModalClose').addEventListener('click', closeBoardModal);
    $('boardCancelBtn').addEventListener('click', closeBoardModal);
    $('boardSaveBtn').addEventListener('click', saveBoardModal);
    $('boardDeleteBtn').addEventListener('click', deleteBoardModal);
    $('boardModal').addEventListener('click', function (e) {
      if (e.target === $('boardModal')) closeBoardModal();
    });
    $('cTitle').addEventListener('input', function () {
      if (this.value.trim()) clearCTitleError();
    });
    $('cTitle').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        saveBoardModal();
      }
    });

    // 활성 캠페인 바
    $('activeCampaignDoneBtn').addEventListener('click', markActiveCampaignDone);
    $('activeCampaignClearBtn').addEventListener('click', clearActiveCampaign);

    // 알림 배너
    $('noticeClose').addEventListener('click', hideNotice);
    $('noticeAction').addEventListener('click', function () {
      var fn = noticeActionFn;
      hideNotice();
      if (fn) fn();
    });

    // 폼 제출 / 재생성
    $('draftForm').addEventListener('submit', function (e) {
      e.preventDefault();
      generate();
    });
    $('regenerateBtn').addEventListener('click', function () {
      if (state.generating) return;
      generate({ fromOutput: true });
    });

    // 텍스트 입력
    $('product').addEventListener('input', function () {
      state.inputs.product = this.value;
      if (this.value.trim()) clearProductError();
      schedulePersist();
    });
    $('notes').addEventListener('input', function () {
      state.inputs.notes = this.value;
      schedulePersist();
    });
    $('keywords').addEventListener('input', function () {
      state.inputs.keywords = this.value;
      renderKeywordPreview();
      renderSubKeywordChips();
      schedulePersist();
    });

    // 연관 서브 키워드 추천 (v0.4.0)
    if ($('subKeywordBtn')) $('subKeywordBtn').addEventListener('click', generateSubKeywords);
    if ($('subKeywordChips')) {
      $('subKeywordChips').addEventListener('click', function (e) {
        var target = e.target;
        var chip = target && target.closest ? target.closest('[data-subkw]') : null;
        if (!chip || chip.disabled) return;
        addSubKeyword(chip.getAttribute('data-subkw'));
      });
    }

    // 세그먼트 컨트롤
    bindSegmented('channel', function (v) {
      if (CHANNELS.indexOf(v) === -1) return;
      state.inputs.channel = v;
      syncSegmented('channel', v);
      schedulePersist();
    });
    bindSegmented('targetLength', function (v) {
      state.inputs.targetLength = parseInt(v, 10) || 1000;
      syncSegmented('targetLength', state.inputs.targetLength);
      schedulePersist();
    });
    bindSegmented('disclosure', function (v) {
      if (v !== 'sponsor' && v !== 'self' && v !== 'none') return;
      state.inputs.disclosure = v;
      syncSegmented('disclosure', v);
      schedulePersist();
    });
    bindSegmented('tone', function (v) {
      if (!Gen.TONES || !Gen.TONES[v]) return;
      state.inputs.tone = v;
      syncSegmented('tone', v);
      schedulePersist();
    });
    bindSegmented('photoGuide', function (v) {
      state.inputs.photoGuide = v !== 'off';
      syncSegmented('photoGuide', state.inputs.photoGuide ? 'on' : 'off');
      schedulePersist();
    });
    if ($('categorySelect')) {
      $('categorySelect').addEventListener('change', function () {
        if (!Gen.CATEGORIES || !Gen.CATEGORIES[this.value]) return;
        state.inputs.category = this.value;
        schedulePersist();
      });
    }
    if ($('styleSample')) {
      $('styleSample').addEventListener('input', function () {
        state.inputs.styleSample = this.value.slice(0, 800);
        schedulePersist();
      });
    }
    if ($('presetSelect')) {
      $('presetSelect').addEventListener('change', function () {
        var delBtn = $('deletePresetBtn');
        if (delBtn) delBtn.disabled = !this.value;
        if (this.value) applyPresetById(this.value);
      });
    }
    if ($('savePresetBtn')) $('savePresetBtn').addEventListener('click', saveCurrentAsPreset);
    if ($('deletePresetBtn')) $('deletePresetBtn').addEventListener('click', deleteSelectedPreset);
    if ($('standardDisclosureBtn')) $('standardDisclosureBtn').addEventListener('click', fixDisclosure);
    if ($('insertBlogBtn')) $('insertBlogBtn').addEventListener('click', insertIntoNaverBlog);
    bindSegmented('modeSwitch', function (v) { setMode(v); });
    bindSegmented('settingMode', function (v) { setMode(v); });
    bindSegmented('settingProvider', function (v) {
      if (v !== 'openai' && v !== 'gemini') return;
      state.settings.provider = v;
      saveSettings();
      renderSettings();
      renderModeBar();
    });

    // 결과 편집 (실시간 체크리스트 갱신)
    $('blogBody').addEventListener('input', function () {
      if (!state.output || !state.output.result) return;
      state.output.result.blogBody = this.value;
      updateChecklist();
      schedulePersist();
    });
    $('instagram').addEventListener('input', function () {
      if (!state.output || !state.output.result) return;
      state.output.result.instagram = this.value;
      updateChecklist();
      schedulePersist();
    });
    $('shortsText').addEventListener('input', function () {
      if (!state.output || !state.output.result) return;
      var r = state.output.result;
      if (!r.shorts) r.shorts = { hook: '', cuts: [], text: '' };
      r.shorts.text = this.value;
      updateChecklist();
      schedulePersist();
    });
    $('titlesList').addEventListener('input', function (e) {
      if (!state.output || !state.output.result) return;
      var el = e.target;
      if (!el || !el.classList || !el.classList.contains('title-text')) return;
      var idx = parseInt(el.getAttribute('data-title-index'), 10);
      if (isNaN(idx)) return;
      state.output.result.titles[idx] = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      updateChecklist();
      schedulePersist();
    });

    // 복사 버튼 (위임)
    document.addEventListener('click', function (e) {
      var target = e.target;
      var btn = target && target.closest ? target.closest('[data-copy]') : null;
      if (!btn) return;
      var kind = btn.getAttribute('data-copy');
      if (kind === 'blogRich') {
        copyBlogRich(btn);
        return;
      }
      var idx = btn.getAttribute('data-title-index');
      copyText(getCopyText(kind, idx), btn, kind);
    });

    // 히스토리
    $('historyList').addEventListener('click', handleHistoryClick);
    if ($('historySearch')) {
      $('historySearch').addEventListener('input', function () {
        historyQuery = this.value || '';
        renderHistory();
      });
    }
    if ($('historyPinnedOnly')) {
      $('historyPinnedOnly').addEventListener('change', function () {
        historyPinnedOnly = !!this.checked;
        renderHistory();
      });
    }
    $('clearHistoryBtn').addEventListener('click', function () {
      armButton(this, '전체 삭제', '한 번 더 누르면 삭제', function () {
        state.history = [];
        historyQuery = '';
        historyPinnedOnly = false;
        if ($('historySearch')) $('historySearch').value = '';
        if ($('historyPinnedOnly')) $('historyPinnedOnly').checked = false;
        saveHistory();
        renderHistory();
        toast('히스토리를 모두 비웠어요');
      });
    });

    // 설정
    $('apiKeyInput').addEventListener('input', function () {
      var provider = state.settings.provider;
      state.settings.apiKeys[provider] = this.value;
      scheduleSettingsSave();
      renderModeBar();
    });
    $('toggleKeyBtn').addEventListener('click', function () {
      var input = $('apiKeyInput');
      if (input.type === 'password') {
        input.type = 'text';
        this.textContent = '🙈';
      } else {
        input.type = 'password';
        this.textContent = '👁';
      }
    });
    $('modelSelect').addEventListener('change', function () {
      var provider = state.settings.provider;
      state.settings.models[provider] = this.value;
      saveSettings();
      renderModeBar();
    });
    $('saveSettingsBtn').addEventListener('click', function () {
      var provider = state.settings.provider;
      state.settings.apiKeys[provider] = $('apiKeyInput').value.trim();
      state.settings.models[provider] = $('modelSelect').value;
      saveSettings();
      renderSettings();
      renderModeBar();
      if (state.settings.mode === 'ai') hideNotice();
      toast('설정이 저장됐어요 ✓');
    });
    $('resetAllBtn').addEventListener('click', function () {
      armButton(this, '모든 데이터 초기화', '한 번 더 누르면 초기화', resetAllData);
    });
  }

  /* ------------------------------------------------------------------
   * 초기화
   * ------------------------------------------------------------------ */
  async function loadAll() {
    var data = {};
    try {
      data = await safeGet([STORAGE.settings, STORAGE.usage, STORAGE.state, STORAGE.history, STORAGE.campaigns, STORAGE.presets]);
    } catch (e) {
      data = {};
    }
    state.settings = mergeSettings(data[STORAGE.settings]);
    var u = data[STORAGE.usage];
    if (u && typeof u === 'object' && typeof u.date === 'string') {
      state.usage = { date: u.date, aiCount: Math.max(0, Number(u.aiCount) || 0) };
    } else {
      state.usage = { date: '', aiCount: 0 };
    }
    state.campaigns = sanitizeCampaigns(data[STORAGE.campaigns]);
    state.presets = sanitizePresets(data[STORAGE.presets]);
    var saved = data[STORAGE.state];
    if (saved && typeof saved === 'object') {
      state.inputs = mergeInputs(saved.inputs);
      if (saved.output && saved.output.result) state.output = saved.output;
      if (saved.sourceContext && typeof saved.sourceContext === 'object') state.sourceContext = saved.sourceContext;
      if (typeof saved.activeTab === 'string' && TAB_NAMES.indexOf(saved.activeTab) !== -1) state.activeTab = saved.activeTab;
      if (typeof saved.seed === 'number' && isFinite(saved.seed)) state.seed = saved.seed;
      if (typeof saved.activeCampaignId === 'string' && findCampaign(saved.activeCampaignId)) {
        state.activeCampaignId = saved.activeCampaignId;
      }
    }
    state.history = sanitizeHistory(data[STORAGE.history]);
  }

  async function init() {
    await loadAll();
    applyTheme();
    fillForm();
    bindEvents();
    syncBoardFilterPills();
    renderPresets();
    renderModeBar();
    renderResult();
    renderHistory();
    renderBoard();
    renderSettings();
    renderUsage();
    var startTab = state.activeTab || 'write';
    if (startTab === 'result' && !state.output) startTab = 'write';
    switchTab(startTab, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
