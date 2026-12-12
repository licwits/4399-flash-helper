(function () {
  "use strict";

  const DEFAULT_SETTINGS = {
    enabled: true,
    autoSkipIntro: false,
    fontMode: "canvas",
    toolbarEnabled: true
  };

  const toggleEnabled = document.getElementById("toggle-enabled");
  const toggleAutoSkip = document.getElementById("toggle-autoskip");
  const toggleToolbar = document.getElementById("toggle-toolbar");
  const toggleFont = document.getElementById("toggle-font");
  const statusBadge = document.getElementById("status-badge");
  const gameTitleEl = document.getElementById("game-title");
  const actionGrid = document.getElementById("action-grid");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnReplay = document.getElementById("btn-replay");
  const btnMute = document.getElementById("btn-mute");
  const btnDownload = document.getElementById("btn-download");
  const hintBanner = document.getElementById("hint-banner");
  const btnLocalPlayer = document.getElementById("btn-local-player");

  let activeTabId = null;

  function showHint(text) {
    hintBanner.textContent = text;
    hintBanner.classList.remove("hidden");
  }

  function renderStatus(state) {
    if (!state) {
      statusBadge.textContent = "非 4399 页面";
      statusBadge.className = "badge badge-idle";
      gameTitleEl.textContent = "请在 4399.com 打开任意游戏页面";
      actionGrid.classList.add("hidden");
      return;
    }

    if (state.isHTML5) {
      statusBadge.textContent = "H5 原生游戏";
      statusBadge.className = "badge badge-h5";
      gameTitleEl.textContent = state.gameTitle || "4399 H5 小游戏（无需干预）";
      actionGrid.classList.add("hidden");
      return;
    }

    if (state.is4399PlayPage) {
      statusBadge.textContent = state.isMultiFileFlash
        ? "Flash 多文件模式"
        : "Flash 直连模式";
      statusBadge.className = "badge badge-active";
      gameTitleEl.textContent = state.gameTitle || "4399 Flash 小游戏";
      actionGrid.classList.remove("hidden");
      btnMute.textContent = state.muted ? "🔊 取消静音" : "🔇 静音";
      if (state.swfUrl) {
        btnDownload.href = state.swfUrl;
        btnDownload.classList.remove("hidden");
      } else {
        btnDownload.classList.add("hidden");
      }
      return;
    }

    if (state.isIntroPage) {
      statusBadge.textContent = "游戏介绍页";
      statusBadge.className = "badge badge-idle";
      gameTitleEl.textContent = state.gameTitle || "点击页面上的“开始游戏”即可畅玩";
      actionGrid.classList.add("hidden");
      return;
    }

    statusBadge.textContent = "4399 站点";
    statusBadge.className = "badge badge-idle";
    gameTitleEl.textContent = state.gameTitle || "打开任意小游戏即可自动启用 Ruffle";
    actionGrid.classList.add("hidden");
  }

  function sendTabCommand(type) {
    if (activeTabId === null) return;
    chrome.tabs.sendMessage(activeTabId, { type }, (res) => {
      if (chrome.runtime.lastError) return;
      renderStatus(res);
    });
  }

  chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
    const cfg = Object.assign({}, DEFAULT_SETTINGS, items || {});
    toggleEnabled.checked = Boolean(cfg.enabled);
    toggleAutoSkip.checked = Boolean(cfg.autoSkipIntro);
    toggleToolbar.checked = Boolean(cfg.toolbarEnabled);
    toggleFont.checked = cfg.fontMode !== "embedded";
  });

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || !tab.id) {
      renderStatus(null);
      return;
    }
    activeTabId = tab.id;
    chrome.tabs.sendMessage(tab.id, { type: "GET_STATUS" }, (res) => {
      if (chrome.runtime.lastError || !res) {
        renderStatus(null);
        return;
      }
      renderStatus(res);
    });
  });

  toggleEnabled.addEventListener("change", () => {
    const enabled = toggleEnabled.checked;
    chrome.storage.local.set({ enabled }, () => {
      if (chrome.declarativeNetRequest && chrome.declarativeNetRequest.updateEnabledRulesets) {
        chrome.declarativeNetRequest.updateEnabledRulesets({
          enableRulesetIds: enabled ? ["ruleset_4399"] : [],
          disableRulesetIds: enabled ? [] : ["ruleset_4399"]
        });
      }
      showHint("插件开关已更新，刷新 4399 页面后生效");
    });
  });

  toggleAutoSkip.addEventListener("change", () => {
    chrome.storage.local.set({ autoSkipIntro: toggleAutoSkip.checked });
  });

  toggleToolbar.addEventListener("change", () => {
    chrome.storage.local.set({ toolbarEnabled: toggleToolbar.checked });
  });

  toggleFont.addEventListener("change", () => {
    const fontMode = toggleFont.checked ? "canvas" : "embedded";
    chrome.storage.local.set({ fontMode }, () => {
      showHint("字体模式已保存，刷新游戏页面后生效");
    });
  });

  btnFullscreen.addEventListener("click", () => sendTabCommand("ACTION_FULLSCREEN"));
  btnReplay.addEventListener("click", () => sendTabCommand("ACTION_REPLAY"));
  btnMute.addEventListener("click", () => sendTabCommand("ACTION_TOGGLE_MUTE"));

  btnLocalPlayer.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("player/player.html") });
  });
})();
