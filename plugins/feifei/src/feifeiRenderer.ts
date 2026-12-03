import type {
  CompanionLayout,
  CompanionRenderer,
  CompanionWardrobeBridge,
  CompanionWardrobeCatalog,
  CompanionWardrobeSnapshot,
} from '../../../src/companionPlugin';
import {
  computeNaturalHangingElbow,
  computeTwoBoneElbow,
  drawBentStyledArm,
  drawStyledArm,
  drawStyledEdgePeekHands,
  resolveShoulderOverlayConfig,
  type BentArmDrawPart,
} from '../../kit';
import {
  DEFAULT_FEIFEI_OUTFIT,
  FEIFEI_OUTFIT_PRESETS,
  type FeiFeiOutfitStyle,
} from './outfit';
import {
  DEFAULT_FEIFEI_WARDROBE,
  FEIFEI_HAIR_SWATCHES,
  FEIFEI_WARDROBE_ACCESSORIES,
  FEIFEI_WARDROBE_HAIRS,
  FEIFEI_WARDROBE_OUTFITS,
  FEIFEI_WARDROBE_PRESETS,
  FEIFEI_WARDROBE_STORAGE_KEY,
  FeiFeiWardrobeCompositor,
  cloneWardrobeConfig,
  getAccessoryMeta,
  getHairMeta,
  getOutfitMeta,
  isDefaultClassicWardrobe,
  loadStoredWardrobeConfig,
  makeDefaultAccessory,
  sanitizeWardrobeConfig,
  saveStoredWardrobeConfig,
  type FeiFeiWardrobeAccessoryId,
  type FeiFeiWardrobeConfig,
  type FeiFeiWardrobeHairId,
  type FeiFeiWardrobeOutfitId,
  type HairColorSwatch,
  type PlacedHairAccessory,
  type WardrobeAccessoryItem,
  type WardrobeAssetResolver,
  type WardrobeHairItem,
  type WardrobeOutfitItem,
  type WardrobePreset,
} from './wardrobe';
import {
  DEFAULT_CUSTOM_FACE,
  DEFAULT_FACE_STUDIO_CONFIG,
  DEFAULT_SAVED_FACES,
  FEIFEI_FACE_BROW_OPTIONS,
  FEIFEI_FACE_EYE_OPTIONS,
  FEIFEI_FACE_FULL_OPTIONS,
  FEIFEI_FACE_FX_OPTIONS,
  FEIFEI_FACE_MOUTH_OPTIONS,
  FEIFEI_FACE_PRESET_OPTIONS,
  formatCustomFaceKaomoji,
  getCustomFaceBlushBoost,
  getCustomFaceDesiredFrameMs,
  randomCustomFaceSpec,
  renderCustomFaceSpec,
  sanitizeCustomFaceSpec,
  sanitizeFaceStudioConfig,
  type FaceAnchorMetrics,
  type FacePartOption,
  type FacePresetCategory,
  type FeiFeiCustomFaceSpec,
  type FeiFeiFaceBindMode,
  type FeiFeiFaceBrowStyle,
  type FeiFeiFaceEyeStyle,
  type FeiFeiFaceFullMode,
  type FeiFeiFaceFxStyle,
  type FeiFeiFaceMouthStyle,
  type FeiFeiFacePresetOption,
  type FeiFeiFaceStudioConfig,
  type FeiFeiSavedFacePreset,
} from './feifeiFaceBuilder';

export interface FeiFeiSpriteUrls {
  idle: string;
  blink: string;
  shy: string;
  happy: string;
  plane: string;
}

type DaFeiYuLayout = CompanionLayout;

function resolveFeiFeiLayoutMetrics(layout: DaFeiYuLayout) {
  const id = layout.keyboardLayout ?? (layout.is108 ? '108' : '65');
  if (id === '108') {
    return {
      charX: 268,
      baseCharY: 387,
      drawW: 260,
      mouseShiftTyping: -88,
      mouseShiftIdle: -115,
      typingShiftAmp: 22,
      maxMouseReachBonus: 10,
    };
  }
  if (id === '98') {
    return {
      charX: 232,
      baseCharY: 386,
      drawW: 256,
      mouseShiftTyping: -64,
      mouseShiftIdle: -74,
      typingShiftAmp: 18,
      maxMouseReachBonus: 5,
    };
  }
  if (id === 'macbook') {
    return {
      charX: 192,
      baseCharY: 387,
      drawW: 252,
      mouseShiftTyping: -38,
      mouseShiftIdle: -34,
      typingShiftAmp: 13,
      maxMouseReachBonus: 0,
    };
  }
  return {
    charX: 192,
    baseCharY: 392,
    drawW: 252,
    mouseShiftTyping: -38,
    mouseShiftIdle: -34,
    typingShiftAmp: 13,
    maxMouseReachBonus: 0,
  };
}

export {
  DEFAULT_FEIFEI_OUTFIT,
  FEIFEI_OUTFIT_PRESETS,
  type FeiFeiOutfitStyle,
};

export {
  DEFAULT_FEIFEI_WARDROBE,
  FEIFEI_HAIR_SWATCHES,
  FEIFEI_WARDROBE_ACCESSORIES,
  FEIFEI_WARDROBE_HAIRS,
  FEIFEI_WARDROBE_OUTFITS,
  FEIFEI_WARDROBE_PRESETS,
  FEIFEI_WARDROBE_STORAGE_KEY,
  FeiFeiWardrobeCompositor,
  cloneWardrobeConfig,
  getAccessoryMeta,
  getHairMeta,
  getOutfitMeta,
  isDefaultClassicWardrobe,
  loadStoredWardrobeConfig,
  makeDefaultAccessory,
  sanitizeWardrobeConfig,
  saveStoredWardrobeConfig,
  type FeiFeiWardrobeAccessoryId,
  type FeiFeiWardrobeConfig,
  type FeiFeiWardrobeHairId,
  type FeiFeiWardrobeOutfitId,
  type HairColorSwatch,
  type PlacedHairAccessory,
  type WardrobeAccessoryItem,
  type WardrobeAssetResolver,
  type WardrobeHairItem,
  type WardrobeOutfitItem,
  type WardrobePreset,
};

export {
  DEFAULT_CUSTOM_FACE,
  DEFAULT_FACE_STUDIO_CONFIG,
  DEFAULT_SAVED_FACES,
  FEIFEI_FACE_BROW_OPTIONS,
  FEIFEI_FACE_EYE_OPTIONS,
  FEIFEI_FACE_FULL_OPTIONS,
  FEIFEI_FACE_FX_OPTIONS,
  FEIFEI_FACE_MOUTH_OPTIONS,
  FEIFEI_FACE_PRESET_OPTIONS,
  formatCustomFaceKaomoji,
  type FaceAnchorMetrics,
  type FacePartOption,
  type FacePresetCategory,
  type FeiFeiCustomFaceSpec,
  type FeiFeiFaceBindMode,
  type FeiFeiFaceBrowStyle,
  type FeiFeiFaceEyeStyle,
  type FeiFeiFaceFullMode,
  type FeiFeiFaceFxStyle,
  type FeiFeiFaceMouthStyle,
  type FeiFeiFacePresetOption,
  type FeiFeiFaceStudioConfig,
  type FeiFeiSavedFacePreset,
};

interface HandState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  lastAt: number;
  squash: number;
  heldVks: Set<number>;
}

interface BreezeRing {
  x: number;
  y: number;
  r: number;
  life: number;
  warm: boolean;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'heart' | 'sparkle' | 'plane' | 'note' | 'anger' | 'dizzy' | 'z';
  seed?: number;
}

const SPRITE_W = 240;
const SPRITE_H = 312;
const FEIFEI_TUNING_STORAGE_KEY = 'kurocat_feifei_tuning_v2';
const FEIFEI_FACE_STUDIO_STORAGE_KEY = 'kurocat_feifei_face_studio_v2';

export type FeiFeiPoseOverride = 'auto' | 'idle' | 'typing' | 'mouse' | 'happy';

export type FeiFeiTypingTier = 1 | 2 | 3;

export type FeiFeiExpressionId =
  | 't1_smug'
  | 't1_sparkle'
  | 't1_wink'
  | 't2_fluster'
  | 't2_shock'
  | 't2_puff'
  | 't3_grit'
  | 't3_huff'
  | 't3_dizzy'
  | 't3_big_x';

export type FeiFeiExpressionOverride = 'auto' | FeiFeiExpressionId;

export type FeiFeiIdleActivity = 'none' | 'sleep' | 'draw' | 'lollipop' | 'milk';
export type FeiFeiIdleActivityOverride = 'auto' | 'sleep' | 'draw' | 'lollipop' | 'milk';
export type FeiFeiLollipopPhaseOverride = 'auto' | 'rest' | 'lick';

export interface FeiFeiExpressionOption {
  id: FeiFeiExpressionId;
  tier: FeiFeiTypingTier;
  kaomoji: string;
  label: string;
  tip: string;
}

export interface FeiFeiIdleActivityOption {
  id: Exclude<FeiFeiIdleActivity, 'none'>;
  emoji: string;
  label: string;
  tip: string;
}

export interface FeiFeiActiveMoodInfo {
  mode: 'privacy' | 'happy' | 'custom_face' | 'idle_activity' | 'typing_tier' | 'idle';
  tier: 0 | 1 | 2 | 3;
  expressionId: FeiFeiExpressionId | null;
  idleActivity: FeiFeiIdleActivity;
  label: string;
}

export const FEIFEI_EXPRESSION_OPTIONS: ReadonlyArray<FeiFeiExpressionOption> = [
  { id: 't1_smug', tier: 1, kaomoji: '( ¬ ω ¬ )', label: '小得瑟', tip: '一级连打：半眯斜眼 + 软萌猫嘴 + 温柔短眉 + 清爽原颊，敲字悠闲小得瑟' },
  { id: 't1_sparkle', tier: 1, kaomoji: '( ✦ D ✦ )', label: '亮晶晶', tip: '一级连打：绘本亮晶晶星星大眼 + 粉嫩张嘴笑，偶尔冒小星芒' },
  { id: 't1_wink', tier: 1, kaomoji: '( > ● 😋 )', label: '俏皮Wink', tip: '一级连打：左眼俏皮 Wink + 吐小舌头，右眼还会实时追随按键' },
  { id: 't2_fluster', tier: 2, kaomoji: '( > ﹏ < )', label: '手忙脚乱', tip: '二级加速：挤眼波浪嘴配小汗滴与紧张微抖' },
  { id: 't2_shock', tier: 2, kaomoji: '( O o O )💦', label: '惊呆白圆眼', tip: '二级加速：绘本纯白圆眼 + 惊讶小粉嘴 + 慌张飞溅小水滴' },
  { id: 't2_puff', tier: 2, kaomoji: '( > ₃ < )', label: '鼓腮憋气', tip: '二级加速：挤眼鼓起小脸颊用力敲键盘' },
  { id: 't3_grit', tier: 3, kaomoji: '( #ˋ 皿 ´ )💢', label: '咬牙暴走', tip: '三级过载：咬牙切齿微抖 + 额头跳动青筋' },
  { id: 't3_huff', tier: 3, kaomoji: '( ˋ へ ´ )💢', label: '气鼓鼓', tip: '三级过载：倒八字眉奶凶撇嘴 + 额头青筋' },
  { id: 't3_dizzy', tier: 3, kaomoji: '( @ _ @ )', label: '蚊香眼', tip: '三级过载：双眼螺旋持续旋转 + 头顶转圈小星星' },
  { id: 't3_big_x', tier: 3, kaomoji: '( ╳〰 )', label: '吓坏大X脸', tip: '三级过载：绘本额头吓蓝 + 整脸大叉叉 ╳ + 抖动粉色波浪嘴' },
];

const BUILTIN_TYPING_FACE_RECIPES: Partial<Record<FeiFeiExpressionId, FeiFeiCustomFaceSpec>> = {
  t1_smug: { fullFace: 'none', eyes: 'half_lid', mouth: 'cat_w', brows: 'soft', fx: 'none' },
  t1_sparkle: { fullFace: 'none', eyes: 'sparkle', mouth: 'open_d', brows: 'happy', fx: 'sparkle_cross' },
  t1_wink: { fullFace: 'none', eyes: 'wink_l', mouth: 'blep', brows: 'happy', fx: 'nose_hatch' },
  t2_shock: { fullFace: 'none', eyes: 'white_shock', mouth: 'small_o', brows: 'none', fx: 'sweat_splash' },
  t3_big_x: { fullFace: 'big_x', eyes: 'chevron', mouth: 'peanut_wobble', brows: 'none', fx: 'scared_blue' },
};

export const FEIFEI_IDLE_ACTIVITY_OPTIONS: ReadonlyArray<FeiFeiIdleActivityOption> = [
  { id: 'sleep', emoji: '💤', label: '打瞌睡', tip: '长待机自动随机触发：钓鱼点头、呼吸鼻涕泡与飘浮 Zzz' },
  { id: 'draw', emoji: '🎨', label: '画肖像', tip: '长待机自动随机触发：一边抬头打量屏幕前的你一边认真作画，最后得意翻板展示灵魂乱画！' },
  { id: 'lollipop', emoji: '🍭', label: '吃棒棒糖', tip: '长待机自动随机触发：举起草莓漩涡棒棒糖一凑一退幸福嘬糖' },
  { id: 'milk', emoji: '🍼', label: '开心喝奶', tip: '长待机自动随机触发：双手抱着小奶瓶幸福嘬嘬嘬，喝得脸颊红扑扑！' },
];

const TIER_EXPRESSION_POOLS: Record<FeiFeiTypingTier, readonly FeiFeiExpressionId[]> = {
  1: ['t1_smug', 't1_sparkle', 't1_wink'],
  2: ['t2_fluster', 't2_shock', 't2_puff'],
  3: ['t3_grit', 't3_huff', 't3_dizzy', 't3_big_x'],
};

const EXPRESSION_OPTION_MAP: Readonly<Record<FeiFeiExpressionId, FeiFeiExpressionOption>> =
  FEIFEI_EXPRESSION_OPTIONS.reduce(
    (acc, opt) => {
      acc[opt.id] = opt;
      return acc;
    },
    {} as Record<FeiFeiExpressionId, FeiFeiExpressionOption>,
  );

const IDLE_ACTIVITY_POOL: ReadonlyArray<Exclude<FeiFeiIdleActivity, 'none'>> = [
  'sleep',
  'draw',
  'lollipop',
  'milk',
];

export interface FeiFeiTuningConfig {
  /** 肩膀轴心上下偏移（px，正值下移，负值上移） */
  pivotYOffset: number;
  /** 肩膀轴心左右外扩偏移（px，正值外扩，负值内收） */
  pivotXSpread: number;
  /** 待机手臂总长度（px） */
  idleArmLen: number;
  /** 待机手臂向外张开幅度（px） */
  idleArmSpread: number;
  /** 手臂向外弯曲弧度（px，正值向外弯，0=笔直，负值向内弯） */
  armBend: number;
  /** 打字最大伸手长度（px） */
  typingMaxReach: number;
  /** 开心欢呼手臂长度（px） */
  happyArmLen: number;
  /** 握鼠标左臂最大长度（px，65% 基准，108 键自动 +10） */
  mouseMaxReach: number;
  /** 握鼠标手部前后偏移（px，正值往鼠标后掌移/远离按键，负值靠近按键） */
  mouseGripOffsetY: number;
  /** 握鼠标手部左右微调（px） */
  mouseGripOffsetX: number;
  /** 袖子粗细倍率 */
  armThickness: number;
  /** 小圆手大小倍率 */
  handScale: number;
  /** 眼睛整体大小倍率 */
  eyeScale: number;
  /** 眼神追随幅度倍率 */
  eyeFollowGain: number;
  /** 角色身体上下偏移（px，正值下移，负值上移） */
  bodyOffsetY: number;
  /** 角色身体整体缩放倍率 */
  bodyScale: number;
  /** 棒棒糖肘部下沉高度（px，越大越往下靠腰部） */
  lollipopElbowDropY: number;
  /** 棒棒糖肘部外展偏移（px，正值外展，0/负值贴近身体） */
  lollipopElbowFlareX: number;
  /** 棒棒糖欣赏态手部横移（px，相对嘴巴） */
  lollipopRestX: number;
  /** 棒棒糖欣赏态手部纵移（px，相对嘴巴） */
  lollipopRestY: number;
  /** 棒棒糖贴嘴嘬态手部横移（px，相对嘴巴） */
  lollipopLickX: number;
  /** 棒棒糖贴嘴嘬态手部纵移（px，相对嘴巴） */
  lollipopLickY: number;
  /** 打瞌睡双臂外弯弧度（px，越大越明显先外弯再内收） */
  sleepArmBend: number;
  /** 喝奶双臂肘部下沉高度（px） */
  milkElbowDropY: number;
  /** 喝奶双臂肘部外展偏移（px） */
  milkElbowFlareX: number;
  /** 是否在画布上显示肩膀轴心辅助十字 */
  showPivotGizmo: boolean;
}

export const DEFAULT_FEIFEI_TUNING: Readonly<FeiFeiTuningConfig> = {
  pivotYOffset: -2,
  pivotXSpread: 2.5,
  idleArmLen: 57,
  idleArmSpread: 12,
  armBend: 5,
  typingMaxReach: 78,
  happyArmLen: 63,
  mouseMaxReach: 112,
  mouseGripOffsetY: 0,
  mouseGripOffsetX: 0,
  armThickness: 0.87,
  handScale: 1,
  eyeScale: 1,
  eyeFollowGain: 1,
  bodyOffsetY: 0,
  bodyScale: 0.95,
  lollipopElbowDropY: 26.5,
  lollipopElbowFlareX: 11.5,
  lollipopRestX: 28,
  lollipopRestY: 48.5,
  lollipopLickX: 15,
  lollipopLickY: 41,
  sleepArmBend: 12.5,
  milkElbowDropY: 27.5,
  milkElbowFlareX: 7,
  showPivotGizmo: false,
};

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeFeiFeiTuning(
  raw: Partial<FeiFeiTuningConfig> | null | undefined,
  base: FeiFeiTuningConfig = { ...DEFAULT_FEIFEI_TUNING },
): FeiFeiTuningConfig {
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    pivotYOffset: clampNum(raw.pivotYOffset, -35, 35, base.pivotYOffset),
    pivotXSpread: clampNum(raw.pivotXSpread, -25, 25, base.pivotXSpread),
    idleArmLen: clampNum(raw.idleArmLen, 18, 100, base.idleArmLen),
    idleArmSpread: clampNum(raw.idleArmSpread, 0, 45, base.idleArmSpread),
    armBend: clampNum(raw.armBend, -25, 32, base.armBend),
    typingMaxReach: clampNum(raw.typingMaxReach, 45, 155, base.typingMaxReach),
    happyArmLen: clampNum(raw.happyArmLen, 18, 100, base.happyArmLen),
    mouseMaxReach: clampNum(raw.mouseMaxReach, 60, 160, base.mouseMaxReach),
    mouseGripOffsetY: clampNum(raw.mouseGripOffsetY, -25, 25, base.mouseGripOffsetY),
    mouseGripOffsetX: clampNum(raw.mouseGripOffsetX, -20, 20, base.mouseGripOffsetX),
    armThickness: clampNum(raw.armThickness, 0.55, 1.65, base.armThickness),
    handScale: clampNum(raw.handScale, 0.55, 1.65, base.handScale),
    eyeScale: clampNum(raw.eyeScale, 0.65, 1.50, base.eyeScale),
    eyeFollowGain: clampNum(raw.eyeFollowGain, 0, 2.20, base.eyeFollowGain),
    bodyOffsetY: clampNum(raw.bodyOffsetY, -40, 40, base.bodyOffsetY),
    bodyScale: clampNum(raw.bodyScale, 0.78, 1.28, base.bodyScale),
    lollipopElbowDropY: clampNum(raw.lollipopElbowDropY, 16, 58, base.lollipopElbowDropY),
    lollipopElbowFlareX: clampNum(raw.lollipopElbowFlareX, -16, 24, base.lollipopElbowFlareX),
    lollipopRestX: clampNum(raw.lollipopRestX, 4, 56, base.lollipopRestX),
    lollipopRestY: clampNum(raw.lollipopRestY, 28, 84, base.lollipopRestY),
    lollipopLickX: clampNum(raw.lollipopLickX, 0, 36, base.lollipopLickX),
    lollipopLickY: clampNum(raw.lollipopLickY, 20, 66, base.lollipopLickY),
    sleepArmBend: clampNum(raw.sleepArmBend, 0, 24, base.sleepArmBend),
    milkElbowDropY: clampNum(raw.milkElbowDropY, 16, 54, base.milkElbowDropY),
    milkElbowFlareX: clampNum(raw.milkElbowFlareX, -12, 26, base.milkElbowFlareX),
    showPivotGizmo:
      typeof raw.showPivotGizmo === 'boolean' ? raw.showPivotGizmo : base.showPivotGizmo,
  };
}

function loadStoredFeiFeiTuning(): FeiFeiTuningConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_FEIFEI_TUNING };
    const text = localStorage.getItem(FEIFEI_TUNING_STORAGE_KEY);
    if (!text) return { ...DEFAULT_FEIFEI_TUNING };
    const parsed = JSON.parse(text) as Partial<FeiFeiTuningConfig>;
    return sanitizeFeiFeiTuning(parsed, { ...DEFAULT_FEIFEI_TUNING });
  } catch {
    return { ...DEFAULT_FEIFEI_TUNING };
  }
}

