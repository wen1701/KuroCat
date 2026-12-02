import type {
  CompanionActionEvent,
  CompanionActionKind,
  CompanionDragEvent,
  CompanionInteractionEvent,
  CompanionLayout,
  CompanionTabletState,
  CompanionTreatState,
} from '../../src/companionPlugin';
import type { GamepadInputState } from '../../src/gamepadTypes';

export type KeyboardLayoutKey = '65' | '98' | '108' | 'macbook';

/**
 * Host rendering pass relative to KuroCat's 2D keyboard & mouse:
 * - `'body'`: behind keyboard & mouse (Layer 1)
 * - `'foreground'`: in front of keyboard & mouse (Layer 3)
 */
export type CompanionRenderPass = 'body' | 'foreground';

/**
 * Standard component slots for both single-sprite companions and future layered paper-doll
 * (捏人 / 换装) character creators. Arbitrary custom slot names are also supported.
 */
export type CompanionLayerSlot =
  | 'background'
  | 'wings'
  | 'backHair'
  | 'cape'
  | 'body'
  | 'outfit'
  | 'blush'
  | 'face'
  | 'frontHair'
  | 'glasses'
  | 'headwear'
  | 'accessory'
  | 'bodyFx'
  | 'leftArm'
  | 'rightArm'
  | 'leftSleeve'
  | 'rightSleeve'
  | 'shoulderOverlay'
  | 'leftHand'
  | 'rightHand'
  | 'prop'
  | 'foregroundFx'
  | (string & {});

/**
 * Recommended default z-index scale within each render pass.
 * Every component (appearance part, sleeve, hand, prop, action FX) can override its `pass` & `zIndex`.
 */
export const DEFAULT_LAYER_Z = {
  // `body` pass (behind keyboard & mouse)
  background: -30,
  wings: -20,
  backHair: -10,
  cape: -5,
  body: 0,
  outfit: 10,
  blush: 15,
  face: 20,
  frontHair: 30,
  glasses: 35,
  headwear: 40,
  accessory: 45,
  bodyFx: 50,
  // `foreground` pass (in front of keyboard & mouse)
  leftSleeve: 10,
  rightSleeve: 11,
  shoulderOverlay: 15,
  prop: 20,
  leftHand: 30,
  rightHand: 31,
  foregroundFx: 40,
} as const;

/** Well-known IDs for built-in renderer components so every single one can be reordered/toggled. */
export const BUILTIN_LAYER_IDS = {
  body: 'builtin:body',
  blush: 'builtin:blush',
  customFace: 'builtin:custom-face',
  leftSleeve: 'builtin:left-sleeve',
  rightSleeve: 'builtin:right-sleeve',
  shoulderOverlay: 'builtin:shoulder-overlay',
  leftHand: 'builtin:left-hand',
  rightHand: 'builtin:right-hand',
} as const;

export interface CompanionLayerTransform {
  offsetX?: number;
  offsetY?: number;
  scaleX?: number;
  scaleY?: number;
  rotateRad?: number;
  alpha?: number;
}

export interface CompanionLayerOverride {
  pass?: CompanionRenderPass;
  zIndex?: number;
  visible?: boolean;
  followBodyTransform?: boolean;
  transform?: CompanionLayerTransform;
}

/**
 * Declarative appearance layer (JSON-friendly when using `spriteKey` / `stateSprites`,
 * directly compatible with a future 2D paper-doll character creator UI or AI generator).
 */
export interface CompanionAppearanceLayer {
  id: string;
  slot: CompanionLayerSlot;
  pass: CompanionRenderPass;
  zIndex: number;
  visible?: boolean;
  /** Default sprite key from `appearance.sprites`. */
  spriteKey?: string;
  /** Optional expression-state → spriteKey mapping (e.g. `{ idle, blink, happy, shy, sleep }`). */
  stateSprites?: Record<string, string>;
  /**
   * Whether this layer inherits body breathing & action body transforms.
   * Defaults to `true` in `'body'` pass and `false` in `'foreground'` pass.
   */
  followBodyTransform?: boolean;
  transform?: CompanionLayerTransform;
  /** Optional procedural Canvas draw hook for custom parts (faces, dynamic accessories, etc.). */
  draw?: (ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number) => void;
}

/** Snapshot returned by `getLayerList()` for tooling / character-creator inspection. */
export interface CompanionLayerDescriptor {
  id: string;
  slot: CompanionLayerSlot;
  pass: CompanionRenderPass;
  zIndex: number;
  visible: boolean;
  builtin: boolean;
  spriteKey?: string;
  transform?: CompanionLayerTransform;
}

