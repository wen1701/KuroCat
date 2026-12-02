---
name: ref-to-2d-companion
description: Convert any user reference image (photo, OC illustration, anime/chibi art, mascot) into a standardized KuroCat 2D front-facing armless companion character and automatically split it into modular layered PNGs (base_head, base_blank_face, outfit, hair_front, hair_back, accessories) plus FaceAnchorMetrics and CompanionOutfitStyle JSON. Use whenever the user asks to turn a reference picture into a 2D character/companion or auto-split a character into dress-up/riggable layers.
---

# 参考图转 2D 伴侣角色 + 自动拆件（Reference-to-2D Auto-Splitter）

本技能将任意用户提供的参考图（真人照片、OC 设图、二次元立绘、吉祥物草图等）一键转化为 **KuroCat 2D 伴侣标准格式（240×312 sprite space / @2x 480×624）**，并自动拆分为可直接用于换装、动态眨眼/追随眼神、捏表情与手臂骨骼绑定的模块化分层素材。

---

## 端到端标准流程

### Step 1 — 准备参考图与目标画风确认

先用 `read_file` 查看用户提供的参考图，提炼关键特征：
- 发型结构（刘海、鬓发、后发/马尾/双马尾、发色）
- 发饰/头饰（蝴蝶结、帽子、发夹、耳朵等）
- 服装特征（领口、上衣、背带/开衫、下装/裙摆、主色与点缀色）
- 脸型与五官神态（保持可爱绘本 2D 比例，或按需对齐小飞飞标准机位）

### Step 2 — 生成标准 2D 角色原图（`full.png`）

使用 `gpt-image` MCP 的 `edit_image`（`size: "1024x1536"`, `quality: "high"`）。
- 若希望**与小飞飞衣橱互通换装**：在 `input_paths` 中同时传入 `[用户参考图, /Users/wen/git/kurocat/scripts/wardrobe/raw/ref_feifei_green.png]`，明确要求采用第二张图的机位、头身比（240×360 画布上部 240×312，底部留白）与无手臂正面站姿，还原第一张参考图的人物外貌与服装。
- 若为**全新独立角色**：传入 `[用户参考图]`，严格约束正面居中半身、无手臂（armless torso）、纯绿 `#00FF00` 背景、底部留白约 13%（对应 312/360 比例）。

**标准提示词模板（生成 `full.png`）**：
```text
Transform the character from image 1 into a front-facing chibi 2D desktop companion sprite matching the EXACT framing, head-to-body ratio, camera angle, bottom margin, and soft warm-cocoa storybook watercolor illustration style of image 2.
Preserve the character's hairstyle, hair color, hair accessories, eye color, and outfit design from image 1 faithfully.
CRITICAL INVARIANTS:
- Strictly front-facing symmetrical bust/half-body standing pose centered horizontally.
- COMPLETELY ARMLESS torso (no arms, no hands, no sleeves drawn—clean sleeveless shoulder silhouette so animated arms attach dynamically at runtime).
- Solid pure chroma-key green (#00FF00) background with zero gradients, zero shadows, zero text, and ~13% empty green margin below the straight bottom edge of the skirt/outfit.
```

### Step 3 — 生成同机位光头底模（`bald.png`）与可选无发饰版（`no_acc.png`）

为了让自动拆件达到亚像素级干净边缘，对刚刚生成的 `full.png` 再调用 1 次（需要单独拆发饰时调用 2 次）`edit_image`：

1. **生成 `bald.png`（必须）**：
   - `input_paths`: `["/path/to/full.png"]`, `size: "1024x1536"`, `quality: "high"`
   - **耳饰与精灵耳/鱼鳍耳一致性提示**：若角色有吊坠耳环或幻想耳饰（如人鱼耳鳍、精灵长耳），请在 `bald.png` 中明确选择「移除吊坠耳环」或「三张图（`full`/`no_acc`/`bald`）保持一致」，避免耳环在头/衣/后发之间被切半。
   - 提示词：
     ```text
     Edit ONLY the head of this chibi character: completely remove ALL hair (bangs, side locks, back hair, ponytails) and ALL hats, bows, hairclips, dangle earrings, and head accessories to reveal a smooth, clean bald chibi head with matching skin tone and soft warm outline, plus both ears cleanly visible.
     CRITICAL INVARIANTS: Keep the face shape, eyes, eyebrows, nose, mouth, blush, neck, entire armless outfit, proportions, camera framing, watercolor style, and solid pure chroma-key green (#00FF00) background 100% pixel-identical.
     ```
2. **生成 `no_acc.png`（可选，仅当角色带有大蝴蝶结/帽子/头纱/皇冠等需要独立拆件的发饰时）**：
   - `input_paths`: `["/path/to/full.png"]`, `size: "1024x1536"`, `quality: "high"`
   - 提示词：
     ```text
     Edit ONLY the head accessories: completely remove all hats, tiaras, ribbons, bows, hairclips, headbands, and veils, smoothly completing the hair underneath in the exact same watercolor texture. Keep the hair silhouette, face, ears, outfit, camera framing, and pure green (#00FF00) background 100% pixel-identical.
     ```

