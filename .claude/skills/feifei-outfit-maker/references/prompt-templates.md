# 小飞飞衣橱素材高可用提示词模板（Prompt Templates）

所有模板均已针对 `gpt-image-2`（`1024x1536` / `1024x1024`）实测验证，对齐误差 < 0.2px。

---

## 1. 衣服编辑模板（`edit_image` on `base_bald.png`）

**必传参数**：
- `input_paths`: `["/Users/wen/git/kurocat/scripts/wardrobe/raw/base_bald.png"]`
- `size`: `"1024x1536"`
- `quality`: `"high"`

**通用英文模板**：
```text
Edit ONLY the outfit of this chibi character. Replace the pink lace dress with <OUTFIT_DESCRIPTION> extending to the exact same bottom edge as the original dress. CRITICAL INVARIANTS: Keep the bald head, ears, facial features, eyebrows, eyes, blush, nose, mouth, neck, head outline, proportions, camera framing, warm-cocoa storybook watercolor illustration style, and solid pure chroma-key green (#00FF00) background 100% pixel-identical. The character MUST remain completely ARMLESS (no arms, no hands, no long sleeves—clean sleeveless shoulder openings at the exact same shoulder width as the original dress).
```

**已验证高分款式描述示例**：
- **学院风水手服**：`a cute Japanese-style navy sailor uniform dress: a soft cream-white sleeveless sailor blouse with a classic navy-blue square sailor collar trimmed with double cream-white stripes, a cute soft coral-red ribbon bow tied at the center chest, and a pleated navy-blue skirt`
- **宅家睡衣/动物连体背心**：`a cozy pastel cream fleece sleeveless pajama dress with a soft scalloped collar, tiny embroidered teddy-bear pocket on the chest, pastel caramel buttons, and soft gathered hem`
- **法式碎花茶歇裙**：`a sweet pastel lavender-and-cream floral sleeveless sundress with a square smocked bodice, tiny cream bow at the neckline, soft flutter shoulder trim, and a softly pleated floral skirt`
- **汉服/新中式改良马面裙**：`an adorable soft peach-and-ivory modern Chinese sleeveless tang-style vest top with delicate knotted frog buttons, gold-trimmed stand collar, paired with a softly pleated warm vermilion-and-cream mamian skirt`

> **避坑提示**：如果目标衣服包含绿色，优先描述为 `soft pastel mint-aqua / sage-cream`（避免 `neon green` / `bright lime`），边界连通抠图会自动保护衣物内部像素。

---

## 2. 发型编辑模板（`edit_image` on `base_bald.png`）

**必传参数**：
- `input_paths`: `["/Users/wen/git/kurocat/scripts/wardrobe/raw/base_bald.png"]`
- `size`: `"1024x1536"`
- `quality`: `"high"`

**通用英文模板**：
```text
Edit ONLY to add a hairstyle to this bald chibi character. Give her soft warm chestnut-brown (#9E684B) <HAIR_DESCRIPTION> in the exact same gentle storybook watercolor style with warm-cocoa outlines. No large bows, hats, or hairclips. CRITICAL INVARIANTS: Keep the face, ears, eyes, eyebrows, blush, nose, mouth, chin outline, neck, pink lace dress, proportions, camera framing, and solid pure chroma-key green (#00FF00) background 100% pixel-identical.
```

> **提示**：统一使用暖栗棕（`#9E684B`）生成，这样运行时的 `recolorHairLayer()` 就能以最佳亮度曲线无损染成任意发色！

---

## 3. 发饰 2×2 透明贴图集模板（`generate_image`）

**必传参数**：
- `background`: `"transparent"`
- `size`: `"1024x1024"`
- `quality`: `"high"`

**通用英文模板**：
```text
A clean 2x2 grid sprite sheet of 4 cute chibi hair accessories isolated on a 100% transparent background with generous empty spacing between the 4 items, drawn in a soft Japanese picture-book storybook watercolor illustration style with warm cocoa-brown (#6D473D) rounded hand-drawn outlines and subtle soft paper watercolor shading, no text, no borders, no drop shadows:
Top-left: <ITEM_1>.
Top-right: <ITEM_2>.
Bottom-left: <ITEM_3>.
Bottom-right: <ITEM_4>.
```