/** Dynamic render item emitted by an action module into ANY `pass` and `zIndex`. */
export interface CompanionRenderItem {
  id: string;
  slot?: CompanionLayerSlot;
  pass: CompanionRenderPass;
  zIndex: number;
  visible?: boolean;
  followBodyTransform?: boolean;
  transform?: CompanionLayerTransform;
  draw: (ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number) => void;
}

export interface CompanionLayoutPlacement {
  charX: number;
  baseCharY: number;
  drawW: number;
  mouseShiftTyping: number;
  mouseShiftIdle: number;
  typingShiftAmp: number;
  maxMouseReachBonus: number;
}

export type CompanionSleeveStyle = 'puff' | 'straight' | 'short' | 'none';
export type CompanionCuffStyle = 'lace' | 'band' | 'stripe' | 'none';

/**
 * Configuration for the character's anatomical **shoulder/collar foreground part** (`shoulderOverlay`).
 *
 * Layered in front of upper-arm/sleeve shoulder joints (`z=15`) and behind foreground forearms,
 * cuffs, hands, and held props — works uniformly for any outfit (lace ruffles, sailor collars,
 * hoodies, overall straps, cardigans, or sleeveless bodices).
 */
export interface CompanionShoulderOverlayConfig {
  enabled: boolean;
  /**
   * How the shoulder/collar overlay part is derived:
   * - `'collar-mask'`: masks the active layered outfit's upper collar/shoulder band (`yMin..yMax`
   *   with smooth bottom feather) and punches out head/front-hair contours.
   * - `'sprite-flanks'`: extracts left/right outer shoulder flanks directly from a flat single-PNG
   *   idle sprite (for legacy single-sprite characters without separate outfit layers).
   */
  mode?: 'collar-mask' | 'sprite-flanks';
  /** Top sprite-Y of the shoulder/collar part (default 152). */
  yMin?: number;
  /** Bottom opaque sprite-Y of the shoulder/collar part (default 188 for collar-mask, 197 for sprite-flanks). */
  yMax?: number;
  /** Bottom feather fade height in sprite pixels for `'collar-mask'` (default 10). */
  featherPx?: number;
  /** Taper the upper sleeve root behind wide overhanging shoulder edges (e.g. overhanging ruffles). */
  taperSleeveRoot?: boolean;
  /** Keep warm-ink edge filter (`r >= b - 4`) when using `'sprite-flanks'` mode. */
  warmInkOnly?: boolean;
}

/** @deprecated Renamed to `CompanionShoulderOverlayConfig` (generalized from outfit-specific ruffle to anatomical shoulder/collar part). */
export type CompanionShoulderRuffleConfig = CompanionShoulderOverlayConfig;

/**
 * Pure visual styling for a companion's outfit (sleeves, cuffs, hands, outline, shoulder overlay part).
 * Swapping an outfit only requires replacing sprites + this config object.
 */
export interface CompanionOutfitStyle {
  sleeveStyle: CompanionSleeveStyle;
  cuffStyle: CompanionCuffStyle;
  /** Linear gradient colors along the sleeve: `[shoulderRoot, midSleeve, wristEnd]`. */
  sleeveColors: readonly [string, string, string];
  cuffColor: string;
  trimColor?: string;
  trimAccentColor?: string;
  outlineColor: string;
  handColor: string;
  handBlushColor?: string;
  /** Anatomical shoulder/collar foreground part masking sleeve roots behind the collar/bodice. */
  shoulderOverlay?: CompanionShoulderOverlayConfig;
  /** @deprecated Use `shoulderOverlay` instead. */
  shoulderRuffle?: CompanionShoulderRuffleConfig;
  /** Optional sleeve thickness multiplier (default 1.0; >1.0 compensates for sleek/non-overhanging shoulders). */
  sleeveThicknessScale?: number;
  /** Optional shoulder pivot inset in native sprite pixels (positive tucks narrower armless tops inward). */
  shoulderInsetX?: number;
}

export interface CompanionRigConfig {
  pivotYOffset: number;
  pivotXSpread: number;
  idleArmLen: number;
  idleArmSpread: number;
  armBend: number;
  typingMaxReach: number;
  happyArmLen: number;
  mouseMaxReach: number;
  mouseGripOffsetX: number;
  mouseGripOffsetY: number;
  armThickness: number;
  handScale: number;
  bodyScale: number;
  bodyOffsetY: number;
  breathAmp: number;
}

/** Normalized anchor coordinate relative to the sprite box (`0..1`). */
export interface SpriteAnchorPoint {
  x: number;
  y: number;
}

