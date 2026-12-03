/**
 * FeiFei Layered Wardrobe Catalog, Persistence & High-Performance Sprite Compositor.
 *
 * Preserves FeiFei's exact original face shape, eyes, blush, and 240x312 sprite-space alignment
 * while letting users freely mix and match:
 *   - 衣服 (Outfits) with auto-synced dynamic sleeve styles (`FeiFeiOutfitStyle`)
 *   - 发型 (Hairstyles) with front/back layering & watercolor-preserving recoloring
 *   - 发饰 (Hair Accessories) with multi-wear, preset placement, and drag/scale/rotate support
 *
 * Layering order (in 240x312 sprite space, rendered at @2x = 480x624):
 *   1. Back hair accessories (e.g. classic lace veil behind shoulders)
 *   2. Back hair (long straight / ponytail draping behind clothes)
 *   3. Outfit (armless torso + skirt, seamless neck-to-collar join)
 *   4. Base head (exact FeiFei bald head + ears + chin outline + idle face)
 *   5. Optional original face expression patch (`blink` / `shy` / `happy`)
 *   6. Front hair (crown + bangs + cheek-framing wisps, optionally recolored)
 *   7. Front hair accessories (bows, clips, headband, beret, cat ears, crown)
 */

import type { CompanionShoulderOverlayConfig } from '../../kit';
import { DEFAULT_FEIFEI_OUTFIT, FEIFEI_OUTFIT_PRESETS, type FeiFeiOutfitStyle } from './outfit';

export const WARDROBE_SPRITE_W = 240;
export const WARDROBE_SPRITE_H = 312;
export const WARDROBE_ASSET_SCALE = 2;
export const FEIFEI_WARDROBE_STORAGE_KEY = 'kurocat_feifei_wardrobe_v1';

export type FeiFeiWardrobeOutfitId =
  | 'pink-lace'
  | 'sailor-navy'
  | 'mint-hoodie'
  | 'sunflower-overalls'
  | 'berry-cardigan'
  | 'forest-fairy'
  | 'mermaid';

export type FeiFeiWardrobeHairId =
  | 'feifei'
  | 'bob'
  | 'twintails'
  | 'long-straight'
  | 'ponytail'
  | 'mermaid';

export type FeiFeiWardrobeAccessoryId =
  | 'veil_bow'
  | 'bow'
  | 'star_clip'
  | 'flower_clip'
  | 'strawberry_clip'
  | 'headband'
  | 'beret'
  | 'cat_ears'
  | 'crown'
  | 'mermaid_tiara'
  | 'plane_clip'
  | 'charm_butterfly'
  | 'charm_bubbles'
  | 'charm_sparkles'
  | 'charm_petals';

export interface PlacedHairAccessory {
  uid: string;
  id: FeiFeiWardrobeAccessoryId;
  /** Center X in 240x312 sprite space */
  x: number;
  /** Center Y in 240x312 sprite space */
  y: number;
  scale: number;
  /** Rotation in radians */
  rotation: number;
}

export interface FeiFeiWardrobeConfig {
  outfitId: FeiFeiWardrobeOutfitId;
  hairId: FeiFeiWardrobeHairId;
  /** null = preserve original watercolor hair color */
  hairColor: string | null;
  accessories: PlacedHairAccessory[];
}

export interface WardrobeOutfitItem {
  id: FeiFeiWardrobeOutfitId;
  label: string;
  emoji: string;
  tip: string;
  accent: string;
  assetKey: string;
  sleeveStyle: FeiFeiOutfitStyle;
}

export interface WardrobeHairItem {
  id: FeiFeiWardrobeHairId;
  label: string;
  emoji: string;
  tip: string;
  frontAssetKey: string;
  backAssetKey?: string;
}

export interface WardrobeAccessoryItem {
  id: FeiFeiWardrobeAccessoryId;
  label: string;
  emoji: string;
  tip: string;
  /** 'hair-acc' = 发饰; 'charm' = 独立悬浮氛围挂件 */
  group: 'hair-acc' | 'charm';
  assetKey: string;
  backAssetKey?: string;
  /** Full-canvas aligned asset (480x624) centered at (120, 156) */
  fullFrame?: boolean;
  defaultX: number;
  defaultY: number;
  defaultScale: number;
  defaultRotation?: number;
}

export interface WardrobePreset {
  id: string;
  label: string;
  emoji: string;
  tip: string;
  config: FeiFeiWardrobeConfig;
}

export interface HairColorSwatch {
  id: string;
  label: string;
  color: string | null;
  preview: string;
}

