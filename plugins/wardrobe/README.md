# KuroCat Wardrobe Extension Plugin (`plugins/wardrobe/`)

面向 KuroCat 2D 伴侣插件的可插拔 **「衣橱插件」** 扩展模块。任何实现了 `CompanionRenderer.getWardrobe()` 接口的 2D 伴侣插件（如 `plugins/feifei/`，或通过 `ref-to-2d-companion` 技能拆件生成的新角色），都无需修改桌面端主程序或 Rust 代码，即可自动在以下宿主中获得完整换装面板：

- **桌面端控制面板（`menu.html` → 外观标签页）**：切换到支持衣橱的伴侣插件时，自动展开 **「👗 伴侣衣橱（插件）」** 卡片，实时换装、切换动态袖子并持久化；切回猫咪皮肤时自动隐藏。
- **Web 首页游乐场（`website/src/feifeiTuner.ts`）**：同步支持衣橱抽屉换装与跨标签页实时同步。
- **独立衣橱工坊（`website/avatar-lab.html`）**：支持发饰与独立悬浮挂件画布拖拽/滚轮缩放/旋转、随机穿搭、JSON 导入导出与高清透明 PNG 导出。

## 接入协议（`CompanionWardrobeBridge`）

在你的伴侣插件渲染器中实现可选方法 `getWardrobe(): CompanionWardrobeBridge`：

```ts
export class MyCompanionRenderer implements CompanionRenderer {
  public getWardrobe(): CompanionWardrobeBridge {
    return {
      getCatalog: () => ({ outfits, hairs, hairSwatches, accessories, presets }),
      getState: () => ({ outfitId, hairId, hairColor, accessoryIds }),
      setOutfit: (id) => ...,
      setHair: (id) => ...,
      setHairColor: (color) => ...,
      toggleAccessory: (id) => ...,
      applyPreset: (presetId) => ...,
      reset: () => ...,
    };
  }
}
```

宿主通过 `kuro-wardrobe-request` / `kuro-wardrobe-state` / `kuro-wardrobe-command` 事件桥接 `main` 窗口与 `menu` 窗口，缩略图直接经 `resolvePluginAssetUrl(pluginId, item.previewPath, revision)` 从插件目录按需加载。