function saveStoredFeiFeiTuning(cfg: FeiFeiTuningConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FEIFEI_TUNING_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

function loadStoredFaceStudioConfig(): FeiFeiFaceStudioConfig {
  try {
    if (typeof localStorage === 'undefined') {
      return sanitizeFaceStudioConfig(DEFAULT_FACE_STUDIO_CONFIG);
    }
    const text = localStorage.getItem(FEIFEI_FACE_STUDIO_STORAGE_KEY);
    if (!text) return sanitizeFaceStudioConfig(DEFAULT_FACE_STUDIO_CONFIG);
    return sanitizeFaceStudioConfig(JSON.parse(text));
  } catch {
    return sanitizeFaceStudioConfig(DEFAULT_FACE_STUDIO_CONFIG);
  }
}

function saveStoredFaceStudioConfig(cfg: FeiFeiFaceStudioConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FEIFEI_FACE_STUDIO_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

/**
 * FeiFei (小飞飞 / 粉裙小女孩) companion renderer for KuroCat.
 * Hand-drawn warm watercolor storybook girl in a pastel-pink ruffled lace pinafore dress
 * and cream ribbon veil bow, paired with:
 *  - 360° live cursor + keycap/mouse eye gaze tracking with natural upper-eyelid follow
 *    (curious starry upward gaze when looking up, drooping upper lid when looking down -> zero sanpaku)
 *  - Shoulder-ruffle-tucked tapered bishop puff sleeves, dainty gathered cuffs & cute thumb-mitten child hands
 *  - Escort white-and-sky-blue miniature toy airliner that hovers in a gentle figure-8 breeze
 *    and swoops down to boop keys as a playful "third hand"
 *  - Typing-speed hysteresis mood & watercolor blush + shy hands-covering-eyes password guard
 */
export class FeiFeiRenderer implements CompanionRenderer {
  private sprites: Record<'idle' | 'blink' | 'shy' | 'happy', HTMLImageElement> | null = null;
  private planeImg: HTMLImageElement | null = null;
  private overlaysReady = false;
  private eyelessStripCanvas: HTMLCanvasElement | null = null;
  private blankFaceCanvas: HTMLCanvasElement | null = null;
  private shoulderOverlayCanvas: HTMLCanvasElement | null = null;
  private shoulderCapsCanvas: HTMLCanvasElement | null = null;

  private lastKeyAt = -10000;
  private lastKeyGazeAt = -10000;
  private lastKeyPtX = 214;
  private lastKeyPtY = 353;
  private lastMouseClickAt = -10000;
  private lastInteractionAt = performance.now();
  private keyTimes: number[] = [];
  private typingHeat = 0;
  private blushLevel = 0;
  private moodTier: 0 | 1 | 2 | 3 = 0;
  private moodChangedAt = -10000;
  private activeTierExpr: FeiFeiExpressionId | null = null;
  private activeTierCustomFace: FeiFeiSavedFacePreset | null = null;
  private lastTierChoiceKey: Partial<Record<FeiFeiTypingTier, string>> = {};
  private nextBlinkAt = performance.now() + 3600 + Math.random() * 2600;
  private blinkUntil = 0;

  // Idle long-wait activity state machine (打瞌睡 / 画肖像 / 吃棒棒糖 / 开心喝奶)
  private autoIdleActivity: FeiFeiIdleActivity = 'none';
  private lastIdleActivity: Exclude<FeiFeiIdleActivity, 'none'> | null = null;
  private idleActivityStartedAt = performance.now();
  private idleActivityUntil = 0;
  private nextIdleActivityAt = performance.now() + 12000;
  private idleActivityBlend = 0;
  private visualIdleActivity: FeiFeiIdleActivity = 'none';
  private wakeShakeAt = -10000;
  private nextSleepZAt = 0;
  private lastLollipopHeartCycle = -1;
  private lastDrawRevealCycle = -1;
  private lastMilkHeartCycle = -1;
  private lastMilkSuckBeat = -1;

  // Live2D eye gaze offset in native 240x312 sprite pixel coordinates
  private eyeGazeX = 0;
  private eyeGazeY = 0;

  private bodyShiftX = 0;
  private bodyShiftVel = 0;
  private bodyShiftTarget = 0;
  private bodyTilt = 0;
  private bodyTiltVel = 0;
  private bodyTiltTarget = 0;
  private bodyDiveY = 0;
  private bodyBob = 0;
  private breathPhase = 0;
  private planeCruisePhase = 0;
  private leftRuffleFold = 0;
  private rightRuffleFold = 0;

  private leftHand: HandState = {
    x: 134,
    y: 308,
    tx: 134,
    ty: 308,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };
  private rightHand: HandState = {
    x: 250,
    y: 308,
    tx: 250,
    ty: 308,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };

  private plane = {
    relX: 82,
    relY: -58,
    bankRad: 0,
    slapAt: -10000,
    releaseAt: -10000,
    slapTargetX: 332,
    slapTargetY: 352,
    heldVks: new Set<number>(),
    squash: 0,
    phase: 0,
    // Typing escort interaction & aerobatics
    boost: 0,
    wiggleAmp: 0,
    keyBiasX: 0,
    trickKind: 'none' as 'none' | 'flyby' | 'loop',
    trickStartAt: -10000,
    trickDur: 1300,
    nextAutoTrickAt: 0,
    demoTrickToggle: false,
    lastTrailAt: 0,
    trail: [] as Array<{
      x: number;
      y: number;
      r: number;
      life: number;
      tint: 'white' | 'pink' | 'sky';
    }>,
  };

  private rings: BreezeRing[] = [];
  private particles: FloatingParticle[] = [];
  private tuning: FeiFeiTuningConfig = loadStoredFeiFeiTuning();
  private faceStudio: FeiFeiFaceStudioConfig = loadStoredFaceStudioConfig();
  private wardrobe: FeiFeiWardrobeConfig = loadStoredWardrobeConfig();
  private wardrobeCompositor: FeiFeiWardrobeCompositor | null = null;
  private poseOverride: FeiFeiPoseOverride = 'auto';
  private expressionOverride: FeiFeiExpressionOverride = 'auto';
  private idleActivityOverride: FeiFeiIdleActivityOverride = 'auto';
  private lollipopPhaseOverride: FeiFeiLollipopPhaseOverride = 'auto';
  private outfit: FeiFeiOutfitStyle;

  constructor(
    private readonly spriteUrls: FeiFeiSpriteUrls,
    outfit?: Partial<FeiFeiOutfitStyle>,
    wardrobeResolver?: WardrobeAssetResolver,
  ) {
    // Sprites are lazy-loaded on first render so non-FeiFei skins never decode PNGs into RAM.
    const wardrobeSleeveStyle = getOutfitMeta(this.wardrobe.outfitId).sleeveStyle;
    const baseStyle = outfit ? DEFAULT_FEIFEI_OUTFIT : wardrobeSleeveStyle;
    const baseOverlay = resolveShoulderOverlayConfig(baseStyle);
    const patchOverlay = outfit?.shoulderOverlay ?? outfit?.shoulderRuffle;
    this.outfit = {
      ...baseStyle,
      ...(outfit ?? {}),
      shoulderOverlay: {
        ...baseOverlay,
        ...(patchOverlay ?? {}),
      },
    };
    if (wardrobeResolver) {
      this.wardrobeCompositor = new FeiFeiWardrobeCompositor(wardrobeResolver);
      if (!isDefaultClassicWardrobe(this.wardrobe)) {
        void this.wardrobeCompositor.preloadConfig(this.wardrobe, true);
      }
    }
  }

  public setWardrobeUpdateHandler(cb: () => void): void {
    this.wardrobeCompositor?.setOnUpdate(cb);
  }

  public getWardrobeConfig(): FeiFeiWardrobeConfig {
    return cloneWardrobeConfig(this.wardrobe);
  }

  public setWardrobeConfig(patch: Partial<FeiFeiWardrobeConfig>, persist = true): FeiFeiWardrobeConfig {
    const next = sanitizeWardrobeConfig({
      ...this.wardrobe,
      ...patch,
      accessories: patch.accessories ?? this.wardrobe.accessories,
    });
    const prevOutfit = this.wardrobe.outfitId;
    this.wardrobe = next;
    if (next.outfitId !== prevOutfit) {
      const sleeveStyle = getOutfitMeta(next.outfitId).sleeveStyle;
      this.setOutfit({
        ...sleeveStyle,
        shoulderOverlay: { ...resolveShoulderOverlayConfig(sleeveStyle) },
      });
    }
    if (persist) {
      saveStoredWardrobeConfig(this.wardrobe);
    }
    if (this.wardrobeCompositor && !isDefaultClassicWardrobe(this.wardrobe)) {
      void this.wardrobeCompositor.preloadConfig(this.wardrobe, true);
    }
    return this.getWardrobeConfig();
  }

  public toggleWardrobeAccessory(id: FeiFeiWardrobeAccessoryId): FeiFeiWardrobeConfig {
    const exists = this.wardrobe.accessories.some((a) => a.id === id);
    const nextAcc = exists
      ? this.wardrobe.accessories.filter((a) => a.id !== id)
      : [...this.wardrobe.accessories, makeDefaultAccessory(id)];
    return this.setWardrobeConfig({ accessories: nextAcc });
  }

  public applyWardrobePreset(presetId: string): FeiFeiWardrobeConfig {
    const preset = FEIFEI_WARDROBE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return this.getWardrobeConfig();
    return this.setWardrobeConfig(cloneWardrobeConfig(preset.config));
  }

  public resetWardrobe(): FeiFeiWardrobeConfig {
    return this.setWardrobeConfig(cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE));
  }

  public reloadWardrobeFromStorage(): FeiFeiWardrobeConfig {
    return this.setWardrobeConfig(loadStoredWardrobeConfig(), false);
  }

  /** Standard KuroCat Wardrobe Plugin Bridge (`CompanionRenderer.getWardrobe`). */
  public getWardrobe(): CompanionWardrobeBridge {
    const toSnapshot = (cfg: FeiFeiWardrobeConfig): CompanionWardrobeSnapshot => ({
      outfitId: cfg.outfitId,
      hairId: cfg.hairId,
      hairColor: cfg.hairColor,
      accessoryIds: cfg.accessories.map((a) => a.id),
    });

    const catalog: CompanionWardrobeCatalog = {
      title: '小飞飞衣橱',
      outfits: FEIFEI_WARDROBE_OUTFITS.map((o) => ({
        id: o.id,
        label: o.label,
        emoji: o.emoji,
        tip: o.tip,
        previewPath: `assets/wardrobe/${o.assetKey}`,
        previewFit: 'outfit',
      })),
      hairs: FEIFEI_WARDROBE_HAIRS.map((h) => ({
        id: h.id,
        label: h.label,
        emoji: h.emoji,
        tip: h.tip,
        previewPath: `assets/wardrobe/${h.frontAssetKey}`,
        previewFit: 'hair',
      })),
      hairSwatches: FEIFEI_HAIR_SWATCHES.map((sw) => ({
        id: sw.id,
        label: sw.label,
        color: sw.color,
        preview: sw.preview,
      })),
      accessories: FEIFEI_WARDROBE_ACCESSORIES.map((a) => ({
        id: a.id,
        label: a.label,
        emoji: a.emoji,
        tip: a.tip,
        group: a.group,
        previewPath: `assets/wardrobe/${a.assetKey}`,
        previewFit: a.fullFrame ? 'veil' : 'accessory',
      })),
      presets: FEIFEI_WARDROBE_PRESETS.map((p) => ({
        id: p.id,
        label: p.label,
        emoji: p.emoji,
        tip: p.tip,
      })),
    };

    return {
      getCatalog: () => catalog,
      getState: () => toSnapshot(this.wardrobe),
      setOutfit: (id: string) => toSnapshot(this.setWardrobeConfig({ outfitId: id as FeiFeiWardrobeOutfitId })),
      setHair: (id: string) => toSnapshot(this.setWardrobeConfig({ hairId: id as FeiFeiWardrobeHairId })),
      setHairColor: (color: string | null) => toSnapshot(this.setWardrobeConfig({ hairColor: color })),
      toggleAccessory: (id: string) => toSnapshot(this.toggleWardrobeAccessory(id as FeiFeiWardrobeAccessoryId)),
      applyPreset: (presetId: string) => toSnapshot(this.applyWardrobePreset(presetId)),
      reset: () => toSnapshot(this.resetWardrobe()),
      reloadFromStorage: () => toSnapshot(this.reloadWardrobeFromStorage()),
    };
  }

  public getOutfit(): FeiFeiOutfitStyle {
    return { ...this.outfit };
  }

  public setOutfit(patch: Partial<FeiFeiOutfitStyle>): FeiFeiOutfitStyle {
    const prevOverlay = resolveShoulderOverlayConfig(this.outfit);
    const patchOverlay = patch.shoulderOverlay ?? patch.shoulderRuffle;
    this.outfit = {
      ...this.outfit,
      ...patch,
      shoulderOverlay: patchOverlay ? { ...prevOverlay, ...patchOverlay } : prevOverlay,
    };
    if (patchOverlay !== undefined) {
      this.overlaysReady = false;
    }
    return this.getOutfit();
  }

  public resetOutfit(): FeiFeiOutfitStyle {
    return this.setOutfit({
      ...DEFAULT_FEIFEI_OUTFIT,
      shoulderOverlay: { ...resolveShoulderOverlayConfig(DEFAULT_FEIFEI_OUTFIT) },
    });
  }

  private ensureSprites(): Record<'idle' | 'blink' | 'shy' | 'happy', HTMLImageElement> {
    if (!this.sprites) {
      const mk = (src: string) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.src = src;
        return img;
      };
      this.sprites = {
        idle: mk(this.spriteUrls.idle),
        blink: mk(this.spriteUrls.blink),
        shy: mk(this.spriteUrls.shy),
        happy: mk(this.spriteUrls.happy),
      };
    }
    return this.sprites;
  }

  private ensurePlaneImg(): HTMLImageElement {
    if (!this.planeImg) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.src = this.spriteUrls.plane;
      this.planeImg = img;
    }
    return this.planeImg;
  }

  public releaseSprites(): void {
    if (this.sprites) {
      for (const img of Object.values(this.sprites)) {
        img.src = '';
      }
      this.sprites = null;
    }
    if (this.planeImg) {
      this.planeImg.src = '';
      this.planeImg = null;
    }
    if (this.eyelessStripCanvas) {
      this.eyelessStripCanvas.width = 0;
      this.eyelessStripCanvas.height = 0;
      this.eyelessStripCanvas = null;
    }
    if (this.blankFaceCanvas) {
      this.blankFaceCanvas.width = 0;
      this.blankFaceCanvas.height = 0;
      this.blankFaceCanvas = null;
    }
    if (this.shoulderOverlayCanvas) {
      this.shoulderOverlayCanvas.width = 0;
      this.shoulderOverlayCanvas.height = 0;
      this.shoulderOverlayCanvas = null;
    }
    if (this.shoulderCapsCanvas) {
      this.shoulderCapsCanvas.width = 0;
      this.shoulderCapsCanvas.height = 0;
      this.shoulderCapsCanvas = null;
    }
    this.wardrobeCompositor?.dispose();
    this.overlaysReady = false;
  }

  public getTuning(): FeiFeiTuningConfig {
    return { ...this.tuning };
  }

  public setTuning(patch: Partial<FeiFeiTuningConfig>): FeiFeiTuningConfig {
    this.tuning = sanitizeFeiFeiTuning(patch, this.tuning);
    saveStoredFeiFeiTuning(this.tuning);
    return { ...this.tuning };
  }

  public resetTuning(): FeiFeiTuningConfig {
    this.tuning = { ...DEFAULT_FEIFEI_TUNING };
    saveStoredFeiFeiTuning(this.tuning);
    return { ...this.tuning };
  }

  public getPoseOverride(): FeiFeiPoseOverride {
    return this.poseOverride;
  }

  public setPoseOverride(pose: FeiFeiPoseOverride): void {
    this.poseOverride = pose;
    if (pose !== 'auto') {
      this.autoIdleActivity = 'none';
    }
  }

  public getExpressionOverride(): FeiFeiExpressionOverride {
    return this.expressionOverride;
  }

  public setExpressionOverride(expr: FeiFeiExpressionOverride): void {
    this.expressionOverride = expr;
    if (this.faceStudio.active) {
      this.faceStudio.active = false;
      saveStoredFaceStudioConfig(this.faceStudio);
    }
    if (expr !== 'auto') {
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
      if (this.poseOverride === 'happy') {
        this.poseOverride = 'auto';
      }
    }
  }

  public getFaceStudioConfig(): FeiFeiFaceStudioConfig {
    return {
      active: this.faceStudio.active,
      current: { ...this.faceStudio.current },
      saved: this.faceStudio.saved.map((s) => ({ ...s, face: { ...s.face } })),
    };
  }

  public setCustomFace(
    patch: Partial<FeiFeiCustomFaceSpec>,
    activate = true,
  ): FeiFeiFaceStudioConfig {
    const nextPatch: Partial<FeiFeiCustomFaceSpec> = { ...patch };
    // Choosing individual eyes/mouth/brows exits full-face mode automatically unless fullFace was explicitly provided
    if (
      nextPatch.fullFace === undefined &&
      (nextPatch.eyes !== undefined || nextPatch.mouth !== undefined || nextPatch.brows !== undefined) &&
      this.faceStudio.current.fullFace !== 'none'
    ) {
      nextPatch.fullFace = 'none';
    }
    this.faceStudio.current = sanitizeCustomFaceSpec(nextPatch, this.faceStudio.current);
    if (activate) {
      this.faceStudio.active = true;
      this.expressionOverride = 'auto';
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
      if (this.poseOverride === 'happy') {
        this.poseOverride = 'auto';
      }
    }
    saveStoredFaceStudioConfig(this.faceStudio);
    return this.getFaceStudioConfig();
  }

  public setCustomFaceActive(active: boolean): FeiFeiFaceStudioConfig {
    this.faceStudio.active = active;
    if (active) {
      this.expressionOverride = 'auto';
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
      if (this.poseOverride === 'happy') {
        this.poseOverride = 'auto';
      }
    }
    saveStoredFaceStudioConfig(this.faceStudio);
    return this.getFaceStudioConfig();
  }

  public randomizeCustomFace(): FeiFeiFaceStudioConfig {
    return this.setCustomFace(randomCustomFaceSpec(), true);
  }

  public saveCustomFace(
    name?: string,
    bindMode: FeiFeiFaceBindMode = 'manual',
  ): FeiFeiSavedFacePreset {
    const face = { ...this.faceStudio.current };
    const kaomoji = formatCustomFaceKaomoji(face);
    const trimmed = name?.trim();
    const label =
      trimmed ||
      (face.fullFace !== 'none'
        ? FEIFEI_FACE_FULL_OPTIONS.find((o) => o.id === face.fullFace)?.label ?? '整脸表情'
        : `${FEIFEI_FACE_EYE_OPTIONS.find((o) => o.id === face.eyes)?.label ?? '自定义'}·${FEIFEI_FACE_MOUTH_OPTIONS.find((o) => o.id === face.mouth)?.label ?? ''}`);
    if (bindMode === 'idle') {
      for (const s of this.faceStudio.saved) {
        if (s.bindMode === 'idle') s.bindMode = 'manual';
      }
    }
    const entry: FeiFeiSavedFacePreset = {
      id: `ff_face_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: label.slice(0, 16),
      kaomoji,
      face,
      bindMode,
    };
    this.faceStudio.saved = [entry, ...this.faceStudio.saved].slice(0, 24);
    saveStoredFaceStudioConfig(this.faceStudio);
    return { ...entry, face: { ...entry.face } };
  }

  public applySavedFace(id: string): FeiFeiFaceStudioConfig {
    const found = this.faceStudio.saved.find((s) => s.id === id);
    if (found) {
      this.faceStudio.current = { ...found.face };
      this.faceStudio.active = true;
      this.expressionOverride = 'auto';
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
      if (this.poseOverride === 'happy') {
        this.poseOverride = 'auto';
      }
      saveStoredFaceStudioConfig(this.faceStudio);
    }
    return this.getFaceStudioConfig();
  }

  public updateSavedFaceBind(
    id: string,
    bindMode: FeiFeiFaceBindMode,
  ): FeiFeiFaceStudioConfig {
    if (bindMode === 'idle') {
      for (const s of this.faceStudio.saved) {
        if (s.id !== id && s.bindMode === 'idle') s.bindMode = 'manual';
      }
    }
    const target = this.faceStudio.saved.find((s) => s.id === id);
    if (target) {
      target.bindMode = bindMode;
      saveStoredFaceStudioConfig(this.faceStudio);
    }
    return this.getFaceStudioConfig();
  }

  public deleteSavedFace(id: string): FeiFeiFaceStudioConfig {
    this.faceStudio.saved = this.faceStudio.saved.filter((s) => s.id !== id);
    if (this.activeTierCustomFace?.id === id) {
      this.activeTierCustomFace = null;
    }
    saveStoredFaceStudioConfig(this.faceStudio);
    return this.getFaceStudioConfig();
  }

  public importFaceStudioConfig(raw: unknown): FeiFeiFaceStudioConfig {
    this.faceStudio = sanitizeFaceStudioConfig(raw);
    if (this.faceStudio.active) {
      this.expressionOverride = 'auto';
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
    }
    saveStoredFaceStudioConfig(this.faceStudio);
    return this.getFaceStudioConfig();
  }

  public resetFaceStudioConfig(): FeiFeiFaceStudioConfig {
    this.faceStudio = sanitizeFaceStudioConfig(DEFAULT_FACE_STUDIO_CONFIG);
    this.activeTierCustomFace = null;
    saveStoredFaceStudioConfig(this.faceStudio);
    return this.getFaceStudioConfig();
  }

  private getIdleBoundCustomFace(): FeiFeiSavedFacePreset | null {
    return this.faceStudio.saved.find((s) => s.bindMode === 'idle') ?? null;
  }

  public getIdleActivityOverride(): FeiFeiIdleActivityOverride {
    return this.idleActivityOverride;
  }

  public getLollipopPhaseOverride(): FeiFeiLollipopPhaseOverride {
    return this.lollipopPhaseOverride;
  }

  public setLollipopPhaseOverride(phase: FeiFeiLollipopPhaseOverride): void {
    this.lollipopPhaseOverride = phase;
  }

  public setIdleActivityOverride(act: FeiFeiIdleActivityOverride): void {
    const now = performance.now();
    this.idleActivityOverride = act;
    if (act !== 'auto') {
      this.expressionOverride = 'auto';
      if (this.faceStudio.active) {
        this.faceStudio.active = false;
        saveStoredFaceStudioConfig(this.faceStudio);
      }
      if (this.poseOverride !== 'auto') {
        this.poseOverride = 'auto';
      }
      this.idleActivityStartedAt = now;
      this.nextSleepZAt = now + 500;
      this.lastLollipopHeartCycle = -1;
      this.lastDrawRevealCycle = -1;
      this.lastMilkHeartCycle = -1;
      this.lastMilkSuckBeat = -1;
      // Clear any stale held keys so airplane & hands immediately switch cleanly into the previewed pose
      this.leftHand.heldVks.clear();
      this.rightHand.heldVks.clear();
      this.plane.heldVks.clear();
      this.plane.releaseAt = now;
    } else {
      this.autoIdleActivity = 'none';
      this.lastInteractionAt = now;
      this.nextIdleActivityAt = now + 12000;
    }
  }

  public triggerSleepDemo(): void {
    const now = performance.now();
    this.expressionOverride = 'auto';
    if (this.faceStudio.active) {
      this.faceStudio.active = false;
      saveStoredFaceStudioConfig(this.faceStudio);
    }
    this.poseOverride = 'auto';
    this.idleActivityOverride = 'auto';
    this.autoIdleActivity = 'sleep';
    this.lastIdleActivity = 'sleep';
    this.idleActivityStartedAt = now;
    this.idleActivityUntil = now + 26000;
    this.lastInteractionAt = now - 60000;
    this.nextSleepZAt = now + 450;
    this.leftHand.heldVks.clear();
    this.rightHand.heldVks.clear();
    this.plane.heldVks.clear();
    this.plane.releaseAt = now;
  }

  /** Interactive demo trigger: alternates between overhead fly-by and 360° aerobatic loop! */
  public triggerPlaneTrickDemo(kind?: 'flyby' | 'loop'): 'flyby' | 'loop' {
    const now = performance.now();
    const chosen: 'flyby' | 'loop' = kind ?? (this.plane.demoTrickToggle ? 'loop' : 'flyby');
    this.plane.demoTrickToggle = !this.plane.demoTrickToggle;
    this.plane.heldVks.clear();
    this.plane.slapAt = -10000;
    this.plane.releaseAt = -10000;
    this.plane.phase = 0;
    this.plane.trickKind = chosen;
    this.plane.trickStartAt = now;
    this.plane.trickDur = chosen === 'loop' ? 1280 : 1380;
    this.plane.boost = 1.0;
    this.plane.wiggleAmp = 1.0;
    this.plane.nextAutoTrickAt = now + 4200;
    return chosen;
  }

  /**
   * Returns the minimum frame interval (ms) needed to keep FeiFei's current animation crisp
   * without burning 60 FPS GPU/CPU during calm breathing or slow snoozing:
   *  - 16.67ms (60 FPS): active transitions, aerobatic tricks, key swoops, rapid sketching/flip, fast shaking/spinning moods
   *  - 33.33ms (30 FPS): portrait observation/reveal, lollipop/milk sipping, calm typing moods & particles
   *  - 50ms    (20 FPS): slow breathing sleep loaf
   *  - 58ms    (~17 FPS): calm resting idle
   */
  public getDesiredFrameMs(now: number = performance.now()): number {
    const inBlendTransition = this.idleActivityBlend > 0.01 && this.idleActivityBlend < 0.985;
    if (
      inBlendTransition ||
      this.plane.trickKind !== 'none' ||
      this.plane.phase > 0.015 ||
      this.plane.boost > 0.08 ||
      this.rings.length > 0 ||
      Math.abs(this.bodyShiftVel) > 0.45 ||
      Math.abs(this.bodyTiltVel) > 0.02
    ) {
      return 16.67;
    }

    if (this.faceStudio.active) {
      return getCustomFaceDesiredFrameMs(this.faceStudio.current);
    }

    const activeExpr =
      this.expressionOverride !== 'auto'
        ? this.expressionOverride
        : this.moodTier > 0
          ? this.activeTierExpr
          : null;
    if (activeExpr === 't3_grit' || activeExpr === 't3_dizzy') {
      return 16.67;
    }
    if (activeExpr && BUILTIN_TYPING_FACE_RECIPES[activeExpr]) {
      return getCustomFaceDesiredFrameMs(BUILTIN_TYPING_FACE_RECIPES[activeExpr]!);
    }
    if (this.expressionOverride === 'auto' && this.moodTier > 0 && this.activeTierCustomFace) {
      return getCustomFaceDesiredFrameMs(this.activeTierCustomFace.face);
    }

    const activeIdle =
      this.idleActivityOverride !== 'auto' ? this.idleActivityOverride : this.autoIdleActivity;
    if (activeIdle === 'draw') {
      const ph = this.getDrawCycle(now).phase;
      if (ph === 'sketch' || ph === 'flip_to_front' || ph === 'flip_to_back') {
        return 16.67;
      }
      return 33.33;
    }
    if (activeIdle === 'lollipop' || activeIdle === 'milk') {
      return 33.33;
    }
    if (activeIdle === 'sleep') {
      return 50;
    }

    const idleCustom = this.getIdleBoundCustomFace();
    if (idleCustom) {
      return getCustomFaceDesiredFrameMs(idleCustom.face);
    }

    if (
      activeExpr !== null ||
      this.plane.trail.length > 0 ||
      this.particles.some((p) => p.kind !== 'z')
    ) {
      return 33.33;
    }
    return 58;
  }

  public hasContinuousAnimation(): boolean {
    return this.getDesiredFrameMs() <= 20;
  }

  public getActiveMoodInfo(privacyMode = false, petEnergy = 0): FeiFeiActiveMoodInfo {
    if (privacyMode) {
      return { mode: 'privacy', tier: 0, expressionId: null, idleActivity: 'none', label: '🔒 捂眼防偷窥' };
    }
    const isHappy =
      this.poseOverride === 'happy' ||
      (this.poseOverride === 'auto' &&
        this.expressionOverride === 'auto' &&
        this.idleActivityOverride === 'auto' &&
        !this.faceStudio.active &&
        petEnergy > 0.25);
    if (isHappy) {
      return { mode: 'happy', tier: 0, expressionId: null, idleActivity: 'none', label: '🙌 摸头大笑欢呼' };
    }
    if (this.faceStudio.active) {
      const kao = formatCustomFaceKaomoji(this.faceStudio.current);
      return {
        mode: 'custom_face',
        tier: 0,
        expressionId: null,
        idleActivity: 'none',
        label: `🎨 捏表情 · ${kao}`,
      };
    }
    const expr = this.expressionOverride !== 'auto' ? this.expressionOverride : this.moodTier > 0 ? this.activeTierExpr : null;
    if (expr) {
      const opt = EXPRESSION_OPTION_MAP[expr];
      return {
        mode: 'typing_tier',
        tier: opt.tier,
        expressionId: expr,
        idleActivity: 'none',
        label: `${opt.tier === 1 ? '一级' : opt.tier === 2 ? '二级' : '三级'} · ${opt.kaomoji} ${opt.label}`,
      };
    }
    if (this.expressionOverride === 'auto' && this.moodTier > 0 && this.activeTierCustomFace) {
      const tierLbl = this.moodTier === 1 ? '一级' : this.moodTier === 2 ? '二级' : '三级';
      return {
        mode: 'typing_tier',
        tier: this.moodTier,
        expressionId: null,
        idleActivity: 'none',
        label: `${tierLbl} · ${this.activeTierCustomFace.kaomoji} ${this.activeTierCustomFace.name}`,
      };
    }
    const act = this.idleActivityOverride !== 'auto' ? this.idleActivityOverride : this.autoIdleActivity;
    if (act !== 'none') {
      const opt = FEIFEI_IDLE_ACTIVITY_OPTIONS.find((o) => o.id === act);
      return {
        mode: 'idle_activity',
        tier: 0,
        expressionId: null,
        idleActivity: act,
        label: opt ? `待机 · ${opt.emoji} ${opt.label}` : '待机动作',
      };
    }
    const idleCustom = this.getIdleBoundCustomFace();
    if (idleCustom) {
      return {
        mode: 'custom_face',
        tier: 0,
        expressionId: null,
        idleActivity: 'none',
        label: `✨ 常驻 · ${idleCustom.kaomoji} ${idleCustom.name}`,
      };
    }
    return { mode: 'idle', tier: 0, expressionId: null, idleActivity: 'none', label: '✨ 常驻待机' };
  }

  private pickTierSelection(tier: FeiFeiTypingTier): void {
    const bindKey: FeiFeiFaceBindMode = tier === 1 ? 't1' : tier === 2 ? 't2' : 't3';
    type TierChoice =
      | { kind: 'builtin'; key: string; id: FeiFeiExpressionId }
      | { kind: 'custom'; key: string; saved: FeiFeiSavedFacePreset };
    const pool: TierChoice[] = [
      ...TIER_EXPRESSION_POOLS[tier].map((id): TierChoice => ({
        kind: 'builtin',
        key: `b:${id}`,
        id,
      })),
      ...this.faceStudio.saved
        .filter((s) => s.bindMode === bindKey)
        .map((saved): TierChoice => ({
          kind: 'custom',
          key: `c:${saved.id}`,
          saved,
        })),
    ];
    const prev = this.lastTierChoiceKey[tier];
    const candidates = pool.length > 1 && prev ? pool.filter((c) => c.key !== prev) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastTierChoiceKey[tier] = chosen.key;
    if (chosen.kind === 'builtin') {
      this.activeTierExpr = chosen.id;
      this.activeTierCustomFace = null;
    } else {
      this.activeTierExpr = null;
      this.activeTierCustomFace = chosen.saved;
    }
  }

  private pickRandomIdleActivity(): Exclude<FeiFeiIdleActivity, 'none'> {
    const prev = this.lastIdleActivity;
    const candidates =
      IDLE_ACTIVITY_POOL.length > 1 && prev
        ? IDLE_ACTIVITY_POOL.filter((id) => id !== prev)
        : IDLE_ACTIVITY_POOL;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastIdleActivity = chosen;
    return chosen;
  }

  private interruptAutoIdle(now: number): void {
    this.lastInteractionAt = now;
    if (this.autoIdleActivity !== 'none') {
      if (this.autoIdleActivity === 'sleep' && this.idleActivityBlend > 0.35) {
        this.wakeShakeAt = now;
      }
      this.autoIdleActivity = 'none';
      this.nextIdleActivityAt = now + 12000;
    }
  }

  public onPrivacyModeChanged(active: boolean): void {
    const now = performance.now();
    this.interruptAutoIdle(now);
    if (active) {
      this.leftHand.heldVks.clear();
      this.rightHand.heldVks.clear();
      this.plane.heldVks.clear();
      this.rings.length = 0;
    }
  }

  public onPrivacyTyping(): void {
    this.interruptAutoIdle(performance.now());
    this.bodyBob = Math.min(0.65, this.bodyBob + 0.42);
  }

  public resetLeftHandForMouse(): void {
    this.leftHand.lastAt = -10000;
  }

  public onMouseAction(now: number = performance.now()): void {
    this.lastMouseClickAt = now;
    this.interruptAutoIdle(now);
  }

  public getHandBusyState(now: number): { leftHeld: number; rightHeld: number; rightBusy: boolean } {
    const leftHeld = this.leftHand.heldVks.size;
    const rightHeld = this.rightHand.heldVks.size;
    const rightBusy = rightHeld > 0 || now - this.rightHand.lastAt < 135;
    return { leftHeld, rightHeld, rightBusy };
  }

  public triggerTailPreview(pt: { x: number; y: number }, layout: DaFeiYuLayout): void {
    if (layout.privacyMode) return;
    const now = performance.now();
    this.interruptAutoIdle(now);
    this.lastKeyGazeAt = now;
    this.lastKeyPtX = pt.x;
    this.lastKeyPtY = pt.y;
    this.plane.slapAt = now;
    this.plane.releaseAt = now + 230;
    this.plane.slapTargetX = pt.x;
    this.plane.slapTargetY = pt.y;
    this.plane.squash = 1;
    this.bodyBob = Math.min(1.0, this.bodyBob + 0.52);
    const normX = Math.max(-1, Math.min(1, (pt.x - layout.kbCenterX) / (layout.kbWidth * 0.46)));
    this.bodyTiltTarget = normX * 0.062;
    this.bodyShiftTarget = normX * 7.5;
    this.rings.push({ x: pt.x, y: pt.y, r: 5.5, life: 1, warm: false });
    this.rings.push({ x: pt.x, y: pt.y, r: 2, life: 0.86, warm: true });
    this.spawnParticles(pt.x, pt.y - 8, 3, true);
  }

  public onKeyDown(
    vk: number,
    pt: { x: number; y: number },
    layout: DaFeiYuLayout,
    repeat: boolean,
    useTail: boolean,
  ): void {
    if (layout.privacyMode || repeat) return;
    const now = performance.now();
    this.interruptAutoIdle(now);
    this.lastKeyAt = now;
    this.lastKeyGazeAt = now;
    this.lastKeyPtX = pt.x;
    this.lastKeyPtY = pt.y;
    this.keyTimes.push(now);
    this.bodyBob = Math.min(1.08, this.bodyBob + 0.68);

    const normX = Math.max(-1, Math.min(1, (pt.x - layout.kbCenterX) / (layout.kbWidth * 0.46)));
    const mouseBusy = layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 900;
    const isLeftSide = pt.x < layout.kbCenterX - 2;

    // Every keystroke gives the escort airplane a playful thrust & wing-wiggle pulse!
    this.plane.boost = Math.min(1.25, this.plane.boost + 0.46);
    this.plane.wiggleAmp = Math.min(1.2, this.plane.wiggleAmp + 0.55);
    this.plane.keyBiasX = normX;

    const reachExtraY = Math.max(-18, (this.tuning.typingMaxReach - 93) * 0.85);
    if (useTail) {
      // Escort toy airplane swoops down to boop the target keycap!
      this.plane.slapAt = now;
      this.plane.releaseAt = -10000;
      this.plane.heldVks.add(vk);
      this.plane.slapTargetX = pt.x;
      this.plane.slapTargetY = pt.y;
      this.plane.squash = 1;
      if (!mouseBusy) {
        this.bodyTiltTarget = normX >= 0 ? 0.055 : -0.055;
        this.bodyShiftTarget = normX >= 0 ? 6 : -6;
      }
      this.rings.push({ x: pt.x, y: pt.y, r: 5.5, life: 1, warm: false });
      this.rings.push({ x: pt.x, y: pt.y, r: 2, life: 0.86, warm: true });
      this.spawnParticles(pt.x, pt.y - 8, 3, true);
    } else if (mouseBusy) {
      // Simultaneous mouse + keyboard: left hand holds mouse palm, right hand taps keyboard cleanly
      const metrics = resolveFeiFeiLayoutMetrics(layout);
      const curCharX = metrics.charX + metrics.mouseShiftTyping;
      const comfortX = Math.max(curCharX - 10, Math.min(curCharX + 98, pt.x));
      const comfortY = Math.min(layout.kbCenterY + 22 + reachExtraY, pt.y);
      this.rightHand.tx = comfortX;
      this.rightHand.ty = comfortY;
      this.rightHand.lastAt = now;
      this.rightHand.squash = 1;
      this.rightHand.heldVks.add(vk);
    } else {
      const metrics = resolveFeiFeiLayoutMetrics(layout);
      const charX = metrics.charX;
      this.bodyTiltTarget = normX * 0.088;
      this.bodyShiftTarget = normX * metrics.typingShiftAmp;
      const comfortX =
        charX +
        this.bodyShiftTarget +
        Math.max(-84, Math.min(84, (pt.x - charX) * 0.84));
      const comfortY = Math.min(layout.kbCenterY + 24 + reachExtraY, pt.y);
      if (isLeftSide) {
        this.leftHand.tx = comfortX;
        this.leftHand.ty = comfortY;
        this.leftHand.lastAt = now;
        this.leftHand.squash = 1;
        this.leftHand.heldVks.add(vk);
      } else {
        this.rightHand.tx = comfortX;
        this.rightHand.ty = comfortY;
        this.rightHand.lastAt = now;
        this.rightHand.squash = 1;
        this.rightHand.heldVks.add(vk);
      }
    }
  }

  public onKeyUp(vk: number): void {
    const now = performance.now();
    this.leftHand.heldVks.delete(vk);
    this.rightHand.heldVks.delete(vk);
    if (this.plane.heldVks.has(vk)) {
      this.plane.heldVks.delete(vk);
      if (this.plane.heldVks.size === 0) {
        this.plane.releaseAt = now;
      }
    }
  }

  private spawnParticles(x: number, y: number, count: number, fromPlane: boolean): void {
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      const kind: FloatingParticle['kind'] = fromPlane
        ? r > 0.42
          ? 'sparkle'
          : 'heart'
        : r > 0.35
          ? 'heart'
          : 'plane';
      this.particles.push({
        x: x + (Math.random() - 0.5) * (fromPlane ? 28 : 46),
        y: y + (Math.random() - 0.5) * 15,
        vx: (Math.random() - 0.5) * (fromPlane ? 2.0 : 0.85),
        vy: -1.05 - Math.random() * 1.15,
        life: 1,
        kind,
        seed: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnMoodParticle(
    x: number,
    y: number,
    kind: FloatingParticle['kind'],
    vxRange = 0.7,
    vyBase = -0.85,
  ): void {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * vxRange,
      vy: vyBase - Math.random() * 0.55,
      life: 1,
      kind,
      seed: Math.random() * Math.PI * 2,
    });
  }

  private getEffectiveIdleActivity(
    layout: DaFeiYuLayout,
    isHappy: boolean,
    isTyping: boolean,
    mouseMode: boolean,
  ): FeiFeiIdleActivity {
    if (layout.privacyMode) return 'none';
    if (this.faceStudio.active) return 'none';
    if (this.idleActivityOverride !== 'auto') return this.idleActivityOverride;
    if (this.expressionOverride !== 'auto' || this.poseOverride !== 'auto') return 'none';
    if (isHappy || isTyping || mouseMode || this.moodTier > 0) return 'none';
    return this.autoIdleActivity;
  }

  private getActiveTypingExpr(layout: DaFeiYuLayout, isHappy: boolean): FeiFeiExpressionId | null {
    if (layout.privacyMode || isHappy || this.faceStudio.active) return null;
    if (this.expressionOverride !== 'auto') return this.expressionOverride;
    if (this.idleActivityOverride !== 'auto') return null;
    if (this.moodTier > 0) return this.activeTierExpr;
    return null;
  }

  private getActiveCustomFace(
    layout: DaFeiYuLayout,
    isHappy: boolean,
    activeIdleAct: FeiFeiIdleActivity,
  ): FeiFeiCustomFaceSpec | null {
    if (layout.privacyMode || isHappy) return null;
    if (this.faceStudio.active) return this.faceStudio.current;
    if (this.expressionOverride !== 'auto') return null;
    if (this.moodTier > 0 && this.activeTierCustomFace) return this.activeTierCustomFace.face;
    if (activeIdleAct !== 'none') return null;
    const idleBound = this.getIdleBoundCustomFace();
    return idleBound ? idleBound.face : null;
  }

  private getSleepNod(now: number): number {
    const u = ((Math.max(0, now - this.idleActivityStartedAt) / 5600) % 1 + 1) % 1;
    if (u < 0.70) {
      const t = u / 0.70;
      return 0.25 + 0.75 * (t * t * (3 - 2 * t));
    }
    if (u < 0.79) {
      const t = (u - 0.70) / 0.09;
      return 1.0 - 0.85 * (t * t * (3 - 2 * t));
    }
    const t = (u - 0.79) / 0.21;
    return 0.15 + 0.10 * (t * t * (3 - 2 * t));
  }

  private getDrawCycle(now: number): {
    cycleIdx: number;
    variant: 0 | 1 | 2;
    phase: 'look' | 'sketch' | 'flip_to_front' | 'reveal' | 'flip_to_back';
    showFront: boolean;
    flipScaleX: number;
    sketchStrokeU: number;
  } {
    const cycleMs = 8000;
    const elapsed = Math.max(0, now - this.idleActivityStartedAt);
    const cycleIdx = Math.floor(elapsed / cycleMs);
    const variant = (cycleIdx % 3) as 0 | 1 | 2;
    const u = (elapsed % cycleMs) / cycleMs;

    if (u < 0.60) {
      // 3 rounds of "look up at viewer -> frantically sketch behind board"
      const roundU = ((u / 0.60) * 3) % 1;
      if (roundU < 0.36) {
        return {
          cycleIdx,
          variant,
          phase: 'look',
          showFront: false,
          flipScaleX: 1,
          sketchStrokeU: roundU / 0.36,
        };
      }
      return {
        cycleIdx,
        variant,
        phase: 'sketch',
        showFront: false,
        flipScaleX: 1,
        sketchStrokeU: (roundU - 0.36) / 0.64,
      };
    }
    if (u < 0.65) {
      const t = (u - 0.60) / 0.05;
      return {
        cycleIdx,
        variant,
        phase: 'flip_to_front',
        showFront: t >= 0.5,
        flipScaleX: Math.max(0.06, Math.abs(Math.cos(t * Math.PI))),
        sketchStrokeU: 1,
      };
    }
    if (u < 0.92) {
      return {
        cycleIdx,
        variant,
        phase: 'reveal',
        showFront: true,
        flipScaleX: 1,
        sketchStrokeU: 1,
      };
    }
    const t = (u - 0.92) / 0.08;
    return {
      cycleIdx,
      variant,
      phase: 'flip_to_back',
      showFront: t < 0.5,
      flipScaleX: Math.max(0.06, Math.abs(Math.cos(t * Math.PI))),
      sketchStrokeU: 0,
    };
  }

  private getLollipopCycle(now: number): { cycleIdx: number; lickAmt: number; licking: boolean } {
    if (this.lollipopPhaseOverride === 'rest') {
      return { cycleIdx: 0, lickAmt: 0, licking: false };
    }
    if (this.lollipopPhaseOverride === 'lick') {
      return { cycleIdx: 0, lickAmt: 1, licking: true };
    }
    const elapsed = Math.max(0, now - this.idleActivityStartedAt);
    const cycleIdx = Math.floor(elapsed / 3800);
    const u = (elapsed % 3800) / 3800;
    let lickAmt = 0;
    if (u < 0.22) {
      const t = u / 0.22;
      lickAmt = t * t * (3 - 2 * t);
    } else if (u < 0.58) {
      lickAmt = 1;
    } else if (u < 0.78) {
      const t = (u - 0.58) / 0.20;
      lickAmt = 1 - t * t * (3 - 2 * t);
    }
    return { cycleIdx, lickAmt, licking: lickAmt > 0.62 };
  }

  private getMilkCycle(now: number): {
    cycleIdx: number;
    phase: 'lift' | 'suck' | 'lower' | 'savor';
    liftAmt: number;
    sucking: boolean;
    savoring: boolean;
    suckPulse: number;
    suckBeatIdx: number;
    suckProgress: number;
    cycleU: number;
  } {
    const cycleMs = 4800;
    const elapsed = Math.max(0, now - this.idleActivityStartedAt);
    const cycleIdx = Math.floor(elapsed / cycleMs);
    const u = (elapsed % cycleMs) / cycleMs;

    if (u < 0.10) {
      const t = u / 0.10;
      const liftAmt = t * t * (3 - 2 * t);
      return {
        cycleIdx,
        phase: 'lift',
        liftAmt,
        sucking: liftAmt > 0.72,
        savoring: false,
        suckPulse: 0,
        suckBeatIdx: -1,
        suckProgress: 0,
        cycleU: u,
      };
    }
    if (u < 0.72) {
      const suckProgress = (u - 0.10) / 0.62;
      const beatFloat = suckProgress * 4;
      const suckBeatIdx = Math.min(3, Math.floor(beatFloat));
      const beatU = beatFloat - suckBeatIdx;
      // Snappy "嘬!" pull on first 42% of beat, soft satisfied release on remaining 58%
      let suckPulse: number;
      if (beatU < 0.42) {
        const t = beatU / 0.42;
        suckPulse = t * t * (3 - 2 * t);
      } else {
        const t = (beatU - 0.42) / 0.58;
        suckPulse = 1 - t * t * (3 - 2 * t);
      }
      return {
        cycleIdx,
        phase: 'suck',
        liftAmt: 1,
        sucking: true,
        savoring: false,
        suckPulse,
        suckBeatIdx,
        suckProgress,
        cycleU: u,
      };
    }
    if (u < 0.80) {
      const t = (u - 0.72) / 0.08;
      const liftAmt = 1 - t * t * (3 - 2 * t);
      return {
        cycleIdx,
        phase: 'lower',
        liftAmt,
        sucking: liftAmt > 0.72,
        savoring: liftAmt <= 0.72,
        suckPulse: 0,
        suckBeatIdx: -1,
        suckProgress: 1,
        cycleU: u,
      };
    }
    return {
      cycleIdx,
      phase: 'savor',
      liftAmt: 0,
      sucking: false,
      savoring: true,
      suckPulse: 0,
      suckBeatIdx: -1,
      suckProgress: 1,
      cycleU: u,
    };
  }

  public update(dt: number, now: number, layout: DaFeiYuLayout): void {
    this.bodyBob *= Math.exp(-12 * dt);

    const ov = !layout.privacyMode ? this.poseOverride : 'auto';
    const hasExprOverride = !layout.privacyMode && (this.expressionOverride !== 'auto' || this.faceStudio.active);
    const hasIdleOverride = !layout.privacyMode && this.idleActivityOverride !== 'auto';

    const isHappy =
      !layout.privacyMode &&
      !hasExprOverride &&
      !hasIdleOverride &&
      (ov === 'happy' || (ov === 'auto' && layout.petEnergy > 0.25));
    const isTyping =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'typing' ||
        (ov === 'auto' &&
          (now - this.lastKeyAt < 380 ||
            this.plane.heldVks.size > 0 ||
            this.leftHand.heldVks.size > 0 ||
            this.rightHand.heldVks.size > 0)));
    const mouseMode =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'mouse' ||
        (ov === 'auto' &&
          !isHappy &&
          (layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 620)));

    if (isHappy || mouseMode) {
      this.interruptAutoIdle(now);
    }

    // 1) Calm 2.8s typing-speed window + 3-tier hysteresis-locked random expression state machine
    // Tier 1 (~>=4.0 CPS): smile/pout/cat; Tier 2 (~>=5.8 CPS): >< fluster/cheer/puff; Tier 3 (~>=7.4 CPS): grit/huff/dizzy/daze
    while (this.keyTimes.length && now - this.keyTimes[0] > 2800) {
      this.keyTimes.shift();
    }
    const typingCPS = this.keyTimes.length / 2.8;
    const heatTarget = layout.privacyMode
      ? 0
      : Math.min(1, Math.max(0, (typingCPS - 2.0) / 6.2));
    if (heatTarget > this.typingHeat) {
      this.typingHeat += (heatTarget - this.typingHeat) * (1 - Math.exp(-2.6 * dt));
    } else {
      const coolRate = now - this.lastKeyAt > 1100 ? 2.4 : 1.05;
      this.typingHeat += (heatTarget - this.typingHeat) * (1 - Math.exp(-coolRate * dt));
    }

    const dwell = now - this.moodChangedAt;
    if (this.moodTier === 0) {
      if (this.typingHeat >= 0.32 && dwell >= 900) {
        this.moodTier = 1;
        this.moodChangedAt = now;
        this.pickTierSelection(1);
      }
    } else if (this.moodTier === 1) {
      if (this.typingHeat >= 0.61 && dwell >= 1350) {
        this.moodTier = 2;
        this.moodChangedAt = now;
        this.pickTierSelection(2);
      } else if (this.typingHeat < 0.18 && dwell >= 1100) {
        this.moodTier = 0;
        this.moodChangedAt = now;
        this.activeTierExpr = null;
        this.activeTierCustomFace = null;
      }
    } else if (this.moodTier === 2) {
      if (this.typingHeat >= 0.86 && dwell >= 1450) {
        this.moodTier = 3;
        this.moodChangedAt = now;
        this.pickTierSelection(3);
      } else if (this.typingHeat < 0.42 && dwell >= 1200) {
        this.moodTier = 1;
        this.moodChangedAt = now;
        this.pickTierSelection(1);
      }
    } else if (this.moodTier === 3) {
      if (this.typingHeat < 0.68 && dwell >= 1300) {
        this.moodTier = 2;
        this.moodChangedAt = now;
        this.pickTierSelection(2);
      }
    }

    const peekAmt = Math.max(0, Math.min(1, layout.peekAmount ?? 0));
    const isPeeking = peekAmt > 0.08;

    // 1b) Automatic long-wait idle activity scheduler (打瞌睡 / 画肖像 / 吃棒棒糖 / 开心喝奶)
    const canAutoIdle =
      !layout.privacyMode &&
      !isPeeking &&
      !hasExprOverride &&
      !hasIdleOverride &&
      ov === 'auto' &&
      !isHappy &&
      !isTyping &&
      !mouseMode &&
      this.moodTier === 0;

    if (!canAutoIdle) {
      if (this.autoIdleActivity !== 'none' && !hasIdleOverride) {
        this.autoIdleActivity = 'none';
      }
    } else {
      const quietMs = now - this.lastInteractionAt;
      if (this.autoIdleActivity === 'none') {
        if (quietMs >= 12000 && now >= this.nextIdleActivityAt) {
          const picked = this.pickRandomIdleActivity();
          this.autoIdleActivity = picked;
          this.idleActivityStartedAt = now;
          this.idleActivityUntil = now + 15000 + Math.random() * 8000;
          this.nextSleepZAt = now + 700;
          this.lastLollipopHeartCycle = -1;
          this.lastDrawRevealCycle = -1;
          this.lastMilkHeartCycle = -1;
          this.lastMilkSuckBeat = -1;
        }
      } else if (now >= this.idleActivityUntil) {
        this.autoIdleActivity = 'none';
        this.nextIdleActivityAt = now + 4500 + Math.random() * 3500;
      }
    }

    const activeIdleAct = this.getEffectiveIdleActivity(layout, isHappy, isTyping, mouseMode);
    if (activeIdleAct !== 'none') {
      this.visualIdleActivity = activeIdleAct;
      this.idleActivityBlend += (1 - this.idleActivityBlend) * (1 - Math.exp(-14.5 * dt));
    } else {
      this.idleActivityBlend += (0 - this.idleActivityBlend) * (1 - Math.exp(-16 * dt));
      if (this.idleActivityBlend < 0.015) {
        this.idleActivityBlend = 0;
        this.visualIdleActivity = 'none';
      }
    }

    // Continuous phase accumulation for breathing (prevents phase-whip jitter when entering/exiting sleep!)
    const sleepSlow = this.visualIdleActivity === 'sleep' ? this.idleActivityBlend : 0;
    this.breathPhase = (this.breathPhase + dt * (3.3 - sleepSlow * 1.4)) % (Math.PI * 200);

    const activeTypingExpr = this.getActiveTypingExpr(layout, isHappy);
    const activeCustomFace = this.getActiveCustomFace(layout, isHappy, activeIdleAct);
    const activeTier = activeTypingExpr ? EXPRESSION_OPTION_MAP[activeTypingExpr].tier : 0;
    const lollipopState = activeIdleAct === 'lollipop' ? this.getLollipopCycle(now) : null;
    const drawState = activeIdleAct === 'draw' ? this.getDrawCycle(now) : null;
    const milkState = activeIdleAct === 'milk' ? this.getMilkCycle(now) : null;

    const activeTypingRecipe = activeTypingExpr ? BUILTIN_TYPING_FACE_RECIPES[activeTypingExpr] ?? null : null;
    const suppressHeatBlush = activeTypingExpr === 't3_big_x' || activeTypingExpr === 't1_smug';
    const targetBlush = Math.max(
      suppressHeatBlush ? 0 : this.typingHeat * 0.72,
      isHappy ? 0.48 : 0,
      layout.privacyMode ? 0.46 : 0,
      activeCustomFace ? getCustomFaceBlushBoost(activeCustomFace) : 0,
      activeTypingRecipe
        ? getCustomFaceBlushBoost(activeTypingRecipe)
        : activeTier === 1
          ? 0.44
          : activeTier === 2
            ? 0.62
            : activeTypingExpr === 't3_grit' || activeTypingExpr === 't3_huff'
              ? 0.78
              : activeTypingExpr === 't3_dizzy'
                ? 0.46
                : 0,
      lollipopState?.licking ? 0.56 : activeIdleAct === 'lollipop' ? 0.24 : 0,
      milkState?.savoring
        ? 0.60
        : milkState?.sucking
          ? 0.44 + milkState.suckPulse * 0.16
          : activeIdleAct === 'milk'
            ? 0.28
            : 0,
      drawState?.phase === 'reveal' ? 0.54 : activeIdleAct === 'draw' ? 0.18 : 0,
      activeIdleAct === 'sleep' ? 0.26 : 0,
    );
    this.blushLevel += (targetBlush - this.blushLevel) * (1 - Math.exp(-3.2 * dt));

    if (now >= this.nextBlinkAt) {
      this.blinkUntil = now + 135;
      this.nextBlinkAt = now + 4400 + Math.random() * 2700;
    }

    const layoutMetrics = resolveFeiFeiLayoutMetrics(layout);
    const charX = layoutMetrics.charX;
    if (isHappy && Math.random() < 0.06) {
      this.spawnParticles(charX + this.bodyShiftX, 114, 1, false);
    } else if (activeTypingExpr === 't1_smug' && Math.random() < 0.020) {
      this.spawnMoodParticle(charX + this.bodyShiftX + 26, 128, 'note', 0.65, -0.82);
    } else if (activeTypingExpr === 't1_sparkle' && Math.random() < 0.024) {
      this.spawnMoodParticle(charX + this.bodyShiftX, 118, 'sparkle', 0.9, -0.95);
    } else if ((activeTypingExpr === 't3_grit' || activeTypingExpr === 't3_huff') && Math.random() < 0.026) {
      this.spawnMoodParticle(charX + this.bodyShiftX - 14, 118, 'anger', 0.8, -0.95);
    } else if (activeTypingExpr === 't3_dizzy' && Math.random() < 0.024) {
      this.spawnMoodParticle(charX + this.bodyShiftX, 108, 'dizzy', 0.85, -0.85);
    } else if (activeIdleAct === 'sleep' && this.idleActivityBlend > 0.45 && now >= this.nextSleepZAt) {
      this.nextSleepZAt = now + 1380;
      this.particles.push({
        x: charX + this.bodyShiftX + 56,
        y: 120,
        vx: 0.36,
        vy: -0.78,
        life: 1,
        kind: 'z',
        seed: Math.random() * Math.PI * 2,
      });
    } else if (lollipopState && !lollipopState.licking && lollipopState.cycleIdx !== this.lastLollipopHeartCycle) {
      this.lastLollipopHeartCycle = lollipopState.cycleIdx;
      this.spawnMoodParticle(charX + this.bodyShiftX + 12, 122, 'heart', 0.55, -0.85);
      this.spawnMoodParticle(charX + this.bodyShiftX - 10, 128, 'sparkle', 0.75, -0.95);
    } else if (milkState && milkState.savoring && milkState.cycleIdx !== this.lastMilkHeartCycle) {
      this.lastMilkHeartCycle = milkState.cycleIdx;
      this.spawnMoodParticle(charX + this.bodyShiftX + 14, 120, 'heart', 0.62, -0.88);
      this.spawnMoodParticle(charX + this.bodyShiftX - 16, 126, 'sparkle', 0.78, -0.96);
      this.spawnMoodParticle(charX + this.bodyShiftX + 26, 130, 'note', 0.55, -0.80);
    } else if (milkState && milkState.phase === 'suck' && milkState.suckPulse > 0.78) {
      const beatKey = milkState.cycleIdx * 4 + milkState.suckBeatIdx;
      if (beatKey !== this.lastMilkSuckBeat) {
        this.lastMilkSuckBeat = beatKey;
        if (milkState.suckBeatIdx === 1) {
          this.spawnMoodParticle(charX + this.bodyShiftX + 24, 132, 'note', 0.52, -0.78);
        } else if (milkState.suckBeatIdx === 3) {
          this.spawnMoodParticle(charX + this.bodyShiftX - 20, 128, 'heart', 0.48, -0.84);
        }
      }
    } else if (drawState && drawState.phase === 'reveal' && drawState.cycleIdx !== this.lastDrawRevealCycle) {
      this.lastDrawRevealCycle = drawState.cycleIdx;
      this.spawnMoodParticle(charX + this.bodyShiftX - 36, 250, 'sparkle', 0.8, -0.95);
      this.spawnMoodParticle(charX + this.bodyShiftX + 36, 250, 'sparkle', 0.8, -0.95);
      this.spawnMoodParticle(charX + this.bodyShiftX, 124, 'heart', 0.6, -0.85);
    }

    // 2) Body spring physics (plus subtle idle lean / sleep bob / cheerful sway!)
    const cursorX = layout.cursor?.x ?? layout.cursorWX;
    const cursorY = layout.cursor?.y ?? layout.cursorWY;
    const cursorTs = layout.cursorActiveAt ?? -10000;
    const cursorRecentlyMoved =
      !layout.privacyMode &&
      !isHappy &&
      cursorX !== undefined &&
      cursorY !== undefined &&
      (isPeeking || now - cursorTs < 8000);

    if (isPeeking) {
      this.bodyShiftTarget = 0;
      this.bodyTiltTarget = Math.sin(now * 0.0026) * 0.025;
      this.bodyDiveY *= Math.exp(-10 * dt);
    } else if (layout.privacyMode) {
      this.bodyShiftTarget = 0;
      const shySway =
        Math.sin(now * 0.0042) * 0.032 +
        (now - layout.privacyTypingAt < 240 ? Math.sin(now * 0.04) * 0.024 : 0);
      this.bodyTiltTarget = shySway;
      this.bodyDiveY *= Math.exp(-9 * dt);
    } else if (activeIdleAct === 'sleep') {
      const nod = this.getSleepNod(now);
      const bl = this.idleActivityBlend;
      this.bodyShiftTarget = 2.5 * bl;
      this.bodyTiltTarget = (0.075 * nod + Math.sin(now * 0.0014) * 0.024) * bl;
      const targetDive = (2.5 + 8.5 * nod) * bl;
      this.bodyDiveY += (targetDive - this.bodyDiveY) * (1 - Math.exp(-11 * dt));
    } else if (activeIdleAct === 'draw' && drawState) {
      const bl = this.idleActivityBlend;
      if (drawState.phase === 'look') {
        // Earnest artist head cock while studying the person in front of the screen!
        this.bodyShiftTarget = 0;
        this.bodyTiltTarget = 0.062 * Math.sin(now * 0.0028 + drawState.cycleIdx) * bl + 0.045 * bl;
        this.bodyDiveY += (-1.8 * bl - this.bodyDiveY) * (1 - Math.exp(-14 * dt));
      } else if (drawState.phase === 'sketch') {
        // Leaning down and scribbling frantically behind the board!
        this.bodyShiftTarget = Math.sin(now * 0.028) * 1.4 * bl;
        this.bodyTiltTarget = (-0.035 + Math.sin(now * 0.024) * 0.024) * bl;
        this.bodyDiveY += (3.8 * bl - this.bodyDiveY) * (1 - Math.exp(-15 * dt));
      } else if (drawState.phase === 'reveal') {
        // Proudly showing off the chaotic doodle masterpiece!
        this.bodyShiftTarget = Math.sin(now * 0.0045) * 3.0 * bl;
        this.bodyTiltTarget = Math.sin(now * 0.0045) * 0.048 * bl;
        this.bodyDiveY += (-2.2 * bl - this.bodyDiveY) * (1 - Math.exp(-14 * dt));
      } else {
        this.bodyShiftTarget = 0;
        this.bodyTiltTarget = 0;
        this.bodyDiveY *= Math.exp(-14 * dt);
      }
    } else if (activeIdleAct === 'lollipop') {
      const { lickAmt } = this.getLollipopCycle(now);
      const bl = this.idleActivityBlend;
      this.bodyShiftTarget = 0;
      this.bodyTiltTarget = (Math.sin(now * 0.0032) * 0.026 - lickAmt * 0.034) * bl;
      const targetDive = lickAmt * 2.2 * bl;
      this.bodyDiveY += (targetDive - this.bodyDiveY) * (1 - Math.exp(-13 * dt));
    } else if (activeIdleAct === 'milk' && milkState) {
      const bl = this.idleActivityBlend;
      // Happy cozy swaying & subtle gulp-bob while hugging milk bottle and sucking "嘬嘬嘬"!
      const sway = Math.sin(now * 0.0044);
      const beatDir = milkState.suckBeatIdx >= 0 ? (milkState.suckBeatIdx % 2 === 0 ? 1 : -1) : 0;
      const suckTilt = beatDir * milkState.suckPulse * 0.032;
      const savorSway = milkState.savoring ? Math.sin(now * 0.0072) * 0.042 : 0;
      this.bodyShiftTarget = (sway * 2.4 + beatDir * milkState.suckPulse * 1.1) * bl;
      this.bodyTiltTarget = (sway * 0.036 + suckTilt + savorSway) * bl;
      const targetDive =
        (milkState.sucking ? -1.2 + milkState.suckPulse * 1.8 : milkState.savoring ? -2.2 : 0.4) * bl;
      this.bodyDiveY += (targetDive - this.bodyDiveY) * (1 - Math.exp(-14 * dt));
    } else if (mouseMode) {
      const baseShift = layoutMetrics.mouseShiftIdle;
      this.bodyShiftTarget = baseShift + (layout.mouseNX - 0.5) * 12;
      this.bodyTiltTarget = -0.085;
      this.bodyDiveY += (6.5 - this.bodyDiveY) * (1 - Math.exp(-13 * dt));
    } else if (!isTyping) {
      if (activeTypingExpr === 't1_smug') {
        this.bodyShiftTarget = Math.sin(now * 0.0042) * 3.0;
        this.bodyTiltTarget = Math.sin(now * 0.0042) * 0.032;
      } else if (activeTypingExpr === 't3_grit') {
        this.bodyShiftTarget = Math.sin(now * 0.052) * 1.4;
        this.bodyTiltTarget = Math.sin(now * 0.044) * 0.018;
      } else if (activeTypingExpr === 't3_dizzy') {
        this.bodyShiftTarget = Math.sin(now * 0.0036) * 4.2;
        this.bodyTiltTarget = Math.sin(now * 0.0036) * 0.052;
      } else if (activeTypingExpr === 't3_big_x') {
        this.bodyShiftTarget = Math.sin(now * 0.046) * 1.1;
        this.bodyTiltTarget = Math.sin(now * 0.038) * 0.020;
      } else if (cursorRecentlyMoved && cursorX !== undefined) {
        const cursorBias = Math.tanh((cursorX - charX) / 240);
        this.bodyShiftTarget = cursorBias * 4.5;
        this.bodyTiltTarget = cursorBias * 0.032;
      } else {
        this.bodyShiftTarget = 0;
        this.bodyTiltTarget = 0;
      }
      this.bodyDiveY *= Math.exp(-13 * dt);
    } else {
      this.bodyDiveY *= Math.exp(-13 * dt);
    }

    const wakeElapsed = (now - this.wakeShakeAt) / 1000;
    const wakeShake =
      wakeElapsed >= 0 && wakeElapsed < 0.48
        ? Math.sin(wakeElapsed * 38) * 0.085 * (1 - wakeElapsed / 0.48)
        : 0;
    const subSteps = Math.max(1, Math.ceil(dt * 90));
    const subDt = dt / subSteps;
    const tiltGoal = this.bodyTiltTarget + wakeShake;
    for (let s = 0; s < subSteps; s++) {
      const shiftAcc = (this.bodyShiftTarget - this.bodyShiftX) * 190 - this.bodyShiftVel * 21;
      this.bodyShiftVel += shiftAcc * subDt;
      this.bodyShiftX += this.bodyShiftVel * subDt;

      const tiltAcc = (tiltGoal - this.bodyTilt) * 210 - this.bodyTiltVel * 20;
      this.bodyTiltVel += tiltAcc * subDt;
      this.bodyTilt += this.bodyTiltVel * subDt;
    }

    // 2a) 360° silky eye gaze tracking: studies the user during portrait sketching, admires lollipop,
    // follows cursor, and glances at active keys/clicks!
    const lastClickTs = Math.max(this.lastMouseClickAt, layout.mouseClickAt || -10000);
    const activeMouseClick =
      !layout.privacyMode &&
      !isHappy &&
      !isPeeking &&
      (layout.mouseLeft || layout.mouseRight || now - lastClickTs < 750);
    const activeKeyGaze =
      !layout.privacyMode &&
      !isHappy &&
      !isPeeking &&
      (now - this.lastKeyGazeAt < 750 ||
        this.leftHand.heldVks.size > 0 ||
        this.rightHand.heldVks.size > 0 ||
        this.plane.heldVks.size > 0);
    const cursorActivelyMovingNow = cursorRecentlyMoved && (isPeeking || now - cursorTs < 260);

    let gazeTx = 0;
    let gazeTy = 0;
    let hasActiveLookTarget = false;
    let targetWX = 0;
    let targetWY = 0;

    if (activeIdleAct === 'draw' && drawState) {
      if (drawState.phase === 'look') {
        // Looking straight/slightly up at the person in front of the screen to study their face!
        gazeTx = Math.sin(now * 0.0045) * 0.55 * this.tuning.eyeFollowGain;
        gazeTy = -0.75 * this.tuning.eyeFollowGain;
      } else if (drawState.phase === 'sketch') {
        // Looking intently down at the canvas behind the board as crayon scribbles rapidly
        gazeTx = Math.sin(now * 0.024) * 1.65 * this.tuning.eyeFollowGain;
        gazeTy = 2.15 * this.tuning.eyeFollowGain;
      } else {
        gazeTx = 0;
        gazeTy = -0.2;
      }
    } else if (activeIdleAct === 'lollipop') {
      const { lickAmt } = this.getLollipopCycle(now);
      gazeTx = (1.6 - lickAmt * 0.8) * this.tuning.eyeFollowGain;
      gazeTy = (1.5 - lickAmt * 0.4) * this.tuning.eyeFollowGain;
    } else if (activeIdleAct === 'milk') {
      // Eager starry downward glance toward her milk bottle as she lifts it up!
      gazeTx = 0;
      gazeTy = 1.9 * this.tuning.eyeFollowGain;
    } else if (activeIdleAct === 'sleep') {
      gazeTx = 0;
      gazeTy = 1.2;
    } else {
      if (cursorActivelyMovingNow && cursorX !== undefined && cursorY !== undefined) {
        hasActiveLookTarget = true;
        targetWX = cursorX;
        targetWY = cursorY;
      } else if (activeMouseClick && (!activeKeyGaze || lastClickTs >= this.lastKeyGazeAt)) {
        hasActiveLookTarget = true;
        targetWX = layout.mouseBtnX;
        targetWY = layout.mouseBtnY;
      } else if (activeKeyGaze) {
        hasActiveLookTarget = true;
        targetWX = this.lastKeyPtX;
        targetWY = this.lastKeyPtY;
      } else if (cursorRecentlyMoved && cursorX !== undefined && cursorY !== undefined) {
        hasActiveLookTarget = true;
        targetWX = cursorX;
        targetWY = cursorY;
      } else if (!isPeeking && mouseMode) {
        hasActiveLookTarget = true;
        targetWX = layout.mouseBtnX;
        targetWY = layout.mouseBtnY;
      }

      if (hasActiveLookTarget) {
        const g = this.computeGeom(now, layout);
        const eyeWorld = g.spritePointToWorld(0.498, 0.368);
        const wdx = targetWX - eyeWorld.x;
        const wdy = targetWY - eyeWorld.y;
        const c = Math.cos(-this.bodyTilt);
        const s = Math.sin(-this.bodyTilt);
        const localDx = wdx * c - wdy * s;
        const localDy = wdx * s + wdy * c;
        const gain = this.tuning.eyeFollowGain;
        const maxLim = 4.6 * Math.max(0.75, this.tuning.eyeScale);
        const rawGx = Math.tanh(localDx / 110) * 3.10 * gain;
        const rawGy =
          (localDy < 0 ? Math.tanh(localDy / 100) * 2.20 : Math.tanh(localDy / 120) * 2.30) * gain;
        gazeTx = Math.max(-maxLim, Math.min(maxLim, rawGx));
        gazeTy = Math.max(-maxLim * 0.82, Math.min(maxLim * 0.85, rawGy));
      }
    }

    const gazeRate = hasActiveLookTarget || activeIdleAct === 'draw' ? 16 : 7.5;
    const gazeLerp = 1 - Math.exp(-gazeRate * dt);
    this.eyeGazeX += (gazeTx - this.eyeGazeX) * gazeLerp;
    this.eyeGazeY += (gazeTy - this.eyeGazeY) * gazeLerp;

    // Auto-clear stale held keys if a keyup event was lost (e.g. screenshot shortcut or window blur),
    // preventing the escort airplane from getting glued down to the keyboard!
    if (this.plane.heldVks.size > 0 && now - this.plane.slapAt > 750) {
      this.plane.heldVks.clear();
      this.plane.releaseAt = now;
    }
    if (this.leftHand.heldVks.size > 0 && now - this.leftHand.lastAt > 2000) {
      this.leftHand.heldVks.clear();
    }
    if (this.rightHand.heldVks.size > 0 && now - this.rightHand.lastAt > 2000) {
      this.rightHand.heldVks.clear();
    }

    // 2b) Elevated escort toy airplane: high cruising perch + typing boost/wing-wiggle + tier aerobatics + key boop!
    const gPlane = this.computeGeom(now, layout);
    const anchor = gPlane.spritePointToWorld(0.67, 0.42);
    this.plane.boost *= Math.exp(-4.2 * dt);
    this.plane.wiggleAmp *= Math.exp(-4.8 * dt);
    this.plane.keyBiasX *= Math.exp(-3.0 * dt);

    // Auto-trigger tier-matched aerobatics (Tier 2 fly-by / Tier 3 angry 360° loop / occasional calm sky fly-by!)
    if (!layout.privacyMode && this.plane.phase < 0.08 && this.plane.trickKind === 'none') {
      if (this.plane.nextAutoTrickAt <= 0) {
        this.plane.nextAutoTrickAt = now + 7500;
      }
      if (now >= this.plane.nextAutoTrickAt) {
        if (activeTier === 2) {
          this.plane.trickKind = 'flyby';
          this.plane.trickStartAt = now;
          this.plane.trickDur = 1380;
          this.plane.nextAutoTrickAt = now + 4400;
        } else if (activeTypingExpr === 't3_grit' || activeTypingExpr === 't3_huff') {
          this.plane.trickKind = 'loop';
          this.plane.trickStartAt = now;
          this.plane.trickDur = 1280;
          this.plane.nextAutoTrickAt = now + 3400;
        } else if (activeIdleAct !== 'sleep') {
          this.plane.trickKind = Math.random() < 0.35 ? 'loop' : 'flyby';
          this.plane.trickStartAt = now;
          this.plane.trickDur = this.plane.trickKind === 'loop' ? 1320 : 1480;
          this.plane.nextAutoTrickAt = now + 11000 + Math.random() * 6500;
        }
      }
    }
    if (this.plane.trickKind !== 'none' && now - this.plane.trickStartAt >= this.plane.trickDur) {
      this.plane.trickKind = 'none';
    }
    if (layout.privacyMode) {
      this.plane.trickKind = 'none';
    }

    const cruiseFreq =
      activeIdleAct === 'sleep'
        ? 0.0018
        : activeTypingExpr === 't3_big_x'
          ? 0.0068
          : activeIdleAct === 'lollipop' || activeIdleAct === 'milk' || drawState?.phase === 'reveal'
            ? 0.0056
            : isHappy || activeTier >= 2
              ? 0.0078
              : isTyping || activeTier === 1
                ? 0.0054
                : 0.0036;
    const drawPeekClose =
      activeIdleAct === 'draw'
        ? (drawState?.phase === 'reveal' ? -4 : -14) * this.idleActivityBlend
        : 0;
    const maxIdleOffX = Math.max(46, Math.min(78, layout.logicalW - 36 - anchor.x));
    const idleBaseY =
      activeIdleAct === 'sleep'
        ? -44
        : activeIdleAct === 'draw'
          ? drawState?.phase === 'reveal'
            ? -64
            : -48
          : -58;
    const boostLift = -this.plane.boost * 11;
    const biasDriftX = this.plane.keyBiasX * 14;
    this.planeCruisePhase = (this.planeCruisePhase + dt * cruiseFreq * 1000) % (Math.PI * 200);
    let idleOffX =
      maxIdleOffX +
      drawPeekClose +
      biasDriftX +
      Math.sin(this.planeCruisePhase) * (activeIdleAct === 'sleep' ? 5.0 : 12.5 + this.plane.boost * 4);
    let idleOffY =
      idleBaseY +
      boostLift +
      Math.sin(this.planeCruisePhase * 2.0) * (activeIdleAct === 'sleep' ? 3.8 : 7.8 + this.plane.boost * 3);

    // Tier 3 dizzy: plane circles dizzily above FeiFei's head!
    let customPlaneBank: number | null = null;
    if (!layout.privacyMode && this.plane.trickKind === 'none' && activeTypingExpr === 't3_dizzy') {
      const ang = now * 0.0056;
      const headCx = gPlane.charCenterX - anchor.x;
      const headCy = Math.max(46, gPlane.pivotY - gPlane.drawH + gPlane.pivotOff + 36) - anchor.y;
      idleOffX = headCx + Math.cos(ang) * 76;
      idleOffY = headCy + Math.sin(ang) * 20;
      customPlaneBank = Math.sin(ang) * 0.28;
    }

    // Active aerobatic trick trajectory overrides idle perch
    let trickActive = false;
    if (this.plane.trickKind !== 'none' && !layout.privacyMode) {
      trickActive = true;
      const tu = Math.max(0, Math.min(1, (now - this.plane.trickStartAt) / this.plane.trickDur));
      if (this.plane.trickKind === 'flyby') {
        // Swoop swiftly left across the top of FeiFei's bow, then arc back to right perch!
        const leftBoundX = Math.max(36, gPlane.charCenterX - 122) - anchor.x;
        const highY = Math.max(36, gPlane.pivotY - gPlane.drawH + gPlane.pivotOff + 18) - anchor.y;
        if (tu < 0.56) {
          const p = tu / 0.56;
          const ease = p * p * (3 - 2 * p);
          idleOffX = maxIdleOffX + (leftBoundX - maxIdleOffX) * ease;
          idleOffY = idleBaseY + (highY - idleBaseY) * Math.sin(p * Math.PI * 0.7) - Math.sin(p * Math.PI) * 10;
          customPlaneBank = -0.18 + Math.sin(p * Math.PI) * 0.14;
        } else {
          const p = (tu - 0.56) / 0.44;
          const ease = p * p * (3 - 2 * p);
          idleOffX = leftBoundX + (maxIdleOffX - leftBoundX) * ease;
          idleOffY = highY - Math.sin(p * Math.PI) * 18 + (idleBaseY - highY) * ease;
          customPlaneBank = 0.24 * Math.sin(p * Math.PI);
        }
      } else if (this.plane.trickKind === 'loop') {
        // True 360° nose-forward aerobatic loop-the-loop (nose points left at theta = PI/2 -> full 2*PI roll!)
        const smooth = tu * tu * (3 - 2 * tu);
        const theta = Math.PI * 0.5 + smooth * Math.PI * 2;
        const rx = 44;
        const ry = 32;
        const cx = maxIdleOffX - 18;
        const cy = Math.max(38 + ry - anchor.y, idleBaseY - ry + 6);
        idleOffX = cx + Math.cos(theta) * rx;
        idleOffY = cy + Math.sin(theta) * ry;
        customPlaneBank = smooth * Math.PI * 2;
      }
    }

    // Clamp top edge so high perch & tricks always stay cleanly visible inside canvas
    const minRelY = 34 - anchor.y;
    if (idleOffY < minRelY) idleOffY = minRelY;

    const slapAge = Math.max(0, now - this.plane.slapAt);
    const holdingSlap =
      !layout.privacyMode &&
      (this.plane.heldVks.size > 0 || (this.plane.slapAt > 0 && slapAge < 250));
    let targetPhase = 0;
    if (holdingSlap) {
      targetPhase = Math.min(1, slapAge / 65);
    } else if (!layout.privacyMode && this.plane.slapAt > 0) {
      const holdEnd = Math.max(this.plane.slapAt + 250, this.plane.releaseAt);
      const retElapsed = Math.max(0, now - holdEnd);
      targetPhase = Math.max(0, 1 - retElapsed / 230);
    }
    this.plane.phase += (targetPhase - this.plane.phase) * (1 - Math.exp(-32 * dt));
    if (this.plane.phase < 0.002 && targetPhase === 0) this.plane.phase = 0;

    const slapOffX = this.plane.slapTargetX - anchor.x;
    const slapOffY = this.plane.slapTargetY - anchor.y;
    const arcLift = Math.sin(this.plane.phase * Math.PI) * -26;
    const targetRelX = idleOffX + (slapOffX - idleOffX) * this.plane.phase;
    const targetRelY = idleOffY + (slapOffY - idleOffY) * this.plane.phase + arcLift;
    const pLerp = 1 - Math.exp(-(trickActive ? 42 : 28) * dt);
    const prevRelX = this.plane.relX;
    const prevRelY = this.plane.relY;
    this.plane.relX += (targetRelX - this.plane.relX) * pLerp;
    this.plane.relY += (targetRelY - this.plane.relY) * pLerp;
    this.plane.squash *= Math.exp(-11 * dt);

    const vx = (this.plane.relX - prevRelX) / Math.max(0.001, dt);
    const vy = (this.plane.relY - prevRelY) / Math.max(0.001, dt);
    const wingWiggle = Math.sin(now * 0.024) * 0.22 * this.plane.wiggleAmp;
    const idleBank =
      customPlaneBank !== null
        ? customPlaneBank
        : Math.cos(this.planeCruisePhase) * (activeIdleAct === 'sleep' ? 0.04 : 0.11) +
          wingWiggle +
          this.plane.boost * 0.16 +
          (activeIdleAct === 'sleep'
            ? -0.14 * this.idleActivityBlend
            : activeIdleAct === 'draw'
              ? -0.15 * this.idleActivityBlend
              : 0);
    const diveBank = Math.max(-0.46, Math.min(0.38, vy * 0.0011 - vx * 0.0005));
    const targetBank = idleBank * (1 - this.plane.phase) + (diveBank - 0.18) * this.plane.phase;
    if (this.plane.trickKind === 'loop' && this.plane.phase < 0.08) {
      // Exact un-damped rotation during 360° loop so full inversion renders crisply!
      this.plane.bankRad = targetBank;
    } else {
      this.plane.bankRad += (targetBank - this.plane.bankRad) * (1 - Math.exp(-18 * dt));
    }

    // Spawn dynamic contrail puffs behind the airplane during typing boost, tricks, tier flight or key swoops
    const speedMag = Math.hypot(vx, vy);
    const wantTrail =
      !layout.privacyMode &&
      (trickActive ||
        this.plane.phase > 0.1 ||
        this.plane.boost > 0.18 ||
        activeTier >= 1 ||
        speedMag > 95);
    const trailGap = trickActive || this.plane.phase > 0.1 ? 34 : activeTier >= 2 ? 55 : 85;
    if (wantTrail && now - this.plane.lastTrailAt >= trailGap) {
      this.plane.lastTrailAt = now;
      const tailAng = this.plane.bankRad;
      const px = anchor.x + this.plane.relX + Math.cos(tailAng) * 14;
      const py = anchor.y + this.plane.relY + Math.sin(tailAng) * 14;
      const tint: 'white' | 'pink' | 'sky' =
        activeTier === 1
          ? Math.random() > 0.5
            ? 'pink'
            : 'sky'
          : trickActive && this.plane.trickKind === 'loop'
            ? Math.random() > 0.45
              ? 'white'
              : 'pink'
            : 'white';
      this.plane.trail.push({
        x: px,
        y: py,
        r: trickActive || this.plane.phase > 0.1 ? 4.4 : 3.4,
        life: 1,
        tint,
      });
      if (this.plane.trail.length > 26) this.plane.trail.shift();
    }
    for (let i = this.plane.trail.length - 1; i >= 0; i--) {
      const tp = this.plane.trail[i];
      tp.life -= 1.85 * dt;
      tp.r += 2.2 * dt;
      if (tp.life <= 0) this.plane.trail.splice(i, 1);
    }

    // 3) Breeze rings & particles
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.r += 54 * dt;
      rg.life -= 2.2 * dt;
      if (rg.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      const step = dt * 60;
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (p.kind === 'z' || p.kind === 'note') {
        p.x += Math.sin(now * 0.004 + (p.seed ?? 0)) * 0.24 * step;
        p.life -= 0.011 * step;
      } else {
        p.life -= 0.021 * step;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private computeGeom(_now: number, layout: DaFeiYuLayout) {
    const layoutMetrics = resolveFeiFeiLayoutMetrics(layout);
    const charX = layoutMetrics.charX;
    const baseCharY = layoutMetrics.baseCharY + this.tuning.bodyOffsetY;
    const sleepSlow = this.visualIdleActivity === 'sleep' ? this.idleActivityBlend : 0;
    const breathAmp = 2.1 + sleepSlow * 1.1;
    const breath = Math.sin(this.breathPhase) * breathAmp + this.bodyBob * 3.6 + this.bodyDiveY;
    const charCenterX = charX + this.bodyShiftX;
    const charBaseY = baseCharY + breath;
    const drawW = layoutMetrics.drawW * this.tuning.bodyScale;
    const drawH = drawW * (SPRITE_H / SPRITE_W);
    const pivotOff = 72 * this.tuning.bodyScale;
    const pivotY = charBaseY - pivotOff;
    const scaleX = 1 + this.bodyBob * 0.020;
    const scaleY = 1 - this.bodyBob * 0.016;

    const spritePointToWorld = (normX: number, normY: number) => {
      const lx = (normX - 0.5) * drawW * scaleX;
      const ly = (normY * drawH - drawH + pivotOff) * scaleY;
      const c = Math.cos(this.bodyTilt);
      const s = Math.sin(this.bodyTilt);
      return {
        x: charCenterX + lx * c - ly * s,
        y: pivotY + lx * s + ly * c,
      };
    };

    return {
      charCenterX,
      charBaseY,
      drawW,
      drawH,
      pivotOff,
      pivotY,
      scaleX,
      scaleY,
      spritePointToWorld,
    };
  }

  /**
   * Builds cached `eyelessStripCanvas` (eyes erased) and `blankFaceCanvas` (brows, eyes & mouth erased
   * while preserving bangs, blush strokes, nose dot & chin outline cleanly) from `feifei_idle.png`.
   */
  private ensureOverlays(idleImg: HTMLImageElement): boolean {
    if (this.overlaysReady) {
      return Boolean(this.eyelessStripCanvas && this.blankFaceCanvas);
    }
    if (!idleImg.complete || idleImg.naturalWidth <= 0) return false;
    this.overlaysReady = true;

    let src: HTMLCanvasElement | null = null;
    try {
      src = document.createElement('canvas');
      src.width = SPRITE_W;
      src.height = SPRITE_H;
      const sctx = src.getContext('2d', { willReadFrequently: true });
      if (!sctx) return false;
      sctx.drawImage(idleImg, 0, 0, SPRITE_W, SPRITE_H);
      const full = sctx.getImageData(0, 0, SPRITE_W, SPRITE_H);
      const base = full.data;

      const sampleSkinRow = (y: number): readonly [number, number, number] => {
        // Avoid nose dot (y=118..126) and mouth (y=131..139) along centerline x=120
        let sy = Math.max(84, Math.min(148, y));
        if (sy >= 118 && sy <= 126) sy = 113;
        else if (sy >= 131 && sy <= 139) sy = 142;
        const idx = (sy * SPRITE_W + 120) * 4;
        return [base[idx], base[idx + 1], base[idx + 2]];
      };

      const eraseEllipses = (
        data: Uint8ClampedArray,
        patchX: number,
        patchY: number,
        patchW: number,
        patchH: number,
        ellipses: ReadonlyArray<{ cx: number; cy: number; rx: number; ry: number; inner?: number }>,
      ) => {
        for (const el of ellipses) {
          const inner = el.inner ?? 0.80;
          const xMin = Math.max(patchX, Math.floor(el.cx - el.rx));
          const xMax = Math.min(patchX + patchW - 1, Math.ceil(el.cx + el.rx));
          const yMin = Math.max(patchY, Math.floor(el.cy - el.ry));
          const yMax = Math.min(patchY + patchH - 1, Math.ceil(el.cy + el.ry));
          for (let y = yMin; y <= yMax; y++) {
            const [sr, sg, sb] = sampleSkinRow(y);
            for (let x = xMin; x <= xMax; x++) {
              const d = Math.hypot((x - el.cx) / el.rx, (y - el.cy) / el.ry);
              if (d >= 1.0) continue;
              const wt =
                d <= inner ? 1.0 : 0.5 * (1.0 + Math.cos((Math.PI * (d - inner)) / (1.0 - inner)));
              const di = ((y - patchY) * patchW + (x - patchX)) * 4;
              data[di] = Math.round(data[di] * (1 - wt) + sr * wt);
              data[di + 1] = Math.round(data[di + 1] * (1 - wt) + sg * wt);
              data[di + 2] = Math.round(data[di + 2] * (1 - wt) + sb * wt);
            }
          }
        }
      };

      // 1) Eyeless skin strip (x=74..174, y=99..129) for 360° live eyes
      const stripX = 74;
      const stripY = 99;
      const stripW = 100;
      const stripH = 30;
      const stripData = sctx.getImageData(stripX, stripY, stripW, stripH);
      eraseEllipses(stripData.data, stripX, stripY, stripW, stripH, [
        { cx: 94.5, cy: 113.8, rx: 13.8, ry: 10.8, inner: 0.84 },
        { cx: 144.5, cy: 113.8, rx: 13.8, ry: 10.8, inner: 0.84 },
      ]);
      const stripCanvas = document.createElement('canvas');
      stripCanvas.width = stripW;
      stripCanvas.height = stripH;
      stripCanvas.getContext('2d')?.putImageData(stripData, 0, 0);
      this.eyelessStripCanvas = stripCanvas;

      // 2) Full clean face patch (x=74..166, y=86..144) with brows, eyes & mouth erased (blush & nose preserved!)
      const faceX = 74;
      const faceY = 86;
      const faceW = 92;
      const faceH = 58;
      const faceData = sctx.getImageData(faceX, faceY, faceW, faceH);
      eraseEllipses(faceData.data, faceX, faceY, faceW, faceH, [
        { cx: 93.5, cy: 93.6, rx: 13.0, ry: 5.5, inner: 0.78 }, // left brow
        { cx: 145.5, cy: 93.6, rx: 13.0, ry: 5.5, inner: 0.78 }, // right brow
        { cx: 94.5, cy: 113.0, rx: 13.8, ry: 9.6, inner: 0.82 }, // left eye (stops above blush y>=124)
        { cx: 144.5, cy: 113.0, rx: 13.8, ry: 9.6, inner: 0.82 }, // right eye
        { cx: 119.5, cy: 135.2, rx: 12.2, ry: 5.0, inner: 0.78 }, // mouth (stops below nose dot & above chin)
      ]);
      const faceCanvas = document.createElement('canvas');
      faceCanvas.width = faceW;
      faceCanvas.height = faceH;
      faceCanvas.getContext('2d')?.putImageData(faceData, 0, 0);
      this.blankFaceCanvas = faceCanvas;

      // 3) Anatomical shoulder/collar foreground overlay part (`shoulderOverlay`):
      //    When `mode === 'sprite-flanks'`, extracts BOTH:
      //      - `shoulderOverlayCanvas`: full left & right shoulder flanks (yMin..yMax), which dynamically
      //        folds/compresses cleanly over the shoulder top when an arm reaches forward/inward!
      //      - `shoulderCapsCanvas`: upper pinafore-strap cap (`x = 89..97` / `143..151`, `y <= 176`)
      //        that protects the strap seam on steep inward reaches (`J` / `Space`).
      //    (Layered outfits with `mode === 'collar-mask'` derive both full & cap masks via `wardrobeCompositor`.)
      const overlayCfg = resolveShoulderOverlayConfig(this.outfit);
      if (!overlayCfg.enabled || overlayCfg.mode !== 'sprite-flanks') {
        this.shoulderOverlayCanvas = null;
        this.shoulderCapsCanvas = null;
      } else {
        const ruffleYMin = overlayCfg.yMin ?? 151;
        const ruffleYMax = overlayCfg.yMax ?? 197;
        const strapCapYMax = Math.min(ruffleYMax, ruffleYMin + 25.2);
        const strapCapExtraX = 6;
        const warmInkOnly = overlayCfg.warmInkOnly !== false;
        const ruffleCanvas = document.createElement('canvas');
        ruffleCanvas.width = SPRITE_W;
        ruffleCanvas.height = SPRITE_H;
        const capCanvas = document.createElement('canvas');
        capCanvas.width = SPRITE_W;
        capCanvas.height = SPRITE_H;
        const rctx = ruffleCanvas.getContext('2d');
        const cctx = capCanvas.getContext('2d');
        if (rctx && cctx) {
          const ruffleImg = rctx.createImageData(SPRITE_W, SPRITE_H);
          const rdata = ruffleImg.data;
          const capImg = cctx.createImageData(SPRITE_W, SPRITE_H);
          const cdata = capImg.data;
          const isInk = (x: number, y: number): boolean => {
            const i = (y * SPRITE_W + x) * 4;
            const r = base[i];
            const g = base[i + 1];
            const b = base[i + 2];
            const a = base[i + 3];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            return a > 110 && lum < 178 && (!warmInkOnly || r >= b - 4);
          };

          for (const side of [-1, 1] as const) {
            const outerX = new Map<number, number>();
            for (let y = ruffleYMin; y <= ruffleYMax; y++) {
              if (side === -1) {
                const xMin = y < 184 ? 72 : y < 192 ? 75 : 79;
                for (let x = xMin; x < 91; x++) {
                  if (isInk(x, y)) {
                    outerX.set(y, x);
                    break;
                  }
                }
              } else {
                const xMax = y < 184 ? 168 : y < 192 ? 165 : 161;
                for (let x = xMax; x > 148; x--) {
                  if (isInk(x, y)) {
                    outerX.set(y, x);
                    break;
                  }
                }
              }
            }

            const topY = new Map<number, number>();
            const xStart = side === -1 ? 72 : 149 - strapCapExtraX;
            const xEnd = side === -1 ? 91 + strapCapExtraX : 168;
            for (let x = xStart; x <= xEnd; x++) {
              for (let y = ruffleYMin; y < 172; y++) {
                if (isInk(x, y)) {
                  topY.set(x, y);
                  break;
                }
              }
            }

            for (let y = ruffleYMin; y <= ruffleYMax; y++) {
              const ox = outerX.get(y);
              if (ox === undefined) continue;
              const x0 = side === -1 ? ox : 149;
              const x1 = side === -1 ? 91 : ox;
              for (let x = x0; x <= x1; x++) {
                const ty = topY.get(x);
                if (ty === undefined || y < ty) continue;
                const i = (y * SPRITE_W + x) * 4;
                // Crisp 1px seam right on the outer brown stitch line of the pinafore strap (x=89/150)
                // and crisp bottom lace tip (ruffleYMax=197) — zero blurry fade smear over the sleeve!
                let fade = 1.0;
                if (side === -1 && x >= 89.5) {
                  fade *= Math.max(0, (90.8 - x) / 1.3);
                } else if (side === 1 && x <= 150.5) {
                  fade *= Math.max(0, (x - 149.2) / 1.3);
                }
                if (y >= ruffleYMax - 0.8) {
                  fade *= Math.max(0, (ruffleYMax + 0.4 - y) / 1.2);
                }
                rdata[i] = base[i];
                rdata[i + 1] = base[i + 1];
                rdata[i + 2] = base[i + 2];
                rdata[i + 3] = Math.round(base[i + 3] * fade);
              }
            }

            // Strap-top protection cap: covers the upper pinafore strap beside the ruffle hinge
            // so steep inward arm reaches (`J`, `Space`) never expose the sleeve root on top of the strap.
            const sx0 = side === -1 ? 89 : 149 - strapCapExtraX;
            const sx1 = side === -1 ? 91 + strapCapExtraX : 151;
            const strapYEnd = Math.ceil(strapCapYMax + 2);
            for (let x = sx0; x <= sx1; x++) {
              const ty = topY.get(x);
              if (ty === undefined) continue;
              let fx = 1.0;
              if (side === -1 && x >= 89.5 + strapCapExtraX) {
                fx = Math.max(0, (90.8 + strapCapExtraX - x) / 1.3);
              } else if (side === 1 && x <= 150.5 - strapCapExtraX) {
                fx = Math.max(0, (x - (149.2 - strapCapExtraX)) / 1.3);
              }
              if (fx <= 0.001) continue;
              for (let y = ty; y <= strapYEnd; y++) {
                const fy = Math.max(0, Math.min(1, (strapCapYMax - y) / 2.2));
                if (fy <= 0.001) continue;
                const i = (y * SPRITE_W + x) * 4;
                cdata[i] = base[i];
                cdata[i + 1] = base[i + 1];
                cdata[i + 2] = base[i + 2];
                cdata[i + 3] = Math.round(base[i + 3] * fy * fx);
              }
            }
          }
          rctx.putImageData(ruffleImg, 0, 0);
          cctx.putImageData(capImg, 0, 0);
          this.shoulderOverlayCanvas = ruffleCanvas;
          this.shoulderCapsCanvas = capCanvas;
        }
      }

      return true;
    } catch {
      return false;
    } finally {
      if (src) {
        src.width = 0;
        src.height = 0;
      }
    }
  }

  private getFeiFeiFaceMetrics(): FaceAnchorMetrics {
    return {
      lx: 95.5,
      rx: 143.5,
      ey: 114.6,
      browY: 94.2,
      mx: 119.5,
      my: 135.2,
      noseY: 122.4,
      cheekLx: 85.5,
      cheekRx: 153.5,
      cheekY: 128.8,
      eyeScale: this.tuning.eyeScale,
      ink: '#4a281c',
      softInk: '#6a3e2e',
      skinFill: '#fde5d5',
      gazeX: this.eyeGazeX,
      gazeY: this.eyeGazeY,
    };
  }

  private drawSingleLiveEye(
    ctx: CanvasRenderingContext2D,
    side: -1 | 1,
    m: FaceAnchorMetrics,
  ): void {
    const es = m.eyeScale;
    const scx = side === -1 ? m.lx : m.rx;
    const scy = m.ey;
    const srx = 9.2 * es;
    const sry = 8.2 * es;
    const ix = side === -1 ? m.lx + 0.7 : m.rx - 0.7;
    const iy = m.ey;
    const irx = 7.7 * es;
    const iry = 8.2 * es;
    const hlDx = -2.2 * es;
    const hlDy = -2.8 * es;
    const lidDrop = Math.max(0, m.gazeY * 0.85);
    const lidLift = Math.min(0, m.gazeY * 0.22);
    const sockCy = scy + lidDrop * 0.62 + lidLift * 0.35;
    const sockRy = Math.max(5.0 * es, sry - lidDrop * 0.25 - lidLift * 0.12);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(scx, sockCy, srx, sockRy, 0, 0, Math.PI * 2);
    ctx.clip();

    const scleraGrad = ctx.createLinearGradient(0, sockCy - sockRy, 0, sockCy + sockRy);
    scleraGrad.addColorStop(0.0, '#d8c5b7');
    scleraGrad.addColorStop(0.25, '#f0e4da');
    scleraGrad.addColorStop(1.0, '#fcf7f2');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(scx - srx - 2, sockCy - sockRy - 2, (srx + 2) * 2, (sockRy + 2) * 2);

    const icx = ix + m.gazeX;
    const icy = iy + m.gazeY;
    const irisGrad = ctx.createLinearGradient(icx, icy - iry, icx, icy + iry);
    irisGrad.addColorStop(0.0, '#36190c');
    irisGrad.addColorStop(0.52, '#4c2615');
    irisGrad.addColorStop(1.0, '#784126');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(icx, icy, irx, iry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(34, 14, 7, 0.65)';
    ctx.beginPath();
    ctx.ellipse(
      icx + m.gazeX * 0.15,
      icy + m.gazeY * 0.15 - 0.2,
      irx * 0.52,
      iry * 0.52,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 249, 0.97)';
    ctx.beginPath();
    ctx.arc(icx + hlDx, icy + hlDy, 1.95 * es, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(252, 244, 238, 0.80)';
    ctx.beginPath();
    ctx.arc(icx - hlDx * 0.85, icy - hlDy * 0.82, 0.95 * es, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(138, 92, 74, 0.34)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(scx, sockCy, srx, sockRy, 0, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();

    ctx.restore();

    const lashScale = Math.sqrt(es);
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.25 * lashScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(scx, sockCy + 0.3, srx + 0.35, sockRy + 0.25, 0, Math.PI * 1.03, Math.PI * 1.97);
    ctx.stroke();

    ctx.lineWidth = 1.8 * lashScale;
    ctx.beginPath();
    if (side === -1) {
      const lx = scx - srx + 0.2;
      const ly = sockCy - 1.3 * es;
      ctx.moveTo(lx + 0.7 * es, ly + 0.6 * es);
      ctx.lineTo(lx - 2.6 * es, ly - 1.2 * es);
    } else {
      const rx = scx + srx - 0.2;
      const ry = sockCy - 1.3 * es;
      ctx.moveTo(rx - 0.7 * es, ry + 0.6 * es);
      ctx.lineTo(rx + 2.6 * es, ry - 1.2 * es);
    }
    ctx.stroke();
  }

  /**
   * Big, bright, expressive 360° storybook doll eyes (rendered continuously whenever `idle`,
   * so rest and cursor-tracking share the exact same adorable enlarged eye proportions with
   * zero size pop, plus upper-lid follow when looking down so there is zero upper-white sanpaku!).
   */
  private renderLiveEyes(
    ctx: CanvasRenderingContext2D,
    gazeX: number,
    gazeY: number,
    idleImg: HTMLImageElement,
  ): void {
    if (!this.ensureOverlays(idleImg) || !this.eyelessStripCanvas) return;
    const m = this.getFeiFeiFaceMetrics();
    m.gazeX = gazeX;
    m.gazeY = gazeY;
    ctx.save();
    // 1) Cleanly erase small static eyes to row-matched skin
    ctx.drawImage(this.eyelessStripCanvas, 74, 99);
    this.drawSingleLiveEye(ctx, -1, m);
    this.drawSingleLiveEye(ctx, 1, m);
    ctx.restore();
  }

  private renderComposableCustomFace(
    ctx: CanvasRenderingContext2D,
    spec: FeiFeiCustomFaceSpec,
    now: number,
    idleImg: HTMLImageElement,
  ): void {
    if (!this.ensureOverlays(idleImg) || !this.blankFaceCanvas) return;
    const m = this.getFeiFeiFaceMetrics();
    ctx.save();
    ctx.drawImage(this.blankFaceCanvas, 74, 86);
    renderCustomFaceSpec(ctx, spec, m, now, {
      drawLiveSingleEye: (c, side, metrics) => this.drawSingleLiveEye(c, side, metrics),
    });
    ctx.restore();
  }

  private drawComicAngerVein(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    now: number,
  ): void {
    const pulse = 1 + Math.sin(now * 0.022) * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.18);
    ctx.scale(scale * pulse, scale * pulse);
    ctx.lineCap = 'round';
    const drawArcs = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      const r = 4.2;
      const off = 4.9;
      ctx.beginPath();
      ctx.arc(-off, -off, r, 0.08 * Math.PI, 0.44 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(off, -off, r, 0.56 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(off, off, r, 1.08 * Math.PI, 1.44 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-off, off, r, 1.56 * Math.PI, 1.92 * Math.PI);
      ctx.stroke();
    };
    drawArcs('#fff9f4', 4.6);
    drawArcs('#e3534b', 2.2);
    ctx.restore();
  }

  /**
   * Renders hand-drawn storybook custom facial expressions in native 240x312 sprite space
   * over `blankFaceCanvas` (preserving bangs, blush strokes, nose dot & face outline untouched).
   */
  private renderCustomExpression(
    ctx: CanvasRenderingContext2D,
    kind:
      | 't2_fluster'
      | 't2_puff'
      | 't3_grit'
      | 't3_huff'
      | 't3_dizzy'
      | 'sleep'
      | 'lollipop_lick'
      | 'milk_suck'
      | 'milk_happy',
    now: number,
    idleImg: HTMLImageElement,
  ): void {
    if (!this.ensureOverlays(idleImg) || !this.blankFaceCanvas) return;

    const es = this.tuning.eyeScale;
    const lx = 95.5;
    const rx = 143.5;
    const ey = 114.6;
    const mx = 119.5;
    const my = 135.2;
    const ink = '#4a281c';
    const softInk = '#6a3e2e';

    ctx.save();
    ctx.drawImage(this.blankFaceCanvas, 74, 86);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawSoftBrow = (side: -1 | 1, dy: number, tilt: number, arch = -3.2) => {
      const bx = side === -1 ? 94.5 : 144.5;
      const by = 94.2 + dy;
      ctx.strokeStyle = softInk;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(bx - 8.5, by + side * tilt);
      ctx.quadraticCurveTo(bx, by + arch, bx + 8.5, by - side * tilt);
      ctx.stroke();
    };

    const drawAngryBrow = (side: -1 | 1, yOff = 0, steep = 4.6) => {
      const bx = side === -1 ? 95.5 : 143.5;
      const by = 96.8 + yOff;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(bx - 9.5, by - steep * 0.55);
        ctx.quadraticCurveTo(bx + 1.0, by + 0.5, bx + 10.0, by + steep);
      } else {
        ctx.moveTo(bx + 9.5, by - steep * 0.55);
        ctx.quadraticCurveTo(bx - 1.0, by + 0.5, bx - 10.0, by + steep);
      }
      ctx.stroke();
    };

    const drawChevronEyes = (squeeze: number, sharp = false, tiltInner = 0) => {
      const w = 9.0 * es;
      const h = (5.4 - squeeze * 0.8) * es;
      ctx.strokeStyle = ink;
      ctx.lineWidth = (sharp ? 2.65 : 2.45) * Math.sqrt(es);
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        const innerX = cx - side * (w * 0.72);
        const outerX = cx + side * (w * 0.82);
        const tipY = ey + tiltInner;
        ctx.beginPath();
        ctx.moveTo(outerX, ey - h);
        if (sharp) {
          ctx.lineTo(innerX, tipY);
          ctx.lineTo(outerX, ey + h * 0.92);
        } else {
          ctx.quadraticCurveTo(cx - side * (w * 0.15), ey - h * 0.25, innerX, tipY);
          ctx.quadraticCurveTo(cx - side * (w * 0.15), ey + h * 0.28, outerX, ey + h * 0.88);
        }
        ctx.stroke();
      }
    };

    const drawHappyArcEyes = (downward = false, lashes = true, yShift = 0) => {
      const rw = 9.4 * es;
      const rh = 5.4 * es;
      const y0 = ey + yShift;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.45 * Math.sqrt(es);
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        if (downward) {
          ctx.moveTo(cx - rw, y0 - 1.2);
          ctx.quadraticCurveTo(cx, y0 + rh * 1.15, cx + rw, y0 - 1.2);
        } else {
          ctx.moveTo(cx - rw, y0 + 2.2);
          ctx.quadraticCurveTo(cx, y0 - rh * 1.25, cx + rw, y0 + 2.2);
        }
        ctx.stroke();

        if (lashes) {
          ctx.lineWidth = 1.75 * Math.sqrt(es);
          ctx.beginPath();
          const ox = cx + side * rw;
          const oy = downward ? y0 - 1.0 : y0 + 1.4;
          ctx.moveTo(ox - side * 0.5, oy);
          ctx.lineTo(ox + side * 3.0 * es, oy - (downward ? 0.4 : 2.4) * es);
          ctx.stroke();
          ctx.lineWidth = 2.45 * Math.sqrt(es);
        }
      }
    };

    if (kind === 't2_fluster') {
      // ( > ﹏ < ) 手忙脚乱挤眼波浪嘴 + 漫画汗滴
      const jitter = Math.sin(now * 0.036) * 0.55;
      drawSoftBrow(-1, 0.8, -2.5, -1.8);
      drawSoftBrow(1, 0.8, -2.5, -1.8);
      drawChevronEyes(0.4 + Math.sin(now * 0.018) * 0.35, false, 0.5);

      // Wavy flustered "﹏" mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(mx - 9.2 + jitter * 0.4, my + 0.8);
      ctx.quadraticCurveTo(mx - 6.0, my - 2.8, mx - 3.0, my + 0.8);
      ctx.quadraticCurveTo(mx, my + 3.6, mx + 3.0, my + 0.4);
      ctx.quadraticCurveTo(mx + 6.2, my - 2.8, mx + 9.2 + jitter * 0.4, my + 0.8);
      ctx.stroke();

      // Animated comic sweat drop on right temple
      const dropU = (now * 0.00075) % 1;
      const dropY = 93 + dropU * 9;
      const dropAlpha = Math.min(1, dropU * 4) * Math.min(1, (1 - dropU) * 3.5);
      ctx.save();
      ctx.globalAlpha = dropAlpha;
      const dropGrad = ctx.createLinearGradient(157, dropY - 5, 157, dropY + 7);
      dropGrad.addColorStop(0, '#f0fbff');
      dropGrad.addColorStop(1, '#79c8f8');
      ctx.fillStyle = dropGrad;
      ctx.strokeStyle = '#487ca3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(157, dropY - 5.5);
      ctx.bezierCurveTo(161.2, dropY + 0.5, 161.2, dropY + 6.5, 157, dropY + 6.8);
      ctx.bezierCurveTo(152.8, dropY + 6.5, 152.8, dropY + 0.5, 157, dropY - 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(155.8, dropY + 2.5, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (kind === 't2_puff') {
      // ( > ₃ < ) 挤眼鼓腮憋气
      drawSoftBrow(-1, 1.8, 1.8, -1.4);
      drawSoftBrow(1, 1.8, 1.8, -1.4);
      drawChevronEyes(0.75, false, 0.8);

      // Puffed rosy cheek bubbles
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? 85.5 : 153.5;
        const cy = 128.8;
        ctx.fillStyle = 'rgba(246, 134, 132, 0.34)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 9.6, 7.6, side * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(138, 78, 66, 0.58)';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        if (side === -1) {
          ctx.arc(cx - 1.8, cy + 0.5, 6.4, Math.PI * 0.65, Math.PI * 1.38);
        } else {
          ctx.arc(cx + 1.8, cy + 0.5, 6.4, -Math.PI * 0.38, Math.PI * 0.35);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 250, 246, 0.68)';
        ctx.beginPath();
        ctx.arc(cx - side * 2.2, cy - 2.4, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tight cute "₃" mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(mx - 3.6, my - 2.2);
      ctx.bezierCurveTo(mx + 2.4, my - 2.8, mx + 2.2, my + 0.2, mx - 1.0, my + 0.4);
      ctx.bezierCurveTo(mx + 2.6, my + 0.8, mx + 2.4, my + 3.6, mx - 3.4, my + 3.0);
      ctx.stroke();
    } else if (kind === 't3_grit') {
      // ( #ˋ 皿 ´ )💢 咬牙切齿暴走
      const shakeX = Math.sin(now * 0.068) * 0.9;
      const shakeY = Math.cos(now * 0.055) * 0.5;
      drawAngryBrow(-1, 0.5, 5.4);
      drawAngryBrow(1, 0.5, 5.4);
      drawChevronEyes(0.85, true, 1.6);

      // Gritting teeth "皿" mouth
      ctx.save();
      ctx.translate(mx + shakeX, my + 0.8 + shakeY);
      const mw = 19.5;
      const mh = 8.4;
      const r = 3.2;
      ctx.fillStyle = '#fffaf4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.roundRect(-mw / 2, -mh / 2, mw, mh, r);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(74, 40, 28, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-mw / 2 + 1.5, 0);
      ctx.lineTo(mw / 2 - 1.5, 0);
      for (const tx of [-4.6, 0, 4.6]) {
        ctx.moveTo(tx, -mh / 2 + 0.8);
        ctx.lineTo(tx, mh / 2 - 0.8);
      }
      ctx.stroke();
      ctx.restore();

      this.drawComicAngerVein(ctx, 162, 82, 1.24, now);
    } else if (kind === 't3_huff') {
      // ( ˋ へ ´ )💢 倒八字眉奶凶气鼓鼓
      drawAngryBrow(-1, 1.6, 5.0);
      drawAngryBrow(1, 1.6, 5.0);

      // Determined squinted chestnut eyes (super cute pouty glare!)
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        const rxE = 8.6 * es;
        const ryE = 6.2 * es;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, ey + 1.2, rxE, ryE, side * -0.14, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#fbf4ee';
        ctx.fillRect(cx - rxE - 2, ey - ryE - 2, (rxE + 2) * 2, (ryE + 2) * 2);

        const ig = ctx.createLinearGradient(cx, ey - ryE, cx, ey + ryE);
        ig.addColorStop(0, '#36190c');
        ig.addColorStop(0.55, '#4e2715');
        ig.addColorStop(1, '#7a4227');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.ellipse(cx - side * 0.5, ey + 1.4, 6.4 * es, 6.6 * es, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 252, 249, 0.95)';
        ctx.beginPath();
        ctx.arc(cx - 2.0 * es, ey - 1.0 * es, 1.7 * es, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp slanted angry upper lid
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4 * Math.sqrt(es);
        ctx.beginPath();
        if (side === -1) {
          ctx.moveTo(cx - rxE - 1.5, ey - 3.6 * es);
          ctx.quadraticCurveTo(cx + 1, ey - 2.0 * es, cx + rxE + 1.0, ey - 0.2 * es);
        } else {
          ctx.moveTo(cx + rxE + 1.5, ey - 3.6 * es);
          ctx.quadraticCurveTo(cx - 1, ey - 2.0 * es, cx - rxE - 1.0, ey - 0.2 * es);
        }
        ctx.stroke();
      }

      // Classic inverted-V pouty "へ" mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.moveTo(mx - 7.6, my + 2.4);
      ctx.quadraticCurveTo(mx, my - 3.6, mx + 7.6, my + 2.4);
      ctx.stroke();

      this.drawComicAngerVein(ctx, 162, 82, 1.20, now);
    } else if (kind === 't3_dizzy') {
      // ( @ _ @ ) 持续旋转蚊香眼 + 头顶小星星
      drawSoftBrow(-1, -1.2, -3.2, -1.0);
      drawSoftBrow(1, -1.2, -3.2, -1.0);

      const spin = now * 0.0072;
      const baseR = 9.0 * es;
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        // Soft warm ivory backing circle so brown spiral stays ultra crisp
        ctx.fillStyle = '#fff9f3';
        ctx.strokeStyle = 'rgba(109, 71, 61, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, ey, baseR + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Archimedean rotating spiral
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.85 * Math.sqrt(es);
        ctx.beginPath();
        const turns = 2.55;
        const steps = 42;
        const dir = side === -1 ? 1 : -1;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const theta = dir * (t * turns * Math.PI * 2 + spin);
          const rad = t * (baseR - 0.6);
          const px = cx + Math.cos(theta) * rad;
          const py = ey + Math.sin(theta) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Dazed little wavy-open mouth
      const wob = Math.sin(now * 0.011) * 0.7;
      ctx.fillStyle = '#eb9c95';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.ellipse(mx, my + 1.0, 4.6, 3.6 + wob * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orbiting golden dizzy stars circling high around the crown
      for (let i = 0; i < 3; i++) {
        const ang = now * 0.0042 + (i * Math.PI * 2) / 3;
        const sx = mx + Math.cos(ang) * 44;
        const sy = 64 + Math.sin(ang) * 8.5;
        const starR = 5.0 + Math.sin(ang) * 1.1;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.fillStyle = '#ffe073';
        ctx.strokeStyle = '#7d4d24';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = k % 2 === 0 ? starR : starR * 0.44;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (kind === 'sleep') {
      // 💤 打瞌睡：困倦柔闭眼 + 呼吸小鼻涕泡
      drawSoftBrow(-1, 1.4, -1.8, -1.4);
      drawSoftBrow(1, 1.4, -1.8, -1.4);
      drawHappyArcEyes(true, true);

      // Soft slightly open snoozing mouth synced smoothly with breathing phase
      const breathe = 0.5 + 0.5 * Math.sin(this.breathPhase);
      ctx.fillStyle = '#e89b94';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(mx, my + 0.8, 3.6 + breathe * 1.1, 2.4 + breathe * 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Translucent baby-blue breathing snot bubble beside nose!
      const bRad = 3.4 + breathe * 5.2;
      const bx = mx + 2.8 + bRad * 0.58;
      const by = 126.2 + bRad * 0.42;
      ctx.save();
      const bGrad = ctx.createRadialGradient(bx - bRad * 0.3, by - bRad * 0.3, 0.5, bx, by, bRad);
      bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
      bGrad.addColorStop(0.55, 'rgba(202, 236, 255, 0.58)');
      bGrad.addColorStop(1, 'rgba(138, 202, 245, 0.44)');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = 'rgba(104, 162, 204, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(bx, by, bRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(bx, by, bRad * 0.62, Math.PI * 1.12, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'lollipop_lick') {
      // 🍭 幸福嘬棒棒糖：弯弯月牙笑眼 + 侧鼓小腮 + 幸福嘟嘴
      drawSoftBrow(-1, -1.0, 0.6, -3.4);
      drawSoftBrow(1, -1.0, 0.6, -3.4);
      drawHappyArcEyes(false, true);

      // Sweet bulging right cheek hint
      ctx.fillStyle = 'rgba(248, 152, 152, 0.28)';
      ctx.beginPath();
      ctx.ellipse(147, 130, 8.2, 6.2, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Happy sipping little mouth slightly toward the right lollipop
      ctx.fillStyle = '#f29a94';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.ellipse(mx + 2.2, my + 0.4, 4.0, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'milk_suck') {
      // 🍼 开心喝奶嘬嘬嘬：幸福弯月牙笑眼 + 随嘬奶节奏鼓动的小脸颊 + 嘟嘟嘬奶嘴 + 漫画动感小弧线
      const sp = this.getMilkCycle(now).suckPulse;
      drawSoftBrow(-1, -1.2 - sp * 0.9, 0.7, -3.5);
      drawSoftBrow(1, -1.2 - sp * 0.9, 0.7, -3.5);
      drawHappyArcEyes(false, true, -sp * 1.1);

      // Rhythmic rosy sucking cheeks on both sides
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? 86.0 : 153.0;
        const cy = 129.4;
        const rxC = 8.4 + sp * 1.3;
        const ryC = 6.3 + sp * 0.9;
        ctx.fillStyle = `rgba(246, 134, 132, ${(0.24 + sp * 0.20).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rxC, ryC, side * 0.12, 0, Math.PI * 2);
        ctx.fill();

        // Soft cheek-suck dimple line appearing on each "嘬" beat
        if (sp > 0.22) {
          const dAlpha = Math.min(1, (sp - 0.22) / 0.55) * 0.48;
          ctx.strokeStyle = `rgba(138, 78, 66, ${dAlpha.toFixed(3)})`;
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          if (side === -1) {
            ctx.arc(cx - 1.5, cy + 0.5, 5.8, Math.PI * 0.70, Math.PI * 1.32);
          } else {
            ctx.arc(cx + 1.5, cy + 0.5, 5.8, -Math.PI * 0.32, Math.PI * 0.30);
          }
          ctx.stroke();
        }
      }

      // Cute pursed sucking lips hugging directly around the tucked bottle nipple
      const mcNow = this.getMilkCycle(now);
      if (mcNow.liftAmt > 0.58) {
        // Soft curved pursed upper-lip cradle right over the tucked nipple tip (zero floating O gap!)
        ctx.fillStyle = 'rgba(242, 154, 148, 0.55)';
        ctx.beginPath();
        ctx.ellipse(mx, my + 0.6, 5.0 - sp * 0.7, 2.5 + sp * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(mx - 4.4 + sp * 0.6, my - 0.6);
        ctx.quadraticCurveTo(mx, my - 2.8 - sp * 0.4, mx + 4.4 - sp * 0.6, my - 0.6);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#f29a94';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.95;
        ctx.beginPath();
        ctx.ellipse(mx, my + 0.4, 4.5 - sp * 1.1, 3.3 + sp * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Tiny lively comic "嘬!" suction flicks beside cheeks at peak suck pulse
      if (sp > 0.35) {
        const fxA = Math.min(1, (sp - 0.35) / 0.50) * 0.85;
        ctx.save();
        ctx.globalAlpha = fxA;
        ctx.strokeStyle = '#ff8aa8';
        ctx.lineWidth = 1.65;
        for (const side of [-1, 1] as const) {
          const fx = mx + side * (50 + sp * 2.5);
          const fy = 129.0;
          ctx.beginPath();
          ctx.moveTo(fx, fy - 4.2);
          ctx.quadraticCurveTo(fx + side * 3.0, fy - 2.6, fx + side * 4.4, fy - 5.4);
          ctx.moveTo(fx + side * 0.8, fy + 2.8);
          ctx.quadraticCurveTo(fx + side * 3.6, fy + 3.4, fx + side * 5.2, fy + 1.4);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (kind === 'milk_happy') {
      // 🍼 喝完满足一笑：弯眼大笑 + 超萌奶胡子！
      drawSoftBrow(-1, -1.7, 1.0, -3.7);
      drawSoftBrow(1, -1.7, 1.0, -3.7);
      drawHappyArcEyes(false, true, -0.4);

      // Joyful open beaming smile
      const traceSmileMouth = () => {
        ctx.beginPath();
        ctx.moveTo(mx - 8.2, my - 1.4);
        ctx.quadraticCurveTo(mx, my + 0.4, mx + 8.2, my - 1.4);
        ctx.quadraticCurveTo(mx + 6.8, my + 6.8, mx, my + 7.2);
        ctx.quadraticCurveTo(mx - 6.8, my + 6.8, mx - 8.2, my - 1.4);
        ctx.closePath();
      };
      ctx.fillStyle = '#f2968e';
      traceSmileMouth();
      ctx.fill();

      // Warm rosy inner tongue highlight clipped neatly inside mouth
      ctx.save();
      traceSmileMouth();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 206, 200, 0.82)';
      ctx.beginPath();
      ctx.ellipse(mx, my + 4.8, 5.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      traceSmileMouth();
      ctx.stroke();

      // Adorable tiny creamy-white milk mustache right above upper lip!
      ctx.save();
      ctx.fillStyle = '#fffef9';
      ctx.strokeStyle = 'rgba(138, 102, 86, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mx - 8.2, my - 2.0);
      ctx.quadraticCurveTo(mx - 4.4, my - 5.8, mx, my - 3.6);
      ctx.quadraticCurveTo(mx + 4.4, my - 5.8, mx + 8.2, my - 2.0);
      ctx.quadraticCurveTo(mx + 4.2, my - 0.6, mx, my - 1.5);
      ctx.quadraticCurveTo(mx - 4.2, my - 0.6, mx - 8.2, my - 2.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /** Layer 1 (drawn BEFORE keyboard & mouse): idling toy airplane (when behind), FeiFei sprite, Live2D eyes/expressions & blush. */
  public renderBody(
    ctx: CanvasRenderingContext2D,
    now: number,
    layout: DaFeiYuLayout,
    peekAmount = 0,
  ): void {
    const g = this.computeGeom(now, layout);
    const peekP = Math.max(0, Math.min(1, peekAmount));
    const ov = !layout.privacyMode ? this.poseOverride : 'auto';
    const hasExprOverride = !layout.privacyMode && (this.expressionOverride !== 'auto' || this.faceStudio.active);
    const hasIdleOverride = !layout.privacyMode && this.idleActivityOverride !== 'auto';
    const isHappy =
      !layout.privacyMode &&
      !hasExprOverride &&
      !hasIdleOverride &&
      (ov === 'happy' || (ov === 'auto' && layout.petEnergy > 0.25));
    const isTyping =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'typing' ||
        (ov === 'auto' &&
          (now - this.lastKeyAt < 380 ||
            this.plane.heldVks.size > 0 ||
            this.leftHand.heldVks.size > 0 ||
            this.rightHand.heldVks.size > 0)));
    const mouseMode =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'mouse' ||
        (ov === 'auto' &&
          !isHappy &&
          (layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 620)));
    const activeIdleAct = this.getEffectiveIdleActivity(layout, isHappy, isTyping, mouseMode);
    const activeTypingExpr = this.getActiveTypingExpr(layout, isHappy);
    const activeCustomFace = this.getActiveCustomFace(layout, isHappy, activeIdleAct);
    const isBlinking = now < this.blinkUntil;
    const planeInFront =
      this.plane.phase > 0.12 ||
      this.plane.trickKind !== 'none' ||
      activeTypingExpr === 't3_dizzy';

    if (!planeInFront && !layout.privacyMode && peekP <= 0.35) {
      const anchor = g.spritePointToWorld(0.67, 0.42);
      ctx.save();
      if (peekP > 0.05) {
        ctx.globalAlpha *= Math.max(0, 1 - (peekP - 0.05) / 0.30);
      }
      this.drawPlaneTrail(ctx);
      this.drawToyAirplane(
        ctx,
        anchor.x + this.plane.relX,
        anchor.y + this.plane.relY,
        this.plane.bankRad,
        this.plane.squash,
        0,
        now,
      );
      ctx.restore();
    }

    let exprKey: 'idle' | 'blink' | 'shy' | 'happy' = 'idle';
    let customExpr:
      | 't2_fluster'
      | 't2_puff'
      | 't3_grit'
      | 't3_huff'
      | 't3_dizzy'
      | 'sleep'
      | 'lollipop_lick'
      | 'milk_suck'
      | 'milk_happy'
      | null = null;
    let composableFace: FeiFeiCustomFaceSpec | null = null;

    if (layout.privacyMode) {
      exprKey = 'blink';
    } else if (isHappy) {
      exprKey = 'happy';
    } else if (this.faceStudio.active) {
      exprKey = 'idle';
      composableFace = this.faceStudio.current;
    } else if (activeTypingExpr) {
      const recipe = BUILTIN_TYPING_FACE_RECIPES[activeTypingExpr];
      if (recipe) {
        exprKey = 'idle';
        composableFace = recipe;
      } else {
        exprKey = 'idle';
        customExpr = activeTypingExpr as 't2_fluster' | 't2_puff' | 't3_grit' | 't3_huff' | 't3_dizzy';
      }
    } else if (this.expressionOverride === 'auto' && this.moodTier > 0 && this.activeTierCustomFace) {
      exprKey = 'idle';
      composableFace = this.activeTierCustomFace.face;
    } else if (activeIdleAct === 'sleep' && this.idleActivityBlend > 0.25) {
      exprKey = 'idle';
      customExpr = 'sleep';
    } else if (activeIdleAct === 'draw' && this.idleActivityBlend > 0.35 && this.getDrawCycle(now).phase === 'reveal') {
      // Proud beaming smile when revealing the chaotic stick-figure portrait!
      exprKey = 'shy';
    } else if (activeIdleAct === 'lollipop' && this.idleActivityBlend > 0.35 && this.getLollipopCycle(now).licking) {
      exprKey = 'idle';
      customExpr = 'lollipop_lick';
    } else if (activeIdleAct === 'milk' && this.idleActivityBlend > 0.35) {
      const mc = this.getMilkCycle(now);
      if (mc.sucking) {
        exprKey = 'idle';
        customExpr = 'milk_suck';
      } else if (mc.savoring) {
        exprKey = 'idle';
        customExpr = 'milk_happy';
      }
    } else if (activeCustomFace) {
      exprKey = 'idle';
      composableFace = activeCustomFace;
    } else if (isBlinking) {
      exprKey = 'blink';
    }

    const sprites = this.ensureSprites();
    const useCustomWardrobe = Boolean(this.wardrobeCompositor && !isDefaultClassicWardrobe(this.wardrobe));
    const compositedWardrobe = useCustomWardrobe
      ? this.wardrobeCompositor!.getCompositedSet(this.wardrobe)
      : null;
    const baseDrawable: CanvasImageSource | null = compositedWardrobe
      ? compositedWardrobe[exprKey] || compositedWardrobe.idle
      : sprites[exprKey] || sprites.idle;
    const imgReady = compositedWardrobe
      ? true
      : Boolean(sprites.idle.complete && sprites.idle.naturalWidth > 0);
    if (baseDrawable && imgReady) {
      this.ensureOverlays(sprites.idle);
      ctx.save();
      if (peekP < 0.05) {
        ctx.beginPath();
        ctx.rect(0, 0, layout.logicalW, layout.kbCenterY - layout.kbHeight * 0.36);
        ctx.clip();
      }
      ctx.translate(g.charCenterX, g.pivotY);
      ctx.rotate(this.bodyTilt);
      ctx.scale(g.scaleX, g.scaleY);
      ctx.drawImage(baseDrawable, -g.drawW * 0.5, -g.drawH + g.pivotOff, g.drawW, g.drawH);

      if (composableFace) {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        this.renderComposableCustomFace(ctx, composableFace, now, sprites.idle);
        if (compositedWardrobe) {
          this.wardrobeCompositor!.drawFrontHairAndAccessories(ctx, this.wardrobe);
        }
        ctx.restore();
      } else if (customExpr) {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        this.renderCustomExpression(ctx, customExpr, now, sprites.idle);
        if (compositedWardrobe) {
          this.wardrobeCompositor!.drawFrontHairAndAccessories(ctx, this.wardrobe);
        }
        ctx.restore();
      } else if (exprKey === 'idle') {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        this.renderLiveEyes(ctx, this.eyeGazeX, this.eyeGazeY, sprites.idle);
        if (compositedWardrobe) {
          this.wardrobeCompositor!.drawFrontHairAndAccessories(ctx, this.wardrobe);
        }
        ctx.restore();
      }

      if (this.blushLevel > 0.08) {
        const cheeks = [
          { x: (0.375 - 0.5) * g.drawW, y: 0.408 * g.drawH - g.drawH + g.pivotOff },
          { x: (0.621 - 0.5) * g.drawW, y: 0.408 * g.drawH - g.drawH + g.pivotOff },
        ];
        for (const ch of cheeks) {
          const rX = 12.0 + this.blushLevel * 4.2;
          const rY = 6.5 + this.blushLevel * 2.0;
          const grad = ctx.createRadialGradient(ch.x, ch.y, 1, ch.x, ch.y, rX);
          grad.addColorStop(0, `rgba(244, 122, 118, ${(this.blushLevel * 0.42).toFixed(3)})`);
          grad.addColorStop(0.58, `rgba(248, 152, 148, ${(this.blushLevel * 0.20).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(248, 152, 148, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(ch.x, ch.y, rX, rY, 0, 0, Math.PI * 2);
          ctx.fill();

          if (this.blushLevel > 0.50) {
            const lineA = Math.min(1, (this.blushLevel - 0.50) / 0.42) * 0.34;
            ctx.strokeStyle = `rgba(222, 92, 90, ${lineA.toFixed(3)})`;
            ctx.lineWidth = 1.05;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (const ox of [-3.5, 0, 3.5]) {
              ctx.moveTo(ch.x + ox - 1.0, ch.y + 1.8);
              ctx.lineTo(ch.x + ox + 1.0, ch.y - 1.6);
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  /** Layer 2 (drawn AFTER keyboard & mouse): breeze rings, idle props (portrait board/lollipop), chibi arms & hands, aerobatic airplane, particles. */
  public renderForeground(
    ctx: CanvasRenderingContext2D,
    dt: number,
    now: number,
    layout: DaFeiYuLayout,
  ): void {
    const g = this.computeGeom(now, layout);
    const dxNorm = this.tuning.pivotXSpread / Math.max(1, g.drawW);
    const dyNorm = this.tuning.pivotYOffset / Math.max(1, g.drawH);
    const shInsetNorm = (this.outfit.shoulderInsetX ?? 0) / SPRITE_W;
    const shL = g.spritePointToWorld(0.350 - dxNorm + shInsetNorm, 0.549 + dyNorm);
    const shR = g.spritePointToWorld(0.650 + dxNorm - shInsetNorm, 0.549 + dyNorm);
    const anchor = g.spritePointToWorld(0.67, 0.42);
    const mouthW = g.spritePointToWorld(0.50, 0.436);

    const ov = !layout.privacyMode ? this.poseOverride : 'auto';
    const hasExprOverride = !layout.privacyMode && (this.expressionOverride !== 'auto' || this.faceStudio.active);
    const hasIdleOverride = !layout.privacyMode && this.idleActivityOverride !== 'auto';
    const isHappy =
      !layout.privacyMode &&
      !hasExprOverride &&
      !hasIdleOverride &&
      (ov === 'happy' || (ov === 'auto' && layout.petEnergy > 0.25));
    const isTyping =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'typing' ||
        (ov === 'auto' &&
          (now - this.lastKeyAt < 380 ||
            this.plane.heldVks.size > 0 ||
            this.leftHand.heldVks.size > 0 ||
            this.rightHand.heldVks.size > 0)));
    const mouseMode =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (ov === 'mouse' ||
        (ov === 'auto' &&
          !isHappy &&
          (layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 620)));

    const activeIdleAct = this.getEffectiveIdleActivity(layout, isHappy, isTyping, mouseMode);
    const activeTypingExpr = this.getActiveTypingExpr(layout, isHappy);
    const drawCycle = activeIdleAct === 'draw' || this.visualIdleActivity === 'draw' ? this.getDrawCycle(now) : null;
    const lollipopCycle =
      activeIdleAct === 'lollipop' || this.visualIdleActivity === 'lollipop' ? this.getLollipopCycle(now) : null;
    const milkCycle =
      activeIdleAct === 'milk' || this.visualIdleActivity === 'milk' ? this.getMilkCycle(now) : null;
    const milkPose = milkCycle
      ? this.computeMilkBottlePose(now, g, mouthW, milkCycle, this.idleActivityBlend)
      : null;

    // 1) Soft sky-blue & sakura-pink breeze rings on key boops
    for (const rg of this.rings) {
      ctx.save();
      ctx.globalAlpha = rg.life * 0.80;
      ctx.strokeStyle = rg.warm ? '#ff9ebb' : '#7ec4f8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2) Straight, compact DaFeiYu-style chibi sleeves & pure round hands
    const realLeftTyping =
      !layout.privacyMode &&
      !mouseMode &&
      !hasIdleOverride &&
      (now - this.leftHand.lastAt < 380 || this.leftHand.heldVks.size > 0);
    const realRightTyping =
      !layout.privacyMode &&
      !hasIdleOverride &&
      (now - this.rightHand.lastAt < 380 || this.rightHand.heldVks.size > 0);
    const leftTyping = ov === 'idle' || hasIdleOverride ? false : ov === 'typing' || realLeftTyping;
    const rightTyping = ov === 'idle' || hasIdleOverride ? false : ov === 'typing' || realRightTyping;

    const spread = this.tuning.idleArmSpread;
    const dirHyp = Math.max(1, Math.hypot(spread, 48.5));
    const idleDx = (spread / dirHyp) * this.tuning.idleArmLen;
    const idleDy = (48.5 / dirHyp) * this.tuning.idleArmLen;
    const reachExtraY = Math.max(-18, (this.tuning.typingMaxReach - 93) * 0.85);

    const boardCenter = g.spritePointToWorld(0.50, 0.670);
    const isDrawActive = Boolean(
      this.visualIdleActivity === 'draw' &&
        drawCycle &&
        this.idleActivityBlend > 0.02 &&
        !layout.privacyMode,
    );
    const isSketchingPhase = Boolean(
      isDrawActive && drawCycle && (drawCycle.phase === 'look' || drawCycle.phase === 'sketch'),
    );

    let lTargetX: number;
    let lTargetY: number;
    let rTargetX: number;
    let rTargetY: number;
    if (layout.privacyMode) {
      const eyeL = g.spritePointToWorld(0.398, 0.368);
      const eyeR = g.spritePointToWorld(0.598, 0.368);
      const shyBob = Math.sin(now * 0.008) * 1.4;
      lTargetX = eyeL.x;
      lTargetY = eyeL.y + shyBob;
      rTargetX = eyeR.x;
      rTargetY = eyeR.y - shyBob;
    } else if (isHappy) {
      const cheer = Math.sin(now * 0.016) * 6.5;
      const happyLen = this.tuning.happyArmLen;
      lTargetX = shL.x - happyLen * 0.917;
      lTargetY = shL.y - happyLen * 0.400 + cheer;
      rTargetX = shR.x + happyLen * 0.917;
      rTargetY = shR.y - happyLen * 0.400 - cheer;
    } else if (activeIdleAct === 'draw' && drawCycle) {
      const gentleBob = Math.sin(now * 0.0034) * 1.3;
      if (drawCycle.phase === 'look') {
        // Left hand grips outer-left rim of board; right hand holds crayon cleanly outside right side sizing you up!
        const measure = Math.sin(now * 0.007) * 2.5;
        lTargetX = boardCenter.x - 48.5;
        lTargetY = boardCenter.y + 4 + gentleBob;
        rTargetX = boardCenter.x + 66;
        rTargetY = boardCenter.y - 12 + measure;
      } else if (drawCycle.phase === 'sketch') {
        // Frantic scribbling behind the board: cuff & hand stay cleanly hidden behind wood while crayon darts above!
        const scribX = Math.sin(now * 0.036) * 9 + Math.cos(now * 0.021) * 4;
        const scribY = Math.cos(now * 0.044) * 3.5;
        lTargetX = boardCenter.x - 48.5;
        lTargetY = boardCenter.y + 4 + Math.sin(now * 0.025) * 1.2;
        rTargetX = boardCenter.x + 10 + scribX;
        rTargetY = boardCenter.y - 6 + scribY;
      } else if (drawCycle.phase === 'reveal') {
        // Proudly presenting the chaotic portrait in lockstep with board's gentle proudTilt!
        const proudTilt = Math.sin(now * 0.0055) * 0.045;
        const rimDy = 48.5 * Math.sin(proudTilt);
        lTargetX = boardCenter.x - 48.5;
        lTargetY = boardCenter.y - 2 - rimDy + gentleBob * 0.5;
        rTargetX = boardCenter.x + 48.5;
        rTargetY = boardCenter.y - 2 + rimDy + gentleBob * 0.5;
      } else {
        // Flipping the board around: hands follow the shrinking rim smoothly without clipping
        const flipEdge = 38 + 10.5 * drawCycle.flipScaleX;
        lTargetX = boardCenter.x - flipEdge;
        lTargetY = boardCenter.y + 1;
        rTargetX = boardCenter.x + flipEdge;
        rTargetY = boardCenter.y + 1;
      }
    } else if (activeIdleAct === 'lollipop') {
      const bs = g.drawW / SPRITE_W;
      const lick = lollipopCycle ? lollipopCycle.lickAmt : 0;
      const lickWiggle = lick > 0.5 ? Math.sin(now * 0.013) * 1.8 * bs : 0;
      const happySway = Math.sin(now * 0.0045) * 3.5 * bs;
      lTargetX = shL.x - idleDx + happySway * 0.4;
      lTargetY = shL.y + idleDy - Math.abs(happySway) * 0.5;
      // Admiring holds lollipop gently in front-right; licking lifts smoothly toward mouth
      // driven directly by live visual tuner parameters (`lollipopRestX/Y`, `lollipopLickX/Y`).
      const rxOff = this.tuning.lollipopRestX + (this.tuning.lollipopLickX - this.tuning.lollipopRestX) * lick;
      const ryOff = this.tuning.lollipopRestY + (this.tuning.lollipopLickY - this.tuning.lollipopRestY) * lick;
      rTargetX = mouthW.x + rxOff * bs + lickWiggle;
      rTargetY = mouthW.y + ryOff * bs + Math.abs(lickWiggle) * 0.4;
    } else if (activeIdleAct === 'milk' && milkPose) {
      // Both chubby chibi hands hug the left & right sides of the warm milk bottle!
      lTargetX = milkPose.gripLX;
      lTargetY = milkPose.gripLY;
      rTargetX = milkPose.gripRX;
      rTargetY = milkPose.gripRY;
    } else if (activeIdleAct === 'sleep') {
      const bs = g.drawW / SPRITE_W;
      const relax = Math.sin(now * 0.0019) * 1.8 * bs;
      lTargetX = shL.x + 13 * bs;
      lTargetY = shL.y + Math.min(45 * bs, this.tuning.idleArmLen * 0.84) + relax;
      rTargetX = shR.x - 13 * bs;
      rTargetY = shR.y + Math.min(45 * bs, this.tuning.idleArmLen * 0.84) + relax;
    } else {
      if (mouseMode) {
        const mx = layout.mouseX ?? layout.mouseBtnX;
        const my = layout.mouseY ?? layout.mouseBtnY;
        const isCatFacing = layout.isCatFacing !== false;
        const lPr = layout.mouseLeftPress ?? (layout.mouseLeft ? 1 : 0);
        const rPr = layout.mouseRightPress ?? (layout.mouseRight ? 1 : 0);
        const lrBias = lPr - rPr;
        const anyPress = Math.max(lPr, rPr);
        const gripY = this.tuning.mouseGripOffsetY;
        const gripX = this.tuning.mouseGripOffsetX;
        if (isCatFacing) {
          lTargetX = mx + 1.0 + lrBias * 5.6 + gripX;
          lTargetY = my - 12.5 - gripY + anyPress * 3.4;
        } else {
          lTargetX = mx + 0.5 - lrBias * 5.6 + gripX;
          lTargetY = my + 11.0 + gripY - anyPress * 3.2;
        }
      } else if (leftTyping) {
        if (realLeftTyping) {
          lTargetX = this.leftHand.tx;
          lTargetY = this.leftHand.ty;
        } else {
          lTargetX = g.charCenterX - 42;
          lTargetY = layout.kbCenterY + 22 + reachExtraY + Math.sin(now * 0.014) * 3.2;
        }
      } else {
        lTargetX = shL.x - idleDx;
        lTargetY = shL.y + idleDy;
      }
      if (rightTyping) {
        if (realRightTyping) {
          rTargetX = this.rightHand.tx;
          rTargetY = this.rightHand.ty;
        } else {
          rTargetX = g.charCenterX + 42;
          rTargetY = layout.kbCenterY + 22 + reachExtraY - Math.sin(now * 0.014) * 3.2;
        }
      } else {
        rTargetX = shR.x + idleDx;
        rTargetY = shR.y + idleDy;
      }
    }

    const hLerp = 1 - Math.exp(-(
      (activeIdleAct === 'draw' &&
        (drawCycle?.phase === 'sketch' ||
          drawCycle?.phase === 'flip_to_front' ||
          drawCycle?.phase === 'flip_to_back')) ||
      activeIdleAct === 'milk'
        ? 28
        : activeIdleAct !== 'none'
          ? 21
          : 28
    ) * dt);
    this.leftHand.x += (lTargetX - this.leftHand.x) * hLerp;
    this.leftHand.y += (lTargetY - this.leftHand.y) * hLerp;
    this.rightHand.x += (rTargetX - this.rightHand.x) * hLerp;
    this.rightHand.y += (rTargetY - this.rightHand.y) * hLerp;
    this.leftHand.squash *= Math.exp(-14 * dt);
    this.rightHand.squash *= Math.exp(-14 * dt);

    const maxMouseReach = this.tuning.mouseMaxReach + resolveFeiFeiLayoutMetrics(layout).maxMouseReachBonus;
    const maxReachL = layout.privacyMode
      ? 82
      : mouseMode
        ? maxMouseReach
        : isHappy
          ? Math.max(this.tuning.typingMaxReach, this.tuning.happyArmLen + 8)
          : activeIdleAct === 'milk'
            ? 80
            : leftTyping
              ? this.tuning.typingMaxReach
              : Math.max(this.tuning.typingMaxReach, this.tuning.idleArmLen + 4);
    const maxReachR = layout.privacyMode
      ? 82
      : isHappy
        ? Math.max(this.tuning.typingMaxReach, this.tuning.happyArmLen + 8)
        : activeIdleAct === 'lollipop' || activeIdleAct === 'draw' || activeIdleAct === 'milk'
          ? 80
          : rightTyping
            ? mouseMode
              ? Math.max(103, this.tuning.typingMaxReach)
              : this.tuning.typingMaxReach
            : Math.max(this.tuning.typingMaxReach, this.tuning.idleArmLen + 4);

    let drawnL: { cx: number; cy: number; px: number; py: number };
    let drawnR: { cx: number; cy: number; px: number; py: number };

    const bs = g.drawW / SPRITE_W;
    const spritesForOverlay = this.ensureSprites();
    const shoulderOverlayCfg = resolveShoulderOverlayConfig(this.outfit);
    const useCollarMask =
      shoulderOverlayCfg.enabled &&
      shoulderOverlayCfg.mode === 'collar-mask' &&
      Boolean(this.wardrobeCompositor);
    const shoulderOverlayDrawable: HTMLCanvasElement | null = !shoulderOverlayCfg.enabled
      ? null
      : useCollarMask && this.wardrobeCompositor
        ? this.wardrobeCompositor.getShoulderOverlay(this.wardrobe, shoulderOverlayCfg)
        : this.ensureOverlays(spritesForOverlay.idle)
          ? this.shoulderOverlayCanvas
          : null;
    const shoulderCapDrawable: HTMLCanvasElement | null = !shoulderOverlayCfg.enabled
      ? null
      : useCollarMask && this.wardrobeCompositor
        ? this.wardrobeCompositor.getShoulderOverlay(this.wardrobe, {
            ...shoulderOverlayCfg,
            yMax: Math.min(shoulderOverlayCfg.yMax ?? 188, (shoulderOverlayCfg.yMin ?? 152) + 18),
            featherPx: Math.min(shoulderOverlayCfg.featherPx ?? 10, 4),
          })
        : this.shoulderCapsCanvas;
    const drawOverlayHalf = (
      img: HTMLCanvasElement,
      side: 'left' | 'right',
      alpha: number,
    ) => {
      if (alpha <= 0.005 || img.width <= 0 || img.height <= 0) return;
      const halfSrcW = img.width * 0.5;
      const halfDstW = g.drawW * 0.5;
      const sx = side === 'left' ? 0 : halfSrcW;
      const dx = side === 'left' ? -halfDstW : 0;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.drawImage(
        img,
        sx,
        0,
        halfSrcW,
        img.height,
        dx,
        -g.drawH + g.pivotOff,
        halfDstW,
        g.drawH,
      );
      ctx.restore();
    };
    const drawFoldedRuffleHalf = (
      fullCanvas: HTMLCanvasElement,
      strapCap: HTMLCanvasElement | null,
      side: 'left' | 'right',
      fold: number,
    ) => {
      const halfW = SPRITE_W * 0.5;
      const srcX = side === 'left' ? 0 : halfW;
      if (fold <= 0.01) {
        ctx.drawImage(fullCanvas, srcX, 0, halfW, SPRITE_H, srcX, 0, halfW, SPRITE_H);
        return;
      }

      const outSign = side === 'left' ? -1 : 1;
      const yMin = shoulderOverlayCfg.yMin ?? 151;
      const yMax = shoulderOverlayCfg.yMax ?? 197;
      const yHinge = Math.min(yMax - 6, yMin + 11);
      const srcSpan = Math.max(4, yMax - yHinge);
      const foldCompression = Math.min(srcSpan * 0.60, 21.0) * fold;
      const dstSpan = Math.max(4, srcSpan - foldCompression);
      const hingeX = side === 'left' ? 90 : 150;
      const stripSrcX = side === 'left' ? 70 : 148;
      const stripSrcW = 22;
      const minScaleX = 0.48;
      const inwardShiftMax = 1.4;

      // 1) Soft watercolor under-fold cast shadow tucked right beneath the folded lace hem
      const shCx = (side === 'left' ? 83.0 : 157.0) - outSign * inwardShiftMax * fold;
      const shCy = yHinge + dstSpan + 0.6;
      ctx.save();
      ctx.translate(shCx, shCy);
      ctx.scale(7.2, 3.0);
      const shGrad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      shGrad.addColorStop(0, `rgba(109, 71, 61, ${(0.15 * fold).toFixed(3)})`);
      shGrad.addColorStop(0.65, `rgba(109, 71, 61, ${(0.06 * fold).toFixed(3)})`);
      shGrad.addColorStop(1, 'rgba(109, 71, 61, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2) Upper pinafore-strap cap protects strap seam when sleeve reaches steeply inward
      if (strapCap) {
        ctx.save();
        ctx.globalAlpha *= fold;
        ctx.drawImage(strapCap, srcX, 0, halfW, SPRITE_H, srcX, 0, halfW, SPRITE_H);
        ctx.restore();
      }

      // 3) Top un-folded shoulder anchor band (`yMin..yHinge`), locked 1:1 to base sprite outline
      const topH = Math.max(1, yHinge - yMin);
      ctx.drawImage(fullCanvas, srcX, yMin, halfW, topH + 0.5, srcX, yMin, halfW, topH + 0.5);

      // 4) Combined vertical + horizontal inward cloth-fold strips (`yHinge..yMax`), pinned at `hingeX`:
      //    compresses vertically so the lace hem clears the sleeve AND folds horizontally inward toward
      //    the strap seam — direct dest-rect `drawImage` with zero per-strip save/restore overhead!
      const STRIPS = 12;
      for (let i = 0; i < STRIPS; i++) {
        const t0 = i / STRIPS;
        const t1 = (i + 1) / STRIPS;
        const tMid = (t0 + t1) * 0.5;
        const w = tMid * tMid * (3 - 2 * tMid);
        const sy0 = yHinge + t0 * srcSpan;
        const sh = (t1 - t0) * srcSpan;
        const dy0 = yHinge + t0 * dstSpan;
        const dh = (t1 - t0) * dstSpan + (i < STRIPS - 1 ? 0.45 : 0);
        const stripScaleX = 1 - (1 - minScaleX) * fold * w;
        const hShift = -outSign * inwardShiftMax * fold * w;
        const dstX = hingeX + hShift + (stripSrcX - hingeX) * stripScaleX;
        const dstW = stripSrcW * stripScaleX;
        ctx.drawImage(fullCanvas, stripSrcX, sy0, stripSrcW, sh, dstX, dy0, dstW, dh);
      }
    };
    const drawShoulderOverlay = (targetCrossL = 0, targetCrossR = 0) => {
      const foldLerp = 1 - Math.exp(-22 * dt);
      const goalL = Math.max(0, Math.min(1, targetCrossL));
      const goalR = Math.max(0, Math.min(1, targetCrossR));
      this.leftRuffleFold += (goalL - this.leftRuffleFold) * foldLerp;
      this.rightRuffleFold += (goalR - this.rightRuffleFold) * foldLerp;
      if (Math.abs(this.leftRuffleFold - goalL) < 0.004) this.leftRuffleFold = goalL;
      if (Math.abs(this.rightRuffleFold - goalR) < 0.004) this.rightRuffleFold = goalR;

      if (!shoulderOverlayDrawable) return;
      ctx.save();
      ctx.translate(g.charCenterX, g.pivotY);
      ctx.rotate(this.bodyTilt);
      ctx.scale(g.scaleX, g.scaleY);

      if (!useCollarMask) {
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        drawFoldedRuffleHalf(shoulderOverlayDrawable, shoulderCapDrawable, 'left', this.leftRuffleFold);
        drawFoldedRuffleHalf(shoulderOverlayDrawable, shoulderCapDrawable, 'right', this.rightRuffleFold);
      } else {
        const cap = shoulderCapDrawable ?? shoulderOverlayDrawable;
        const sides: ReadonlyArray<readonly ['left' | 'right', number]> = [
          ['left', this.leftRuffleFold],
          ['right', this.rightRuffleFold],
        ];
        for (const [side, cross] of sides) {
          if (cross <= 0.01) {
            drawOverlayHalf(shoulderOverlayDrawable, side, 1);
          } else if (cross >= 0.99) {
            drawOverlayHalf(cap, side, 1);
          } else {
            drawOverlayHalf(shoulderOverlayDrawable, side, 1 - cross);
            drawOverlayHalf(cap, side, 1);
          }
        }
      }
      ctx.restore();
    };
    const drawBentArmPart = (
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      hx: number,
      hy: number,
      side: 'left' | 'right',
      squash: number,
      maxLen: number,
      part: BentArmDrawPart,
    ) =>
      drawBentStyledArm(
        ctx,
        { sx, sy, ex, ey, targetX: hx, targetY: hy, side, squash, maxLen, part },
        this.outfit,
        this.tuning,
      );

    const isMilkActive = Boolean(
      this.visualIdleActivity === 'milk' &&
        milkCycle &&
        milkPose &&
        this.idleActivityBlend > 0.02 &&
        !layout.privacyMode,
    );
    const isLollipopActive = Boolean(
      this.visualIdleActivity === 'lollipop' &&
        this.idleActivityBlend > 0.02 &&
        !layout.privacyMode,
    );

    if (isDrawActive && drawCycle) {
      // True 3D painter's order for portrait drawing:
      // 1) Curved sleeves emerge from behind the board;
      // 2) Full hand-drawn shoulder lace ruffles drape cleanly over both sleeve roots BEFORE the board;
      // 3) Wooden portrait board sits in front of the dress, ruffles, upper sleeves & sketching hand;
      // 4) Gripping lace cuffs & chibi hands wrap cleanly over the outer wooden edges!
      const drawHoldBendL = this.tuning.armBend + (isSketchingPhase ? 10.5 : 11.2) * this.idleActivityBlend;
      const drawHoldBendR = this.tuning.armBend + 11.2 * this.idleActivityBlend;

      if (isSketchingPhase) {
        const behindBoardT = Math.max(0, Math.min(1, (boardCenter.x + 56 - this.rightHand.x) / 26));
        const drawSketchBendR = this.tuning.armBend + (6.5 + 2.5 * behindBoardT) * this.idleActivityBlend;
        const crayonAng =
          drawCycle.phase === 'look'
            ? -0.34
            : -0.30 + Math.sin(now * 0.038) * 0.24;

        this.drawChubbyPinkArm(
          ctx,
          shR.x,
          shR.y,
          this.rightHand.x,
          this.rightHand.y,
          'right',
          this.rightHand.squash,
          maxReachR,
          drawSketchBendR,
          'sleeve_and_cuff',
        );
        this.drawCrayon(
          ctx,
          this.rightHand.x,
          this.rightHand.y,
          crayonAng,
          this.idleActivityBlend,
          behindBoardT * 13,
        );
        drawnR = this.drawChubbyPinkArm(
          ctx,
          shR.x,
          shR.y,
          this.rightHand.x,
          this.rightHand.y,
          'right',
          this.rightHand.squash,
          maxReachR,
          drawSketchBendR,
          'hand',
        );
        this.drawChubbyPinkArm(
          ctx,
          shL.x,
          shL.y,
          this.leftHand.x,
          this.leftHand.y,
          'left',
          this.leftHand.squash,
          maxReachL,
          drawHoldBendL,
          'sleeve',
        );

        drawShoulderOverlay();

        this.drawPortraitBoard(
          ctx,
          boardCenter.x,
          boardCenter.y,
          now,
          drawCycle,
          this.idleActivityBlend,
        );

        drawnL = this.drawChubbyPinkArm(
          ctx,
          shL.x,
          shL.y,
          this.leftHand.x,
          this.leftHand.y,
          'left',
          this.leftHand.squash,
          maxReachL,
          drawHoldBendL,
          'cuff_and_hand',
        );
      } else {
        this.drawChubbyPinkArm(
          ctx,
          shL.x,
          shL.y,
          this.leftHand.x,
          this.leftHand.y,
          'left',
          this.leftHand.squash,
          maxReachL,
          drawHoldBendL,
          'sleeve',
        );
        this.drawChubbyPinkArm(
          ctx,
          shR.x,
          shR.y,
          this.rightHand.x,
          this.rightHand.y,
          'right',
          this.rightHand.squash,
          maxReachR,
          drawHoldBendR,
          'sleeve',
        );

        drawShoulderOverlay();

        this.drawPortraitBoard(
          ctx,
          boardCenter.x,
          boardCenter.y,
          now,
          drawCycle,
          this.idleActivityBlend,
        );

        drawnL = this.drawChubbyPinkArm(
          ctx,
          shL.x,
          shL.y,
          this.leftHand.x,
          this.leftHand.y,
          'left',
          this.leftHand.squash,
          maxReachL,
          drawHoldBendL,
          'cuff_and_hand',
        );
        drawnR = this.drawChubbyPinkArm(
          ctx,
          shR.x,
          shR.y,
          this.rightHand.x,
          this.rightHand.y,
          'right',
          this.rightHand.squash,
          maxReachR,
          drawHoldBendR,
          'cuff_and_hand',
        );
      }
    } else if (layout.privacyMode) {
      // Two-layer depth interleaving for eye-covering privacy pose:
      // 1) Upper arms emerge outward from under the shoulder ruffles;
      // 2) Full 100%-opaque shoulder lace ruffles drape cleanly over both roots;
      // 3) Forearms, lace cuffs & hands sweep smoothly upward in front of ruffles & cheeks!
      const elL = computeTwoBoneElbow(shL.x, shL.y, this.leftHand.x, this.leftHand.y, 'left', 29 * bs, 34 * bs, 0.35);
      const elR = computeTwoBoneElbow(shR.x, shR.y, this.rightHand.x, this.rightHand.y, 'right', 29 * bs, 34 * bs, 0.35);
      drawBentArmPart(shL.x, shL.y, elL.x, elL.y, this.leftHand.x, this.leftHand.y, 'left', this.leftHand.squash, maxReachL, 'upper');
      drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'upper');
      drawShoulderOverlay();
      drawnL = drawBentArmPart(shL.x, shL.y, elL.x, elL.y, this.leftHand.x, this.leftHand.y, 'left', this.leftHand.squash, maxReachL, 'forearm_cuff_hand');
      drawnR = drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'forearm_cuff_hand');
    } else if (isMilkActive && milkCycle && milkPose) {
      // Smooth, branch-free low hanging elbows tucked cleanly below both shoulder lace ruffles:
      // blends continuously from straight-arm midpoint so entering/exiting never flashes!
      const elL = computeNaturalHangingElbow(
        shL.x,
        shL.y,
        this.leftHand.x,
        this.leftHand.y,
        'left',
        bs,
        this.idleActivityBlend,
        this.tuning.milkElbowDropY,
        this.tuning.milkElbowFlareX,
      );
      const elR = computeNaturalHangingElbow(
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        bs,
        this.idleActivityBlend,
        this.tuning.milkElbowDropY,
        this.tuning.milkElbowFlareX,
      );
      drawBentArmPart(shL.x, shL.y, elL.x, elL.y, this.leftHand.x, this.leftHand.y, 'left', this.leftHand.squash, maxReachL, 'upper');
      drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'upper');
      drawShoulderOverlay();
      this.drawMilkBottle(ctx, milkPose, milkCycle, now, this.idleActivityBlend);
      drawnL = drawBentArmPart(shL.x, shL.y, elL.x, elL.y, this.leftHand.x, this.leftHand.y, 'left', this.leftHand.squash, maxReachL, 'forearm_cuff_hand');
      drawnR = drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'forearm_cuff_hand');
    } else if (isLollipopActive) {
      // Natural lower hanging elbow tucked right beside her waist (minimal outward flare, ZERO sign-flip flicker!):
      // upper arm hangs cleanly behind the 100%-opaque shoulder lace ruffle, forearm & hand sweep cleanly in front!
      const elR = computeNaturalHangingElbow(
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        bs,
        this.idleActivityBlend,
        this.tuning.lollipopElbowDropY,
        this.tuning.lollipopElbowFlareX,
      );
      drawnL = this.drawChubbyPinkArm(
        ctx,
        shL.x,
        shL.y,
        this.leftHand.x,
        this.leftHand.y,
        'left',
        this.leftHand.squash,
        maxReachL,
      );
      drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'upper');
      drawShoulderOverlay();
      drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'forearm_and_cuff');
      this.drawLollipop(
        ctx,
        this.rightHand.x,
        this.rightHand.y,
        mouthW.x + 2 * bs,
        mouthW.y + 1 * bs,
        lollipopCycle?.lickAmt ?? 0,
        this.idleActivityBlend,
        bs,
      );
      drawnR = drawBentArmPart(shR.x, shR.y, elR.x, elR.y, this.rightHand.x, this.rightHand.y, 'right', this.rightHand.squash, maxReachR, 'hand');
    } else {
      // Standard outward/downward poses (typing, mouse, idle, happy, sleep):
      // In sleep mode, bow both sleeves gently outward first and then back inward for a cozy rounded "()" silhouette.
      const sleepBendOverride =
        this.visualIdleActivity === 'sleep' && this.idleActivityBlend > 0.02
          ? this.tuning.armBend + (this.tuning.sleepArmBend - this.tuning.armBend) * this.idleActivityBlend
          : undefined;
      drawnL = this.drawChubbyPinkArm(
        ctx,
        shL.x,
        shL.y,
        this.leftHand.x,
        this.leftHand.y,
        'left',
        this.leftHand.squash,
        maxReachL,
        sleepBendOverride,
      );
      drawnR = this.drawChubbyPinkArm(
        ctx,
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        this.rightHand.squash,
        maxReachR,
        sleepBendOverride,
      );
      const crossL = this.computeArmShoulderCrossFactor(
        g,
        shL.x,
        shL.y,
        drawnL.cx,
        drawnL.cy,
        drawnL.px,
        drawnL.py,
        'left',
      );
      drawShoulderOverlay(crossL, 0);
    }

    if (this.tuning.showPivotGizmo) {
      this.drawPivotGizmo(ctx, shL.x, shL.y, drawnL.cx, drawnL.cy, drawnL.px, drawnL.py);
      this.drawPivotGizmo(ctx, shR.x, shR.y, drawnR.cx, drawnR.cy, drawnR.px, drawnR.py);
    }

    // 3) Foreground swooping / fly-by / 360° loop / dizzy-circling toy airplane + contrail
    const planeInFront =
      this.plane.phase > 0.12 ||
      this.plane.trickKind !== 'none' ||
      activeTypingExpr === 't3_dizzy';
    if (planeInFront && !layout.privacyMode) {
      this.drawPlaneTrail(ctx);
      this.drawToyAirplane(
        ctx,
        anchor.x + this.plane.relX,
        anchor.y + this.plane.relY,
        this.plane.bankRad,
        this.plane.squash,
        this.plane.phase,
        now,
      );
    }

    // 4) Floating particles (hearts, sparkles, planes, musical notes, anger marks, dizzy stars & cozy sleep Zzz)
    for (const p of this.particles) {
      ctx.save();
      const alpha = Math.max(0, Math.min(1, p.life));
      if (p.kind === 'z') {
        const progress = 1 - alpha;
        const sc = 0.68 + progress * 0.58;
        ctx.globalAlpha = Math.min(1, progress / 0.16) * Math.min(1, alpha / 0.28);
        ctx.translate(p.x, p.y);
        ctx.scale(sc, sc);
        ctx.font = '800 17px "Comic Sans MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4.0;
        ctx.strokeStyle = '#6d473d';
        ctx.strokeText('Z', 0, 0);
        ctx.fillStyle = '#fff9f3';
        ctx.fillText('Z', 0, 0);
      } else if (p.kind === 'note') {
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(now * 0.006 + (p.seed ?? 0)) * 0.18);
        ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.0;
        ctx.strokeStyle = '#fff9f5';
        ctx.strokeText('♪', 0, 0);
        ctx.fillStyle = '#f26d95';
        ctx.fillText('♪', 0, 0);
      } else {
        ctx.globalAlpha = alpha;
        ctx.font = '13.5px sans-serif';
        const icon =
          p.kind === 'heart'
            ? '🩷'
            : p.kind === 'plane'
              ? '✈️'
              : p.kind === 'anger'
                ? '💢'
                : p.kind === 'dizzy'
                  ? '💫'
                  : '✨';
        ctx.fillText(icon, p.x, p.y);
      }
      ctx.restore();
    }
  }

  /** Cute pastel-red wooden crayon held while earnestly sketching a "portrait" of the viewer. */
  private drawCrayon(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    angle: number,
    blend: number,
    reachBoost = 0,
  ): void {
    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(hx, hy);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const topY = -24 - reachBoost;
    // Crayon body (extends smoothly down into the hand even when raised behind the drawing board)
    ctx.fillStyle = '#ff7b9c';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-3.6, topY, 7.2, 26 + reachBoost, 2.2);
    ctx.fill();
    ctx.stroke();

    // Cream paper wrapper band
    ctx.fillStyle = '#fff7ef';
    ctx.fillRect(-2.7, topY + 10, 5.4, 9);
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3.4, topY + 10);
    ctx.lineTo(3.4, topY + 10);
    ctx.moveTo(-3.4, topY + 19);
    ctx.lineTo(3.4, topY + 19);
    ctx.stroke();

    // Pointed wax crayon tip
    ctx.fillStyle = '#e54d75';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-3.4, topY);
    ctx.lineTo(0, topY - 7.5);
    ctx.lineTo(3.4, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Wooden portrait clipboard:
   *  - Back side faces viewer during serious "look at you -> frantic scribble" sketching;
   *  - Flips around in 3D to proudly reveal one of 3 hilarious chaotic stick-figure / scribble portraits!
   */
  private drawPortraitBoard(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    now: number,
    cycle: ReturnType<FeiFeiRenderer['getDrawCycle']>,
    blend: number,
  ): void {
    const scale = 0.72 + 0.28 * blend;
    const dropY = (1 - blend) * 20;
    const revealLift = cycle.phase === 'reveal' ? -5.5 : 0;
    const scribbleShakeX = cycle.phase === 'sketch' ? Math.sin(now * 0.045) * 1.4 : 0;
    const scribbleShakeY = cycle.phase === 'sketch' ? Math.cos(now * 0.052) * 1.0 : 0;
    const proudTilt = cycle.phase === 'reveal' ? Math.sin(now * 0.0055) * 0.045 : 0;
    const halfW = 45;
    const halfH = 31;

    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(cx + scribbleShakeX, cy + dropY + revealLift + scribbleShakeY);
    ctx.rotate(proudTilt);
    ctx.scale(scale * cycle.flipScaleX, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft cast shadow onto keyboard deck
    ctx.fillStyle = 'rgba(72, 46, 48, 0.20)';
    ctx.beginPath();
    ctx.ellipse(0, halfH + 4, halfW + 2, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm hand-drawn wooden clipboard backing
    const woodGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
    woodGrad.addColorStop(0, '#e3b68a');
    woodGrad.addColorStop(0.5, '#d59e6f');
    woodGrad.addColorStop(1, '#c4885a');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, halfW * 2, halfH * 2, 7);
    ctx.fill();
    ctx.stroke();

    if (!cycle.showFront) {
      // --- BACK OF BOARD (facing viewer during earnest sketching) ---
      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(128, 78, 46, 0.24)';
      ctx.lineWidth = 1.25;
      for (const gy of [-16, -4, 9, 21]) {
        ctx.beginPath();
        ctx.moveTo(-halfW + 6, gy);
        ctx.quadraticCurveTo(0, gy + (gy % 2 === 0 ? 2.5 : -2.5), halfW - 6, gy);
        ctx.stroke();
      }

      // Cute top paper edge peeking out & pastel tape + mystery sticker
      ctx.fillStyle = '#fff9f0';
      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-halfW + 7, -halfH - 2, halfW * 2 - 14, 4);
      ctx.strokeRect(-halfW + 7, -halfH - 2, halfW * 2 - 14, 4);

      // Pastel sky-blue washi tape strip
      ctx.save();
      ctx.translate(-22, -16);
      ctx.rotate(-0.28);
      ctx.fillStyle = 'rgba(158, 214, 255, 0.86)';
      ctx.strokeStyle = 'rgba(109, 71, 61, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.fillRect(-12, -4, 24, 8);
      ctx.strokeRect(-12, -4, 24, 8);
      ctx.restore();

      // Cute cream mystery label sticker with pink "?"
      ctx.save();
      ctx.translate(4, 2);
      ctx.rotate(0.05);
      ctx.fillStyle = '#fff9f3';
      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-21, -13, 42, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff86aa';
      ctx.font = '800 16px "Comic Sans MS", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('? ✎', 0, 1);
      ctx.restore();

      // Comic fast-sketch motion flicks popping around top corners while scribbling!
      if (cycle.phase === 'sketch') {
        const pulse = Math.sin(now * 0.04) * 2;
        ctx.strokeStyle = '#fff4ea';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-halfW - 4, -halfH - 2);
        ctx.lineTo(-halfW - 10 - pulse, -halfH - 7);
        ctx.moveTo(-halfW - 6, -halfH + 6);
        ctx.lineTo(-halfW - 12 - pulse, -halfH + 4);
        ctx.stroke();
      }
    } else {
      // --- FRONT OF BOARD (proud reveal of hilarious chaotic doodle portrait!) ---
      // Cream sketchbook sheet clipped onto board
      const pw = halfW - 5;
      const ph = halfH - 5;
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#8b6557';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-pw, -ph, pw * 2, ph * 2, 3.5);
      ctx.fill();
      ctx.stroke();

      // Top sakura metal clipboard clip
      ctx.fillStyle = '#ff9ebb';
      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(-14, -halfH - 4, 28, 10, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8f4';
      ctx.beginPath();
      ctx.arc(0, -halfH + 1, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Draw one of 3 hilarious chaotic "portrait of you" doodles!
      if (cycle.variant === 0) {
        // 0) Lopsided potato-head stick figure + 3 wild ahoge hairs + red heart + arrow!
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 2.1;
        // Lopsided open-gap potato head
        ctx.beginPath();
        ctx.moveTo(-10, -17);
        ctx.bezierCurveTo(-24, -18, -26, 2, -11, 3);
        ctx.bezierCurveTo(3, 4, 6, -15, -7, -18);
        ctx.stroke();
        // 3 chaotic sticking-up hair strands
        ctx.beginPath();
        ctx.moveTo(-13, -18);
        ctx.lineTo(-17, -23);
        ctx.moveTo(-10, -18);
        ctx.lineTo(-9, -24);
        ctx.moveTo(-6, -17);
        ctx.lineTo(-1, -22);
        ctx.stroke();
        // Mismatched giant & tiny googly eyes
        ctx.fillStyle = '#3d2a24';
        ctx.beginPath();
        ctx.arc(-16, -9, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-6, -7, 1.35, 0, Math.PI * 2);
        ctx.fill();
        // Crooked huge goofy grin
        ctx.strokeStyle = '#e05768';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-17, -3);
        ctx.quadraticCurveTo(-10, 3, -3, -4);
        ctx.stroke();
        // Wobbly stick body, waving asymmetrical arms & legs
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-11, 3);
        ctx.quadraticCurveTo(-13, 12, -9, 18);
        // Arms (one way up, one limp down)
        ctx.moveTo(-11, 8);
        ctx.lineTo(-24, 1);
        ctx.moveTo(-11, 9);
        ctx.lineTo(3, 14);
        // Legs
        ctx.moveTo(-9, 18);
        ctx.lineTo(-17, 25);
        ctx.moveTo(-9, 18);
        ctx.lineTo(-1, 24);
        ctx.stroke();
        // Messy red crayon heart + crooked pointing arrow on right
        ctx.strokeStyle = '#ff5a7e';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(21, -4);
        ctx.bezierCurveTo(16, -12, 9, -6, 20, 4);
        ctx.bezierCurveTo(30, -5, 25, -13, 21, -4);
        ctx.stroke();
        // Wobbly arrow pointing at stick figure
        ctx.strokeStyle = '#4a8fe7';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(28, 15);
        ctx.quadraticCurveTo(17, 14, 8, 9);
        ctx.lineTo(13, 6);
        ctx.moveTo(8, 9);
        ctx.lineTo(12, 13);
        ctx.stroke();
      } else if (cycle.variant === 1) {
        // 1) Chaotic yarn-scribble hair portrait + giant mismatched eyes + rainbow crayon zigzags!
        // Wild brown scribble hairball on top
        ctx.strokeStyle = '#6b4228';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-22, -11);
        ctx.bezierCurveTo(-26, -24, -10, -24, -12, -14);
        ctx.bezierCurveTo(-14, -25, 2, -25, 0, -14);
        ctx.bezierCurveTo(4, -24, 16, -22, 11, -10);
        ctx.bezierCurveTo(19, -15, 19, -4, 10, -6);
        ctx.stroke();
        // Wobbly round face
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(-5, 3, 16, 13, 0.14, 0, Math.PI * 2);
        ctx.stroke();
        // Huge spiral/circle left eye & tiny dot right eye
        ctx.beginPath();
        ctx.arc(-11, 0, 4.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#3d2a24';
        ctx.beginPath();
        ctx.arc(-10.5, 0.5, 1.5, 0, Math.PI * 2);
        ctx.arc(2, 2.5, 1.7, 0, Math.PI * 2);
        ctx.fill();
        // Overly huge messy pink crayon blush circles
        ctx.fillStyle = 'rgba(255, 122, 156, 0.55)';
        ctx.beginPath();
        ctx.arc(-16, 7, 4.2, 0, Math.PI * 2);
        ctx.arc(6, 8, 3.6, 0, Math.PI * 2);
        ctx.fill();
        // Giant wobbly smile
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-13, 9);
        ctx.quadraticCurveTo(-8, 14, -4, 10);
        ctx.quadraticCurveTo(0, 15, 5, 9);
        ctx.stroke();
        // Random chaotic rainbow crayon zigzags on right side
        ctx.strokeStyle = '#5ab4ff';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(16, -14);
        ctx.lineTo(29, -10);
        ctx.lineTo(18, -3);
        ctx.lineTo(31, 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffb703';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(23, 9);
        ctx.lineTo(25, 19);
        ctx.moveTo(18, 14);
        ctx.lineTo(30, 14);
        ctx.stroke();
      } else {
        // 2) Picasso crooked-face stick figure flashing peace sign + lopsided orange sun!
        // Messy orange sun in upper-left corner
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#f48c06';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-28, -15, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05;
          ctx.beginPath();
          ctx.moveTo(-28 + Math.cos(a) * 7.5, -15 + Math.sin(a) * 7.5);
          ctx.lineTo(-28 + Math.cos(a) * 10.5, -15 + Math.sin(a) * 10.5);
          ctx.stroke();
        }
        // Crooked trapezoidal Picasso head
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-6, -18);
        ctx.lineTo(12, -14);
        ctx.lineTo(15, 2);
        ctx.lineTo(-10, 4);
        ctx.closePath();
        ctx.stroke();
        // Wildly misaligned eyes (left high, right low!)
        ctx.fillStyle = '#3d2a24';
        ctx.beginPath();
        ctx.arc(-2, -11, 2.2, 0, Math.PI * 2);
        ctx.arc(8, -5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Goofy tongue-out mouth
        ctx.beginPath();
        ctx.moveTo(-5, -1);
        ctx.lineTo(6, 0);
        ctx.stroke();
        ctx.fillStyle = '#ff82a9';
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(2, 2.2, 3.0, 2.6, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny stick body throwing a giant peace sign "V"
        ctx.strokeStyle = '#3d2a24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(2, 4);
        ctx.lineTo(1, 18);
        ctx.moveTo(1, 18);
        ctx.lineTo(-7, 25);
        ctx.moveTo(1, 18);
        ctx.lineTo(9, 25);
        // Left arm on hip, right arm raised high doing peace V!
        ctx.moveTo(2, 10);
        ctx.lineTo(-9, 14);
        ctx.moveTo(2, 9);
        ctx.lineTo(22, 1);
        ctx.lineTo(20, -8);
        ctx.moveTo(22, 1);
        ctx.lineTo(28, -6);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /** Renders soft world-space contrail puffs left behind during typing boosts, fly-bys, 360° loops & swoops. */
  private drawPlaneTrail(ctx: CanvasRenderingContext2D): void {
    if (this.plane.trail.length === 0) return;
    ctx.save();
    for (const tp of this.plane.trail) {
      const a = Math.max(0, Math.min(1, tp.life));
      ctx.fillStyle =
        tp.tint === 'pink'
          ? `rgba(255, 188, 210, ${(a * 0.62).toFixed(3)})`
          : tp.tint === 'sky'
            ? `rgba(176, 224, 255, ${(a * 0.62).toFixed(3)})`
            : `rgba(255, 250, 246, ${(a * 0.66).toFixed(3)})`;
      ctx.strokeStyle = `rgba(109, 71, 61, ${(a * 0.24).toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, tp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Hand-drawn strawberry-cream swirl lollipop with pastel bow held in right hand toward mouth. */
  private drawLollipop(
    ctx: CanvasRenderingContext2D,
    handX: number,
    handY: number,
    mouthX: number,
    mouthY: number,
    lickAmt: number,
    blend: number,
    bs = 1,
  ): void {
    const dx = mouthX - handX;
    const dy = mouthY - handY;
    const angToMouth = Math.atan2(dy, dx);
    const stickAngle = angToMouth + (1 - lickAmt) * 0.32;
    const stickLen = 33;
    const candyR = 13.5;

    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(handX, handY);
    ctx.rotate(stickAngle + Math.PI / 2);
    const sc = bs * (0.72 + 0.28 * blend);
    ctx.scale(sc, sc);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // White paper lollipop stick
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -stickLen);
    ctx.stroke();
    ctx.strokeStyle = '#fffbf6';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 5.5);
    ctx.lineTo(0, -stickLen);
    ctx.stroke();

    // Cute tiny sky-blue ribbon bow just under the candy
    const bowY = -stickLen + candyR + 2.5;
    ctx.fillStyle = '#9fd7ff';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-4.6, bowY, 4.4, 2.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4.6, bowY, 4.4, 2.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, bowY, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Strawberry-cream swirl candy sphere
    const cy = -stickLen;
    const candyGrad = ctx.createRadialGradient(-4, cy - 4, 1.5, 0, cy, candyR);
    candyGrad.addColorStop(0, '#ffd4e2');
    candyGrad.addColorStop(0.55, '#ff98b9');
    candyGrad.addColorStop(1, '#f0719b');
    ctx.fillStyle = candyGrad;
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, cy, candyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream-white spiral swirl clipped inside candy
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, cy, candyR - 1.1, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 250, 248, 0.92)';
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    const turns = 2.3;
    const steps = 38;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const theta = t * turns * Math.PI * 2 - 0.6;
      const r = t * (candyR + 0.5);
      const px = Math.cos(theta) * r;
      const py = cy + Math.sin(theta) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Glossy candy highlight arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, cy, candyR * 0.66, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Computes world-space milk bottle anchor, tilt angle, and left/right barrel grip coordinates
   * so nipple stays nestled snugly at FeiFei's mouth while both chubby hands hug the bottle walls.
   */
  private computeMilkBottlePose(
    now: number,
    g: { drawW: number },
    mouthW: { x: number; y: number },
    cycle: ReturnType<FeiFeiRenderer['getMilkCycle']>,
    blend: number,
  ): {
    tipX: number;
    tipY: number;
    angle: number;
    scale: number;
    gripLX: number;
    gripLY: number;
    gripRX: number;
    gripRY: number;
  } {
    const bs = g.drawW / SPRITE_W;
    const lift = cycle.liftAmt;
    const dropY = (1 - blend) * 18 * bs;
    const lowerY = (1 - lift) * 17 * bs;
    const suckLift = -cycle.suckPulse * 1.5 * bs;
    const beatDir = cycle.suckBeatIdx >= 0 ? (cycle.suckBeatIdx % 2 === 0 ? 1 : -1) : 0;
    const sway = Math.sin(now * 0.0044);

    // Keep nipple tip nestled snugly inside FeiFei's pursed lips during active sucking; lower smoothly to savor
    const tipX = mouthW.x + sway * 1.6 * bs * (1 - lift * 0.85);
    const tipY = mouthW.y - 2.4 * bs + lowerY + suckLift + dropY;
    const happyRock = sway * 0.085 + beatDir * cycle.suckPulse * 0.06;
    const angle = this.bodyTilt * 0.95 + happyRock * (0.60 + 0.40 * lift) + (1 - lift) * -0.14;

    const sc = bs * (0.74 + 0.26 * blend);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const gripOffX = (15.5 + (this.tuning.handScale - 1) * 2.8) * sc;
    const gripOffY = 42.5 * sc;

    return {
      tipX,
      tipY,
      angle,
      scale: sc,
      gripLX: tipX + -gripOffX * c - gripOffY * s,
      gripLY: tipY + -gripOffX * s + gripOffY * c,
      gripRX: tipX + gripOffX * c - gripOffY * s,
      gripRY: tipY + gripOffX * s + gripOffY * c,
    };
  }

  /**
   * Hand-drawn storybook baby milk bottle:
   * warm honey-cream silicone nipple, pastel sky-blue twist collar, translucent glass barrel
   * with ml measurement ticks, cute sakura heart print, sloshing creamy milk & rising suction bubbles!
   */
  private drawMilkBottle(
    ctx: CanvasRenderingContext2D,
    pose: ReturnType<FeiFeiRenderer['computeMilkBottlePose']>,
    cycle: ReturnType<FeiFeiRenderer['getMilkCycle']>,
    now: number,
    blend: number,
  ): void {
    const sp = cycle.suckPulse;
    const sqX = 1 - sp * 0.032;
    const sqY = 1 + sp * 0.022;

    const traceBottleBody = () => {
      // Plump, rounded kawaii storybook baby-bottle silhouette (chubbier & softer than a tall cylinder)
      ctx.beginPath();
      ctx.moveTo(-10.8, 19.6);
      ctx.bezierCurveTo(-15.5, 22.0, -17.6, 27.5, -17.4, 35.5);
      ctx.bezierCurveTo(-17.2, 47.0, -15.4, 57.5, -6.2, 57.8);
      ctx.lineTo(6.2, 57.8);
      ctx.bezierCurveTo(15.4, 57.5, 17.2, 47.0, 17.4, 35.5);
      ctx.bezierCurveTo(17.6, 27.5, 15.5, 22.0, 10.8, 19.6);
      ctx.closePath();
    };

    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(pose.tipX, pose.tipY);
    ctx.rotate(pose.angle);
    ctx.scale(pose.scale * sqX, pose.scale * sqY);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1) Soft cast shadow onto FeiFei's pink pinafore dress
    ctx.fillStyle = 'rgba(109, 71, 61, 0.13)';
    ctx.beginPath();
    ctx.ellipse(1.2, 41.5, 17.6, 18.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) Warm translucent honey-cream silicone nipple (nestled into lips when sucking!)
    const teatGrad = ctx.createLinearGradient(-7, 0, 7, 13);
    teatGrad.addColorStop(0, '#fff7e6');
    teatGrad.addColorStop(0.55, '#f8d6a0');
    teatGrad.addColorStop(1, '#e8b36d');
    ctx.fillStyle = teatGrad;
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-8.4, 13.8);
    ctx.bezierCurveTo(-7.8, 9.6, -4.4, 8.6, -3.5, 5.8);
    ctx.bezierCurveTo(-4.8, 4.4, -4.6, -0.6, 0, -0.8);
    ctx.bezierCurveTo(4.6, -0.6, 4.8, 4.4, 3.5, 5.8);
    ctx.bezierCurveTo(4.4, 8.6, 7.8, 9.6, 8.4, 13.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate white highlight on silicone teat
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-2.1, 1.8);
    ctx.quadraticCurveTo(-2.6, 4.4, -1.5, 6.2);
    ctx.stroke();

    // 3) Translucent baby-blue-tinted glass barrel backdrop
    const glassGrad = ctx.createLinearGradient(-17, 22, 17, 65);
    glassGrad.addColorStop(0, 'rgba(238, 249, 255, 0.80)');
    glassGrad.addColorStop(0.5, 'rgba(222, 241, 255, 0.66)');
    glassGrad.addColorStop(1, 'rgba(206, 232, 252, 0.72)');
    ctx.fillStyle = glassGrad;
    traceBottleBody();
    ctx.fill();

    // 4) Clipped sloshing creamy milk + frothy surface + rising suction bubbles!
    ctx.save();
    traceBottleBody();
    ctx.clip();

    // Milk gently dips during the 4 sucks and foams back up subtly on savor/lift
    const drainOff =
      cycle.phase === 'suck'
        ? cycle.suckProgress * 5.2
        : cycle.phase === 'lower'
          ? 5.2 * (1 - (1 - cycle.liftAmt) * 0.45)
          : cycle.phase === 'savor'
            ? 2.8 * (1 - (cycle.cycleU - 0.80) / 0.20)
            : 0;
    const milkBaseY = 29.8 + drainOff - sp * 1.0;
    const sloshSlope = -pose.angle * 10.5;
    const waveAmp = 1.2 + sp * 1.8;
    const wavePhase = now * 0.011;

    const milkGrad = ctx.createLinearGradient(0, milkBaseY - 4, 0, 59);
    milkGrad.addColorStop(0, '#fffef9');
    milkGrad.addColorStop(0.45, '#fdf7ea');
    milkGrad.addColorStop(1, '#f4e6cc');
    ctx.fillStyle = milkGrad;
    ctx.beginPath();
    ctx.moveTo(-20, 60);
    ctx.lineTo(-20, milkBaseY - sloshSlope);
    ctx.bezierCurveTo(
      -9,
      milkBaseY - sloshSlope * 0.45 + Math.sin(wavePhase) * waveAmp,
      9,
      milkBaseY + sloshSlope * 0.45 - Math.sin(wavePhase + 0.9) * waveAmp,
      20,
      milkBaseY + sloshSlope,
    );
    ctx.lineTo(20, 60);
    ctx.closePath();
    ctx.fill();

    // Frothy white milk meniscus highlight ribbon along surface
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-18, milkBaseY - sloshSlope + 0.6);
    ctx.bezierCurveTo(
      -9,
      milkBaseY - sloshSlope * 0.45 + Math.sin(wavePhase) * waveAmp + 0.6,
      9,
      milkBaseY + sloshSlope * 0.45 - Math.sin(wavePhase + 0.9) * waveAmp + 0.6,
      18,
      milkBaseY + sloshSlope + 0.6,
    );
    ctx.stroke();

    // Animated rising suction bubbles inside the milk (extra lively during "嘬嘬嘬"!)
    const bubbleSpeed = cycle.sucking ? 0.00145 : 0.00055;
    const bubbles: ReadonlyArray<{ x: number; phase: number; r: number }> = [
      { x: -5.5, phase: 0.0, r: 2.1 },
      { x: 4.8, phase: 0.27, r: 1.7 },
      { x: -1.0, phase: 0.54, r: 2.3 },
      { x: 6.2, phase: 0.78, r: 1.5 },
    ];
    for (const b of bubbles) {
      const bu = (now * bubbleSpeed + b.phase) % 1;
      const by = 54.8 - bu * (54.8 - (milkBaseY + 2.5));
      const bx = b.x + Math.sin(bu * Math.PI * 3 + b.phase * 10) * 1.6;
      const bAlpha =
        Math.min(1, bu * 4.5) *
        Math.min(1, (1 - bu) * 3.5) *
        (cycle.sucking ? 0.85 : 0.42);
      ctx.fillStyle = `rgba(255, 255, 255, ${bAlpha.toFixed(3)})`;
      ctx.strokeStyle = `rgba(196, 174, 152, ${(bAlpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(bx, by, b.r * (0.75 + 0.35 * sp), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 5) Crisp warm-brown ink bottle outline
    ctx.strokeStyle = '#754e43';
    ctx.lineWidth = 1.95;
    traceBottleBody();
    ctx.stroke();

    // 6) Classic baby-bottle ml measurement tick marks on upper-left glass
    ctx.strokeStyle = 'rgba(116, 156, 186, 0.76)';
    ctx.lineWidth = 1.2;
    const ticks: ReadonlyArray<{ y: number; len: number }> = [
      { y: 26.5, len: 4.8 },
      { y: 30.5, len: 3.0 },
      { y: 34.5, len: 4.8 },
      { y: 38.5, len: 3.0 },
    ];
    ctx.beginPath();
    for (const tk of ticks) {
      ctx.moveTo(-13.8, tk.y);
      ctx.lineTo(-13.8 + tk.len, tk.y);
    }
    ctx.stroke();

    // 7) Cute sakura-pink heart print right in the clear center window between both hands
    ctx.save();
    ctx.translate(0.5, 43.2);
    ctx.fillStyle = '#ff9ebb';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(0, 4.4);
    ctx.bezierCurveTo(-5.8, 0.6, -6.2, -4.6, -2.8, -5.0);
    ctx.bezierCurveTo(-1.0, -5.2, 0, -3.5, 0, -2.5);
    ctx.bezierCurveTo(0, -3.5, 1.0, -5.2, 2.8, -5.0);
    ctx.bezierCurveTo(6.2, -4.6, 5.8, 0.6, 0, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-2.0, -2.4, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 8) Glossy glass highlight curve on right side
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(11.6, 26.5);
    ctx.quadraticCurveTo(13.2, 33.0, 13.0, 39.5);
    ctx.stroke();

    // 9) Pastel sky-blue screw cap collar with cute vertical grip ribs
    const collarGrad = ctx.createLinearGradient(-13.5, 12.5, 13.5, 21.5);
    collarGrad.addColorStop(0, '#c6e8ff');
    collarGrad.addColorStop(0.52, '#92ceff');
    collarGrad.addColorStop(1, '#6eb7f5');
    ctx.fillStyle = collarGrad;
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.roundRect(-13.5, 12.6, 27.0, 8.8, 4.0);
    ctx.fill();
    ctx.stroke();

    // Collar vertical grip ribs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const rx of [-8.0, -4.0, 0, 4.0, 8.0]) {
      ctx.moveTo(rx, 14.5);
      ctx.lineTo(rx, 19.5);
    }
    ctx.stroke();

    // Gloss dot on upper-left collar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-7.5, 14.8, 2.8, 1.15, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawToyAirplane(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    bankRad: number,
    squash: number,
    slapPhase: number,
    now: number,
  ): void {
    ctx.save();

    if (slapPhase > 0.25) {
      ctx.save();
      ctx.fillStyle = `rgba(62, 42, 46, ${(0.22 * slapPhase).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px + 2, py + 9, 20 * slapPhase, 8.5 * slapPhase, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    for (let i = 1; i <= 3; i++) {
      const trailX = px + i * 11 + Math.sin(now * 0.006 + i) * 1.8;
      const trailY = py - i * 2.5 + Math.cos(now * 0.005 + i) * 1.8;
      const r = 4.2 - i * 0.85;
      ctx.fillStyle = `rgba(255, 250, 246, ${(0.58 - i * 0.14).toFixed(2)})`;
      ctx.strokeStyle = `rgba(109, 71, 61, ${(0.32 - i * 0.08).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(trailX, trailY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    ctx.translate(px, py);
    ctx.rotate(bankRad);
    const baseScale = 0.54 + slapPhase * 0.08;
    const sx = baseScale * (1 + squash * 0.14);
    const sy = baseScale * (1 - squash * 0.10);
    ctx.scale(sx, sy);

    const planeImg = this.ensurePlaneImg();
    if (planeImg.complete && planeImg.naturalWidth > 0) {
      const w = planeImg.naturalWidth;
      const h = planeImg.naturalHeight;
      ctx.drawImage(planeImg, -w * 0.28, -h * 0.62, w, h);
    }

    ctx.restore();
  }

  private drawPivotGizmo(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    cx: number,
    cy: number,
    px: number,
    py: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ff3b8b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx - 7, sy);
    ctx.lineTo(sx + 7, sy);
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx, sy + 7);
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(px, py, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Analytically solves where an arm's quadratic Bezier sleeve crosses the lower shoulder overlay
   * (`y = 192` in 240×312 sprite coordinates) via exact inverse transform — zero heap allocation
   * (~0.014 µs/frame) and automatically invariant to layout (65%/98%/108%/MacBook), `bodyScale`,
   * `bodyTilt`, `armBend`, and outfit `shoulderInsetX`.
   */
  private computeArmShoulderCrossFactor(
    g: {
      charCenterX: number;
      pivotY: number;
      drawW: number;
      drawH: number;
      pivotOff: number;
      scaleX: number;
      scaleY: number;
    },
    sx: number,
    sy: number,
    cx: number,
    cy: number,
    px: number,
    py: number,
    side: 'left' | 'right',
  ): number {
    const cos = Math.cos(-this.bodyTilt);
    const sin = Math.sin(-this.bodyTilt);
    const invW = SPRITE_W / Math.max(1, g.drawW);
    const invH = SPRITE_H / Math.max(1, g.drawH);
    const kx = invW / Math.max(0.01, g.scaleX);
    const ky = invH / Math.max(0.01, g.scaleY);
    const yBase = (g.drawH - g.pivotOff) * invH;

    const d0x = sx - g.charCenterX;
    const d0y = sy - g.pivotY;
    const d1x = cx - g.charCenterX;
    const d1y = cy - g.pivotY;
    const d2x = px - g.charCenterX;
    const d2y = py - g.pivotY;

    const sX = (d0x * cos - d0y * sin) * kx + SPRITE_W * 0.5;
    const sY = (d0x * sin + d0y * cos) * ky + yBase;
    const cX = (d1x * cos - d1y * sin) * kx + SPRITE_W * 0.5;
    const cY = (d1x * sin + d1y * cos) * ky + yBase;
    const pX = (d2x * cos - d2y * sin) * kx + SPRITE_W * 0.5;
    const pY = (d2x * sin + d2y * cos) * ky + yBase;

    // Early out if the entire sleeve stays above the lower shoulder overlay (e.g. happy cheer)
    const targetY = 192;
    if (sY < 182 && cY < 182 && pY < 182) return 0;

    // Exact quadratic root for B_y(t) = (1-t)^2*sY + 2*(1-t)*t*cY + t^2*pY = targetY
    const a = sY - 2 * cY + pY;
    const b = 2 * (cY - sY);
    const d = sY - targetY;
    let tStar = -1;
    if (Math.abs(a) < 1e-5) {
      if (Math.abs(b) > 1e-5) tStar = -d / b;
    } else {
      const disc = b * b - 4 * a * d;
      if (disc >= 0) {
        const sq = Math.sqrt(disc);
        const r1 = (-b + sq) / (2 * a);
        const r2 = (-b - sq) / (2 * a);
        if (r1 >= 0 && r1 <= 1) tStar = r1;
        if (r2 >= 0 && r2 <= 1 && (tStar < 0 || r2 < tStar)) tStar = r2;
      }
    }
    if (tStar < 0 || tStar > 1) {
      // Fallback when arm ends between y=182..192 (e.g. short downward reach): check endpoint X
      if (pY < 182) return 0;
      tStar = 1;
    }

    const omt = 1 - tStar;
    const spineX = omt * omt * sX + 2 * omt * tStar * cX + tStar * tStar * pX;

    // Mirror X for right side and offset by outfit `shoulderInsetX` so all outfits share the same threshold
    const inset = this.outfit.shoulderInsetX ?? 0;
    const testX = (side === 'left' ? spineX : SPRITE_W - spineX) - inset;
    const u = Math.max(0, Math.min(1, (testX - 74.8) / (77.4 - 74.8)));
    return u * u * (3 - 2 * u);
  }

  /**
   * Outward-curving (or straight/adjustable) outfit-styled chibi sleeve + cuff + round chibi hand.
   * Delegates to the shared `drawStyledArm` in `plugins/kit/` using `this.outfit` so outfit swaps require zero renderer code changes.
   */
  private drawChubbyPinkArm(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    targetX: number,
    targetY: number,
    side: 'left' | 'right',
    squash: number,
    maxLen: number,
    bendOverride?: number,
    part: 'full' | 'sleeve' | 'sleeve_and_cuff' | 'cuff_and_hand' | 'hand' = 'full',
  ): { cx: number; cy: number; px: number; py: number } {
    return drawStyledArm(
      ctx,
      { sx, sy, targetX, targetY, side, squash, maxLen, bendOverride, part },
      this.outfit,
      this.tuning,
    );
  }

  /**
   * Draws two outfit-styled chibi hands gripping flush around the vertical left/right screen edge
   * while peeking out in Edge-Peek mode.
   */
  public renderEdgePeekHands(
    ctx: CanvasRenderingContext2D,
    edgeX: number,
    midY: number,
    isLeft: boolean,
    peekP: number,
    now: number,
  ): void {
    drawStyledEdgePeekHands(ctx, edgeX, midY, isLeft, peekP, now, this.outfit);
  }
}
