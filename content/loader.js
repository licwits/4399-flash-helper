(function () {
  "use strict";

  const DEFAULT_SETTINGS = {
    enabled: true,
    autoSkipIntro: false,
    fontMode: "canvas",
    toolbarEnabled: true
  };

  // Synchronously expose Ruffle asset base URL before MAIN-world scripts execute
  try {
    const publicPath = chrome.runtime.getURL("ruffle/");
    if (document.documentElement) {
      document.documentElement.dataset.fh4399PublicPath = publicPath;
    }
  } catch (e) {
    // Ignore in restricted frames
  }

  function syncSettingsToPage(settings) {
    const merged = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    try {
      localStorage.setItem("fh4399_disabled", merged.enabled ? "0" : "1");
      localStorage.setItem("fh4399_font_mode", merged.fontMode || "canvas");
      localStorage.setItem("fh4399_toolbar", merged.toolbarEnabled ? "1" : "0");
    } catch (e) {
      // Sandboxed iframe may forbid localStorage
    }
    try {
      window.dispatchEvent(new CustomEvent("fh4399:settings", { detail: merged }));
    } catch (e) {
      // Ignore
    }
    return merged;
  }

  function maybeAutoSkipIntro(settings) {
    if (!settings.enabled || !settings.autoSkipIntro) return;
    if (window !== window.top) return;
    if (location.hostname !== "www.4399.com") return;
    if (!/^\/flash\/\d+\.htm$/i.test(location.pathname)) return;

    const tryJump = () => {
      const link =
        document.querySelector('a.go1_game[href*="_"]') ||
        document.querySelector('.play a.btn[href*="_"]') ||
        document.querySelector('a.pag-play[href*="_"]');
      if (link && link.href && /\/flash\/\d+_\d+\.htm/i.test(link.href)) {
        location.replace(link.href);
      }
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", tryJump, { once: true });
    } else {
      tryJump();
    }
  }

  try {
    chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
      const merged = syncSettingsToPage(items);
      maybeAutoSkipIntro(merged);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "storage" && area !== "local") return;
      chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
        syncSettingsToPage(items);
      });
    });
  } catch (e) {
    // Ignore if storage unavailable
  }

  function readPageState() {
    let parsed = null;
    try {
      window.dispatchEvent(new CustomEvent("fh4399:query-state"));
      const raw = document.documentElement && document.documentElement.dataset.fh4399State;
      if (raw) {
        parsed = JSON.parse(raw);
      }
    } catch (e) {
      // Ignore
    }
    if (parsed) return parsed;

    const isIntroPage =
      location.hostname === "www.4399.com" && /^\/flash\/\d+\.htm$/i.test(location.pathname);
    return {
      is4399PlayPage: false,
      isIntroPage: isIntroPage,
      isHTML5: false,
      gameTitle: document.title || "",
      swfUrl: "",
      isMultiFileFlash: false,
      ruffleActive: false,
      muted: false
    };
  }

  try {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (window !== window.top) return false;
      if (!message || !message.type) return false;

      if (message.type === "GET_STATUS") {
        sendResponse(readPageState());
        return true;
      }

      if (
        message.type === "ACTION_FULLSCREEN" ||
        message.type === "ACTION_REPLAY" ||
        message.type === "ACTION_TOGGLE_MUTE"
      ) {
        const map = {
          ACTION_FULLSCREEN: "fullscreen",
          ACTION_REPLAY: "replay",
          ACTION_TOGGLE_MUTE: "toggleMute"
        };
        try {
          window.dispatchEvent(
            new CustomEvent("fh4399:action", { detail: { type: map[message.type] } })
          );
        } catch (e) {
          // Ignore
        }
        sendResponse(readPageState());
        return true;
      }

      return false;
    });
  } catch (e) {
    // Ignore
  }
})();