export interface CompanionAnchors {
  leftShoulder: SpriteAnchorPoint;
  rightShoulder: SpriteAnchorPoint;
  leftEye?: SpriteAnchorPoint;
  rightEye?: SpriteAnchorPoint;
  mouth?: SpriteAnchorPoint;
  headTop?: SpriteAnchorPoint;
}

/** Map of logical sprite keys to relative asset paths (or already-resolved URLs). */
export interface CompanionSpriteMap {
  idle: string;
  blink?: string;
  happy?: string;
  shy?: string;
  sleep?: string;
  angry?: string;
  dizzy?: string;
  [spriteKey: string]: string | undefined;
}

/**
 * Pure appearance & character definition (completely decoupled from action logic).
 * Supports both simple single-sprite characters (`sprites.idle/blink/happy/shy`) and
 * multi-layer paper-doll characters (`layers: CompanionAppearanceLayer[]`).
 */
export interface CompanionAppearanceSpec {
  id: string;
  name: string;
  spriteSize: { width: number; height: number };
  sprites: CompanionSpriteMap;
  anchors: CompanionAnchors;
  outfit: CompanionOutfitStyle;
  /**
   * Optional ordered paper-doll layers (e.g. `backHair`, `body`, `outfit`, `face`, `frontHair`, `headwear`).
   * - If omitted, a default `'builtin:body'` layer at `zIndex: 0` automatically draws `sprites[state]`.
   * - If provided, you can either include your own `slot: 'body'` layer (which replaces `'builtin:body'`)
   *   or add extra overlay/underlay layers (e.g. `wings`, `outfit`, `headwear`) around `'builtin:body'`.
   */
  layers?: CompanionAppearanceLayer[];
  /**
   * Optional per-component layer overrides keyed by layer ID (works for both built-in IDs in
   * `BUILTIN_LAYER_IDS` and custom appearance layer IDs).
   */
  layerOverrides?: Record<string, CompanionLayerOverride>;
  /**
   * Split each arm into separate `leftSleeve`/`rightSleeve` (`z=10/11`) and `leftHand`/`rightHand`
   * (`z=30/31`) layers so held props (`z=20`) naturally tuck between sleeves and gripping hands.
   * Defaults to `true`.
   */
  splitArmLayers?: boolean;
  rig?: Partial<CompanionRigConfig>;
  placement?: Partial<Record<KeyboardLayoutKey, Partial<CompanionLayoutPlacement>>>;
  blushColor?: string;
  /** Optional custom facial/overlay hook drawn at `BUILTIN_LAYER_IDS.customFace` (`zIndex: 20`). */
  drawCustomFace?: (
    ctx: CanvasRenderingContext2D,
    runtime: CompanionRuntimeView,
    now: number,
  ) => void;
}

/**
 * Configurable typing/activity tier (supports 0, 2, 3, 4, or arbitrary N tiers!).
 */
export interface CompanionMoodTierSpec {
  tier: number;
  id: string;
  label: string;
  /** Keys/sec threshold to enter this tier from a lower tier. */
  enterRate: number;
  /** Keys/sec threshold to drop below this tier (hysteresis prevents flicker). */
  exitRate: number;
  /** Sprite key from `appearance.sprites` (falls back to `'idle'`). */
  spriteKey?: string;
  blush?: number;
  bobAmp?: number;
  frameMs?: number;
}

export interface ArmPoseTarget {
  x: number;
  y: number;
  maxLen?: number;
  bendOverride?: number;
  squash?: number;
  part?: 'full' | 'sleeve' | 'sleeve_and_cuff' | 'cuff_and_hand' | 'hand';
  /** Optional dynamic z-index override for this arm's sleeve layer while the action is active. */
  sleeveZIndex?: number;
  /** Optional dynamic z-index override for this arm's hand+cuff layer while the action is active. */
  handZIndex?: number;
  /** Optional dynamic pass override (`'body'` puts the arm behind the keyboard). */
  pass?: CompanionRenderPass;
}

export interface ArmPoseOverride {
  left?: ArmPoseTarget;
  right?: ArmPoseTarget;
  hideLeft?: boolean;
  hideRight?: boolean;
}

