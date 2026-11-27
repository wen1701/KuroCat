import idleUrl from './assets/feifei/feifei_idle.png';
import blinkUrl from './assets/feifei/feifei_blink.png';
import shyUrl from './assets/feifei/feifei_shy.png';
import happyUrl from './assets/feifei/feifei_happy.png';
import planeUrl from './assets/feifei/feifei_plane.png';
import type { DaFeiYuLayout } from './dafeiyuRenderer';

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
const FEIFEI_TUNING_STORAGE_KEY = 'kurocat_feifei_tuning_v1';

export type FeiFeiPoseOverride = 'auto' | 'idle' | 'typing' | 'mouse' | 'happy';

export type FeiFeiTypingTier = 1 | 2 | 3;

export type FeiFeiExpressionId =
  | 't1_pout'
  | 't1_smile'
  | 't1_cat'
  | 't2_fluster'
  | 't2_cheer'
  | 't2_puff'
  | 't3_grit'
  | 't3_huff'
  | 't3_dizzy'
  | 't3_daze';

export type FeiFeiExpressionOverride = 'auto' | FeiFeiExpressionId;

export type FeiFeiIdleActivity = 'none' | 'sleep' | 'draw' | 'lollipop';
export type FeiFeiIdleActivityOverride = 'auto' | 'sleep' | 'draw' | 'lollipop';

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
  mode: 'privacy' | 'happy' | 'idle_activity' | 'typing_tier' | 'idle';
  tier: 0 | 1 | 2 | 3;
  expressionId: FeiFeiExpressionId | null;
  idleActivity: FeiFeiIdleActivity;
  label: string;
}

export const FEIFEI_EXPRESSION_OPTIONS: ReadonlyArray<FeiFeiExpressionOption> = [
  { id: 't1_pout', tier: 1, kaomoji: '( ˘ ³˘ )', label: '嘟嘴哼歌', tip: '一级连打：悠闲嘟嘴哼歌，偶尔冒小音符' },
  { id: 't1_smile', tier: 1, kaomoji: '( ˊ ᵕ ˋ )', label: '弯眼微笑', tip: '一级连打：温柔弯眼微笑（原画立绘）' },
  { id: 't1_cat', tier: 1, kaomoji: '( ˶ˆ ꒳ ˆ˵ )', label: '猫嘴浅笑', tip: '一级连打：软萌弯眼配小猫嘴' },
  { id: 't2_fluster', tier: 2, kaomoji: '( > ﹏ < )', label: '手忙脚乱', tip: '二级加速：挤眼波浪嘴配小汗滴与紧张微抖' },
  { id: 't2_cheer', tier: 2, kaomoji: '( > ᴗ < )', label: '元气挤眼', tip: '二级加速：开心带劲的元气挤眼笑' },
  { id: 't2_puff', tier: 2, kaomoji: '( > ₃ < )', label: '鼓腮憋气', tip: '二级加速：挤眼鼓起小脸颊用力敲键盘' },
  { id: 't3_grit', tier: 3, kaomoji: '( #ˋ 皿 ´ )💢', label: '咬牙暴走', tip: '三级过载：咬牙切齿微抖 + 额头跳动青筋' },
  { id: 't3_huff', tier: 3, kaomoji: '( ˋ へ ´ )💢', label: '气鼓鼓', tip: '三级过载：倒八字眉奶凶撇嘴 + 额头青筋' },
  { id: 't3_dizzy', tier: 3, kaomoji: '( @ _ @ )', label: '蚊香眼', tip: '三级过载：双眼螺旋持续旋转 + 头顶转圈小星星' },
  { id: 't3_daze', tier: 3, kaomoji: '( ꒪ ⌓ ꒪ )', label: '灵魂出窍', tip: '三级过载：大脑宕机失焦呆眼 + 飘出一缕小灵魂' },
];

export const FEIFEI_IDLE_ACTIVITY_OPTIONS: ReadonlyArray<FeiFeiIdleActivityOption> = [
  { id: 'sleep', emoji: '💤', label: '打瞌睡', tip: '长待机自动随机触发：钓鱼点头、呼吸鼻涕泡与飘浮 Zzz' },
  { id: 'draw', emoji: '🎨', label: '画肖像', tip: '长待机自动随机触发：一边抬头打量屏幕前的你一边认真作画，最后得意翻板展示灵魂乱画！' },
  { id: 'lollipop', emoji: '🍭', label: '吃棒棒糖', tip: '长待机自动随机触发：举起草莓漩涡棒棒糖一凑一退幸福嘬糖' },
];

const TIER_EXPRESSION_POOLS: Record<FeiFeiTypingTier, readonly FeiFeiExpressionId[]> = {
  1: ['t1_pout', 't1_smile', 't1_cat'],
  2: ['t2_fluster', 't2_cheer', 't2_puff'],
  3: ['t3_grit', 't3_huff', 't3_dizzy', 't3_daze'],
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
  /** 是否在画布上显示肩膀轴心辅助十字 */
  showPivotGizmo: boolean;
}

