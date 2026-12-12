(function () {
  "use strict";

  if (window.__fh4399EarlyPatchApplied) return;
  window.__fh4399EarlyPatchApplied = true;

  function resolvePublicPath() {
    try {
      const fromDom =
        document.documentElement && document.documentElement.dataset
          ? document.documentElement.dataset.fh4399PublicPath
          : "";
      if (fromDom) return fromDom;
    } catch (e) {
      // Ignore
    }
    try {
      const stack = new Error().stack || "";
      const match = stack.match(/chrome-extension:\/\/[a-p]{32}\//);
      if (match) return match[0] + "ruffle/";
    } catch (e) {
      // Ignore
    }
    return "";
  }

  let disabled = false;
  let fontMode = "canvas";
  let toolbarEnabled = true;

  try {
    disabled = localStorage.getItem("fh4399_disabled") === "1";
    fontMode = localStorage.getItem("fh4399_font_mode") || "canvas";
    toolbarEnabled = localStorage.getItem("fh4399_toolbar") !== "0";
  } catch (e) {
    // Sandboxed frames may block localStorage
  }

  if (disabled) {
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = Object.assign({}, window.RufflePlayer.config, {
      polyfills: false
    });
    return;
  }

  const publicPath = resolvePublicPath();

  window.RufflePlayer = window.RufflePlayer || {};
  window.RufflePlayer.config = Object.assign({}, window.RufflePlayer.config, {
    publicPath: publicPath || window.RufflePlayer.config?.publicPath || null,
    polyfills: true,
    autoplay: "on",
    unmuteOverlay: "visible",
    preloader: true,
    splashScreen: true,
    warnOnUnsupportedContent: false,
    allowFullscreen: true,
    deviceFontRenderer: fontMode,
    scrollingBehavior: "smart",
    upgradeToHttps: true,
    logLevel: "error"
  });

  window.addEventListener("fh4399:settings", (ev) => {
    const detail = ev && ev.detail;
    if (!detail) return;
    if (window.RufflePlayer && window.RufflePlayer.config) {
      window.RufflePlayer.config.deviceFontRenderer = detail.fontMode || "canvas";
      const p = resolvePublicPath();
      if (p) window.RufflePlayer.config.publicPath = p;
    }
    toolbarEnabled = detail.toolbarEnabled !== false;
    const bar = document.getElementById("fh4399-bar");
    if (bar) {
      bar.style.display = toolbarEnabled ? "flex" : "none";
    }
  });

  // 4399 wraps <embed id="flashgame1"> inside <object id="flashgame"> (and as3info1 inside as3info).
  // Ruffle removes the inner <embed> when polyfilling <object>, causing getElementById("flashgame1") to return null.
  const ALIAS_IDS = new Set([
    "flashgame1",
    "as3info1",
    "testplayer1",
    "loadingframe1",
    "loadingframecell1"
  ]);

  if (typeof Document !== "undefined" && Document.prototype && Document.prototype.getElementById) {
    const origGetElementById = Document.prototype.getElementById;
    Document.prototype.getElementById = function (id) {
      const direct = origGetElementById.call(this, id);
      if (direct || !ALIAS_IDS.has(id)) {
        return direct;
      }
      const baseId = id.slice(0, -1);
      const fallback = origGetElementById.call(this, baseId);
      if (fallback && /^(RUFFLE-|OBJECT|EMBED)/i.test(fallback.tagName || "")) {
        return fallback;
      }
      return direct;
    };
  }

  const DUMMY_IDS = new Set([
    "testplayer",
    "testplayer1",
    "loadingframe",
    "loadingframe1",
    "loadingframecell",
    "loadingframecell1"
  ]);
  const DUMMY_SWF_RE = /(gameloader2|\/cell|objtest)\.swf/i;
  const BLOCK_TIP_RE = /blockflashtip\.html|noInstallFlashIE\.html/i;

  function isDummyElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (DUMMY_IDS.has(el.id)) return true;
    const tag = (el.tagName || "").toUpperCase();
    if (tag !== "OBJECT" && tag !== "EMBED" && tag !== "RUFFLE-OBJECT" && tag !== "RUFFLE-EMBED") {
      return false;
    }
    const dataAttr = el.getAttribute("data") || "";
    const srcAttr = el.getAttribute("src") || "";
    if (DUMMY_SWF_RE.test(dataAttr) || DUMMY_SWF_RE.test(srcAttr)) {
      return true;
    }
    if (tag === "OBJECT" && el.querySelector) {
      const movieParam = el.querySelector('param[name="movie" i]');
      if (movieParam && DUMMY_SWF_RE.test(movieParam.getAttribute("value") || "")) {
        return true;
      }
    }
    return false;
  }

  function hideAddivIfDummyOnly() {
    const addiv = document.getElementById("addiv");
    if (!addiv) return;
    if (addiv.querySelector("#ageIframes")) return;
    addiv.innerHTML = "";
    addiv.style.display = "none";
    addiv.style.height = "0px";
    addiv.style.overflow = "hidden";
    window.isaddivhide = 1;
    const ifull = document.getElementById("ifull");
    if (ifull) {
      ifull.style.display = "inline";
    }
  }

  function hideLoadingdiv() {
    const loadingdiv = document.getElementById("loadingdiv");
    if (!loadingdiv) return;
    loadingdiv.innerHTML = "";
    loadingdiv.style.display = "none";
  }

  function restoreSwfdivIfNeeded() {
    const swfdiv = document.getElementById("swfdiv");
    if (!swfdiv) return;
    const hasGame = swfdiv.querySelector(
      "#flashgame, #flashgame1, ruffle-object, ruffle-embed, ruffle-player, #flash22"
    );
    if (!hasGame && typeof window.old_swfdiv_html === "string" && window.old_swfdiv_html.trim()) {
      swfdiv.innerHTML = window.old_swfdiv_html;
    }
  }

  function processElement(el) {
    if (!el || el.nodeType !== 1) return;
    const tag = (el.tagName || "").toUpperCase();

    if (isDummyElement(el)) {
      const inAddiv = Boolean(el.closest && el.closest("#addiv"));
      const inLoadingdiv = Boolean(el.closest && el.closest("#loadingdiv"));
      el.remove();
      if (inAddiv) hideAddivIfDummyOnly();
      if (inLoadingdiv) hideLoadingdiv();
      return;
    }

    if (tag === "IFRAME") {
      const src = el.getAttribute("src") || "";
      if (BLOCK_TIP_RE.test(src)) {
        el.remove();
        restoreSwfdivIfNeeded();
        return;
      }
      if (el.id === "flash22") {
        el.setAttribute("allowfullscreen", "true");
        el.setAttribute("allow", "fullscreen; autoplay");
      }
      return;
    }

    if (tag === "OBJECT" && el.id === "flashgame") {
      if (el.querySelector && !el.querySelector('param[name="allowFullScreen" i]')) {
        const param = document.createElement("param");
        param.setAttribute("name", "allowFullScreen");
        param.setAttribute("value", "true");
        el.appendChild(param);
      }
      if (el.querySelectorAll) {
        const embeds = el.querySelectorAll("embed");
        for (const emb of embeds) {
          if ((emb.getAttribute("allowScriptAccess") || "").toLowerCase() === "nerver") {
            emb.setAttribute("allowScriptAccess", "never");
          }
          emb.setAttribute("allowfullscreen", "true");
        }
      }
      return;
    }

    if (tag === "EMBED") {
      if ((el.getAttribute("allowScriptAccess") || "").toLowerCase() === "nerver") {
        el.setAttribute("allowScriptAccess", "never");
      }
      if (el.id === "flashgame1") {
        el.setAttribute("allowfullscreen", "true");
      }
    }
  }

  function scanTree(root) {
    if (!root || root.nodeType !== 1) return;
    processElement(root);
    if (root.querySelectorAll) {
      const nodes = root.querySelectorAll(
        "object, embed, ruffle-object, ruffle-embed, iframe"
      );
      for (const n of nodes) {
        processElement(n);
      }
    }
  }

  if (typeof MutationObserver !== "undefined" && document.documentElement) {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            scanTree(node);
          }
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  let isMuted = false;

  function findRufflePlayerEl() {
    const swfdiv = document.getElementById("swfdiv");
    const scope = swfdiv || document;
    return (
      scope.querySelector("ruffle-object#flashgame") ||
      scope.querySelector("ruffle-object") ||
      scope.querySelector("ruffle-embed") ||
      scope.querySelector("ruffle-player") ||
      document.getElementById("flashgame") ||
      document.getElementById("flashgame1")
    );
  }

  function resolveSwfUrl() {
    if (typeof window._strGamePath !== "string" || !window._strGamePath.trim()) {
      return "";
    }
    const rawPath = window._strGamePath.trim();
    if (!/\.swf($|\?)/i.test(rawPath)) {
      return "";
    }
    const server =
      typeof window.webServer === "string" && window.webServer.trim()
        ? window.webServer.trim()
        : "//sda.4399.com/4399swf";
    try {
      const combined = /^https?:|^\/\//i.test(rawPath) ? rawPath : server + rawPath;
      return new URL(combined, location.href).href;
    } catch (e) {
      return "";
    }
  }

  function setRuffleMuted(mute) {
    isMuted = Boolean(mute);
    const el = findRufflePlayerEl();
    if (el) {
      try {
        const api = typeof el.ruffle === "function" ? el.ruffle() : el;
        if (api && "volume" in api) {
          api.volume = isMuted ? 0 : 1;
        }
      } catch (e) {
        // Ignore if player not yet loaded
      }
    }
    const frame = document.getElementById("flash22");
    if (frame && frame.contentWindow && !BLOCK_TIP_RE.test(frame.getAttribute("src") || "")) {
      try {
        frame.contentWindow.postMessage({ __fh4399: "setMute", muted: isMuted }, "*");
      } catch (e) {
        // Ignore
      }
    }
    const muteBtn = document.getElementById("fh4399-btn-mute");
    if (muteBtn) {
      muteBtn.textContent = isMuted ? "🔊 取消静音" : "🔇 静音";
    }
    publishState();
  }

  function triggerFullscreen() {
    const el = findRufflePlayerEl();
    if (el) {
      try {
        const api = typeof el.ruffle === "function" ? el.ruffle() : el;
        if (api && typeof api.requestFullscreen === "function") {
          api.requestFullscreen();
          return;
        }
        if (api && typeof api.enterFullscreen === "function") {
          api.enterFullscreen();
          return;
        }
      } catch (e) {
        // Fallback to container fullscreen
      }
    }
    const target = document.getElementById("gamebox") || document.getElementById("swfdiv");
    if (target && target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  }

  function triggerReplay() {
    const el = findRufflePlayerEl();
    if (el) {
      try {
        const api = typeof el.ruffle === "function" ? el.ruffle() : el;
        if (api && typeof api.reload === "function") {
          api.reload();
          return;
        }
      } catch (e) {
        // Ignore and fallback
      }
    }
    const frame = document.getElementById("flash22");
    if (frame && !BLOCK_TIP_RE.test(frame.getAttribute("src") || "")) {
      frame.src = frame.src;
      return;
    }
    const swfdiv = document.getElementById("swfdiv");
    if (swfdiv) {
      const html = swfdiv.innerHTML;
      swfdiv.innerHTML = "";
      swfdiv.innerHTML = html;
    }
  }

  function computeState() {
    const isH5 = Number(window.isHTML5) === 1;
    const isIntroPage =
      location.hostname === "www.4399.com" && /^\/flash\/\d+\.htm$/i.test(location.pathname);
    const hasSwfdiv = Boolean(document.getElementById("swfdiv"));
    const isPlayPage =
      hasSwfdiv ||
      (location.hostname === "www.4399.com" && /^\/flash\/\d+_\d+\.htm$/i.test(location.pathname));
    const swfUrl = resolveSwfUrl();
    const hasIframeGame = Boolean(
      document.querySelector('#swfdiv iframe#flash22:not([src*="blockflashtip"])')
    );
    const ruffleEl = findRufflePlayerEl();
    const gameTitle =
      (typeof window.game_title === "string" && window.game_title) ||
      (typeof window.title === "string" && window.title) ||
      document.title.replace(/小游戏.*$/, "").trim();

    return {
      is4399PlayPage: isPlayPage,
      isIntroPage: isIntroPage,
      isHTML5: isH5,
      gameTitle: gameTitle,
      swfUrl: swfUrl,
      isMultiFileFlash: !isH5 && !swfUrl && hasIframeGame,
      ruffleActive: !isH5 && Boolean(ruffleEl || hasIframeGame),
      muted: isMuted
    };
  }

  function publishState() {
    try {
      if (document.documentElement) {
        document.documentElement.dataset.fh4399State = JSON.stringify(computeState());
      }
    } catch (e) {
      // Ignore
    }
  }

  function injectHelperUI() {
    if (window !== window.top) return;
    if (location.hostname !== "www.4399.com") return;
    if (Number(window.isHTML5) === 1) return;

    const gamebox = document.getElementById("gamebox");
    const uplayer = document.getElementById("uplayer");
    if (!gamebox || !uplayer) return;

    if (!document.getElementById("fh4399-style")) {
      const style = document.createElement("style");
      style.id = "fh4399-style";
      style.textContent = `
        #gamebox:fullscreen {
          width: 100vw !important;
          height: 100vh !important;
          background: #0b0d12 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #gamebox:fullscreen #swfdiv {
          width: 100% !important;
          height: 100% !important;
          padding-top: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #gamebox:fullscreen #game {
          width: 100% !important;
          height: 100% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #gamebox:fullscreen ruffle-object,
        #gamebox:fullscreen ruffle-embed,
        #gamebox:fullscreen ruffle-player,
        #gamebox:fullscreen iframe#flash22 {
          width: 100% !important;
          height: 100% !important;
          max-width: 100vw !important;
          max-height: 100vh !important;
        }
        #fh4399-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 6px 12px;
          margin: 4px 0 2px;
          border-radius: 8px;
          background: linear-gradient(90deg, #1b2436 0%, #243047 100%);
          color: #eef3fb;
          font-family: "Microsoft YaHei", system-ui, sans-serif;
          font-size: 12px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
          box-sizing: border-box;
        }
        #fh4399-bar .fh4399-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-weight: 600;
          color: #ffb830;
          white-space: nowrap;
        }
        #fh4399-bar .fh4399-actions {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        #fh4399-bar button,
        #fh4399-bar a.fh4399-btn {
          appearance: none;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          border-radius: 5px;
          padding: 3px 9px;
          font-size: 12px;
          line-height: 1.4;
          cursor: pointer;
          text-decoration: none;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        #fh4399-bar button:hover,
        #fh4399-bar a.fh4399-btn:hover {
          background: #ff7a00;
          border-color: #ff9433;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    if (document.getElementById("fh4399-bar")) return;

    const bar = document.createElement("div");
    bar.id = "fh4399-bar";
    bar.style.display = toolbarEnabled ? "flex" : "none";

    const badge = document.createElement("span");
    badge.className = "fh4399-badge";
    badge.textContent = "⚡ Flash 畅玩已激活";

    const actions = document.createElement("div");
    actions.className = "fh4399-actions";

    const btnFullscreen = document.createElement("button");
    btnFullscreen.type = "button";
    btnFullscreen.textContent = "⛶ 真全屏";
    btnFullscreen.addEventListener("click", triggerFullscreen);

    const btnMute = document.createElement("button");
    btnMute.type = "button";
    btnMute.id = "fh4399-btn-mute";
    btnMute.textContent = isMuted ? "🔊 取消静音" : "🔇 静音";
    btnMute.addEventListener("click", () => setRuffleMuted(!isMuted));

    const btnReplay = document.createElement("button");
    btnReplay.type = "button";
    btnReplay.textContent = "↻ 重玩";
    btnReplay.addEventListener("click", triggerReplay);

    actions.appendChild(btnFullscreen);
    actions.appendChild(btnMute);
    actions.appendChild(btnReplay);

    const swfUrl = resolveSwfUrl();
    if (swfUrl) {
      const linkDl = document.createElement("a");
      linkDl.className = "fh4399-btn";
      linkDl.href = swfUrl;
      linkDl.target = "_blank";
      linkDl.rel = "noopener";
      linkDl.download = "";
      linkDl.textContent = "⬇ 下载 SWF";
      actions.appendChild(linkDl);
    }

    bar.appendChild(badge);
    bar.appendChild(actions);

    if (uplayer.parentNode) {
      uplayer.parentNode.insertBefore(bar, uplayer);
    }
  }

  let gameFocused = false;
  window.addEventListener(
    "pointerdown",
    (ev) => {
      const target = ev.target;
      gameFocused = Boolean(
        target &&
          target.closest &&
          target.closest("#gamebox, #swfdiv, ruffle-object, ruffle-embed, ruffle-player")
      );
    },
    true
  );

  window.addEventListener(
    "keydown",
    (ev) => {
      if (Number(window.isHTML5) === 1) return;
      const key = ev.key || "";
      if (
        key !== "ArrowUp" &&
        key !== "ArrowDown" &&
        key !== "ArrowLeft" &&
        key !== "ArrowRight" &&
        key !== " " &&
        key !== "Spacebar"
      ) {
        return;
      }
      const active = document.activeElement;
      const tag = active ? (active.tagName || "").toUpperCase() : "";
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (active && active.isContentEditable)
      ) {
        return;
      }
      const inGame =
        gameFocused ||
        Boolean(
          active &&
            active.closest &&
            active.closest("#gamebox, #swfdiv, ruffle-object, ruffle-embed, ruffle-player")
        );
      if (inGame) {
        ev.preventDefault();
      }
    },
    { passive: false }
  );

  window.addEventListener("message", (ev) => {
    const data = ev && ev.data;
    if (!data || !data.__fh4399) return;
    if (data.__fh4399 === "setMute" || data.__fh4399 === "toggleMute") {
      const nextMute = data.__fh4399 === "setMute" ? Boolean(data.muted) : !isMuted;
      setRuffleMuted(nextMute);
    }
  });

  window.addEventListener("fh4399:query-state", publishState);
  window.addEventListener("fh4399:action", (ev) => {
    const actionType = ev && ev.detail && ev.detail.type;
    if (actionType === "fullscreen") triggerFullscreen();
    else if (actionType === "replay") triggerReplay();
    else if (actionType === "toggleMute") setRuffleMuted(!isMuted);
  });

  function onReady() {
    window.flashenabled = 1;
    window.showBlockFlash = function () {};
    window.showBlockFlashIE = function () {};
    window.closeBlockFlash = function () {};

    scanTree(document.documentElement);

    if (Number(window.isHTML5) !== 1) {
      const addiv = document.getElementById("addiv");
      if (
        addiv &&
        !addiv.querySelector("#ageIframes") &&
        (addiv.querySelector("#loadingframe, #loadingframe1") ||
          /gameloader2\.swf|blockflashtip\.html|noInstallFlashIE\.html/i.test(addiv.innerHTML))
      ) {
        hideAddivIfDummyOnly();
      }

      const loadingdiv = document.getElementById("loadingdiv");
      if (
        loadingdiv &&
        (loadingdiv.querySelector("#loadingframecell, #loadingframecell1") ||
          /\/cell\.swf/i.test(loadingdiv.innerHTML))
      ) {
        hideLoadingdiv();
      }

      const ifull = document.getElementById("ifull");
      if (ifull) {
        ifull.style.display = "inline";
      }

      window.Replay = triggerReplay;
      injectHelperUI();
    }

    publishState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
  window.addEventListener("load", onReady);
})();