export interface BodyTransformDelta {
  offsetX?: number;
  offsetY?: number;
  rotateRad?: number;
  scaleX?: number;
  scaleY?: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

/**
 * Read-only runtime view passed to every `CompanionActionModule` and layer draw hook.
 * Actions read normalized anchors & signals instead of hardcoding character geometry.
 */
export interface CompanionRuntimeView {
  readonly appearance: CompanionAppearanceSpec;
  readonly outfit: CompanionOutfitStyle;
  readonly rig: CompanionRigConfig;
  readonly layout: CompanionLayout;
  readonly charX: number;
  readonly charY: number;
  readonly drawW: number;
  readonly drawH: number;
  readonly leftShoulder: WorldPoint;
  readonly rightShoulder: WorldPoint;
  readonly headTop: WorldPoint;
  readonly mouth: WorldPoint;
  readonly leftEye: WorldPoint;
  readonly rightEye: WorldPoint;
  readonly expressionState: string;
  readonly typingRate: number;
  readonly typingEnergy: number;
  readonly currentTier: number;
  readonly currentTierSpec: CompanionMoodTierSpec | null;
  readonly petEnergy: number;
  readonly blushLevel: number;
  readonly privacyMode: boolean;
  readonly peekAmount: number;
  readonly idleMs: number;
  readonly isTyping: boolean;
  readonly isMousing: boolean;
  readonly dragging: boolean;
  readonly lastDragEvent: CompanionDragEvent | null;
  readonly lastInteraction: CompanionInteractionEvent | null;
  readonly lastGamepad: GamepadInputState | null;
  readonly lastTablet: CompanionTabletState | null;
  readonly lastTreat: CompanionTreatState | null;
  getSprite(key: string): HTMLImageElement | null;
  drawArm(ctx: CanvasRenderingContext2D, side: 'left' | 'right', target: ArmPoseTarget): void;
}

/**
 * Pluggable, appearance-agnostic action module.
 * Can represent autonomous idle routines, discrete host reactions, or ambient overlays.
 */
export interface CompanionActionModule {
  readonly id: string;
  readonly label: string;
  readonly kind: 'idle' | 'reaction' | 'ambient' | 'overlay';
  /** Host `onAction` kinds that activate this module (e.g. `['sleep']`, `['dizzy']`). */
  readonly triggers?: readonly CompanionActionKind[];
  /** Host `onInteraction` kinds that activate this module. */
  readonly interactionKinds?: readonly ('tap' | 'pet')[];
  /** Relative selection weight when choosing an autonomous idle action. */
  readonly idleWeight?: number;
  /** Minimum idle duration (ms) before autonomous activation. */
  readonly minIdleMs?: number;
  /** Default duration (ms) for timed reactions/idles (`0` = runs until cancelled). */
  readonly durationMs?: number;
  /** Optional default z-index overrides for shorthand `renderBehindBody` / `renderOnBody` / `renderForeground`. */
  readonly behindBodyZIndex?: number;
  readonly onBodyZIndex?: number;
  readonly foregroundZIndex?: number;

  canStart?(runtime: CompanionRuntimeView): boolean;
  onStart?(
    runtime: CompanionRuntimeView,
    event?: CompanionActionEvent | CompanionInteractionEvent,
  ): void;
  onStop?(runtime: CompanionRuntimeView): void;
  /** Return `true` while active; returning `false` completes a timed/exclusive action. */
  update?(runtime: CompanionRuntimeView, dt: number, now: number): boolean | void;
  getArmTargets?(runtime: CompanionRuntimeView, now: number): ArmPoseOverride | null;
  getBodyTransform?(runtime: CompanionRuntimeView, now: number): BodyTransformDelta | null;
  getExpressionOverride?(runtime: CompanionRuntimeView, now: number): string | null;
  getDesiredFrameMs?(runtime: CompanionRuntimeView, now: number): number | null;
  /**
   * Full-power layered render API: emit 0..N render items into ANY `pass` (`'body' | 'foreground'`)
   * and ANY `zIndex` (including between sleeves `10` and hands `30`, or between paper-doll parts!).
   */
  getRenderLayers?(runtime: CompanionRuntimeView, now: number): CompanionRenderItem[];
  /** Shorthand render hooks (automatically wrapped into the unified `zIndex` pipeline). */
  renderBehindBody?(ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number): void;
  renderOnBody?(ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number): void;
  renderForeground?(
    ctx: CanvasRenderingContext2D,
    runtime: CompanionRuntimeView,
    dt: number,
    now: number,
  ): void;
  dispose?(): void;
}

export interface ModularCompanionConfig {
  appearance: CompanionAppearanceSpec;
  moodTiers?: CompanionMoodTierSpec[];
  actions?: CompanionActionModule[];
  defaultIdleLabel?: string;
  privacyLabel?: string;
  happyLabel?: string;
  /** Random delay range `[minMs, maxMs]` between autonomous idle actions. */
  idleRotationIntervalMs?: readonly [number, number];
}
