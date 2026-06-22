# X Post History Tracker

A Chrome Extension Manifest V3 project that tracks visited X/Twitter post pages locally and shows them in a searchable popup.

## Features

- Detects visits to `x.com` pages automatically
- Skips common non-post pages like home, explore, notifications, messages, bookmarks, and settings
- Saves page title, URL, and timestamp locally
- Groups history by day in the popup
- Supports title search
- Opens saved URLs with one click
- No backend required

## Project Structure

```text
.
├── manifest.json
├── background.js
├── content.js
├── popup.html
├── popup.css
├── popup.js
└── icons/
```

## Install Locally

1. Open Chrome and go to `chrome://extensions/`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this project folder.
5. Visit X post pages and open the extension popup to view history.

## Storage

The extension stores history locally in the browser. It does not send data to any server.
