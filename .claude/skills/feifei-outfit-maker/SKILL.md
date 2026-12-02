---
name: feifei-outfit-maker
description: Generate high-usability, pixel-aligned armless outfits, hairstyles, and hair accessories for Xiao Feifei's KuroCat wardrobe, extract clean @2x transparent PNG layers, infer matching dynamic sleeve colors, and register them in the wardrobe catalog. Use whenever the user asks to design or add new clothes, dresses, uniforms, hoodies, hairstyles, or hair accessories for 小飞飞 / FeiFei.
---

# 小飞飞高可用衣橱素材制作指南 (FeiFei Outfit & Wardrobe Maker)

本技能用于为 KuroCat「小飞飞（FeiFei）」生成**高可用、免返工、像素级对齐（误差 < 0.2px）**的衣服、发型与发饰图层，并自动联动小飞飞的动态打字/握鼠袖子。

## 为什么这套流程「高可用」？核心不变量

1. **必须基于光头底模编辑**：永远以 `scripts/wardrobe/raw/base_bald.png`（1024×1536，纯绿 `#00FF00` 背景，与 `feifei_idle.png` 对齐）为 `edit_image` 输入，绝不从零文生图。
2. **衣服必须严格无手臂（Armless Torso）**：小飞飞打字/握鼠/喝奶/吃棒棒糖的手臂是由 `FeiFeiRenderer` 动态骨骼绘制的。如果立绘里画了长袖或手臂，运行时会出现「四条手臂」。提示词必须显式约束：**无手臂、无手掌、无长袖，肩宽与参考裙一致**。
3. **保留原脸型与绘本水彩风**：锁死光头、耳朵、五官、脸型轮廓、暖可可描边与绘本水彩质感，确保提取出的衣服/发型可以直接无缝叠合到 `base_head@2x.png` 上。
4. **实测级边缘解混抠图（`local-chroma-unmix-v1`）**：`scripts/wardrobe/extract_parts.py` 集成并复用了 `chroma_edges.py` 的局部色彩解混算法 + 边缘实绘色键自动校准（同时支持 `#00FF00` 绿幕与 `#FF00FF` 洋红幕，以及原生透明 RGBA）。对轮廓 3px 抗锯齿过渡带求解 `C = α·P + (1-α)·K` 恢复无绿边真色与连续 Alpha，并内置同材质保护（衣服模式默认关闭内部封闭绿洞抠除），**在深色背景下也无绿边/灰边，且安全保护森林叶绿、薄荷绿等绿色系衣物不抠穿**。
5. **动态袖子自动配色**：提取脚本会按亮度分位段中位数采样衣服主色、暗部描边色与裙摆配色（抗胸针/纽扣干扰），输出可直接粘贴到 `plugins/feifei/src/outfit.ts` 的 `FeiFeiOutfitStyle` JSON。

---

## 工作流一：新增一套高可用衣服（Outfit）

### Step 1 — 调用图像编辑工具生成原始绿幕图

优先使用 `gpt-image` MCP 的 `edit_image`（`size: "1024x1536"`, `quality: "high"`, `output_name: "feifei_outfit_<slug>"`），`input_paths` 指向仓库内的：
```text
<repo-root>/scripts/wardrobe/raw/base_bald.png
```

完整提示词模板见 [references/prompt-templates.md](references/prompt-templates.md)。核心结构：

```text
Edit ONLY the outfit of this chibi character. Replace the pink lace dress with <你的服装详细描述：上衣领口、图案细节、裙摆/下装，延伸到与原裙完全相同的底边>.
CRITICAL INVARIANTS: Keep the bald head, ears, facial features, eyebrows, eyes, blush, nose, mouth, neck, head outline, proportions, camera framing, warm-cocoa storybook watercolor illustration style, and solid pure chroma-key green (#00FF00) background 100% pixel-identical.
The character MUST remain completely ARMLESS (no arms, no hands, no long sleeves—clean sleeveless shoulder openings at the exact same shoulder width as the original dress).
```

> **目检闸门（必须检查）**：拿到生成图后立刻用 `read_file` 查看，确认：① 无手臂/无长袖；② 脸型五官与光头未偏移变形；③ 底边与参考图齐平；④ 无多余道具/文字。若画出了手臂，直接调整提示词重生成，不要勉强抠图。

### Step 2 — 一键抠图、亚像素对齐、抽离服装层与采样袖子配色

```bash
uv run scripts/wardrobe/extract_parts.py outfit \
  /path/to/generated_outfit.png \
  <outfit-slug> \
  --preview /tmp/qc_<outfit-slug>.png
```

> 若只需离线演练不写入正式目录，可附加 `--out-dir /tmp/test_outfit`（预览会自动回退加载默认经典发型）。

