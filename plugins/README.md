# KuroCat 2D 伴侣插件工作区（形象 × 动作 × 分层管线）

本目录采用三层解耦架构组织 2D 伴侣插件，并内置面向未来 **2D 捏人 / 换装系统** 的统一 `pass + zIndex` 逐组件分层渲染管线：

| 目录 | 定位 | 职责 |
| :--- | :--- | :--- |
| `plugins/kit/` | **共享动作与分层渲染引擎** | 提供 `ModularCompanionRenderer`（统一 `pass + zIndex` 排序管线）、可配服装袖型的 `drawStyledArm` / `drawStyledEdgePeekHands`，以及通用可插拔动作库（`sleep`、`dizzy`、`heart-burst`、`tier-sparkle`）。 |
| `plugins/wardrobe/` | **伴侣衣橱扩展插件** | 提供可插拔的 `mountWardrobePluginPanel` 换装面板与 `CompanionWardrobeBridge` 宿主接入规范，任何实现 `getWardrobe()` 的 2D 伴侣插件均可在桌面端 `menu.html` 与 Web 端自动获得实时换装能力。 |
| `plugins/template/` | **通用角色脚手架** | 演示如何用 `appearance.ts`（整图或纸娃娃分层 + 服装预设）+ `actions.ts`（4 段打字节奏 + 夹在袖与手之间的分层热茶道具）+ 16 行 `index.ts` 快速拼出新角色。 |
| `plugins/feifei/` | **小飞飞独立插件** | 保留完整手绘表情工坊、喝奶/棒棒糖/画板/纸飞机动画，并接入 `CompanionRenderer.getWardrobe()`（7 套衣服、6 款发型与发色、11 款发饰 + 4 款独立悬浮挂件、8 套精选穿搭）。 |

## 统一组件层级刻度（`DEFAULT_LAYER_Z`）

所有组件（纸娃娃部位、内置身体/腮红/五官、左/右袖、左/右手、动作道具与特效）都支持独立修改 `pass`（`'body'` 键盘后 / `'foreground'` 键盘前）、`zIndex`、`visible` 与 `transform`：

| `pass` | 默认 `zIndex` | 组件 / 槽位 |
| :--- | :---: | :--- |
| `body` | `-30` / `-20` / `-10` / `-5` | `background` / `wings` / `backHair` / `cape` |
| `body` | `0` / `10` / `15` / `20` | `body` / `outfit` / `blush` / `face` |
| `body` | `30` / `35` / `40` / `45` / `50` | `frontHair` / `glasses` / `headwear` / `accessory` / `bodyFx` |
| `foreground` | `10` / `11` | `leftSleeve` / `rightSleeve` |
| `foreground` | `20` | `prop`（自然夹在袖子与手掌之间，如捧杯/扶画板） |
| `foreground` | `30` / `31` | `leftHand` / `rightHand` |
| `foreground` | `40` | `foregroundFx` |

### 运行时捏人 / 调层 API（`ModularCompanionRenderer`）

```ts
renderer.getLayerList();                                 // 获取全部内置与自定义图层顺序
renderer.setLayerOrder('layer:glasses', 25);             // 把眼镜调到前发下方
renderer.setLayerVisible('builtin:blush', false);        // 开关任意内置或自定义组件
renderer.setLayerTransform('layer:headwear', { offsetY: -6, scaleX: 1.05 });
renderer.replaceSlotLayer('outfit', newOutfitLayer);     // 一键换装（传 null 卸下槽位）
```

## 常用命令

```bash
# 类型检查全部插件与 kit
npm run check:plugins

# 打包任意插件（输出到 dist-plugins/<id>/）
npm run build:plugin -- <目录名>

# 打包并安装到本机 KuroCat companions/ 目录（实时热重载）
npm run install:plugin -- <目录名>

# 例如打包并安装小飞飞：
npm run install:plugin:feifei
```
