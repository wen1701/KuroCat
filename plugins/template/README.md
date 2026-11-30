# 2D 伴侣插件通用模板（形象与动作分离）

本目录是创建新 2D 伴侣的最小可运行模板，把**形象数据**与**动作模块**彻底拆开：

```text
plugins/template/
├── manifest.json         # 插件清单、名称、键帽高亮配色
├── assets/               # 放置透明底 PNG/WebP 立绘（idle/blink/happy/shy...）
└── src/
    ├── appearance.ts     # 形象层：图片路径、归一化锚点、服装/袖子风格
    ├── actions.ts        # 动作层：N 段打字节奏 + 公共动作 + 专属动作模块
    └── index.ts          # 组装入口（约 15 行）
```

## 快速创建你的新角色

1. 复制一份模板目录：
   ```bash
   cp -r plugins/template plugins/my-hero
   ```
2. 修改 `plugins/my-hero/manifest.json` 里的 `id`、`name`、`accentColor`。
3. 把画好的透明底立绘放进 `plugins/my-hero/assets/`（推荐 `240×312` 或 `480×624`，头肩对齐，不画前臂），并在 `src/appearance.ts` 调整 `anchors` 和 `outfit`。
4. 在 `src/actions.ts` 自由增减打字节奏段数（如 2 段 / 3 段 / 4 段）或挂载/编写自己的 `CompanionActionModule`。
5. 一键打包并安装到本机 KuroCat 插件目录（支持热重载）：
   ```bash
   npm run install:plugin -- my-hero
   ```