脚本会自动完成：
- 边界连通绿幕抠图（兼容原生透明 RGBA）+ 边缘 5px 去绿溢色（保护浅绿/叶绿色织物）
- 缩放至 `@2x`（480×624，对应 240×312 sprite space）
- 检测双眼中心（兼容深棕与浅色瞳孔）并自动做亚像素平移/缩放校正（确保 `post_dx` / `post_dy` < 0.2px）
- 按精确下巴轮廓剥离头部，仅保留无缝衔接下巴的脖颈与服装主体
- 输出优化后的透明 PNG：`plugins/feifei/assets/wardrobe/outfit_<outfit-slug>@2x.png`
- 输出合成预览图 `/tmp/qc_<outfit-slug>.png`（必须用 `read_file` 目检：① 下巴与脖颈衔接；② 肩部无手臂残留；③ **绿色/浅绿色布料内部无透底破洞**）
- 在标准输出打印 `suggestedStyle` JSON（`sleeveColors` / `cuffColor` / `outlineColor`）

### Step 3 — 注册进衣橱目录并联动动态袖子

1. **`plugins/feifei/src/outfit.ts`**：在 `FEIFEI_OUTFIT_PRESETS` 中加入 `<outfit-slug>` 对应的 `FeiFeiOutfitStyle`（可直接使用脚本给出的 `suggestedStyle`，并按服装风格微调 `sleeveStyle: 'puff' | 'straight' | 'short'` 与 `cuffStyle: 'lace' | 'band' | 'stripe' | 'none'`）。
2. **`plugins/feifei/src/wardrobeAssets.ts`**：静态 `import` `../assets/wardrobe/outfit_<outfit-slug>@2x.png` 并加入 `BUNDLED_WARDROBE_ASSET_URLS`。
3. **`plugins/feifei/src/wardrobe.ts`**：
   - 将 `<outfit-slug>` 加入 `FeiFeiWardrobeOutfitId` 联合类型；
   - 在 `FEIFEI_WARDROBE_OUTFITS` 数组中登记名称、emoji、提示与 `sleeveStyle`。
4. **校验构建**：
   ```bash
   npm run check:plugins
   npm run build:plugin:feifei
   npm run build:web
   ```
   若需立即同步到本机桌面版 KuroCat：执行 `npm run install:plugin:feifei`。

---

## 工作流二：新增发型（Hairstyle）

1. 以 `scripts/wardrobe/raw/base_bald.png` 为参考调用 `edit_image`（详见 [references/prompt-templates.md](references/prompt-templates.md)），要求保留脸型、五官、粉裙与纯绿背景，仅添加暖栗棕（`#9E684B`）绘本水彩发型。
2. 运行提取命令（长发/马尾类请加 `--split-back` 自动拆分为前后发层并补全肩后阴影）：
   ```bash
   uv run scripts/wardrobe/extract_parts.py hair \
     /path/to/generated_hair.png \
     <hair-slug> \
     --split-back
   ```
3. 将生成的 `hair_<hair-slug>@2x.png`（及可选 `hair_<hair-slug>_back@2x.png`）登记到 `wardrobeAssets.ts` 与 `wardrobe.ts` 的 `FEIFEI_WARDROBE_HAIRS`。

---

## 工作流三：批量新增发饰与「独立悬浮挂件」（Hair Accessories & Floating Charms）

> **设计原则（零星亮点解耦规范）**：不要把悬空漂浮的星光点、泡泡、蝴蝶、花瓣、微光粒子画进衣服/发型/皇冠的差分图里（差分去噪 `prune_small_components` 会把孤立微点当成残丝清掉）。**所有零星漂浮氛围元素一律作为「独立悬浮挂件（`group: 'charm'`）」走原生透明 2×2 贴图集导出**，既零噪点又支持画布自由拖拽、缩放与跨套装叠戴！

1. 调用 `generate_image`（`background: "transparent"`, `size: "1024x1024"`, `quality: "high"`），按 2×2 留白网格一次生成 4 款暖可可描边绘本水彩发饰或悬浮挂件。
2. 一键拆分：
   - 单体发饰（蝴蝶结、发夹、贝雷帽、猫耳、皇冠）：
     ```bash
     uv run scripts/wardrobe/extract_parts.py accessory-sheet \
       /path/to/accessory_sheet.png \
       id1,id2,id3,id4
     ```
   - 多元素悬浮挂件簇（如 3 颗泡泡、3 片飘落花瓣、蝴蝶+小星点）：按 2×2 象限裁切透明外接框即可保留同一簇内的多个零散元素。
3. 登记到 `plugins/feifei/src/wardrobeAssets.ts` 与 `plugins/feifei/src/wardrobe.ts` 的 `FEIFEI_WARDROBE_ACCESSORIES`（发饰设 `group: 'hair-acc'`，悬浮挂件设 `group: 'charm'`，并配置 `defaultX` / `defaultY` / `defaultScale`）。
4. 无需改动桌面端宿主代码——`FeiFeiRenderer.getWardrobe()` 会自动把新增项目推送到桌面端 `menu.html` 的 **伴侣衣橱插件卡片** 与网页端衣橱。
