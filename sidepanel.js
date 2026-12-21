/*!
 * ReviewPilot (리뷰파일럿) — sidepanel.js  v0.2.0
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
    campaigns: 'rp.campaigns'
  };
  var MAX_HISTORY = 10;
  var CHANNELS = ['네이버 블로그', '인스타 · 스레드', '쇼츠 · 릴스'];
  var BOARD_FILTERS = ['all', 'todo', 'done'];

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
    tone: 'friendly'
  };

  var state = {
    settings: clone(DEFAULT_SETTINGS),
    usage: { date: '', aiCount: 0 },
    inputs: clone(DEFAULT_INPUTS),
    output: null,
    history: [],
    campaigns: [],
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
    return d;
  }

  function sanitizeHistory(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    for (var i = 0; i < raw.length && out.length < MAX_HISTORY; i++) {
      var e = raw[i];
      if (!e || typeof e !== 'object' || !e.result || !e.result.blogBody) continue;
      out.push(e);
    }
    return out;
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

  function fillForm() {
    $('product').value = state.inputs.product || '';
    $('notes').value = state.inputs.notes || '';
    $('keywords').value = state.inputs.keywords || '';
    syncSegmented('channel', state.inputs.channel || CHANNELS[0]);
    syncSegmented('targetLength', state.inputs.targetLength);
    syncSegmented('disclosure', state.inputs.disclosure);
    syncSegmented('tone', state.inputs.tone);
    renderKeywordPreview();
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
      tone: state.inputs.tone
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

  function renderBoard() {
    var all = sortedCampaigns();
    var pending = all.filter(function (c) { return !c.done; });
    var done = all.filter(function (c) { return c.done; });
    var totalValue = all.reduce(function (sum, c) { return sum + (Number(c.value) || 0); }, 0);

    var tabBadge = $('boardCount');
    if (tabBadge) tabBadge.textContent = String(pending.length);
    if ($('boardPendingCount')) $('boardPendingCount').textContent = String(pending.length);
    if ($('boardDoneCount')) $('boardDoneCount').textContent = done.length + '건';
    if ($('boardTotalValue')) $('boardTotalValue').textContent = formatWon(totalValue);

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
    if (existing && !existing.done) {
      existing.title = product.slice(0, 80);
      existing.keywords = keywords.slice(0, 200);
      existing.note = notes.slice(0, 1200);
      existing.channel = channel;
      if (platform && !existing.platform) existing.platform = platform;
      existing.updatedAt = Date.now();
      saveCampaigns();
      renderBoard();
      renderActiveCampaign();
      toast('「' + shortText(existing.title, 18) + '」 보드 정보를 업데이트했어요');
      return;
    }
    var now = Date.now();
    var c = {
      id: newCampaignId(now),
      title: product.slice(0, 80),
      due: '',
      channel: channel,
      platform: platform,
      value: 0,
      keywords: keywords.slice(0, 200),
      note: notes.slice(0, 1200),
      done: false,
      createdAt: now,
      updatedAt: now
    };
    state.campaigns.push(c);
    state.activeCampaignId = c.id;
    saveCampaigns();
    persistNow();
    renderBoard();
    renderActiveCampaign();
    toast('마감 보드에 저장했어요 — 마감일·제공 가치는 보드 탭에서 입력하세요');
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
    if (['blogBody', 'instagram', 'shorts', 'titles', 'hashtags', 'title', 'shortsHook'].indexOf(kind) === -1) return;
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
    state.history = [entry].concat(state.history.filter(function (h) { return h && h.id !== entry.id; })).slice(0, MAX_HISTORY);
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

  /* ------------------------------------------------------------------
   * 히스토리
   * ------------------------------------------------------------------ */
  function makeSep() {
    var s = document.createElement('span');
    s.className = 'meta-sep';
    s.textContent = '·';
    return s;
  }

  function renderHistory() {
    $('historyCount').textContent = String(state.history.length);
    var list = $('historyList');
    list.innerHTML = '';
    if (!state.history.length) {
      $('historyEmpty').classList.remove('hidden');
      return;
    }
    $('historyEmpty').classList.add('hidden');
    state.history.forEach(function (entry) {
      if (!entry || !entry.result) return;
      var info = Gen.analyzeDraft(entry.result, entry.inputs || {});
      var item = document.createElement('div');
      item.className = 'history-item';
      item.setAttribute('data-id', entry.id || '');

      var top = document.createElement('div');
      top.className = 'history-top';
      var h = document.createElement('h4');
      h.className = 'history-title';
      h.textContent = (entry.result.titles && entry.result.titles[0]) || (entry.inputs && entry.inputs.product) || '제목 없음';
      top.appendChild(h);
      item.appendChild(top);

      var meta = document.createElement('div');
      meta.className = 'history-meta';
      var isAi = entry.result.meta && entry.result.meta.mode === 'ai';
      var chip = document.createElement('span');
      chip.className = 'chip ' + (isAi ? 'chip-ai' : 'chip-accent');
      chip.textContent = isAi ? '✨ AI' : '로컬';
      meta.appendChild(chip);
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

  function handleHistoryClick(e) {
    var target = e.target;
    var btn = target && target.closest ? target.closest('[data-history-action]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var action = btn.getAttribute('data-history-action');
    if (action === 'load') loadHistory(id);
    else if (action === 'delete') deleteHistory(id);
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
      var p = chrome.storage.local.remove([STORAGE.settings, STORAGE.usage, STORAGE.state, STORAGE.history, STORAGE.campaigns]);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) { /* noop */ }
    state.settings = clone(DEFAULT_SETTINGS);
    state.usage = { date: '', aiCount: 0 };
    state.inputs = clone(DEFAULT_INPUTS);
    state.output = null;
    state.history = [];
    state.campaigns = [];
    state.activeCampaignId = null;
    state.boardFilter = 'all';
    state.sourceContext = null;
    state.seed = 1;
    closeBoardModal();
    syncBoardFilterPills();
    applyTheme();
    fillForm();
    renderModeBar();
    renderResult();
    renderHistory();
    renderBoard();
    renderSettings();
    renderUsage();
    $('guideSource').classList.add('hidden');
    hideNotice();
    setGenerating(false);
    switchTab('write');
    toast('모든 데이터를 초기화했어요');
  }

  /* ------------------------------------------------------------------
   * 현재 페이지 가이드 가져오기
   *   ※ 아래 함수는 chrome.scripting.executeScript로 직렬화되어 페이지에 주입됩니다.
   *     바깥 스코프의 어떤 변수/함수도 참조하면 안 됩니다. (완전히 독립적으로 작성)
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

    var sel = '';
    try { sel = window.getSelection ? String(window.getSelection()) : ''; } catch (e) { sel = ''; }
    sel = norm(sel).slice(0, 4000);

    var title = norm(document.title || '');
    var host = location.hostname.replace(/^www\./, '');
    var site = norm(metaContent('meta[property="og:site_name"]')) || host;
    var description = norm(metaContent('meta[name="description"]') || metaContent('meta[property="og:description"]'));
    var url = location.href;

    var root = null;
    try {
      root = document.querySelector('main, article, [role="main"], #content, .content, .campaign-detail, .detail-content, .post-content, .se-main-container');
    } catch (e) { root = null; }
    if (!root) root = document.body;
    var raw = '';
    if (root) raw = typeof root.innerText === 'string' ? root.innerText : String(root.textContent || '');
    if (!raw && document.body) raw = String(document.body.textContent || '');

    var lines = raw.split(/\n+/);
    var clean = [];
    var seen = {};
    for (var i = 0; i < lines.length && clean.length < 240; i++) {
      var line = norm(lines[i]);
      if (!line) continue;
      if (seen[line] && line.length < 30) continue;
      seen[line] = 1;
      clean.push(line);
    }
    var fullText = clean.join('\n');

    // 제목에서 사이트명 꼬리 제거 (예: "캠페인명 | 레뷰", "글제목 : 네이버 블로그")
    var cleanTitle = title;
    var parts = title.split(/\s+[-|–—:]\s+/);
    if (parts.length > 1) {
      var best = parts[0];
      for (var p = 1; p < parts.length; p++) {
        if (parts[p].length > best.length && parts[p].length < 80) best = parts[p];
      }
      cleanTitle = best;
    }
    cleanTitle = cleanTitle.replace(/^\[[^\]]{1,12}\]\s*/, '').trim();

    var sourceText = (sel ? sel + '\n' : '') + fullText;
    if (sourceText.length > 9000) sourceText = sourceText.slice(0, 9000);

    function findLabel(labels) {
      for (var li = 0; li < labels.length; li++) {
        var re = new RegExp(labels[li] + '\\s*[:：]?\\s*([^\\n]{2,240})');
        var mm = sourceText.match(re);
        if (mm && mm[1]) {
          var v = norm(mm[1]);
          if (v.length >= 2) return v.slice(0, 200);
        }
      }
      return '';
    }

    var brand = findLabel(['업체명', '업체\\s*명', '상품명', '캠페인명', '브랜드명', '제공\\s*업체']);
    var offer = findLabel(['제공\\s*내역', '제공\\s*내용', '제공\\s*품목', '제공\\s*물품', '제공품', '제공\\s*혜택']);
    var mission = findLabel(['방문\\s*후기\\s*포인트', '참여\\s*포인트', '작성\\s*가이드', '참여\\s*내용', '요청\\s*사항', '미션', '후기\\s*포인트']);

    var keywords = [];
    function addKeyword(rawKw) {
      var k = String(rawKw == null ? '' : rawKw).replace(/^#+/, '').replace(/^[\s\-·•*]+/, '').replace(/[.。]+$/, '').trim();
      k = k.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
      if (k.length < 2 || k.length > 24) return;
      var key = k.replace(/\s+/g, '').toLowerCase();
      for (var q = 0; q < keywords.length; q++) {
        if (keywords[q].replace(/\s+/g, '').toLowerCase() === key) return;
      }
      if (keywords.length < 10) keywords.push(k);
    }

    var kwRe = /(?:필수\s*키워드|필수키워드|포함\s*키워드|키워드|해시\s*태그|해시태그)\s*(?:[:：]|\n)\s*([^\n]{2,140})/g;
    var m;
    while ((m = kwRe.exec(sourceText)) !== null && keywords.length < 10) {
      var kparts = m[1].split(/[,，、·•\/|]+/);
      for (var kp = 0; kp < kparts.length && keywords.length < 10; kp++) addKeyword(kparts[kp]);
    }
    var tagRe = /#([가-힣A-Za-z0-9_]{2,20})/g;
    while ((m = tagRe.exec(sourceText)) !== null && keywords.length < 10) addKeyword(m[1]);
    var titleAndDesc = title + ' ' + description;
    while ((m = tagRe.exec(titleAndDesc)) !== null && keywords.length < 10) addKeyword(m[1]);

    return {
      ok: true,
      url: url,
      host: host,
      site: site,
      title: title,
      cleanTitle: cleanTitle,
      description: description,
      selection: sel,
      text: sourceText.slice(0, 6000),
      keywords: keywords.slice(0, 8),
      brand: brand,
      offer: offer,
      mission: mission
    };
  }

  function cleanProductName(raw) {
    var s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:\[[^\]]{1,12}\]\s*)+/, '');
    s = s.replace(/\s*[-|–—:]\s*(?:네이버\s*블로그|NAVER|레뷰|REVU|강남맛집|디너의여왕|서울오빠|애드픽|링블|포블로그)\s*$/i, '');
    s = s.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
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

  function applyGuide(info) {
    var filled = [];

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

    // 3) 방문/사용 포인트
    var parts = [];
    if (info.offer) parts.push('제공 내역: ' + info.offer);
    if (info.mission) parts.push('참여 포인트: ' + info.mission);
    if (info.selection && info.selection.length >= 10) parts.push('선택한 문구: ' + info.selection);
    else if (info.description && info.description.length >= 15 && !info.offer && !info.mission) parts.push(info.description);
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

    // AI 모드 참고용 페이지 컨텍스트
    state.sourceContext = {
      url: info.url || '',
      site: info.site || info.host || '',
      title: info.title || '',
      text: ((info.selection ? info.selection + '\n' : '') + (info.text || '')).slice(0, 3000)
    };

    // 출처 표시
    var src = $('guideSource');
    src.innerHTML = '';
    src.classList.remove('hidden');
    var line1 = document.createElement('div');
    line1.textContent = '📋 ' + (info.site || info.host || '현재 페이지') + ' · ' + shortText(info.title || info.cleanTitle || '', 44);
    var line2 = document.createElement('small');
    line2.textContent = filled.length ? (filled.join(', ') + ' 자동 입력 완료') : '자동으로 채울 내용을 찾지 못했어요 — 직접 입력해 주세요';
    if (!kwList.length) line2.textContent += ' · 키워드는 페이지에서 못 찾았어요';
    src.appendChild(line1);
    src.appendChild(line2);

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
      schedulePersist();
    });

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
      var idx = btn.getAttribute('data-title-index');
      copyText(getCopyText(kind, idx), btn, kind);
    });

    // 히스토리
    $('historyList').addEventListener('click', handleHistoryClick);
    $('clearHistoryBtn').addEventListener('click', function () {
      armButton(this, '전체 삭제', '한 번 더 누르면 삭제', function () {
        state.history = [];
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
      data = await safeGet([STORAGE.settings, STORAGE.usage, STORAGE.state, STORAGE.history, STORAGE.campaigns]);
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
