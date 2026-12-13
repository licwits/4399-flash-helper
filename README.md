# 4399 Flash 畅玩助手（Edge / Chrome 浏览器扩展）

一款专为 **Microsoft Edge**（及 Google Chrome 等 Chromium 内核浏览器）打造的 **Manifest V3** 扩展程序。内置开源 **[Ruffle](https://ruffle.rs/) 0.8.0 (WebAssembly)** Flash 模拟引擎，并针对 4399 小游戏网站做了深度兼容适配。

**无需开启 IE 模式、无需安装已退役的 Adobe Flash 插件、没有 30 天过期限制**——一次安装，打开 4399 Flash 小游戏即可直接开玩！

---

## 核心特性

1. **免 IE 模式、无 30 天过期限制**：全程运行在现代浏览器内核中，无需每隔 30 天重复添加兼容站点。
2. **自动跳过“当前浏览器或模式不支持打开游戏”遮罩**：拦截 4399 的 `/jss/flashopen1.js` 环境检测与 `blockflashtip.html` 提示弹窗。
3. **自动修复跨域（CORS）与防盗链**：通过浏览器原生 `declarativeNetRequest` 自动补全 `sda.4399.com` / `szhong.4399.com` 等资源域的 CORS 响应头与 `Referer`，支持单文件 `.swf` 游戏以及多文件积分/微端框架游戏（如《黄金矿工》《死神VS火影》等）。
4. **深度修复老游戏兼容问题**：
   - **修复 Flash Player 11.3 次版本号检测 Bug**：调整内置 Ruffle 报告的 Flash 版本号为 `32,9,0,0`（`Shockwave Flash 32.9 r0`），解决《山地童车竞速赛加强版》等游戏误报 `SORRY, THIS GAME WILL NOT WORK ON LOWER THAN 11.3` 的问题。
   - **修复 4399 页面 DOM 脚本报错**：兼容 Ruffle 替换 `<object>`/`<embed>` 后引起的 `flashgame1` / `as3info1` 元素查找失败。
   - **清理冗余加载器**：移除无用的 `gameloader2.swf` / `cell.swf` / `objtest.swf` 占坑组件，避免额外占用内存或遮挡点击。
   - **中文防方块乱码**：默认启用 Canvas 系统字体渲染（`deviceFontRenderer: "canvas"`），解决非内嵌字体的中文游戏显示 `□□□` 的问题。
   - **游戏按键防滚屏**：在游戏区按方向键或空格键时自动阻止网页上下滚动。
5. **与 4399 H5 游戏完美共存**：自动识别 `isHTML5 = 1` 的 H5 游戏页面并保持原样运行。
6. **快捷控制栏 & 本地 SWF 独立播放器**：在游戏画面下方提供真全屏、静音、重玩、一键下载 `.swf` 原文件按钮；插件弹窗中还自带离线本地 `.swf` 拖放播放器。

---

## 下载与安装方法

### 方式一：下载压缩包安装（推荐普通玩家）

1. 前往本仓库右侧的 **[Releases](../../releases)** 页面，下载最新版本的 **`4399-flash-helper-v1.0.1.zip`**。
2. 将压缩包解压到一个**不会被误删的固定文件夹**（例如 `D:\Extensions\4399-flash-helper`）。
   > 注意：确认该文件夹内直接包含 `manifest.json` 文件。

### 方式二：Git 克隆

```bash
git clone https://github.com/licwits/4399-flash-helper.git
```

### 在浏览器中加载扩展

#### Microsoft Edge（图文步骤）
1. 点击浏览器右上角 `...` → **扩展** → **管理扩展**（或在地址栏直接输入 `edge://extensions/`）：

   ![打开浏览器的管理扩展](./screenshots/01打开浏览器的【管理扩展】.png)

2. 打开页面左下角（或右上角）的 **“开发人员模式”** 开关：

   ![打开开发人员模式](./screenshots/02打开【开发人员模式】.png)

3. 点击 **“加载解压缩的扩展”**，选择刚才解压或克隆得到的文件夹（注意选择包含 `manifest.json` 的那一层目录）：

   ![点击加载解压缩的扩展并选择文件夹](./screenshots/03点击【加载解压的扩展】，选择对应的文件夹.png)

4. 确认列表里出现 **4399 Flash 畅玩助手** 且右侧开关处于开启状态：

   ![找到并开启插件](./screenshots/04找到并开启插件.png)

5. 直接打开任意 4399 Flash 游戏即可开始游玩：

   ![打开一款游戏并游玩](./screenshots/05打开一款游戏并游玩.png)

#### Google Chrome
1. 在地址栏输入并打开：`chrome://extensions/`
2. 打开右上角 **“开发者模式”**。
3. 点击 **“加载已解压的扩展程序”**，选择扩展文件夹即可。

---

## 目录结构

```text
4399-flash-helper/
├── manifest.json          # MV3 扩展清单配置
├── rules.json             # declarativeNetRequest 网络拦截/CORS/Referer 规则
├── content/
│   └── loader.js          # ISOLATED 环境桥接、设置同步与自动跳过介绍页
├── injected/
│   ├── early-patch.js     # MAIN 环境 4399 深度适配、Ruffle 配置与快捷控制栏
│   └── flashopen-shim.js  # 替代 4399 环境检测脚本的轻量垫片
├── popup/                 # 扩展弹窗界面（开关、状态识别、字体切换）
├── player/                # 离线本地 SWF 拖放播放器
├── icons/                 # 扩展图标 (16 / 48 / 128)
├── screenshots/           # 安装步骤图文截图
└── ruffle/                # 离线打包的 Ruffle 0.8.0 JS + WebAssembly 引擎
```

---

## 常见问题说明

- **极少数游戏无法运行？** 极少数依赖 Stage3D 硬件加速 3D 渲染或特殊加密壳的 Flash 游戏，受限于 Ruffle 模拟引擎当前能力，可能存在个别渲染或逻辑差异；您也可以点击快捷栏的「下载 SWF」后用本地播放器测试。
- **更新插件后没有变化？** 请前往 `edge://extensions/` 点击本插件卡片上的 **重新加载（↻）** 按钮，再刷新 4399 游戏页面，以清除浏览器对 `.wasm` 资源的缓存。

---

## 开源协议与致谢

- 本项目适配代码与界面采用 **[MIT License](./LICENSE)** 开源。
- 内置的 **[Ruffle](https://github.com/ruffle-rs/ruffle)**（`ruffle/` 目录）遵循 MIT / Apache-2.0 双协议（详见 [ruffle/LICENSE_MIT](./ruffle/LICENSE_MIT) 与 [ruffle/LICENSE_APACHE](./ruffle/LICENSE_APACHE)）；本项目对打包的 Ruffle 0.8.0 二进制中的默认版本后缀模板做了 `32,0,0,0` → `32,9,0,0` 的单字节兼容调整，以适配旧版 AS3 游戏的次版本号检测逻辑。
- 本扩展为第三方浏览器兼容性开源工具，与 4399 官方无隶属关系，仅供技术学习与怀旧游戏交流使用。