export const DEFAULT_FEIFEI_TUNING: Readonly<FeiFeiTuningConfig> = {
  pivotYOffset: 2.5,
  pivotXSpread: 6.5,
  idleArmLen: 53,
  idleArmSpread: 12,
  armBend: 3,
  typingMaxReach: 71,
  happyArmLen: 65,
  mouseMaxReach: 106,
  mouseGripOffsetY: 0,
  mouseGripOffsetX: 0,
  armThickness: 0.87,
  handScale: 1,
  eyeScale: 1,
  eyeFollowGain: 1,
  bodyOffsetY: 0,
  bodyScale: 0.95,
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
export class FeiFeiRenderer {
  private sprites: Record<'idle' | 'blink' | 'shy' | 'happy', HTMLImageElement> | null = null;
  private planeImg: HTMLImageElement | null = null;
  private overlaysReady = false;
  private eyelessStripCanvas: HTMLCanvasElement | null = null;
  private blankFaceCanvas: HTMLCanvasElement | null = null;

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
  private lastTierExpr: Partial<Record<FeiFeiTypingTier, FeiFeiExpressionId>> = {};
  private nextBlinkAt = performance.now() + 3600 + Math.random() * 2600;
  private blinkUntil = 0;

  // Idle long-wait activity state machine (打瞌睡 / 画肖像 / 吃棒棒糖)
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
  private poseOverride: FeiFeiPoseOverride = 'auto';
  private expressionOverride: FeiFeiExpressionOverride = 'auto';
  private idleActivityOverride: FeiFeiIdleActivityOverride = 'auto';

  constructor() {
    // Sprites are lazy-loaded on first render so non-FeiFei skins never decode 5 PNGs into RAM.
  }

  private ensureSprites(): Record<'idle' | 'blink' | 'shy' | 'happy', HTMLImageElement> {
    if (!this.sprites) {
      const mk = (src: string) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        return img;
      };
      this.sprites = {
        idle: mk(idleUrl),
        blink: mk(blinkUrl),
        shy: mk(shyUrl),
        happy: mk(happyUrl),
      };
    }
    return this.sprites;
  }

  private ensurePlaneImg(): HTMLImageElement {
    if (!this.planeImg) {
      const img = new Image();
      img.decoding = 'async';
      img.src = planeUrl;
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
    if (expr !== 'auto') {
      this.idleActivityOverride = 'auto';
      this.autoIdleActivity = 'none';
      if (this.poseOverride === 'happy') {
        this.poseOverride = 'auto';
      }
    }
  }

  public getIdleActivityOverride(): FeiFeiIdleActivityOverride {
    return this.idleActivityOverride;
  }

  public setIdleActivityOverride(act: FeiFeiIdleActivityOverride): void {
    const now = performance.now();
    this.idleActivityOverride = act;
    if (act !== 'auto') {
      this.expressionOverride = 'auto';
      if (this.poseOverride !== 'auto') {
        this.poseOverride = 'auto';
      }
      this.idleActivityStartedAt = now;
      this.nextSleepZAt = now + 500;
      this.lastLollipopHeartCycle = -1;
      this.lastDrawRevealCycle = -1;
    } else {
      this.autoIdleActivity = 'none';
      this.lastInteractionAt = now;
      this.nextIdleActivityAt = now + 12000;
    }
  }

  public triggerSleepDemo(): void {
    const now = performance.now();
    this.expressionOverride = 'auto';
    this.poseOverride = 'auto';
    this.idleActivityOverride = 'auto';
    this.autoIdleActivity = 'sleep';
    this.lastIdleActivity = 'sleep';
    this.idleActivityStartedAt = now;
    this.idleActivityUntil = now + 26000;
    this.lastInteractionAt = now - 60000;
    this.nextSleepZAt = now + 450;
  }

  /** Interactive demo trigger: alternates between overhead fly-by and 360° aerobatic loop! */
  public triggerPlaneTrickDemo(kind?: 'flyby' | 'loop'): 'flyby' | 'loop' {
    const now = performance.now();
    const chosen: 'flyby' | 'loop' = kind ?? (this.plane.demoTrickToggle ? 'loop' : 'flyby');
    this.plane.demoTrickToggle = !this.plane.demoTrickToggle;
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
   *  - 33.33ms (30 FPS): portrait observation/reveal, lollipop sipping, calm typing moods & particles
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

    const activeExpr =
      this.expressionOverride !== 'auto'
        ? this.expressionOverride
        : this.moodTier > 0
          ? this.activeTierExpr
          : null;
    if (activeExpr === 't3_grit' || activeExpr === 't3_dizzy') {
      return 16.67;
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
    if (activeIdle === 'lollipop') {
      return 33.33;
    }
    if (activeIdle === 'sleep') {
      return 50;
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
      (this.poseOverride === 'auto' && this.expressionOverride === 'auto' && this.idleActivityOverride === 'auto' && petEnergy > 0.25);
    if (isHappy) {
      return { mode: 'happy', tier: 0, expressionId: null, idleActivity: 'none', label: '🙌 摸头大笑欢呼' };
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
    return { mode: 'idle', tier: 0, expressionId: null, idleActivity: 'none', label: '✨ 常驻待机' };
  }

  private pickTierExpression(tier: FeiFeiTypingTier): FeiFeiExpressionId {
    const pool = TIER_EXPRESSION_POOLS[tier];
    const prev = this.lastTierExpr[tier];
    const candidates = pool.length > 1 && prev ? pool.filter((id) => id !== prev) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastTierExpr[tier] = chosen;
    return chosen;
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
      const charX = layout.is108 ? 268 : 192;
      const shiftBase = layout.is108 ? -88 : -38;
      const curCharX = charX + shiftBase;
      const comfortX = Math.max(curCharX - 10, Math.min(curCharX + 98, pt.x));
      const comfortY = Math.min(layout.kbCenterY + 22 + reachExtraY, pt.y);
      this.rightHand.tx = comfortX;
      this.rightHand.ty = comfortY;
      this.rightHand.lastAt = now;
      this.rightHand.squash = 1;
      this.rightHand.heldVks.add(vk);
    } else {
      const charX = layout.is108 ? 268 : 192;
      this.bodyTiltTarget = normX * 0.088;
      this.bodyShiftTarget = normX * (layout.is108 ? 22 : 13);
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
    if (this.idleActivityOverride !== 'auto') return this.idleActivityOverride;
    if (this.expressionOverride !== 'auto' || this.poseOverride !== 'auto') return 'none';
    if (isHappy || isTyping || mouseMode || this.moodTier > 0) return 'none';
    return this.autoIdleActivity;
  }

  private getActiveTypingExpr(layout: DaFeiYuLayout, isHappy: boolean): FeiFeiExpressionId | null {
    if (layout.privacyMode || isHappy) return null;
    if (this.expressionOverride !== 'auto') return this.expressionOverride;
    if (this.idleActivityOverride !== 'auto') return null;
    if (this.moodTier > 0) return this.activeTierExpr;
    return null;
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

  public update(dt: number, now: number, layout: DaFeiYuLayout): void {
    this.bodyBob *= Math.exp(-12 * dt);

    const ov = !layout.privacyMode ? this.poseOverride : 'auto';
    const hasExprOverride = !layout.privacyMode && this.expressionOverride !== 'auto';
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
        this.activeTierExpr = this.pickTierExpression(1);
      }
    } else if (this.moodTier === 1) {
      if (this.typingHeat >= 0.61 && dwell >= 1350) {
        this.moodTier = 2;
        this.moodChangedAt = now;
        this.activeTierExpr = this.pickTierExpression(2);
      } else if (this.typingHeat < 0.18 && dwell >= 1100) {
        this.moodTier = 0;
        this.moodChangedAt = now;
        this.activeTierExpr = null;
      }
    } else if (this.moodTier === 2) {
      if (this.typingHeat >= 0.86 && dwell >= 1450) {
        this.moodTier = 3;
        this.moodChangedAt = now;
        this.activeTierExpr = this.pickTierExpression(3);
      } else if (this.typingHeat < 0.42 && dwell >= 1200) {
        this.moodTier = 1;
        this.moodChangedAt = now;
        this.activeTierExpr = this.pickTierExpression(1);
      }
    } else if (this.moodTier === 3) {
      if (this.typingHeat < 0.68 && dwell >= 1300) {
        this.moodTier = 2;
        this.moodChangedAt = now;
        this.activeTierExpr = this.pickTierExpression(2);
      }
    }

    const peekAmt = Math.max(0, Math.min(1, layout.peekAmount ?? 0));
    const isPeeking = peekAmt > 0.08;

    // 1b) Automatic long-wait idle activity scheduler (打瞌睡 / 画肖像 / 吃棒棒糖)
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
    const activeTier = activeTypingExpr ? EXPRESSION_OPTION_MAP[activeTypingExpr].tier : 0;
    const lollipopState = activeIdleAct === 'lollipop' ? this.getLollipopCycle(now) : null;
    const drawState = activeIdleAct === 'draw' ? this.getDrawCycle(now) : null;

    const targetBlush = Math.max(
      this.typingHeat * 0.72,
      isHappy ? 0.48 : 0,
      layout.privacyMode ? 0.46 : 0,
      activeTier === 1
        ? 0.44
        : activeTier === 2
          ? 0.62
          : activeTypingExpr === 't3_grit' || activeTypingExpr === 't3_huff'
            ? 0.78
            : activeTypingExpr === 't3_dizzy'
              ? 0.46
              : activeTypingExpr === 't3_daze'
                ? 0.08
                : 0,
      lollipopState?.licking ? 0.56 : activeIdleAct === 'lollipop' ? 0.24 : 0,
      drawState?.phase === 'reveal' ? 0.54 : activeIdleAct === 'draw' ? 0.18 : 0,
      activeIdleAct === 'sleep' ? 0.26 : 0,
    );
    this.blushLevel += (targetBlush - this.blushLevel) * (1 - Math.exp(-3.2 * dt));

    if (now >= this.nextBlinkAt) {
      this.blinkUntil = now + 135;
      this.nextBlinkAt = now + 4400 + Math.random() * 2700;
    }

    const charX = layout.is108 ? 268 : 192;
    if (isHappy && Math.random() < 0.06) {
      this.spawnParticles(charX + this.bodyShiftX, 114, 1, false);
    } else if (activeTypingExpr === 't1_pout' && Math.random() < 0.022) {
      this.spawnMoodParticle(charX + this.bodyShiftX + 26, 128, 'note', 0.65, -0.82);
    } else if (activeTypingExpr === 't2_cheer' && Math.random() < 0.022) {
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
    } else if (mouseMode) {
      const baseShift = layout.is108 ? -115 : -34;
      this.bodyShiftTarget = baseShift + (layout.mouseNX - 0.5) * 12;
      this.bodyTiltTarget = -0.085;
      this.bodyDiveY += (6.5 - this.bodyDiveY) * (1 - Math.exp(-13 * dt));
    } else if (!isTyping) {
      if (activeTypingExpr === 't1_pout') {
        this.bodyShiftTarget = Math.sin(now * 0.0042) * 3.5;
        this.bodyTiltTarget = Math.sin(now * 0.0042) * 0.036;
      } else if (activeTypingExpr === 't3_grit') {
        this.bodyShiftTarget = Math.sin(now * 0.052) * 1.4;
        this.bodyTiltTarget = Math.sin(now * 0.044) * 0.018;
      } else if (activeTypingExpr === 't3_dizzy') {
        this.bodyShiftTarget = Math.sin(now * 0.0036) * 4.2;
        this.bodyTiltTarget = Math.sin(now * 0.0036) * 0.052;
      } else if (activeTypingExpr === 't3_daze') {
        this.bodyShiftTarget = 0;
        this.bodyTiltTarget = 0.035;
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

    // 2b) Elevated escort toy airplane: high cruising perch + typing boost/wing-wiggle + tier aerobatics + key boop!
    const gPlane = this.computeGeom(now, layout);
    const anchor = gPlane.spritePointToWorld(0.67, 0.42);
    this.plane.boost *= Math.exp(-4.2 * dt);
    this.plane.wiggleAmp *= Math.exp(-4.8 * dt);
    this.plane.keyBiasX *= Math.exp(-3.0 * dt);

    // Auto-trigger tier-matched aerobatics (Tier 2 fly-by / Tier 3 angry 360° loop!)
    if (!layout.privacyMode && this.plane.phase < 0.08 && this.plane.trickKind === 'none') {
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
        ? 0.0016
        : activeTypingExpr === 't3_daze'
          ? 0.0018
          : activeIdleAct === 'lollipop' || drawState?.phase === 'reveal'
            ? 0.0056
            : isHappy || activeTier >= 2
              ? 0.0078
              : isTyping || activeTier === 1
                ? 0.0054
                : 0.0032;
    const drawPeekClose =
      activeIdleAct === 'draw'
        ? (drawState?.phase === 'reveal' ? -4 : -14) * this.idleActivityBlend
        : 0;
    const maxIdleOffX = Math.max(46, Math.min(78, layout.logicalW - 36 - anchor.x));
    const idleBaseY =
      activeIdleAct === 'sleep'
        ? -24
        : activeTypingExpr === 't3_daze'
          ? -30
          : activeIdleAct === 'draw'
            ? drawState?.phase === 'reveal'
              ? -64
              : -44
            : -58;
    const boostLift = -this.plane.boost * 11;
    const biasDriftX = this.plane.keyBiasX * 14;
    this.planeCruisePhase = (this.planeCruisePhase + dt * cruiseFreq * 1000) % (Math.PI * 200);
    let idleOffX =
      maxIdleOffX +
      drawPeekClose +
      biasDriftX +
      Math.sin(this.planeCruisePhase) * (activeIdleAct === 'sleep' ? 3.5 : 8.5 + this.plane.boost * 4);
    let idleOffY =
      idleBaseY +
      boostLift +
      Math.sin(this.planeCruisePhase * 2.0) * (activeIdleAct === 'sleep' ? 3.0 : 6.0 + this.plane.boost * 3);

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
            : activeTypingExpr === 't3_daze'
              ? -0.26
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
    const charX = layout.is108 ? 268 : 192;
    const baseCharY = (layout.is108 ? 396 : 392) + this.tuning.bodyOffsetY;
    const sleepSlow = this.visualIdleActivity === 'sleep' ? this.idleActivityBlend : 0;
    const breathAmp = 2.1 + sleepSlow * 1.1;
    const breath = Math.sin(this.breathPhase) * breathAmp + this.bodyBob * 3.6 + this.bodyDiveY;
    const charCenterX = charX + this.bodyShiftX;
    const charBaseY = baseCharY + breath;
    const drawW = (layout.is108 ? 260 : 252) * this.tuning.bodyScale;
    const drawH = drawW * (SPRITE_H / SPRITE_W);
    const pivotOff = 72 * this.tuning.bodyScale;
    const pivotY = charBaseY - pivotOff;

    const spritePointToWorld = (normX: number, normY: number) => {
      const lx = (normX - 0.5) * drawW;
      const ly = normY * drawH - drawH + pivotOff;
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

    try {
      const src = document.createElement('canvas');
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

      return true;
    } catch {
      return false;
    }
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

    const es = this.tuning.eyeScale;
    const eyes: ReadonlyArray<{
      side: -1 | 1;
      scx: number;
      scy: number;
      srx: number;
      sry: number;
      ix: number;
      iy: number;
      irx: number;
      iry: number;
      hlDx: number;
      hlDy: number;
    }> = [
      {
        side: -1,
        scx: 95.5,
        scy: 114.6,
        srx: 9.2 * es,
        sry: 8.2 * es,
        ix: 96.2,
        iy: 114.6,
        irx: 7.7 * es,
        iry: 8.2 * es,
        hlDx: -2.2 * es,
        hlDy: -2.8 * es,
      },
      {
        side: 1,
        scx: 143.5,
        scy: 114.6,
        srx: 9.2 * es,
        sry: 8.2 * es,
        ix: 142.8,
        iy: 114.6,
        irx: 7.7 * es,
        iry: 8.2 * es,
        hlDx: -2.2 * es,
        hlDy: -2.8 * es,
      },
    ];

    const lidDrop = Math.max(0, gazeY * 0.85);
    const lidLift = Math.min(0, gazeY * 0.22);

    ctx.save();
    // 1) Cleanly erase small static eyes to row-matched skin
    ctx.drawImage(this.eyelessStripCanvas, 74, 99);

    for (const e of eyes) {
      const sockCy = e.scy + lidDrop * 0.62 + lidLift * 0.35;
      const sockRy = Math.max(5.0 * es, e.sry - lidDrop * 0.25 - lidLift * 0.12);

      // 2) Clipped enlarged eye socket interior (warm paper-ivory sclera + big glossy chestnut iris)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(e.scx, sockCy, e.srx, sockRy, 0, 0, Math.PI * 2);
      ctx.clip();

      const scleraGrad = ctx.createLinearGradient(0, sockCy - sockRy, 0, sockCy + sockRy);
      scleraGrad.addColorStop(0.0, '#d8c5b7');
      scleraGrad.addColorStop(0.25, '#f0e4da');
      scleraGrad.addColorStop(1.0, '#fcf7f2');
      ctx.fillStyle = scleraGrad;
      ctx.fillRect(e.scx - e.srx - 2, sockCy - sockRy - 2, (e.srx + 2) * 2, (sockRy + 2) * 2);

      const icx = e.ix + gazeX;
      const icy = e.iy + gazeY;
      const irisGrad = ctx.createLinearGradient(icx, icy - e.iry, icx, icy + e.iry);
      irisGrad.addColorStop(0.0, '#36190c');
      irisGrad.addColorStop(0.52, '#4c2615');
      irisGrad.addColorStop(1.0, '#784126');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(icx, icy, e.irx, e.iry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep warm pupil core
      ctx.fillStyle = 'rgba(34, 14, 7, 0.65)';
      ctx.beginPath();
      ctx.ellipse(
        icx + gazeX * 0.15,
        icy + gazeY * 0.15 - 0.2,
        e.irx * 0.52,
        e.iry * 0.52,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Primary bright storybook catchlight + tiny lower secondary sparkle
      ctx.fillStyle = 'rgba(255, 252, 249, 0.97)';
      ctx.beginPath();
      ctx.arc(icx + e.hlDx, icy + e.hlDy, 1.95 * es, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(252, 244, 238, 0.80)';
      ctx.beginPath();
      ctx.arc(icx - e.hlDx * 0.85, icy - e.hlDy * 0.82, 0.95 * es, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm lower eyelid rim
      ctx.strokeStyle = 'rgba(138, 92, 74, 0.34)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(e.scx, sockCy, e.srx, sockRy, 0, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();

      ctx.restore();

      // 3) Crisp warm dark-brown upper eyelid arch + cute outer eyelash flick
      const lashScale = Math.sqrt(es);
      ctx.strokeStyle = '#4a281c';
      ctx.lineWidth = 2.25 * lashScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(e.scx, sockCy + 0.3, e.srx + 0.35, sockRy + 0.25, 0, Math.PI * 1.03, Math.PI * 1.97);
      ctx.stroke();

      ctx.lineWidth = 1.8 * lashScale;
      ctx.beginPath();
      if (e.side === -1) {
        const lx = e.scx - e.srx + 0.2;
        const ly = sockCy - 1.3 * es;
        ctx.moveTo(lx + 0.7 * es, ly + 0.6 * es);
        ctx.lineTo(lx - 2.6 * es, ly - 1.2 * es);
      } else {
        const rx = e.scx + e.srx - 0.2;
        const ry = sockCy - 1.3 * es;
        ctx.moveTo(rx - 0.7 * es, ry + 0.6 * es);
        ctx.lineTo(rx + 2.6 * es, ry - 1.2 * es);
      }
      ctx.stroke();
    }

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
    kind: Exclude<FeiFeiExpressionId, 't1_smile'> | 'sleep' | 'lollipop_lick',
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

    const drawHappyArcEyes = (downward = false, lashes = true) => {
      const rw = 9.4 * es;
      const rh = 5.4 * es;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.45 * Math.sqrt(es);
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        if (downward) {
          ctx.moveTo(cx - rw, ey - 1.2);
          ctx.quadraticCurveTo(cx, ey + rh * 1.15, cx + rw, ey - 1.2);
        } else {
          ctx.moveTo(cx - rw, ey + 2.2);
          ctx.quadraticCurveTo(cx, ey - rh * 1.25, cx + rw, ey + 2.2);
        }
        ctx.stroke();

        if (lashes) {
          ctx.lineWidth = 1.75 * Math.sqrt(es);
          ctx.beginPath();
          const ox = cx + side * rw;
          const oy = downward ? ey - 1.0 : ey + 1.4;
          ctx.moveTo(ox - side * 0.5, oy);
          ctx.lineTo(ox + side * 3.0 * es, oy - (downward ? 0.4 : 2.4) * es);
          ctx.stroke();
          ctx.lineWidth = 2.45 * Math.sqrt(es);
        }
      }
    };

    if (kind === 't1_pout') {
      // ( ˘ ³˘ ) 嘟嘴哼歌小得意
      const hum = Math.sin(now * 0.009) * 0.7;
      drawSoftBrow(-1, -1.0 + hum * 0.4, 0.8, -3.5);
      drawSoftBrow(1, -1.6 - hum * 0.4, 0.8, -3.5);
      drawHappyArcEyes(true, true);

      // Cute side-pout "3" mouth with soft rosy gloss
      ctx.fillStyle = 'rgba(244, 152, 148, 0.34)';
      ctx.beginPath();
      ctx.ellipse(mx + 0.5, my + 0.4, 6.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.05;
      ctx.beginPath();
      ctx.moveTo(mx - 2.6, my - 3.0 + hum * 0.3);
      ctx.bezierCurveTo(mx + 3.6, my - 3.6, mx + 3.6, my - 0.1, mx - 0.8, my + 0.2);
      ctx.bezierCurveTo(mx + 4.0, my + 0.5, mx + 3.8, my + 4.2, mx - 2.4, my + 3.4 + hum * 0.3);
      ctx.stroke();
    } else if (kind === 't1_cat') {
      // ( ˶ˆ ꒳ ˆ˵ ) 弯眼猫嘴浅笑
      drawSoftBrow(-1, -0.8, 0.5, -3.2);
      drawSoftBrow(1, -0.8, 0.5, -3.2);
      drawHappyArcEyes(false, true);

      // Soft cat-smile "ω" mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.05;
      ctx.beginPath();
      ctx.moveTo(mx - 7.4, my - 1.2);
      ctx.quadraticCurveTo(mx - 3.8, my + 3.6, mx, my - 0.5);
      ctx.quadraticCurveTo(mx + 3.8, my + 3.6, mx + 7.4, my - 1.2);
      ctx.stroke();
    } else if (kind === 't2_fluster') {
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
    } else if (kind === 't2_cheer') {
      // ( > ᴗ < ) 元气挤眼笑
      drawSoftBrow(-1, -1.6, 1.2, -3.6);
      drawSoftBrow(1, -1.6, 1.2, -3.6);
      drawChevronEyes(Math.sin(now * 0.012) * 0.2, false, -0.4);

      // Bright cheerful smile with warm pink inner lip hint
      ctx.fillStyle = '#f29e96';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.05;
      ctx.beginPath();
      ctx.moveTo(mx - 7.8, my - 1.6);
      ctx.quadraticCurveTo(mx, my + 0.2, mx + 7.8, my - 1.6);
      ctx.quadraticCurveTo(mx + 6.2, my + 5.8, mx, my + 6.2);
      ctx.quadraticCurveTo(mx - 6.2, my + 5.8, mx - 7.8, my - 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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
    } else if (kind === 't3_daze') {
      // ( ꒪ ⌓ ꒪ ) 呆萌宕机 / 灵魂出窍
      // Soft indigo-slate forehead gloom wash strictly inside clean forehead skin
      ctx.save();
      const gloomGrad = ctx.createLinearGradient(0, 88, 0, 114);
      gloomGrad.addColorStop(0, 'rgba(110, 122, 170, 0.28)');
      gloomGrad.addColorStop(1, 'rgba(110, 122, 170, 0)');
      ctx.fillStyle = gloomGrad;
      ctx.beginPath();
      ctx.ellipse(mx, 99, 36, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(84, 92, 134, 0.38)';
      ctx.lineWidth = 1.2;
      for (const gx of [89, 95, 101, 139, 145, 151]) {
        ctx.beginPath();
        ctx.moveTo(gx, 89);
        ctx.lineTo(gx, 98 + (gx % 3) * 1.6);
        ctx.stroke();
      }
      ctx.restore();

      drawSoftBrow(-1, 1.5, -1.0, -0.4);
      drawSoftBrow(1, 1.5, -1.0, -0.4);

      // Blank unfocused wide white eyes with tiny trembling pupils
      const tremX = Math.sin(now * 0.055) * 0.55;
      const tremY = Math.cos(now * 0.047) * 0.45;
      for (const side of [-1, 1] as const) {
        const cx = side === -1 ? lx : rx;
        ctx.fillStyle = '#fcf8f4';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.0 * Math.sqrt(es);
        ctx.beginPath();
        ctx.ellipse(cx, ey, 8.8 * es, 8.4 * es, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tiny pinprick pupil
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(cx + tremX, ey + 0.5 + tremY, 2.05 * es, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blank open "⌓" mouth
      ctx.fillStyle = '#e59a94';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.moveTo(mx - 6.8, my + 2.6);
      ctx.quadraticCurveTo(mx, my - 4.2, mx + 6.8, my + 2.6);
      ctx.quadraticCurveTo(mx, my + 4.4, mx - 6.8, my + 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute semi-transparent floating soul escaping upward on the right!
      const soulU = (now * 0.00042) % 1;
      const soulX = 158 + Math.sin(soulU * Math.PI * 2.5) * 4.5 + soulU * 10;
      const soulY = 122 - soulU * 46;
      const soulAlpha = Math.min(1, soulU * 4.5) * Math.min(1, (1 - soulU) * 3.0) * 0.86;
      ctx.save();
      ctx.globalAlpha = soulAlpha;
      ctx.translate(soulX, soulY);
      ctx.fillStyle = 'rgba(240, 248, 255, 0.92)';
      ctx.strokeStyle = 'rgba(116, 146, 178, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -3, 6.4, Math.PI, 0);
      ctx.bezierCurveTo(6.4, 4, 2.2, 7.5, 0, 10.5);
      ctx.bezierCurveTo(-2.2, 7.5, -6.4, 4, -6.4, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c7290';
      ctx.beginPath();
      ctx.arc(-2.1, -3.4, 0.95, 0, Math.PI * 2);
      ctx.arc(2.1, -3.4, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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
    const hasExprOverride = !layout.privacyMode && this.expressionOverride !== 'auto';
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
    let customExpr: Exclude<FeiFeiExpressionId, 't1_smile'> | 'sleep' | 'lollipop_lick' | null = null;

    if (layout.privacyMode) {
      exprKey = 'blink';
    } else if (isHappy) {
      exprKey = 'happy';
    } else if (activeTypingExpr) {
      if (activeTypingExpr === 't1_smile') {
        exprKey = 'shy';
      } else {
        exprKey = 'idle';
        customExpr = activeTypingExpr;
      }
    } else if (activeIdleAct === 'sleep' && this.idleActivityBlend > 0.25) {
      exprKey = 'idle';
      customExpr = 'sleep';
    } else if (activeIdleAct === 'draw' && this.idleActivityBlend > 0.35 && this.getDrawCycle(now).phase === 'reveal') {
      // Proud beaming smile when revealing the chaotic stick-figure portrait!
      exprKey = 'shy';
    } else if (activeIdleAct === 'lollipop' && this.idleActivityBlend > 0.35 && this.getLollipopCycle(now).licking) {
      exprKey = 'idle';
      customExpr = 'lollipop_lick';
    } else if (isBlinking) {
      exprKey = 'blink';
    }

    const sprites = this.ensureSprites();
    const img = sprites[exprKey] || sprites.idle;
    if (img && img.complete && img.naturalWidth > 0) {
      this.ensureOverlays(sprites.idle);
      ctx.save();
      if (peekP < 0.05) {
        ctx.beginPath();
        ctx.rect(0, 0, layout.logicalW, layout.kbCenterY - layout.kbHeight * 0.36);
        ctx.clip();
      }
      ctx.translate(g.charCenterX, g.pivotY);
      ctx.rotate(this.bodyTilt);
      ctx.scale(1 + this.bodyBob * 0.020, 1 - this.bodyBob * 0.016);
      ctx.drawImage(img, -g.drawW * 0.5, -g.drawH + g.pivotOff, g.drawW, g.drawH);

      if (customExpr) {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        this.renderCustomExpression(ctx, customExpr, now, sprites.idle);
        ctx.restore();
      } else if (exprKey === 'idle') {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / SPRITE_W, g.drawH / SPRITE_H);
        this.renderLiveEyes(ctx, this.eyeGazeX, this.eyeGazeY, sprites.idle);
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
    const shL = g.spritePointToWorld(0.350 - dxNorm, 0.549 + dyNorm);
    const shR = g.spritePointToWorld(0.650 + dxNorm, 0.549 + dyNorm);
    const anchor = g.spritePointToWorld(0.67, 0.42);
    const mouthW = g.spritePointToWorld(0.50, 0.436);

    const ov = !layout.privacyMode ? this.poseOverride : 'auto';
    const hasExprOverride = !layout.privacyMode && this.expressionOverride !== 'auto';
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
    const isDrawingBack = Boolean(
      this.visualIdleActivity === 'draw' &&
        drawCycle &&
        !drawCycle.showFront &&
        !layout.privacyMode,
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
        // Left hand steadies board; right hand holds crayon up beside board like a serious portrait painter sizing you up!
        const measure = Math.sin(now * 0.007) * 2.5;
        lTargetX = boardCenter.x - 45;
        lTargetY = boardCenter.y + 4 + gentleBob;
        rTargetX = boardCenter.x + 48;
        rTargetY = boardCenter.y - 24 + measure;
      } else if (drawCycle.phase === 'sketch') {
        // Frantic scribbling behind the board! Crayon tip & hand dart around behind top-right of board
        const scribX = Math.sin(now * 0.036) * 16 + Math.cos(now * 0.021) * 7;
        const scribY = Math.cos(now * 0.044) * 8;
        lTargetX = boardCenter.x - 45;
        lTargetY = boardCenter.y + 4 + Math.sin(now * 0.025) * 1.2;
        rTargetX = boardCenter.x + 18 + scribX;
        rTargetY = boardCenter.y - 21 + scribY;
      } else if (drawCycle.phase === 'reveal') {
        // Proudly presenting the chaotic portrait facing the screen with both hands!
        const proudSway = Math.sin(now * 0.0055) * 3.0;
        lTargetX = boardCenter.x - 45 + proudSway;
        lTargetY = boardCenter.y - 2 + gentleBob;
        rTargetX = boardCenter.x + 45 + proudSway;
        rTargetY = boardCenter.y - 2 + gentleBob;
      } else {
        // Flipping the board around
        lTargetX = boardCenter.x - 40;
        lTargetY = boardCenter.y + 2;
        rTargetX = boardCenter.x + 40;
        rTargetY = boardCenter.y + 2;
      }
    } else if (activeIdleAct === 'lollipop') {
      const lick = lollipopCycle ? lollipopCycle.lickAmt : 0;
      const lickWiggle = lick > 0.5 ? Math.sin(now * 0.013) * 1.8 : 0;
      const happySway = Math.sin(now * 0.0045) * 3.5;
      lTargetX = shL.x - idleDx + happySway * 0.4;
      lTargetY = shL.y + idleDy - Math.abs(happySway) * 0.5;
      rTargetX = mouthW.x + 39 - lick * 20 + lickWiggle;
      rTargetY = mouthW.y + 47 - lick * 14 + Math.abs(lickWiggle) * 0.4;
    } else if (activeIdleAct === 'sleep') {
      const relax = Math.sin(now * 0.0019) * 1.8;
      lTargetX = shL.x + 10;
      lTargetY = shL.y + Math.min(44, this.tuning.idleArmLen * 0.84) + relax;
      rTargetX = shR.x - 10;
      rTargetY = shR.y + Math.min(44, this.tuning.idleArmLen * 0.84) + relax;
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

    const hLerp = 1 - Math.exp(-(activeIdleAct === 'draw' && drawCycle?.phase === 'sketch' ? 28 : activeIdleAct !== 'none' ? 21 : 28) * dt);
    this.leftHand.x += (lTargetX - this.leftHand.x) * hLerp;
    this.leftHand.y += (lTargetY - this.leftHand.y) * hLerp;
    this.rightHand.x += (rTargetX - this.rightHand.x) * hLerp;
    this.rightHand.y += (rTargetY - this.rightHand.y) * hLerp;
    this.leftHand.squash *= Math.exp(-14 * dt);
    this.rightHand.squash *= Math.exp(-14 * dt);

    const maxMouseReach = this.tuning.mouseMaxReach + (layout.is108 ? 10 : 0);
    const maxReachL = layout.privacyMode
      ? 82
      : mouseMode
        ? maxMouseReach
        : isHappy
          ? Math.max(this.tuning.typingMaxReach, this.tuning.happyArmLen + 8)
          : leftTyping
            ? this.tuning.typingMaxReach
            : Math.max(this.tuning.typingMaxReach, this.tuning.idleArmLen + 4);
    const maxReachR = layout.privacyMode
      ? 82
      : isHappy
        ? Math.max(this.tuning.typingMaxReach, this.tuning.happyArmLen + 8)
        : activeIdleAct === 'lollipop' || activeIdleAct === 'draw'
          ? 78
          : rightTyping
            ? mouseMode
              ? Math.max(103, this.tuning.typingMaxReach)
              : this.tuning.typingMaxReach
            : Math.max(this.tuning.typingMaxReach, this.tuning.idleArmLen + 4);

    let drawnL: { cx: number; cy: number; px: number; py: number };
    let drawnR: { cx: number; cy: number; px: number; py: number };

    if (isDrawingBack && drawCycle) {
      // Sketching behind the board: right arm & crayon sit BEHIND the wooden board back so only crayon tip & scribbling hand peek over!
      drawnR = this.drawChubbyPinkArm(
        ctx,
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        this.rightHand.squash,
        maxReachR,
      );
      this.drawCrayon(
        ctx,
        this.rightHand.x,
        this.rightHand.y,
        drawCycle.phase === 'look' ? -0.42 : -0.95 + Math.sin(now * 0.038) * 0.22,
        this.idleActivityBlend,
      );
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
      );
    } else {
      // Revealing front of portrait board (or normal / lollipop / sleep)
      if (this.visualIdleActivity === 'draw' && drawCycle && this.idleActivityBlend > 0.02 && !layout.privacyMode) {
        this.drawPortraitBoard(
          ctx,
          boardCenter.x,
          boardCenter.y,
          now,
          drawCycle,
          this.idleActivityBlend,
        );
      }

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

      // Strawberry swirl lollipop emerges from right hand toward mouth (drawn right before right hand!)
      if (this.visualIdleActivity === 'lollipop' && this.idleActivityBlend > 0.02 && !layout.privacyMode) {
        this.drawLollipop(
          ctx,
          this.rightHand.x,
          this.rightHand.y,
          mouthW.x + 2,
          mouthW.y + 1,
          lollipopCycle?.lickAmt ?? 0,
          this.idleActivityBlend,
        );
      }

      drawnR = this.drawChubbyPinkArm(
        ctx,
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        this.rightHand.squash,
        maxReachR,
      );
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
  ): void {
    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(hx, hy);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Crayon body (warm strawberry pink/red barrel with cream wrapper stripes)
    ctx.fillStyle = '#ff7b9c';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-3.6, -24, 7.2, 26, 2.2);
    ctx.fill();
    ctx.stroke();

    // Cream paper wrapper band
    ctx.fillStyle = '#fff7ef';
    ctx.fillRect(-2.7, -14, 5.4, 9);
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3.4, -14);
    ctx.lineTo(3.4, -14);
    ctx.moveTo(-3.4, -5);
    ctx.lineTo(3.4, -5);
    ctx.stroke();

    // Pointed wax crayon tip
    ctx.fillStyle = '#e54d75';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-3.4, -24);
    ctx.lineTo(0, -31.5);
    ctx.lineTo(3.4, -24);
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
  ): void {
    const dx = mouthX - handX;
    const dy = mouthY - handY;
    const angToMouth = Math.atan2(dy, dx);
    const stickAngle = angToMouth + (1 - lickAmt) * 0.36;
    const stickLen = 33;
    const candyR = 13.5;

    ctx.save();
    ctx.globalAlpha = blend;
    ctx.translate(handX, handY);
    ctx.rotate(stickAngle + Math.PI / 2);
    const sc = 0.7 + 0.3 * blend;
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

    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(px, py, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Outward-curving (or straight/adjustable) chibi pastel-pink ruffled sleeve + cream lace cuff + pure round chibi hand.
   * `armBend > 0` bows the left arm outward-left and right arm outward-right smoothly across all 360° poses.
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
  ): { cx: number; cy: number; px: number; py: number } {
    const th = this.tuning.armThickness;
    const hs = this.tuning.handScale;
    const dx = targetX - sx;
    const dy = targetY - sy;
    const rawLen = Math.max(1, Math.hypot(dx, dy));
    const len = Math.min(rawLen, maxLen);
    const ux = dx / rawLen;
    const uy = dy / rawLen;
    const px = sx + ux * len;
    const py = sy + uy * len;

    // Smooth outward normal: left arm bows outward-left (-X), right arm bows outward-right (+X)
    const outSign = side === 'left' ? -1 : 1;
    const n1x = -uy;
    const n1y = ux;
    const refDot = n1x * (outSign * 0.85) + n1y * 0.52;
    const bendDir = Math.tanh(refDot / 0.22);
    const outX = n1x * bendDir;
    const outY = n1y * bendDir;

    // Quadratic Bézier spine S -> C -> P where B(0.5) bows outward by `bendPx`
    const bendPx = this.tuning.armBend * Math.min(1.18, len / 52);
    const mx = (sx + px) * 0.5;
    const my = (sy + py) * 0.5;
    const cx = mx + outX * (bendPx * 2.0);
    const cy = my + outY * (bendPx * 2.0);

    const evalSpine = (t: number) => {
      const omt = 1 - t;
      const bx = omt * omt * sx + 2 * omt * t * cx + t * t * px;
      const by = omt * omt * sy + 2 * omt * t * cy + t * t * py;
      const txRaw = 2 * omt * (cx - sx) + 2 * t * (px - cx);
      const tyRaw = 2 * omt * (cy - sy) + 2 * t * (py - cy);
      const tNorm = Math.max(0.001, Math.hypot(txRaw, tyRaw));
      return {
        x: bx,
        y: by,
        tx: txRaw / tNorm,
        ty: tyRaw / tNorm,
        ang: Math.atan2(tyRaw, txRaw),
      };
    };

    const wristDist = Math.max(10 * Math.min(1, th), len - 9.0 * hs);
    const tWrist = Math.max(0.32, Math.min(0.92, wristDist / Math.max(1, len)));
    const startPt = evalSpine(0);
    const wristPt = evalSpine(tWrist);
    const endPt = evalSpine(1);

    // Exact de Casteljau sub-curve control point on [0, tWrist]
    const subCx = sx + tWrist * (cx - sx);
    const subCy = sy + tWrist * (cy - sy);

    const n0x = -startPt.ty;
    const n0y = startPt.tx;
    const nwx = -wristPt.ty;
    const nwy = wristPt.tx;
    const nSumX = n0x + nwx;
    const nSumY = n0y + nwy;
    const nSumLen = Math.max(0.2, Math.hypot(nSumX, nSumY));
    const ncx = nSumX / nSumLen;
    const ncy = nSumY / nSumLen;
    const miter = 1 / Math.max(0.76, 0.5 * nSumLen);

    const rSh = 9.0 * th;
    const rCuff = 11.6 * th;
    const rMid = 10.8 * th * miter;

    const wx = wristPt.x;
    const wy = wristPt.y;

    ctx.save();
    const grad = ctx.createLinearGradient(sx, sy, wx, wy);
    grad.addColorStop(0, '#f4b5c2');
    grad.addColorStop(0.60, '#fad0d8');
    grad.addColorStop(1, '#f2adbc');

    ctx.beginPath();
    ctx.moveTo(sx + n0x * rSh, sy + n0y * rSh);
    ctx.quadraticCurveTo(subCx + ncx * rMid, subCy + ncy * rMid, wx + nwx * rCuff, wy + nwy * rCuff);
    ctx.lineTo(wx - nwx * rCuff, wy - nwy * rCuff);
    ctx.quadraticCurveTo(subCx - ncx * rMid, subCy - ncy * rMid, sx - n0x * rSh, sy - n0y * rSh);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sx, sy, rSh, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + n0x * rSh, sy + n0y * rSh);
    ctx.quadraticCurveTo(subCx + ncx * rMid, subCy + ncy * rMid, wx + nwx * rCuff, wy + nwy * rCuff);
    ctx.moveTo(sx - n0x * rSh, sy - n0y * rSh);
    ctx.quadraticCurveTo(subCx - ncx * rMid, subCy - ncy * rMid, wx - nwx * rCuff, wy - nwy * rCuff);
    ctx.stroke();

    // Delicate white lace ribbon line & pearl dot just above the cuff (follows curved sleeve tangent)
    const trimDist = Math.max(6, wristDist - 5.5 * th);
    const tTrim = Math.max(0.20, Math.min(tWrist - 0.04, trimDist / Math.max(1, len)));
    const trimPt = evalSpine(tTrim);
    ctx.save();
    ctx.translate(trimPt.x, trimPt.y);
    ctx.rotate(trimPt.ang + Math.PI / 2);
    ctx.strokeStyle = 'rgba(255, 248, 245, 0.90)';
    ctx.lineWidth = 1.6 * Math.sqrt(th);
    ctx.beginPath();
    ctx.moveTo(-rCuff + 2.2 * th, 0);
    ctx.lineTo(rCuff - 2.2 * th, 0);
    ctx.stroke();
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5 * th, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5-scallop cream-white lace cuff aligned with wrist curve tangent
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wristPt.ang + Math.PI / 2);
    ctx.fillStyle = '#fff9f5';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 1.75;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 4.3 * th, 0, 4.6 * th, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -0.5 * th, 9.8 * th, 3.5 * th, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pure round chibi hand aligned with end tangent
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(endPt.ang);
    ctx.fillStyle = '#fee2d0';
    ctx.strokeStyle = '#6d473d';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      8.4 * hs * (1 + squash * 0.14),
      8.2 * hs * (1 - squash * 0.10),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(-2.2 * hs, -2.2 * hs, 2.3 * hs, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    return { cx, cy, px, py };
  }

  /**
   * Draws two adorable FeiFei pastel-pink ruffled lace hands gripping flush around
   * the vertical left/right screen edge while peeking out in Edge-Peek mode.
   */
  public renderEdgePeekHands(
    ctx: CanvasRenderingContext2D,
    edgeX: number,
    midY: number,
    isLeft: boolean,
    peekP: number,
    now: number,
  ): void {
    const alpha = Math.max(0, Math.min(1, (peekP - 0.22) / 0.38));
    if (alpha <= 0.001) return;

    const dir = isLeft ? 1 : -1;
    const slide = (1 - Math.min(1, peekP)) * 24;

    ctx.save();
    ctx.globalAlpha *= alpha;

    for (const side of [-1, 1] as const) {
      const bob = Math.sin(now * 0.0032 + (side < 0 ? 0 : Math.PI)) * 1.4;
      const py = midY + side * 72 + bob;
      const anchorX = edgeX - dir * slide;

      ctx.save();
      ctx.translate(anchorX, py);
      ctx.scale(dir, 1);

      // Subtle soft shadow behind the gripping chibi hand & lace cuff
      ctx.fillStyle = 'rgba(109, 71, 61, 0.14)';
      ctx.beginPath();
      ctx.ellipse(12.8, 2.2, 10.6, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // 1) Pastel-pink ruffled sleeve stub emerging from behind the vertical screen border
      const sleeveGrad = ctx.createLinearGradient(-18, 0, 5.2, 0);
      sleeveGrad.addColorStop(0, '#f4b5c2');
      sleeveGrad.addColorStop(0.55, '#fad0d8');
      sleeveGrad.addColorStop(1, '#f2adbc');

      ctx.fillStyle = sleeveGrad;
      ctx.beginPath();
      ctx.moveTo(-18, -9.2);
      ctx.quadraticCurveTo(-4, -10.0, 5.2, -11.2);
      ctx.lineTo(5.2, 11.2);
      ctx.quadraticCurveTo(-4, 10.0, -18, 9.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -9.2);
      ctx.quadraticCurveTo(-4, -10.0, 5.2, -11.2);
      ctx.moveTo(-18, 9.2);
      ctx.quadraticCurveTo(-4, 10.0, 5.2, 11.2);
      ctx.stroke();

      // Delicate white ribbon trim + pearl dot
      ctx.strokeStyle = 'rgba(255, 248, 245, 0.92)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2.0, -9.2);
      ctx.lineTo(2.0, 9.2);
      ctx.stroke();
      ctx.fillStyle = '#fff9f5';
      ctx.beginPath();
      ctx.arc(2.0, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 2) Scalloped cream-white lace cuff flush along the border edge
      ctx.fillStyle = '#fff9f5';
      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 1.75;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(6.6, i * 4.2, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(6.1, 0, 3.2, 9.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3) Plump round warm-peach chibi hand gripping inward onto the screen
      ctx.fillStyle = '#fee2d0';
      ctx.strokeStyle = '#6d473d';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(14.0, 0, 8.2, 7.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft warm blush shade on the lower curve of the hand
      ctx.fillStyle = 'rgba(244, 139, 130, 0.22)';
      ctx.beginPath();
      ctx.ellipse(14.8, 3.0, 5.2, 2.4, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Glossy white highlight dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(12.0, -2.3, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }
}