> **说明**：`ref_to_2d_split.py` 底层复用 `extract_parts.py` + `chroma_edges.py`（`local-chroma-unmix-v1`），同时支持原生透明 RGBA、`#00FF00` 绿幕与 `#FF00FF` 洋红幕自动校准（遇到大量亮绿色/青绿色角色时，可在提示词里将背景换成 `#FF00FF` 洋红以获得更干净的同材质保护）。

### Step 4 — 一键自动拆件与校验报告

执行自动拆件脚本 `scripts/wardrobe/ref_to_2d_split.py`：

```bash
uv run scripts/wardrobe/ref_to_2d_split.py split \
  --full /path/to/full.png \
  --bald /path/to/bald.png \
  --no-acc /path/to/no_acc.png \
  --normalize-kurocat \
  --out /path/to/output_character_parts
```

*(若没有 `--no-acc`，省略该参数即可；若希望角色保留自身原始眼距而不强制对齐小飞飞，省略 `--normalize-kurocat`。)*

### Step 5 — 产出清单与目检 QC

脚本会在 `--out` 目录自动生成全部生产级文件：

| 文件 | 用途 |
| :--- | :--- |
| `sprite_idle.png` / `sprite_idle@2x.png` | 标准 240×312（1x）与 480×624（@2x）透明完整立绘 |
| `base_head@2x.png` | 自动沿下巴轮廓分离的头部底模（含双耳与下巴描边） |
| `base_blank_face@2x.png` | 采用二维肤色平滑扩散擦除眉/眼/嘴（兼容蓝/绿/粉等浅色大眼，无横纹）的空白脸，可直接对接 `renderCustomFaceSpec` 表情库与 360° 活眼睛 |
| `outfit@2x.png` | 自动剥离头部与悬浮零碎饰件的无手臂服装层，脖颈无缝 tucked 衔接下巴 |
| `hair_front@2x.png` | 额前刘海、头顶发冠与脸侧鬓发 |
| `hair_back@2x.png` | （若有长发/马尾）自动拆分到衣服后方的后发层，已自动补全肩后阴影过渡 |
| `acc_front@2x.png` / `acc_back@2x.png` | （提供 `--no-acc` 时）自动剥离的独立发饰/头纱层 |
| `recomposite@2x.png` | 将所有拆件按正确 Z 序重新叠合的验证图 |
| `parts_qc.png` | **全拆件平铺目检图**（1. Recomposite → 2. Base Head → 3. Blank Face → 4. Outfit → 5. Hair Front → 6. Hair Back → 7. Acc Front → 8. Acc Back） |
| `character_manifest.json` | 包含对齐误差报告（含 `full`/`bald`/`noAcc`）、自动检测的 `faceAnchors`（可直接作为 `FaceAnchorMetrics`）与自动采样的 `suggestedOutfitStyle`（可直接用于 `CompanionOutfitStyle` 动态手臂） |

**必做目检**：用 `read_file` 打开 `parts_qc.png`，逐项确认：
1. `1. Recomposite` 背景完全透明无黑边/白晕，下巴与脖颈衔接无缝；
2. `3. Blank Face` 浅色/深色虹膜与眉尾全部擦除干净，无水平色带；
3. `4. Outfit` 无手臂、肩上方无残留悬浮耳饰碎片、无绿边；
4. `5. Hair Front` 与 `7. Acc Front` 脸部区域无残留五官重影或背景块。

- **零星漂浮装饰拆作独立挂件**：如果参考图周围带有漂浮星光、泡泡、花瓣、蝴蝶等零散氛围亮点，生成 `full.png` 时请**省略这些悬空粒子**（避免差分去碎点算法误删或残留细丝），改为按 `feifei-outfit-maker` 工作流三单独生成透明「独立悬浮挂件（`group: 'charm'`）」，在衣橱里自由摆放叠戴。

### Step 6 — 接入 KuroCat 衣橱插件或独立伴侣插件

- **接入小飞飞衣橱**：如果使用了 `--normalize-kurocat`，直接把 `outfit@2x.png` / `hair_front@2x.png` / `hair_back@2x.png` / 紧裁后的 `acc_front@2x.png` 拷贝进 `plugins/feifei/assets/wardrobe/`，参照 `feifei-outfit-maker` 技能登记到 `wardrobe.ts` 即可与小飞飞全部服装/发型/挂件混搭，并在桌面端 `menu.html` 衣橱插件卡片与 Web 端实时生效。
- **封装独立 KuroCat 伴侣插件并启用桌面衣橱**：复制 `plugins/template/`，填入 `sprite_idle.png`、`faceAnchors` 与 `suggestedOutfitStyle`；若为新角色实现 `CompanionRenderer.getWardrobe(): CompanionWardrobeBridge`（详见 `plugins/wardrobe/README.md`），桌面端控制面板会自动展示它的专属衣橱插件卡片。执行 `npm run build:plugin -- <plugin-id>` 即可热加载到桌面端 KuroCat。
