window.RufflePlayer = window.RufflePlayer || {};
window.RufflePlayer.config = {
  publicPath: "../ruffle/",
  polyfills: false,
  autoplay: "on",
  unmuteOverlay: "visible",
  warnOnUnsupportedContent: false,
  allowFullscreen: true,
  deviceFontRenderer: "canvas",
  logLevel: "error"
};

document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("file-input");
  const fileLabel = document.getElementById("file-label");
  const btnChoose = document.getElementById("btn-choose");
  const btnChooseCenter = document.getElementById("btn-choose-center");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnMute = document.getElementById("btn-mute");
  const btnReload = document.getElementById("btn-reload");
  const dropzone = document.getElementById("dropzone");
  const playerHost = document.getElementById("player-host");

  let activePlayer = null;
  let lastBytes = null;
  let lastFileName = "";
  let muted = false;

  async function loadSwfFile(file) {
    if (!file) return;
    const buf = await file.arrayBuffer();
    lastBytes = new Uint8Array(buf);
    lastFileName = file.name || "game.swf";
    fileLabel.textContent = lastFileName;

    dropzone.style.display = "none";
    playerHost.style.display = "flex";
    playerHost.innerHTML = "";

    const ruffle = window.RufflePlayer.newest();
    activePlayer = ruffle.createPlayer();
    activePlayer.style.width = "100%";
    activePlayer.style.height = "100%";
    playerHost.appendChild(activePlayer);

    await activePlayer.ruffle().load({
      data: lastBytes,
      swfFileName: lastFileName
    });
    if (muted) {
      activePlayer.ruffle().volume = 0;
    }
  }

  btnChoose.addEventListener("click", () => fileInput.click());
  btnChooseCenter.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      loadSwfFile(fileInput.files[0]);
    }
  });

  ["dragenter", "dragover"].forEach((evName) => {
    document.body.addEventListener(evName, (ev) => {
      ev.preventDefault();
      dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((evName) => {
    document.body.addEventListener(evName, (ev) => {
      ev.preventDefault();
      dropzone.classList.remove("dragover");
    });
  });

  document.body.addEventListener("drop", (ev) => {
    const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (file) {
      loadSwfFile(file);
    }
  });

  btnFullscreen.addEventListener("click", () => {
    if (activePlayer) {
      activePlayer.ruffle().requestFullscreen();
    }
  });

  btnMute.addEventListener("click", () => {
    muted = !muted;
    btnMute.textContent = muted ? "🔊 取消静音" : "🔇 静音";
    if (activePlayer) {
      activePlayer.ruffle().volume = muted ? 0 : 1;
    }
  });

  btnReload.addEventListener("click", async () => {
    if (activePlayer && lastBytes) {
      await activePlayer.ruffle().load({
        data: lastBytes,
        swfFileName: lastFileName
      });
    }
  });
});
