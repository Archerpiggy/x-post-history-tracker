const EXT_STORAGE_KEY = "x_post_history";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "X_HISTORY_VISIT") {
    return;
  }

  chrome.storage.local.get([EXT_STORAGE_KEY], (result) => {
    const current = Array.isArray(result[EXT_STORAGE_KEY]) ? result[EXT_STORAGE_KEY] : [];
    const next = [message.payload, ...current].slice(0, 500);
    chrome.storage.local.set({ [EXT_STORAGE_KEY]: next }, () => {
      sendResponse({ ok: true });
    });
  });

  return true;
});
