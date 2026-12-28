// Mở Side Panel khi người dân/cán bộ bấm biểu tượng tiện ích trên thanh công cụ Chrome
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

// Mở Side Panel khi bấm nút nổi "Trợ lý AI" trên trang dichvucong.gov.vn
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'OPEN_SIDE_PANEL') {
    const windowId = sender && sender.tab ? sender.tab.windowId : undefined;
    if (chrome.sidePanel && chrome.sidePanel.open && windowId !== undefined) {
      chrome.sidePanel
        .open({ windowId })
        .then(() => sendResponse({ ok: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    sendResponse({ ok: false });
    return false;
  }

  if (msg && msg.type === 'OPEN_APP_WINDOW') {
    const targetUrl = String(msg.url || 'http://localhost:5173').trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      sendResponse({ ok: false });
      return false;
    }
    chrome.windows
      .create({
        url: targetUrl,
        type: 'popup',
        width: 520,
        height: 760,
        focused: true,
      })
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return false;
});
