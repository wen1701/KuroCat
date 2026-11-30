# KuroCat Companion Plugin — 小飞飞 (FeiFei)

这是一个独立的 KuroCat 2D 伴侣插件包，无需重新编译 KuroCat 原生 Rust/Tauri 二进制即可在桌面端与 OBS 透明源中热加载运行。

## 插件目录结构

```text
feifei/
├── manifest.json         # 插件清单 (schemaVersion: 1)
├── renderer.mjs          # 独立打包的 ES Module 渲染器（导出 createCompanion）
└── assets/
    ├── feifei_idle.png
    ├── feifei_blink.png
    ├── feifei_shy.png
    ├── feifei_happy.png
    └── feifei_plane.png
```

## 构建与安装（无需重新编译原生程序）

1. 构建插件包到 `dist-plugins/feifei/`：
   ```bash
   npm run build:plugin:feifei
   ```
2. 一键构建并安装到本机 KuroCat 插件目录（自动识别 macOS / Windows / Linux 路径）：
   ```bash
   npm run install:plugin:feifei
   ```
   - macOS: `~/Library/Application Support/kuro-cat-pet/companions/feifei/`
   - Windows: `%APPDATA%\kuro-cat-pet\companions\feifei\`
   - Linux: `~/.config/kuro-cat-pet/companions/feifei/`

## 在原生 KuroCat 中启用

出于安全考虑，原生 KuroCat 默认关闭外部本地脚本插件加载（且 MCP 接口无法写入任何脚本或开启此开关）：

1. 打开 KuroCat 控制面板 → **系统 / 扩展** 标签 → 打开 **「本地伴侣插件」** 开关（或右键系统托盘 → **偏好与系统 → 本地伴侣插件 → 启用本地伴侣插件**）。
2. 在角色外观列表中选择 **✈️ 小飞飞** 即可切换。
3. 后续修改 `plugins/feifei/` 代码后，只需再次执行 `npm run install:plugin:feifei`（约 1 秒），运行中的 KuroCat 会自动监测文件变动并热重载最新插件，无需重启或重编原生程序。