export const FEIFEI_WARDROBE_OUTFITS: ReadonlyArray<WardrobeOutfitItem> = [
  {
    id: 'pink-lace',
    label: '粉蕾丝背带裙',
    emoji: '🎀',
    tip: '小飞飞原版粉红荷叶边背带连衣裙 + 奶油蕾丝袖口',
    accent: '#f7b2c2',
    assetKey: 'outfit_pink-lace@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['pink-lace'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'sailor-navy',
    label: '海军水手服',
    emoji: '⚓',
    tip: '奶油白水手领配藏青百褶裙与珊瑚红领结',
    accent: '#3e5285',
    assetKey: 'outfit_sailor-navy@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['sailor-navy'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'mint-hoodie',
    label: '薄荷云朵卫衣',
    emoji: '☁️',
    tip: '浅薄荷针织连帽卫衣配毛球抽绳与奶油百褶裙',
    accent: '#9fd0b9',
    assetKey: 'outfit_mint-hoodie@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['mint-hoodie'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'sunflower-overalls',
    label: '向日葵背带裙',
    emoji: '🌻',
    tip: '鹅黄衬衫叠穿焦糖灯芯绒背带裙与向日葵刺绣',
    accent: '#e5a446',
    assetKey: 'outfit_sunflower-overalls@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['sunflower-overalls'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'berry-cardigan',
    label: '奶咖针织开衫',
    emoji: '🍓',
    tip: '娃娃领奶油衬衫叠穿草莓红麻花背心与格纹裙',
    accent: '#cc6c64',
    assetKey: 'outfit_berry-cardigan@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['berry-cardigan'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'forest-fairy',
    label: '森林小精灵裙',
    emoji: '🧚',
    tip: '层叠鼠尾草与奶油黄叶瓣裙配四叶草珍珠胸针',
    accent: '#b7cf9f',
    assetKey: 'outfit_forest-fairy@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['forest-fairy'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
  {
    id: 'mermaid',
    label: '人鱼贝壳鳞裙',
    emoji: '🧜‍♀️',
    tip: '珠光粉贝壳上衣配水蓝粉紫幻彩人鱼鳞片裙',
    accent: '#c9b4e4',
    assetKey: 'outfit_mermaid@2x.png',
    sleeveStyle: FEIFEI_OUTFIT_PRESETS['mermaid'] ?? DEFAULT_FEIFEI_OUTFIT,
  },
];

export const FEIFEI_WARDROBE_HAIRS: ReadonlyArray<WardrobeHairItem> = [
  {
    id: 'feifei',
    label: '经典斜刘海',
    emoji: '✨',
    tip: '小飞飞招牌斜扫刘海与耳畔碎发，可自由叠戴任意发饰',
    frontAssetKey: 'hair_feifei@2x.png',
  },
  {
    id: 'bob',
    label: '乖巧波波头',
    emoji: '🍄',
    tip: '齐刘海内扣短波波头，圆润软萌',
    frontAssetKey: 'hair_bob@2x.png',
  },
  {
    id: 'twintails',
    label: '元气双马尾',
    emoji: '🎀',
    tip: '粉色小蝴蝶结微卷长双马尾',
    frontAssetKey: 'hair_twintails@2x.png',
  },
  {
    id: 'long-straight',
    label: '温柔长直发',
    emoji: '🌙',
    tip: '空气刘海配丝滑垂顺长直发，自然垂落肩后',
    frontAssetKey: 'hair_long-straight@2x.png',
    backAssetKey: 'hair_long-straight_back@2x.png',
  },
  {
    id: 'ponytail',
    label: '活力高马尾',
    emoji: '⭐',
    tip: '轻盈八字刘海配侧披微卷高马尾',
    frontAssetKey: 'hair_ponytail@2x.png',
    backAssetKey: 'hair_ponytail_back@2x.png',
  },
  {
    id: 'mermaid',
    label: '人鱼海浪卷发',
    emoji: '🌊',
    tip: '水蓝粉紫渐变海浪长卷发与精灵鱼鳍耳饰',
    frontAssetKey: 'hair_mermaid@2x.png',
    backAssetKey: 'hair_mermaid_back@2x.png',
  },
];

export const FEIFEI_WARDROBE_ACCESSORIES: ReadonlyArray<WardrobeAccessoryItem> = [
  {
    id: 'veil_bow',
    label: '经典蕾丝头纱',
    emoji: '👰',
    tip: '小飞飞原版奶油蝴蝶结 + 蕾丝头纱（支持任意发型与衣服叠穿）',
    group: 'hair-acc',
    assetKey: 'acc_veil_bow@2x.png',
    backAssetKey: 'acc_veil_bow_back@2x.png',
    fullFrame: true,
    defaultX: 120,
    defaultY: 156,
    defaultScale: 1.0,
  },
  {
    id: 'bow',
    label: '奶油大蝴蝶结',
    emoji: '🎀',
    tip: '软糯奶油色大蝴蝶结发饰',
    group: 'hair-acc',
    assetKey: 'acc_bow@2x.png',
    defaultX: 119.5,
    defaultY: 31,
    defaultScale: 0.9,
  },
  {
    id: 'mermaid_tiara',
    label: '贝壳海星皇冠',
    emoji: '🐚',
    tip: '美人鱼专属粉贝壳珍珠海星皇冠',
    group: 'hair-acc',
    assetKey: 'acc_mermaid_tiara@2x.png',
    defaultX: 119.8,
    defaultY: 46,
    defaultScale: 0.95,
  },
  {
    id: 'beret',
    label: '奶咖贝雷帽',
    emoji: '🎨',
    tip: '温柔焦糖奶油画家贝雷帽',
    group: 'hair-acc',
    assetKey: 'acc_beret@2x.png',
    defaultX: 114,
    defaultY: 34,
    defaultScale: 0.74,
  },
  {
    id: 'cat_ears',
    label: '小黑猫耳发箍',
    emoji: '🐱',
    tip: 'KuroCat 联名毛绒黑猫耳发箍',
    group: 'hair-acc',
    assetKey: 'acc_cat_ears@2x.png',
    defaultX: 119.5,
    defaultY: 42,
    defaultScale: 0.72,
  },
  {
    id: 'crown',
    label: '迷你金皇冠',
    emoji: '👑',
    tip: '绘本珍珠小金冠',
    group: 'hair-acc',
    assetKey: 'acc_crown@2x.png',
    defaultX: 119.5,
    defaultY: 22,
    defaultScale: 0.44,
  },
  {
    id: 'plane_clip',
    label: '纸飞机发夹',
    emoji: '✈️',
    tip: '小飞飞专属天蓝折纸飞机发夹',
    group: 'hair-acc',
    assetKey: 'acc_plane_clip@2x.png',
    defaultX: 82,
    defaultY: 74,
    defaultScale: 0.38,
  },
  {
    id: 'headband',
    label: '薄荷蝴蝶发带',
    emoji: '🍃',
    tip: '清新薄荷绿蝴蝶结发箍',
    group: 'hair-acc',
    assetKey: 'acc_headband@2x.png',
    defaultX: 119.5,
    defaultY: 47,
    defaultScale: 0.96,
  },
  {
    id: 'star_clip',
    label: '星星发夹',
    emoji: '🌟',
    tip: '鹅黄小星星边夹',
    group: 'hair-acc',
    assetKey: 'acc_star_clip@2x.png',
    defaultX: 84,
    defaultY: 74,
    defaultScale: 0.54,
  },
  {
    id: 'flower_clip',
    label: '樱花发夹',
    emoji: '🌸',
    tip: '粉嫩小樱花边夹',
    group: 'hair-acc',
    assetKey: 'acc_flower_clip@2x.png',
    defaultX: 154,
    defaultY: 72,
    defaultScale: 0.52,
  },
  {
    id: 'strawberry_clip',
    label: '草莓发夹',
    emoji: '🍓',
    tip: '甜美小草莓边夹',
    group: 'hair-acc',
    assetKey: 'acc_strawberry_clip@2x.png',
    defaultX: 86,
    defaultY: 80,
    defaultScale: 0.54,
  },
  // 独立悬浮挂件（可自由拖拽叠戴在任意套装四周）
  {
    id: 'charm_butterfly',
    label: '精灵光点小蝶',
    emoji: '🦋',
    tip: '独立挂件：薄荷金翅森林小蝴蝶与微光星点',
    group: 'charm',
    assetKey: 'acc_charm_butterfly@2x.png',
    defaultX: 186,
    defaultY: 66,
    defaultScale: 0.56,
  },
  {
    id: 'charm_bubbles',
    label: '人鱼珍珠泡泡',
    emoji: '🫧',
    tip: '独立挂件：幻彩水蓝粉紫海浪泡泡簇',
    group: 'charm',
    assetKey: 'acc_charm_bubbles@2x.png',
    defaultX: 52,
    defaultY: 78,
    defaultScale: 0.54,
  },
  {
    id: 'charm_sparkles',
    label: '绘本星芒小闪',
    emoji: '✨',
    tip: '独立挂件：暖金绘本十字星芒簇',
    group: 'charm',
    assetKey: 'acc_charm_sparkles@2x.png',
    defaultX: 182,
    defaultY: 54,
    defaultScale: 0.52,
  },
  {
    id: 'charm_petals',
    label: '飘落樱花瓣',
    emoji: '🌸',
    tip: '独立挂件：轻柔飘落的粉樱花瓣',
    group: 'charm',
    assetKey: 'acc_charm_petals@2x.png',
    defaultX: 56,
    defaultY: 88,
    defaultScale: 0.54,
  },
];

export const FEIFEI_HAIR_SWATCHES: ReadonlyArray<HairColorSwatch> = [
  { id: 'orig', label: '原画栗棕', color: null, preview: '#9f6a4c' },
  { id: 'cocoa', label: '深可可', color: '#4d3328', preview: '#4d3328' },
  { id: 'ink', label: '柔雾黑', color: '#332f36', preview: '#332f36' },
  { id: 'caramel', label: '焦糖暖棕', color: '#c8874e', preview: '#c8874e' },
  { id: 'honey', label: '奶油蜂蜜金', color: '#e3be76', preview: '#e3be76' },
  { id: 'sakura', label: '草莓奶昔粉', color: '#e396a8', preview: '#e396a8' },
  { id: 'milktea', label: '奶茶灰棕', color: '#a89083', preview: '#a89083' },
  { id: 'lavender', label: '香芋浅紫', color: '#9c8cc2', preview: '#9c8cc2' },
  { id: 'mint', label: '抹茶薄荷', color: '#79a898', preview: '#79a898' },
  { id: 'sky', label: '晴空雾蓝', color: '#78a4cf', preview: '#78a4cf' },
];

export function makeDefaultAccessory(id: FeiFeiWardrobeAccessoryId, uid?: string): PlacedHairAccessory {
  const meta = FEIFEI_WARDROBE_ACCESSORIES.find((a) => a.id === id) ?? FEIFEI_WARDROBE_ACCESSORIES[0];
  return {
    uid: uid ?? `${meta.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    id: meta.id,
    x: meta.defaultX,
    y: meta.defaultY,
    scale: meta.defaultScale,
    rotation: meta.defaultRotation ?? 0,
  };
}

export const DEFAULT_FEIFEI_WARDROBE: Readonly<FeiFeiWardrobeConfig> = {
  outfitId: 'pink-lace',
  hairId: 'feifei',
  hairColor: null,
  accessories: [
    {
      uid: 'veil_bow-default',
      id: 'veil_bow',
      x: 120,
      y: 156,
      scale: 1,
      rotation: 0,
    },
  ],
};

export const FEIFEI_WARDROBE_PRESETS: ReadonlyArray<WardrobePreset> = [
  {
    id: 'classic',
    label: '经典原版',
    emoji: '🎀',
    tip: '粉蕾丝背带裙 + 经典斜刘海 + 蕾丝头纱蝴蝶结',
    config: {
      outfitId: 'pink-lace',
      hairId: 'feifei',
      hairColor: null,
      accessories: [{ uid: 'veil_bow-default', id: 'veil_bow', x: 120, y: 156, scale: 1, rotation: 0 }],
    },
  },
  {
    id: 'sailor-beret',
    label: '学院画家',
    emoji: '⚓',
    tip: '海军水手服 + 温柔长直发 + 奶咖贝雷帽',
    config: {
      outfitId: 'sailor-navy',
      hairId: 'long-straight',
      hairColor: null,
      accessories: [{ uid: 'beret-p1', id: 'beret', x: 114, y: 34, scale: 0.74, rotation: 0 }],
    },
  },
  {
    id: 'mint-kurocat',
    label: '薄荷黑猫',
    emoji: '🐱',
    tip: '薄荷云朵卫衣 + 乖巧波波头 + 小黑猫耳发箍',
    config: {
      outfitId: 'mint-hoodie',
      hairId: 'bob',
      hairColor: '#4d3328',
      accessories: [{ uid: 'cat_ears-p2', id: 'cat_ears', x: 119.5, y: 42, scale: 0.72, rotation: 0 }],
    },
  },
  {
    id: 'sunflower-pilot',
    label: '向日葵飞行员',
    emoji: '✈️',
    tip: '向日葵背带裙 + 活力高马尾 + 纸飞机发夹',
    config: {
      outfitId: 'sunflower-overalls',
      hairId: 'ponytail',
      hairColor: null,
      accessories: [{ uid: 'plane_clip-p3', id: 'plane_clip', x: 82, y: 74, scale: 0.38, rotation: 0 }],
    },
  },
  {
    id: 'berry-princess',
    label: '莓果小公主',
    emoji: '👑',
    tip: '奶咖针织开衫 + 元气双马尾 + 迷你金皇冠',
    config: {
      outfitId: 'berry-cardigan',
      hairId: 'twintails',
      hairColor: null,
      accessories: [{ uid: 'crown-p4', id: 'crown', x: 119.5, y: 22, scale: 0.44, rotation: 0 }],
    },
  },
  {
    id: 'sakura-ribbon',
    label: '樱花草莓糖',
    emoji: '🌸',
    tip: '粉蕾丝背带裙 + 温柔长直发 + 樱花草莓发夹 + 飘落樱花瓣挂件',
    config: {
      outfitId: 'pink-lace',
      hairId: 'long-straight',
      hairColor: '#e396a8',
      accessories: [
        { uid: 'flower_clip-p5', id: 'flower_clip', x: 154, y: 72, scale: 0.52, rotation: 0 },
        { uid: 'strawberry_clip-p5', id: 'strawberry_clip', x: 86, y: 80, scale: 0.52, rotation: 0 },
        { uid: 'charm_petals-p5', id: 'charm_petals', x: 56, y: 88, scale: 0.54, rotation: 0 },
      ],
    },
  },
  {
    id: 'forest-fairy',
    label: '森林小精灵',
    emoji: '🧚',
    tip: '森林小精灵叶瓣裙 + 温柔长直发 + 薄荷发带 + 精灵光点小蝶挂件',
    config: {
      outfitId: 'forest-fairy',
      hairId: 'long-straight',
      hairColor: null,
      accessories: [
        { uid: 'headband-p6', id: 'headband', x: 119.5, y: 47, scale: 0.96, rotation: 0 },
        { uid: 'charm_butterfly-p6', id: 'charm_butterfly', x: 186, y: 66, scale: 0.56, rotation: 0 },
      ],
    },
  },
  {
    id: 'deep-mermaid',
    label: '深海美人鱼',
    emoji: '🧜‍♀️',
    tip: '人鱼贝壳鳞裙 + 人鱼海浪卷发 + 贝壳海星皇冠 + 人鱼珍珠泡泡挂件',
    config: {
      outfitId: 'mermaid',
      hairId: 'mermaid',
      hairColor: null,
      accessories: [
        { uid: 'mermaid_tiara-p7', id: 'mermaid_tiara', x: 119.8, y: 46, scale: 0.95, rotation: 0 },
        { uid: 'charm_bubbles-p7', id: 'charm_bubbles', x: 52, y: 78, scale: 0.54, rotation: 0 },
      ],
    },
  },
];

const OUTFIT_SET = new Set<string>(FEIFEI_WARDROBE_OUTFITS.map((o) => o.id));
const HAIR_SET = new Set<string>(FEIFEI_WARDROBE_HAIRS.map((h) => h.id));
const ACC_SET = new Set<string>(FEIFEI_WARDROBE_ACCESSORIES.map((a) => a.id));

export function cloneWardrobeConfig(cfg: FeiFeiWardrobeConfig): FeiFeiWardrobeConfig {
  return {
    outfitId: cfg.outfitId,
    hairId: cfg.hairId,
    hairColor: cfg.hairColor,
    accessories: cfg.accessories.map((a) => ({ ...a })),
  };
}

export function sanitizeWardrobeConfig(raw: unknown): FeiFeiWardrobeConfig {
  const fallback = cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const outfitId =
    typeof obj.outfitId === 'string' && OUTFIT_SET.has(obj.outfitId)
      ? (obj.outfitId as FeiFeiWardrobeOutfitId)
      : fallback.outfitId;
  const hairId =
    typeof obj.hairId === 'string' && HAIR_SET.has(obj.hairId)
      ? (obj.hairId as FeiFeiWardrobeHairId)
      : fallback.hairId;
  const hairColor =
    typeof obj.hairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.hairColor.trim())
      ? obj.hairColor.trim().toLowerCase()
      : null;

  let accessories: PlacedHairAccessory[] = fallback.accessories;
  if (Array.isArray(obj.accessories)) {
    const cleaned: PlacedHairAccessory[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(12, obj.accessories.length); i++) {
      const item = obj.accessories[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.id !== 'string' || !ACC_SET.has(rec.id)) continue;
      const meta = FEIFEI_WARDROBE_ACCESSORIES.find((a) => a.id === rec.id)!;
      const rawUid = typeof rec.uid === 'string' && rec.uid.trim() ? rec.uid.trim() : `${rec.id}-${i}`;
      const uid = seen.has(rawUid) ? `${rawUid}-${i}` : rawUid;
      seen.add(uid);
      const x = typeof rec.x === 'number' && Number.isFinite(rec.x) ? Math.max(-40, Math.min(280, rec.x)) : meta.defaultX;
      const y = typeof rec.y === 'number' && Number.isFinite(rec.y) ? Math.max(-40, Math.min(340, rec.y)) : meta.defaultY;
      const scale =
        typeof rec.scale === 'number' && Number.isFinite(rec.scale)
          ? Math.max(0.15, Math.min(2.5, rec.scale))
          : meta.defaultScale;
      const rotation =
        typeof rec.rotation === 'number' && Number.isFinite(rec.rotation)
          ? Math.max(-Math.PI, Math.min(Math.PI, rec.rotation))
          : meta.defaultRotation ?? 0;
      cleaned.push({ uid, id: meta.id, x, y, scale, rotation });
    }
    accessories = cleaned;
  }

  return { outfitId, hairId, hairColor, accessories };
}

export function isDefaultClassicWardrobe(cfg: FeiFeiWardrobeConfig): boolean {
  if (cfg.outfitId !== 'pink-lace' || cfg.hairId !== 'feifei' || cfg.hairColor !== null) return false;
  if (cfg.accessories.length !== 1) return false;
  const a = cfg.accessories[0];
  return (
    a.id === 'veil_bow' &&
    Math.abs(a.x - 120) < 0.5 &&
    Math.abs(a.y - 156) < 0.5 &&
    Math.abs(a.scale - 1) < 0.01 &&
    Math.abs(a.rotation) < 0.01
  );
}

export function getOutfitMeta(id: FeiFeiWardrobeOutfitId): WardrobeOutfitItem {
  return FEIFEI_WARDROBE_OUTFITS.find((o) => o.id === id) ?? FEIFEI_WARDROBE_OUTFITS[0];
}

export function getHairMeta(id: FeiFeiWardrobeHairId): WardrobeHairItem {
  return FEIFEI_WARDROBE_HAIRS.find((h) => h.id === id) ?? FEIFEI_WARDROBE_HAIRS[0];
}

export function getAccessoryMeta(id: FeiFeiWardrobeAccessoryId): WardrobeAccessoryItem {
  return FEIFEI_WARDROBE_ACCESSORIES.find((a) => a.id === id) ?? FEIFEI_WARDROBE_ACCESSORIES[0];
}

export function loadStoredWardrobeConfig(): FeiFeiWardrobeConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE);
    }
    const raw = window.localStorage.getItem(FEIFEI_WARDROBE_STORAGE_KEY);
    if (!raw) return cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE);
    return sanitizeWardrobeConfig(JSON.parse(raw));
  } catch {
    return cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE);
  }
}

export function saveStoredWardrobeConfig(cfg: FeiFeiWardrobeConfig): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FEIFEI_WARDROBE_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function getWardrobeSignature(cfg: FeiFeiWardrobeConfig): string {
  const accSig = cfg.accessories
    .map((a) => `${a.id}:${a.x.toFixed(1)},${a.y.toFixed(1)},${a.scale.toFixed(3)},${a.rotation.toFixed(3)}`)
    .join('|');
  return `${cfg.outfitId}|${cfg.hairId}|${cfg.hairColor ?? 'orig'}|${accSig}`;
}

// ---------------------------------------------------------------------------
// Watercolor-Preserving Hair Recoloring (self-contained, zero external deps)
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d > 0) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx === 0 ? 0 : d / mx, mx / 255];
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function recolorHairLayer(
  img: HTMLImageElement | HTMLCanvasElement,
  targetHex: string | null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  if (!targetHex) return canvas;

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = data.data;
  let sumL = 0;
  let n = 0;
  let hx = 0;
  let hy = 0;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 200) continue;
    const [h, s] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sumL += l;
    n++;
    hx += Math.cos((h * Math.PI) / 180) * s;
    hy += Math.sin((h * Math.PI) / 180) * s;
  }
  if (!n) return canvas;

  const meanL = Math.max(1, sumL / n);
  const hairHue = (Math.atan2(hy, hx) * 180) / Math.PI;
  const [tr, tg, tb] = hexToRgb(targetHex);
  const tl = 0.299 * tr + 0.587 * tg + 0.114 * tb;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 4) continue;
    const [h, s] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    let dh = Math.abs(h - ((hairHue + 360) % 360));
    if (dh > 180) dh = 360 - dh;
    // Protect pink ribbons/elastics on twintails & ponytail
    const protect = smooth(28, 46, dh) * smooth(0.24, 0.40, s);
    const m = 1 - protect;
    if (m <= 0) continue;
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const k = l / meanL;
    const lift = tl > meanL ? Math.pow(k, 0.85) : k;
    d[i] = d[i] * (1 - m) + Math.min(255, tr * lift) * m;
    d[i + 1] = d[i + 1] * (1 - m) + Math.min(255, tg * lift) * m;
    d[i + 2] = d[i + 2] * (1 - m) + Math.min(255, tb * lift) * m;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

// ---------------------------------------------------------------------------
// Asset Resolver & Sprite Compositor (used by FeiFeiRenderer AND Wardrobe Studio)
// ---------------------------------------------------------------------------

/** Resolves a wardrobe asset filename (e.g. `outfit_sailor-navy@2x.png`) to a loadable URL (sync or async). */
export type WardrobeAssetResolver = (filename: string) => string | Promise<string>;

export type WardrobeExprKey = 'idle' | 'blink' | 'shy' | 'happy';

export interface CompositedWardrobeSet {
  signature: string;
  idle: HTMLCanvasElement;
  blink: HTMLCanvasElement;
  shy: HTMLCanvasElement;
  happy: HTMLCanvasElement;
}

export class FeiFeiWardrobeCompositor {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly inflight = new Map<string, Promise<HTMLImageElement | null>>();
  private readonly recolorCache = new Map<string, HTMLCanvasElement>();
  private readonly alphaCache = new Map<string, ImageData>();
  private cachedSet: CompositedWardrobeSet | null = null;
  private readonly shoulderOverlayCache = new Map<string, HTMLCanvasElement>();
  private onUpdate?: () => void;

  constructor(private readonly resolver: WardrobeAssetResolver, onUpdate?: () => void) {
    this.onUpdate = onUpdate;
  }

  public setOnUpdate(cb: () => void): void {
    this.onUpdate = cb;
  }

  public getLoadedImage(filename: string): HTMLImageElement | null {
    const img = this.images.get(filename);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  public requestImage(filename: string): Promise<HTMLImageElement | null> {
    const existing = this.images.get(filename);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      return Promise.resolve(existing);
    }
    const pending = this.inflight.get(filename);
    if (pending) return pending;

    const p = (async (): Promise<HTMLImageElement | null> => {
      try {
        const url = await this.resolver(filename);
        if (!url) return null;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = url;
        });
        if (loaded && loaded.naturalWidth > 0) {
          this.images.set(filename, loaded);
          this.cachedSet = null;
          this.clearShoulderOverlayCache();
          this.onUpdate?.();
          return loaded;
        }
        return null;
      } catch {
        return null;
      } finally {
        this.inflight.delete(filename);
      }
    })();

    this.inflight.set(filename, p);
    return p;
  }

  public getRequiredFiles(cfg: FeiFeiWardrobeConfig, includeExpressions = true): string[] {
    const files = new Set<string>(['base_head@2x.png']);
    if (includeExpressions) {
      files.add('face_blink@2x.png');
      files.add('face_shy@2x.png');
      files.add('face_happy@2x.png');
    }
    const outfit = getOutfitMeta(cfg.outfitId);
    files.add(outfit.assetKey);
    const hair = getHairMeta(cfg.hairId);
    files.add(hair.frontAssetKey);
    if (hair.backAssetKey) files.add(hair.backAssetKey);
    for (const acc of cfg.accessories) {
      const meta = getAccessoryMeta(acc.id);
      files.add(meta.assetKey);
      if (meta.backAssetKey) files.add(meta.backAssetKey);
    }
    return [...files];
  }

  public async preloadConfig(cfg: FeiFeiWardrobeConfig, includeExpressions = true): Promise<boolean> {
    const files = this.getRequiredFiles(cfg, includeExpressions);
    const res = await Promise.all(files.map((f) => this.requestImage(f)));
    return res.every(Boolean);
  }

  public async preloadAllCatalog(): Promise<void> {
    const all = new Set<string>([
      'base_head@2x.png',
      'face_blink@2x.png',
      'face_shy@2x.png',
      'face_happy@2x.png',
    ]);
    for (const o of FEIFEI_WARDROBE_OUTFITS) all.add(o.assetKey);
    for (const h of FEIFEI_WARDROBE_HAIRS) {
      all.add(h.frontAssetKey);
      if (h.backAssetKey) all.add(h.backAssetKey);
    }
    for (const a of FEIFEI_WARDROBE_ACCESSORIES) {
      all.add(a.assetKey);
      if (a.backAssetKey) all.add(a.backAssetKey);
    }
    await Promise.all([...all].map((f) => this.requestImage(f)));
  }

  private getHairDrawable(filename: string, hairColor: string | null): HTMLImageElement | HTMLCanvasElement | null {
    const img = this.getLoadedImage(filename);
    if (!img) return null;
    if (!hairColor) return img;
    const key = `${filename}|${hairColor}`;
    let c = this.recolorCache.get(key);
    if (!c) {
      c = recolorHairLayer(img, hairColor);
      this.recolorCache.set(key, c);
      if (this.recolorCache.size > 20) {
        const oldest = this.recolorCache.keys().next().value;
        if (oldest) this.recolorCache.delete(oldest);
      }
    }
    return c;
  }

  private drawAccessoryImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    acc: PlacedHairAccessory,
    fullFrame: boolean,
    selected: boolean,
  ): void {
    const w = fullFrame ? WARDROBE_SPRITE_W : img.width / WARDROBE_ASSET_SCALE;
    const h = fullFrame ? WARDROBE_SPRITE_H : img.height / WARDROBE_ASSET_SCALE;
    ctx.save();
    ctx.translate(acc.x, acc.y);
    ctx.rotate(acc.rotation);
    ctx.scale(acc.scale, acc.scale);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    if (selected) {
      // For fullFrame veil_bow, frame only the bow area so selection box looks crisp
      const bx = fullFrame ? -68 : -w / 2 - 2;
      const by = fullFrame ? -156 : -h / 2 - 2;
      const bw = fullFrame ? 136 : w + 4;
      const bh = fullFrame ? 64 : h + 4;
      ctx.strokeStyle = 'rgba(217, 98, 136, 0.92)';
      ctx.setLineDash([3 / acc.scale, 2 / acc.scale]);
      ctx.lineWidth = 1.2 / acc.scale;
      ctx.strokeRect(bx, by, bw, bh);
    }
    ctx.restore();
  }

  /**
   * Render layered wardrobe onto ctx (ctx MUST be scaled to 240x312 sprite space).
   * Returns true if all required layers for this config were ready and drawn.
   */
  public renderToContext(
    ctx: CanvasRenderingContext2D,
    cfg: FeiFeiWardrobeConfig,
    options?: {
      expr?: WardrobeExprKey;
      selectedAccUid?: string | null;
      /** Optional callback drawn right after head/expression & BEFORE front hair (e.g. live gaze eyes!) */
      drawFaceOverlay?: (ctx: CanvasRenderingContext2D) => void;
    },
  ): boolean {
    const expr = options?.expr ?? 'idle';
    const baseHead = this.getLoadedImage('base_head@2x.png');
    const outfitMeta = getOutfitMeta(cfg.outfitId);
    const outfitImg = this.getLoadedImage(outfitMeta.assetKey);
    const hairMeta = getHairMeta(cfg.hairId);
    const hairFront = this.getHairDrawable(hairMeta.frontAssetKey, cfg.hairColor);
    const hairBack = hairMeta.backAssetKey
      ? this.getHairDrawable(hairMeta.backAssetKey, cfg.hairColor)
      : null;

    if (!baseHead || !outfitImg || !hairFront) {
      // Kick off lazy loading in background
      void this.preloadConfig(cfg, true);
      return false;
    }
    if (hairMeta.backAssetKey && !hairBack) {
      void this.requestImage(hairMeta.backAssetKey);
      return false;
    }

    // 1. Back hair accessories (e.g. lace veil)
    for (const acc of cfg.accessories) {
      const meta = getAccessoryMeta(acc.id);
      if (!meta.backAssetKey) continue;
      const backImg = this.getLoadedImage(meta.backAssetKey);
      if (!backImg) {
        void this.requestImage(meta.backAssetKey);
        continue;
      }
      this.drawAccessoryImage(ctx, backImg, acc, Boolean(meta.fullFrame), false);
    }

    // 2. Back hair (behind clothes & shoulders)
    if (hairBack) {
      ctx.drawImage(hairBack, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);
    }

    // 3. Outfit (armless torso & skirt)
    ctx.drawImage(outfitImg, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);

    // 4. Base head (exact FeiFei face shape + ears + chin outline + idle face)
    ctx.drawImage(baseHead, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);

    // 5. Original expression patch (blink / shy / happy)
    if (expr !== 'idle') {
      const patch = this.getLoadedImage(`face_${expr}@2x.png`);
      if (patch) {
        ctx.drawImage(patch, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);
      } else {
        void this.requestImage(`face_${expr}@2x.png`);
      }
    }

    // 5b. Optional dynamic face overlay (live gaze eyes / Face Studio)
    if (options?.drawFaceOverlay) {
      options.drawFaceOverlay(ctx);
    }

    // 6. Front hair (bangs, crown, cheek wisps)
    ctx.drawImage(hairFront, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);

    // 7. Front hair accessories
    for (const acc of cfg.accessories) {
      const meta = getAccessoryMeta(acc.id);
      const frontImg = this.getLoadedImage(meta.assetKey);
      if (!frontImg) {
        void this.requestImage(meta.assetKey);
        continue;
      }
      this.drawAccessoryImage(
        ctx,
        frontImg,
        acc,
        Boolean(meta.fullFrame),
        acc.uid === options?.selectedAccUid,
      );
    }

    return true;
  }

  /**
   * Draws only the front hair and front accessories (in 240x312 sprite space).
   * Used after live eyes / Face Studio expressions so bangs & clips always layer cleanly over forehead/brows.
   */
  public drawFrontHairAndAccessories(ctx: CanvasRenderingContext2D, cfg: FeiFeiWardrobeConfig): void {
    const hairMeta = getHairMeta(cfg.hairId);
    const hairFront = this.getHairDrawable(hairMeta.frontAssetKey, cfg.hairColor);
    if (hairFront) {
      ctx.drawImage(hairFront, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);
    }
    for (const acc of cfg.accessories) {
      const meta = getAccessoryMeta(acc.id);
      const frontImg = this.getLoadedImage(meta.assetKey);
      if (!frontImg) continue;
      this.drawAccessoryImage(ctx, frontImg, acc, Boolean(meta.fullFrame), false);
    }
  }

  private clearShoulderOverlayCache(): void {
    for (const c of this.shoulderOverlayCache.values()) {
      c.width = 0;
      c.height = 0;
    }
    this.shoulderOverlayCache.clear();
  }

  /**
   * Returns a cached @2x (480x624) collar/upper-torso overlay for the active wardrobe outfit.
   * Drawn AFTER sleeves/upper-arms in `renderForeground()` so dynamic sleeves emerge naturally
   * from behind collars, straps & bodices (never pasted on top of the chest), while keeping
   * forearms, cuffs, hands, chin outline, and front hair wisps cleanly unoccluded.
   */
  public getShoulderOverlay(
    cfg: FeiFeiWardrobeConfig,
    overlayCfg?: CompanionShoulderOverlayConfig,
  ): HTMLCanvasElement | null {
    const outfitMeta = getOutfitMeta(cfg.outfitId);
    const hairMeta = getHairMeta(cfg.hairId);
    const yMin = overlayCfg?.yMin ?? 152;
    const yMax = overlayCfg?.yMax ?? 188;
    const featherPx = Math.max(1, overlayCfg?.featherPx ?? 10);
    const yFadeEnd = yMax + featherPx;
    const key = `${cfg.outfitId}|${cfg.hairId}|${yMin}|${yMax}|${featherPx}`;
    const existing = this.shoulderOverlayCache.get(key);
    if (existing) {
      return existing;
    }

    const outfitImg = this.getLoadedImage(outfitMeta.assetKey);
    const baseHead = this.getLoadedImage('base_head@2x.png');
    const hairFront = this.getLoadedImage(hairMeta.frontAssetKey);
    if (!outfitImg || !baseHead) {
      if (!outfitImg) void this.requestImage(outfitMeta.assetKey);
      if (!baseHead) void this.requestImage('base_head@2x.png');
      return null;
    }

    const c = document.createElement('canvas');
    c.width = WARDROBE_SPRITE_W * WARDROBE_ASSET_SCALE;
    c.height = WARDROBE_SPRITE_H * WARDROBE_ASSET_SCALE;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.scale(WARDROBE_ASSET_SCALE, WARDROBE_ASSET_SCALE);
    ctx.drawImage(outfitImg, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);

    // Mask to anatomical shoulder/collar part (`yMin..yMax` opaque, smooth `featherPx` fade-out)
    // so sleeve roots tuck cleanly behind collars/bodices while lower forearms & hands stay in front.
    const topStart = Math.max(0, yMin - 2);
    const span = Math.max(4, yFadeEnd - topStart);
    ctx.globalCompositeOperation = 'destination-in';
    const maskGrad = ctx.createLinearGradient(0, topStart, 0, yFadeEnd);
    maskGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
    maskGrad.addColorStop(Math.min(0.2, 2 / span), 'rgba(0,0,0,1)');
    maskGrad.addColorStop(Math.max(0.25, (yMax - topStart) / span), 'rgba(0,0,0,1)');
    maskGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, topStart, WARDROBE_SPRITE_W, span);

    // Punch out head/chin and front-hair/earring silhouettes so neck pixels never overwrite jawlines or earrings.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(baseHead, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);
    if (hairFront) {
      ctx.drawImage(hairFront, 0, 0, WARDROBE_SPRITE_W, WARDROBE_SPRITE_H);
    }
    ctx.globalCompositeOperation = 'source-over';

    this.shoulderOverlayCache.set(key, c);
    if (this.shoulderOverlayCache.size > 6) {
      const oldestKey = this.shoulderOverlayCache.keys().next().value;
      if (oldestKey) {
        const oldCanvas = this.shoulderOverlayCache.get(oldestKey);
        if (oldCanvas) {
          oldCanvas.width = 0;
          oldCanvas.height = 0;
        }
        this.shoulderOverlayCache.delete(oldestKey);
      }
    }
    return c;
  }

  /**
   * Returns cached @2x (480x624) composited canvases for `idle`, `blink`, `shy`, `happy`.
   * Rebuilds ONLY when wardrobe config changes or newly loaded images arrive -> 0ms runtime cost per frame!
   */
  public getCompositedSet(cfg: FeiFeiWardrobeConfig): CompositedWardrobeSet | null {
    const sig = getWardrobeSignature(cfg);
    if (this.cachedSet && this.cachedSet.signature === sig) {
      return this.cachedSet;
    }

    const req = this.getRequiredFiles(cfg, true);
    let allReady = true;
    for (const f of req) {
      if (!this.getLoadedImage(f)) {
        allReady = false;
        void this.requestImage(f);
      }
    }
    if (!allReady) return null;

    const renderOne = (expr: WardrobeExprKey): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = WARDROBE_SPRITE_W * WARDROBE_ASSET_SCALE;
      c.height = WARDROBE_SPRITE_H * WARDROBE_ASSET_SCALE;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.scale(WARDROBE_ASSET_SCALE, WARDROBE_ASSET_SCALE);
        this.renderToContext(ctx, cfg, { expr });
      }
      return c;
    };

    this.cachedSet = {
      signature: sig,
      idle: renderOne('idle'),
      blink: renderOne('blink'),
      shy: renderOne('shy'),
      happy: renderOne('happy'),
    };
    return this.cachedSet;
  }

  private getAlphaData(filename: string): ImageData | null {
    let cached = this.alphaCache.get(filename);
    if (cached) return cached;
    const img = this.getLoadedImage(filename);
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    cached = ctx.getImageData(0, 0, c.width, c.height);
    this.alphaCache.set(filename, cached);
    return cached;
  }

  /** Hit-test hair accessories in 240x312 sprite space (pixel-alpha accurate with 3px tolerance). */
  public hitTestAccessory(cfg: FeiFeiWardrobeConfig, sx: number, sy: number): string | null {
    for (let i = cfg.accessories.length - 1; i >= 0; i--) {
      const acc = cfg.accessories[i];
      const meta = getAccessoryMeta(acc.id);
      const img = this.getLoadedImage(meta.assetKey);
      if (!img) continue;
      const w = meta.fullFrame ? WARDROBE_SPRITE_W : img.width / WARDROBE_ASSET_SCALE;
      const h = meta.fullFrame ? WARDROBE_SPRITE_H : img.height / WARDROBE_ASSET_SCALE;
      const dx = sx - acc.x;
      const dy = sy - acc.y;
      const cos = Math.cos(-acc.rotation);
      const sin = Math.sin(-acc.rotation);
      const lx = (dx * cos - dy * sin) / acc.scale + w / 2;
      const ly = (dx * sin + dy * cos) / acc.scale + h / 2;
      if (lx < -3 || ly < -3 || lx > w + 3 || ly > h + 3) continue;
      const alpha = this.getAlphaData(meta.assetKey);
      if (!alpha) continue;
      const tol = 3;
      for (let oy = -tol; oy <= tol; oy += tol) {
        for (let ox = -tol; ox <= tol; ox += tol) {
          const px = Math.round((lx + ox) * WARDROBE_ASSET_SCALE);
          const py = Math.round((ly + oy) * WARDROBE_ASSET_SCALE);
          if (px < 0 || py < 0 || px >= alpha.width || py >= alpha.height) continue;
          if (alpha.data[(py * alpha.width + px) * 4 + 3] > 35) return acc.uid;
        }
      }
    }
    return null;
  }

  public dispose(): void {
    this.images.clear();
    this.inflight.clear();
    this.recolorCache.clear();
    this.alphaCache.clear();
    if (this.cachedSet) {
      for (const k of ['idle', 'blink', 'shy', 'happy'] as const) {
        this.cachedSet[k].width = 0;
        this.cachedSet[k].height = 0;
      }
      this.cachedSet = null;
    }
    this.clearShoulderOverlayCache();
  }
}
