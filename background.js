/* ReviewPilot (리뷰파일럿) — background service worker  v0.5.0
 * 1) 확장 아이콘을 클릭하면 사이드 패널이 열리도록 설정합니다.
 * 2) 마감 보드(rp.campaigns)를 읽어 오늘/내일 마감(D-0·D-1) 미완료 캠페인 수를
 *    확장 아이콘 배지로 표시합니다. (chrome.action API — 추가 권한 없음)
 */
(function () {
  'use strict';

  function enableOpenOnActionClick() {
    if (!chrome.sidePanel || !chrome.sidePanel.setPanelBehavior) return;
    try {
      var result = chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
      if (result && typeof result.catch === 'function') {
        result.catch(function (err) {
          console.warn('[ReviewPilot] setPanelBehavior 실패:', err);
        });
      }
    } catch (err) {
      console.warn('[ReviewPilot] setPanelBehavior 오류:', err);
    }
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function parseIsoDateOnly(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s == null ? '' : s));
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    var d = new Date(y, mo - 1, da);
    if (isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
    return d;
  }

  /* 오늘/내일(D-0·D-1) 마감 미완료 개수 — generator.js computeBadgeInfo와 동일 규칙 */
  function computeUrgent(campaigns) {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var urgent = 0;
    if (!Array.isArray(campaigns)) return 0;
    for (var i = 0; i < campaigns.length; i++) {
      var c = campaigns[i];
      if (!c || typeof c !== 'object' || c.done) continue;
      var d = parseIsoDateOnly(c.due);
      if (!d) continue;
      var diff = Math.round((d.getTime() - today.getTime()) / 86400000);
      if (diff === 0 || diff === 1) urgent++;
    }
    return urgent;
  }

  function applyBadge(campaigns) {
    try {
      if (!chrome.action || !chrome.action.setBadgeText) return;
      var urgent = computeUrgent(campaigns);
      var text = urgent > 0 ? (urgent > 99 ? '99+' : String(urgent)) : '';
      var p = chrome.action.setBadgeText({ text: text });
      if (p && typeof p.catch === 'function') p.catch(function () {});
      if (chrome.action.setBadgeBackgroundColor) {
        var p2 = chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
        if (p2 && typeof p2.catch === 'function') p2.catch(function () {});
      }
      if (chrome.action.setTitle) {
        var title = urgent > 0
          ? 'ReviewPilot — 오늘·내일 마감 ' + urgent + '건'
          : 'ReviewPilot 열기 — 리뷰 원고 생성';
        var p3 = chrome.action.setTitle({ title: title });
        if (p3 && typeof p3.catch === 'function') p3.catch(function () {});
      }
    } catch (err) {
      /* 배지 실패가 확장 동작을 막지 않도록 */
    }
  }

  function refreshBadgeFromStorage() {
    try {
      if (!chrome.storage || !chrome.storage.local || !chrome.storage.local.get) return;
      chrome.storage.local.get(['rp.campaigns'], function (items) {
        var campaigns = items && items['rp.campaigns'];
        applyBadge(Array.isArray(campaigns) ? campaigns : []);
      });
    } catch (err) {
      /* noop */
    }
  }

  // 설치/업데이트 시점에 설정 (서비스 워커가 새로 깨어날 때마다 다시 보장)
  chrome.runtime.onInstalled.addListener(function () {
    enableOpenOnActionClick();
    refreshBadgeFromStorage();
  });

  chrome.runtime.onStartup.addListener(function () {
    enableOpenOnActionClick();
    refreshBadgeFromStorage();
  });

  // storage.onChanged — 캠페인이 바뀌면 사이드 패널 없이도 배지 갱신 (추가 권한 불필요)
  try {
    if (chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(function (changes, areaName) {
        if (areaName !== 'local' || !changes || !changes['rp.campaigns']) return;
        var next = changes['rp.campaigns'].newValue;
        applyBadge(Array.isArray(next) ? next : []);
      });
    }
  } catch (err) {
    /* noop */
  }

  // 서비스 워커 기동 시에도 즉시 적용
  enableOpenOnActionClick();
  refreshBadgeFromStorage();

  // 액션 클릭 시(패널이 이미 열려 있거나 setPanelBehavior가 아직 적용되지 않은 경우를 위한 안전장치)
  if (chrome.action && chrome.action.onClicked) {
    chrome.action.onClicked.addListener(function (tab) {
      enableOpenOnActionClick();
      if (tab && typeof tab.windowId === 'number' && chrome.sidePanel.open) {
        try {
          var p = chrome.sidePanel.open({ windowId: tab.windowId });
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (e) { /* sidePanel이 이미 열려 있으면 chrome.sidePanel.open이 열어줍니다 */ }
      }
    });
  }
})();
