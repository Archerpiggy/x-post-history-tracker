(function () {
  const LOCAL_STORAGE_KEY = "x_post_history";

  function isXUrl() {
    return /(^|\.)x\.com$/i.test(location.hostname);
  }

  function normalizeUrl(url) {
    try {
      const parsed = new URL(url);
      parsed.hash = "";
      return parsed.toString();
    } catch {
      return url;
    }
  }

  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage failures.
    }
  }

  function cleanTitle(title, url) {
    const cleaned = (title || "")
      .replace(/https?:\/\/t\.co\/\S+/gi, "")
      .replace(/\bt\.co\/\S+/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    if (cleaned) {
      return cleaned;
    }

    try {
      const parsed = new URL(url);
      const statusId = parsed.pathname.match(/\/status\/(\d+)/);
      return statusId ? `X Post ${statusId[1]}` : "X Post";
    } catch {
      return "X Post";
    }
  }

  function shouldTrack(url) {
    try {
      const parsed = new URL(url);
      const ignoredPaths = new Set([
        "/",
        "/home",
        "/explore",
        "/notifications",
        "/messages",
        "/i/bookmarks",
        "/settings"
      ]);
      const pathname = parsed.pathname.replace(/\/+$/, "") || "/";

      return /(^|\.)x\.com$/i.test(parsed.hostname) && !ignoredPaths.has(pathname);
    } catch {
      return false;
    }
  }

  function recordVisit() {
    if (!isXUrl() || !shouldTrack(location.href)) {
      return;
    }

    const item = {
      title: cleanTitle(document.title, location.href),
      url: normalizeUrl(location.href),
      timestamp: new Date().toISOString()
    };

    const current = loadHistory();
    const existingIndex = current.findIndex((entry) => entry.url === item.url);
    const next = existingIndex >= 0
      ? [item, ...current.filter((_, index) => index !== existingIndex)]
      : [item, ...current];

    saveHistory(next.slice(0, 500));

    chrome.runtime.sendMessage({
      type: "X_HISTORY_VISIT",
      payload: item
    });
  }

  const trackedUrl = normalizeUrl(location.href);
  let lastSeen = trackedUrl;

  function maybeRecord() {
    const currentUrl = normalizeUrl(location.href);
    if (currentUrl !== lastSeen && shouldTrack(currentUrl)) {
      lastSeen = currentUrl;
      recordVisit();
    }
  }

  recordVisit();

  setInterval(maybeRecord, 1000);
})();
