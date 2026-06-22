const STORAGE_KEY = "x_post_history";

const searchInput = document.getElementById("search");
const historyList = document.getElementById("historyList");
const countEl = document.getElementById("count");
const emptyState = document.getElementById("emptyState");

function isIgnoredUrl(url) {
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    return new Set([
      "/",
      "/home",
      "/explore",
      "/notifications",
      "/messages",
      "/i/bookmarks",
      "/settings"
    ]).has(pathname);
  } catch {
    return false;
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

function getDisplayTitle(title, url) {
  const cleaned = cleanTitle(title, url);
  const maxLength = 90;

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength).trim()}...`;
}

function getDayKey(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function getDayLabel(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(date, today)) {
    return "今天";
  }
  if (sameDay(date, yesterday)) {
    return "昨天";
  }

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(date);
}

function formatTime(timestamp) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "short",
      timeStyle: "short"
    }).format(new Date(timestamp));
  } catch {
    return timestamp;
  }
}

function render(items) {
  historyList.innerHTML = "";
  countEl.textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
  emptyState.classList.toggle("hidden", items.length !== 0);

  const grouped = new Map();
  items.forEach((item) => {
    const dayKey = getDayKey(item.timestamp);
    if (!grouped.has(dayKey)) {
      grouped.set(dayKey, []);
    }
    grouped.get(dayKey).push(item);
  });

  for (const [dayKey, dayItems] of grouped.entries()) {
    const section = document.createElement("section");
    section.className = "day-group";

    const heading = document.createElement("div");
    heading.className = "day-heading";
    heading.textContent = getDayLabel(dayItems[0].timestamp);
    section.appendChild(heading);

    const groupList = document.createElement("div");
    groupList.className = "day-items";

    dayItems.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.tabIndex = 0;
      li.innerHTML = `
        <div class="history-title"></div>
        <div class="history-url"></div>
        <div class="history-meta">
          <span class="timestamp"></span>
        </div>
      `;

      li.querySelector(".history-title").textContent = getDisplayTitle(item.title, item.url);
      li.querySelector(".history-url").textContent = item.url;
      li.querySelector(".timestamp").textContent = formatTime(item.timestamp);

      const openItem = () => chrome.tabs.create({ url: item.url });
      li.addEventListener("click", openItem);
      li.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openItem();
        }
      });

      groupList.appendChild(li);
    });

    section.appendChild(groupList);
    historyList.appendChild(section);
  }
}

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const ta = new Date(a.timestamp).getTime();
    const tb = new Date(b.timestamp).getTime();
    return tb - ta;
  });
}

function loadAndRender() {
  chrome.storage.local.get([STORAGE_KEY], (result) => {
    const items = Array.isArray(result[STORAGE_KEY]) ? result[STORAGE_KEY] : [];
    const cleanedItems = items
      .filter((item) => !isIgnoredUrl(item.url))
      .map((item) => ({
        ...item,
        title: cleanTitle(item.title, item.url)
      }));

    if (JSON.stringify(cleanedItems) !== JSON.stringify(items)) {
      chrome.storage.local.set({ [STORAGE_KEY]: cleanedItems });
    }

    const query = searchInput.value.trim().toLowerCase();
    const filtered = query
      ? cleanedItems.filter((item) => (item.title || "").toLowerCase().includes(query))
      : cleanedItems;
    render(sortNewestFirst(filtered));
  });
}

searchInput.addEventListener("input", loadAndRender);

loadAndRender();
