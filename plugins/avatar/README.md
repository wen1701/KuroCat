# 小飞飞捏人系统（avatar）

独立的 2D 程序化捏人模块，以 **小飞飞** 为基础模型，不依赖任何 PNG 立绘，也不修改小飞飞插件本身。

- 坐标系与小飞飞立绘一致（240 × 312 sprite space），后续可直接把头像拼到小飞飞身体上。
- **基础模型 = 小飞飞的脸**：脸型轮廓、耳朵、眉、鼻、嘴、腮红均按 `feifei_idle.png` 逐像素实测校准，默认参数下脸部轮廓逐行平均误差 0.42px、最大 1.1px；眼睛与小飞飞运行时「活眼睛」（`drawSingleLiveEye`）画法一致。编辑器勾选「叠加小飞飞立绘对照」即可半透明核对。
- 画风沿用小飞飞的暖可可色绘本水彩风：圆润描边、奶油肤色、草莓牛奶粉嘴巴与腮红。
- 兼容小飞飞表情库：`toFaceAnchorMetrics()` 输出 `FaceAnchorMetrics`，可直接交给 `renderCustomFaceSpec` 使用。

## 分层结构

| 层 | Spec 字段 | 内容 |
| :-- | :-- | :-- |
| 光头底模 | `skull` | 头宽、颅顶高度、光头高光、肤色、耳朵（圆/小/精灵/无）、脖子 |
| 发型 | `hair` | 发冠（盘发/蓬松/贴头/光头）、刘海（斜扫/齐/侧分/八字/无）、鬓发（耳前碎发/长鬓发/无）、后发（耳后短发/波波头/长直发/双马尾/丸子头/无）、发饰（大蝴蝶结/星星发夹/小花/无）+ 发色、发量、刘海长度、分缝位置 |
| 脸型 | `face` | 圆脸（= 小飞飞）/ 包子脸 / 鹅蛋脸 / 瓜子脸 / 方圆脸 / 长脸 + 脸长、脸颊、下颌、下巴微调 |
| 五官 | `eyes` `brows` `nose` `mouth` `cheeks` | 8 种眼型、3 种睫毛、6 种眉形、5 种鼻型、8 种嘴型、4 种腮红 + 雀斑，以及位置/大小/颜色 |
| 表情（可选） | `expression` | 叠加小飞飞表情库预设，临时替换眉/眼/嘴 |

渲染顺序：身体(可选) → 后发 → 脖子 → 耳朵 → 头骨轮廓 → 光头高光 → 腮红/雀斑 → 鼻 → 眉 → 眼 → 嘴 → 发冠+刘海 → 鬓发 → 发饰。

发冠与刘海是一整片头发，额头部分用「发际线窗口」挖空，所以刘海样式只需定义一条发际线（归一化坐标 u/v），就能适配任意头宽、脸型。小飞飞的发型（盘发 + 斜扫刘海 + 耳前碎发 + 耳后短发 + 奶油白大蝴蝶结）同样按立绘实测：发冠外沿半宽 ≈60、发顶 y≈27、发旋 x≈132、发色 `#a06a4d`。`renderAvatar(ctx, spec, state, { hideHair: true })` 可只画光头底模。

## API

```ts
import { FEIFEI_BASE_AVATAR, randomAvatarSpec, renderAvatar, renderAvatarToCanvas, sanitizeAvatarSpec } from '../avatar/src';

renderAvatarToCanvas(canvas, FEIFEI_BASE_AVATAR);          // 按取景框画进任意画布
renderAvatar(ctx, spec, { gazeX, gazeY, blink, now });     // 在 sprite space 中绘制（支持眨眼/眼神追随）
const spec = sanitizeAvatarSpec(JSON.parse(raw));          // 校验外部 JSON
const rnd = randomAvatarSpec();                            // 带审美约束的随机
```

`randomAvatarSpec()` 不是纯随机：光头必须有眉、瞳色以暖棕为主、豆豆眼自动放大、深肤色降低高光、数值只取中段，避免捏出难看的组合。

## 编辑器

网站页面 `website/avatar.html`（开发时 `npx vite --config vite.web.config.ts` 后访问 `/avatar.html`，加 `?gallery` 直接打开随机图鉴）。支持分页签编辑、预设、随机、随机图鉴、导出 PNG、复制/导入 JSON，并自动保存到 localStorage。
