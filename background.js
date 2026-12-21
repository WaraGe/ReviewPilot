/* ReviewPilot (리뷰파일럿) — background service worker
 * 확장 아이콘을 클릭하면 사이드 패널이 열리도록 설정합니다.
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

  // 설치/업데이트 시점에 설정 (서비스 워커가 새로 깨어날 때마다 다시 보장)
  chrome.runtime.onInstalled.addListener(function () {
    enableOpenOnActionClick();
  });

  chrome.runtime.onStartup.addListener(function () {
    enableOpenOnActionClick();
  });

  // 서비스 워커 기동 시에도 즉시 적용
  enableOpenOnActionClick();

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
