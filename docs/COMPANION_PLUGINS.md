# KuroCat Local 2D Companion Plugin Specification (Schema v1)

KuroCat supports optional, **opt-in** local 2D companion plugins so community creators can build rich custom 2D desktop companions (sprites, procedural canvas animation, custom idle behaviors, expressions) without recompiling the native Rust/Tauri binary.

Built-in **BigFish (`dafeiyu`)** and external 2D companion plugins share the exact same `CompanionRenderer` interface in `src/companionPlugin.ts`.

---

## 1. Security Model & Trust Boundary

Because a 2D companion plugin runs local JavaScript inside the WebView canvas loop, KuroCat enforces strict boundaries:

1. **Disabled by default**: `companionPluginsEnabled` defaults to `false`. Until the user explicitly turns on **Local Companion Plugins** in the Settings panel or system tray, KuroCat does not scan `companions/` and rejects all plugin asset requests with `403 Forbidden`.
2. **Local user-installed files only**: Plugins are only loaded from the user's local `companions/` directory. Remote URLs are never fetched.
3. **MCP isolation**:
   - The built-in MCP server (`cats.json`) can **never** write/modify plugin files, inject `kind`/`plugin` fields into `cats.json`, override an installed plugin ID, or flip `companionPluginsEnabled`.
4. **Filesystem sandboxing**:
   - Plugin IDs must match `^[a-z0-9][a-z0-9_-]{0,35}$` and cannot collide with built-in skin IDs (`black`, `ragdoll`, `orange-tabby`, `calico`, `tuxedo`, `siamese`, `dafeiyu`).
   - All asset/entry paths are sanitized and canonicalized (`fs::canonicalize`) and verified to stay strictly within the plugin directory (`..`, backslashes, hidden `.` segments, and escaping symlinks are rejected).
   - Files are capped at 16 MB; `manifest.json` is capped at 256 KB.
5. **Failure isolation**: If an external plugin fails to load or throws during `update`/`render`, KuroCat logs the error and degrades/falls back cleanly to the default black cat without freezing the host loop.

---

## 2. Plugin Directory Layout

Place each companion plugin in a subfolder under KuroCat's `companions/` data directory:

- **macOS**: `~/Library/Application Support/kuro-cat-pet/companions/<plugin-id>/`
- **Windows**: `%APPDATA%\kuro-cat-pet\companions\<plugin-id>\`
- **Linux**: `~/.config/kuro-cat-pet/companions/<plugin-id>\`
- **Dev override**: Set `KUROCAT_COMPANIONS_DIR=/path/to/companions`

```text
companions/my-companion/
├── manifest.json       # Required metadata & capabilities (schemaVersion: 1)
├── renderer.mjs        # Required ES module exporting createCompanion(ctx)
└── assets/             # Optional images/audio loaded via ctx.loadAssetBlobUrl()
    └── idle.png
```

---

## 3. `manifest.json` Schema (`schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "id": "my-companion",
  "name": "My Companion",
  "localizedNames": {
    "zh-CN": "我的伴侣",
    "en-US": "My Companion",
    "ja-JP": "マイコンパニオン"
  },
  "emoji": "✨",
  "version": "1.0.0",
  "author": "Author Name",
  "description": "Custom 2D companion plugin",
  "kind": "companion-2d",
  "entry": "renderer.mjs",
  "furColor": "#f6b6c4",
  "eyeColorTop": "#4a2f27",
  "accentColor": "#ff9ebb",
  "accentSideColor": "#d96288",
  "capabilities": {
    "render3d": false,
    "collar": false,
    "nameTag": false,
    "treat": false,
    "headphones": false,
    "tablet": false,
    "gamepad": false
  }
}
```

| Field | Required | Description |
| :--- | :---: | :--- |
| `schemaVersion` | Yes | Must be `1`. |
| `id` | Yes | Lowercase slug `[a-z0-9][a-z0-9_-]{0,35}`, must not collide with built-in IDs. |
| `name` | Yes | Default display name (max 40 chars). |
| `localizedNames` | No | Optional BCP-47 map (`zh-CN`, `en-US`, `ja-JP`, `ko-KR`, etc.) used in menu & tray. |
| `emoji` | No | Optional emoji prefix shown in skin selector & tray. |
| `kind` | No | Defaults to `"companion-2d"` (only supported kind in schema v1). |
| `entry` | Yes | Relative `.mjs` / `.js` path inside the plugin directory. |
| `accentColor` / `accentSideColor` | No | CSS colors used to tint pressed keycaps & mouse click badges. |
| `capabilities` | No | Declares cat-only features (all default to `false` for 2D companions). |

---

## 4. ES Module Entry Contract (`renderer.mjs`)

The entry module must export `createCompanion(ctx)` (named or default export), returning a `CompanionRenderer` (sync or `Promise`):

```js
export async function createCompanion(ctx) {
  // Prefer loadAssetBlobUrl() when drawing sprites onto offscreen canvases with getImageData()
  const idleUrl = await ctx.loadAssetBlobUrl('assets/idle.png');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = idleUrl;

  return {
    releaseSprites() { img.src = ''; },
    onPrivacyModeChanged(active) {},
    onPrivacyTyping() {},
    resetLeftHandForMouse() {},
    onMouseAction(now) {},
    getHandBusyState(now) { return { leftHeld: 0, rightHeld: 0, rightBusy: false }; },
    triggerTailPreview(pt, layout) {},
    onKeyDown(vk, keyPt, layout, repeat, useTail) {},
    onKeyUp(vk) {},
    update(dt, now, layout) {},
    renderBody(ctx2d, now, layout, peekAmount) {
      // Layer 1: drawn BEHIND the keyboard and mouse
    },
    renderForeground(ctx2d, dt, now, layout) {
      // Layer 3: drawn IN FRONT OF the keyboard and mouse (arms, hands, props)
    },
    // Optional hooks:
    // renderEdgePeekHands(ctx2d, edgeX, midY, isLeft, peekP, now) {}
    // getDesiredFrameMs(now) { return 33; }
    // getActiveMoodInfo(privacyMode, petEnergy) { ... }
    // triggerSleepDemo() {}
    // dispose() {}
  };
}
```

### Asset Serving & OBS Support

- **Desktop Tauri WebView**: Served via custom URI scheme `kuro-plugin://localhost/<id>/<path>` (Windows: `http://kuro-plugin.localhost/<id>/<path>`) with IPC fallback (`read_companion_plugin_file`), keeping zero open TCP ports when OBS is disabled.
- **OBS Transparent Browser Source**: Served via `http://127.0.0.1:<obsPort>/obs/plugins/<id>/<path>` using the exact same Rust security validation.
- **Live Hot-Reload**: KuroCat computes a content revision from `manifest.json` and `entry`; updating `renderer.mjs` triggers automatic reload in both the desktop window and OBS without restarting KuroCat.
