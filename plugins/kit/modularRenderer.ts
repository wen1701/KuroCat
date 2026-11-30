import type {
  CompanionActionEvent,
  CompanionActionKind,
  CompanionActiveMoodInfo,
  CompanionDragEvent,
  CompanionInteractionEvent,
  CompanionLayout,
  CompanionPerfStats,
  CompanionRenderer,
  CompanionTabletState,
  CompanionTreatState,
} from '../../src/companionPlugin';
import type { GamepadInputState } from '../../src/gamepadTypes';
import { drawStyledArm, drawStyledEdgePeekHands } from './arms';
import {
  BUILTIN_LAYER_IDS,
  DEFAULT_LAYER_Z,
  type ArmPoseOverride,
  type BodyTransformDelta,
  type CompanionActionModule,
  type CompanionAppearanceLayer,
  type CompanionAppearanceSpec,
  type CompanionLayerDescriptor,
  type CompanionLayerOverride,
  type CompanionLayerSlot,
  type CompanionLayerTransform,
  type CompanionLayoutPlacement,
  type CompanionMoodTierSpec,
  type CompanionOutfitStyle,
  type CompanionRenderItem,
  type CompanionRenderPass,
  type CompanionRigConfig,
  type CompanionRuntimeView,
  type KeyboardLayoutKey,
  type ModularCompanionConfig,
  type WorldPoint,
} from './types';

export const DEFAULT_RIG_CONFIG: Readonly<CompanionRigConfig> = {
  pivotYOffset: 0,
  pivotXSpread: 0,
  idleArmLen: 54,
  idleArmSpread: 12,
  armBend: 3,
  typingMaxReach: 78,
  happyArmLen: 64,
  mouseMaxReach: 112,
  mouseGripOffsetX: 0,
  mouseGripOffsetY: 0,
  armThickness: 0.88,
  handScale: 1,
  bodyScale: 0.95,
  bodyOffsetY: 0,
  breathAmp: 2.0,
};

export const DEFAULT_PLACEMENTS: Readonly<Record<KeyboardLayoutKey, CompanionLayoutPlacement>> = {
  '65': {
    charX: 192,
    baseCharY: 392,
    drawW: 252,
    mouseShiftTyping: -38,
    mouseShiftIdle: -34,
    typingShiftAmp: 13,
    maxMouseReachBonus: 0,
  },
  macbook: {
    charX: 192,
    baseCharY: 387,
    drawW: 252,
    mouseShiftTyping: -38,
    mouseShiftIdle: -34,
    typingShiftAmp: 13,
    maxMouseReachBonus: 0,
  },
  '98': {
    charX: 232,
    baseCharY: 386,
    drawW: 256,
    mouseShiftTyping: -64,
    mouseShiftIdle: -74,
    typingShiftAmp: 18,
    maxMouseReachBonus: 5,
  },
  '108': {
    charX: 268,
    baseCharY: 387,
    drawW: 260,
    mouseShiftTyping: -88,
    mouseShiftIdle: -115,
    typingShiftAmp: 22,
    maxMouseReachBonus: 10,
  },
};

export const DEFAULT_MOOD_TIERS: readonly CompanionMoodTierSpec[] = [
  {
    tier: 1,
    id: 'calm',
    label: '轻松敲键盘 ⌨️',
    enterRate: 0.5,
    exitRate: 0.2,
    spriteKey: 'idle',
    blush: 0.1,
    bobAmp: 1.5,
    frameMs: 33,
  },
  {
    tier: 2,
    id: 'focused',
    label: '认真码字中 ✨',
    enterRate: 4.0,
    exitRate: 2.4,
    spriteKey: 'happy',
    blush: 0.35,
    bobAmp: 2.6,
    frameMs: 24,
  },
  {
    tier: 3,
    id: 'burst',
    label: '火力全开 🔥',
    enterRate: 8.0,
    exitRate: 5.5,
    spriteKey: 'happy',
    blush: 0.65,
    bobAmp: 4.0,
    frameMs: 18,
  },
];

interface HandRuntime {
  x: number;
  y: number;
  tx: number;
  ty: number;
  squash: number;
  activeUntil: number;
  heldVks: Set<number>;
}

interface ResolvedRenderEntry {
  id: string;
  pass: CompanionRenderPass;
  zIndex: number;
  order: number;
  followBodyTransform: boolean;
  isSpriteSpace: boolean;
  transform?: CompanionLayerTransform;
  draw: (ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number) => void;
}

function mergeTransforms(
  base?: CompanionLayerTransform,
  override?: CompanionLayerTransform,
): CompanionLayerTransform | undefined {
  if (!base && !override) return undefined;
  return {
    offsetX: (base?.offsetX ?? 0) + (override?.offsetX ?? 0),
    offsetY: (base?.offsetY ?? 0) + (override?.offsetY ?? 0),
    scaleX: (base?.scaleX ?? 1) * (override?.scaleX ?? 1),
    scaleY: (base?.scaleY ?? 1) * (override?.scaleY ?? 1),
    rotateRad: (base?.rotateRad ?? 0) + (override?.rotateRad ?? 0),
    alpha: (base?.alpha ?? 1) * (override?.alpha ?? 1),
  };
}

/**
 * Reusable 2D Companion Engine with a unified `pass + zIndex` layered render pipeline.
 * Completely decouples:
 *   1. Layered Appearance & Outfit (`CompanionAppearanceSpec` / `CompanionAppearanceLayer[]` / `CompanionOutfitStyle`)
 *   2. Arbitrary N-tier typing cadence (`CompanionMoodTierSpec[]`)
 *   3. Pluggable Actions (`CompanionActionModule[]`)
 *
 * Every component (paper-doll appearance slots, blush, custom face, sleeves, hands, props, action FX)
 * supports per-component `pass`, `zIndex`, `visible`, and `transform` overrides for future character-creator UIs.
 */
export class ModularCompanionRenderer implements CompanionRenderer {
  private appearance: CompanionAppearanceSpec;
  private appearanceLayers: CompanionAppearanceLayer[];
  private layerOverrides = new Map<string, CompanionLayerOverride>();
  private outfit: CompanionOutfitStyle;
  private rig: CompanionRigConfig;
  private moodTiers: CompanionMoodTierSpec[];
  private actions: CompanionActionModule[];
  private readonly defaultIdleLabel: string;
  private readonly privacyLabel: string;
  private readonly happyLabel: string;
  private readonly idleRotationIntervalMs: readonly [number, number];

  private spriteUrls: Record<string, string>;
  private spriteCache = new Map<string, HTMLImageElement>();

  private keyTimestamps: number[] = [];
  private typingRate = 0;
  private typingEnergy = 0;
  private currentTier = 0;
  private lastInputAt = 0;
  private lastMouseActionAt = -10000;

  private privacyMode = false;
  private privacyTypingAt = -10000;
  private blushLevel = 0;
  private shiftX = 0;
  private breathPhase = 0;
  private blinkAmount = 0;
  private nextBlinkAt = 0;
  private blinkEndAt = 0;

  private dragging = false;
  private lastDragEvent: CompanionDragEvent | null = null;
  private lastInteraction: CompanionInteractionEvent | null = null;
  private lastGamepad: GamepadInputState | null = null;
  private lastTablet: CompanionTabletState | null = null;
  private lastTreat: CompanionTreatState | null = null;

  private activeExclusiveAction: CompanionActionModule | null = null;
  private nextIdleActionAt = 0;
  private lastLayout: CompanionLayout | null = null;
  private lastDt = 1 / 60;
  private lastRuntimeView: CompanionRuntimeView | null = null;
  private lastLayerCount = 0;
  private cachedRenderFrame: {
    now: number;
    runtime: CompanionRuntimeView;
    bodyDelta: BodyTransformDelta;
    pivotX: number;
    pivotY: number;
    bodyEntries: ResolvedRenderEntry[];
    fgEntries: ResolvedRenderEntry[];
  } | null = null;

  private leftHand: HandRuntime = {
    x: 165,
    y: 330,
    tx: 165,
    ty: 330,
    squash: 0,
    activeUntil: 0,
    heldVks: new Set<number>(),
  };
  private rightHand: HandRuntime = {
    x: 225,
    y: 330,
    tx: 225,
    ty: 330,
    squash: 0,
    activeUntil: 0,
    heldVks: new Set<number>(),
  };

  constructor(config: ModularCompanionConfig, resolvedSprites?: Record<string, string>) {
    this.appearance = config.appearance;
    this.appearanceLayers = (config.appearance.layers ?? []).map((layer) => ({
      ...layer,
      transform: layer.transform ? { ...layer.transform } : undefined,
      stateSprites: layer.stateSprites ? { ...layer.stateSprites } : undefined,
    }));
    this.loadInitialLayerOverrides(config.appearance.layerOverrides);
    this.outfit = { ...config.appearance.outfit };
    this.rig = { ...DEFAULT_RIG_CONFIG, ...(config.appearance.rig ?? {}) };
    this.moodTiers = [...(config.moodTiers ?? DEFAULT_MOOD_TIERS)].sort((a, b) => a.tier - b.tier);
    this.actions = [...(config.actions ?? [])];
    this.defaultIdleLabel = config.defaultIdleLabel ?? '待机陪伴中 ✨';
    this.privacyLabel = config.privacyLabel ?? '害羞捂眼中 🙈';
    this.happyLabel = config.happyLabel ?? '超开心 💛';
    this.idleRotationIntervalMs = config.idleRotationIntervalMs ?? [14_000, 26_000];

    this.spriteUrls = {};
    for (const [key, value] of Object.entries(resolvedSprites ?? config.appearance.sprites)) {
      if (typeof value === 'string' && value.trim()) {
        this.spriteUrls[key] = value;
      }
    }

    const now = performance.now();
    this.lastInputAt = now;
    this.nextBlinkAt = now + 2200 + Math.random() * 2400;
    this.scheduleNextIdleAction(now);
  }

  // ---- Dynamic Appearance / Outfit / Layer / Action APIs (Character-Creator Ready) ----

  public getAppearance(): CompanionAppearanceSpec {
    return this.appearance;
  }

  public getOutfit(): CompanionOutfitStyle {
    return { ...this.outfit };
  }

  public setOutfit(patch: Partial<CompanionOutfitStyle>): void {
    this.outfit = { ...this.outfit, ...patch };
  }

  public setAppearance(
    appearance: CompanionAppearanceSpec,
    resolvedSprites?: Record<string, string>,
  ): void {
    this.releaseSprites();
    this.appearance = appearance;
    this.appearanceLayers = (appearance.layers ?? []).map((layer) => ({
      ...layer,
      transform: layer.transform ? { ...layer.transform } : undefined,
      stateSprites: layer.stateSprites ? { ...layer.stateSprites } : undefined,
    }));
    this.loadInitialLayerOverrides(appearance.layerOverrides);
    this.outfit = { ...appearance.outfit };
    this.rig = { ...DEFAULT_RIG_CONFIG, ...(appearance.rig ?? {}) };
    this.spriteUrls = {};
    for (const [key, value] of Object.entries(resolvedSprites ?? appearance.sprites)) {
      if (typeof value === 'string' && value.trim()) {
        this.spriteUrls[key] = value;
      }
    }
  }

  /** Registers or replaces a sprite URL at runtime (e.g., when equipping a new paper-doll part). */
  public setSpriteUrl(spriteKey: string, url: string): void {
    const prev = this.spriteCache.get(spriteKey);
    if (prev) {
      prev.src = '';
      this.spriteCache.delete(spriteKey);
    }
    this.spriteUrls[spriteKey] = url;
  }

  /** Returns the current ordered descriptor list of every built-in and appearance layer. */
  public getLayerList(): CompanionLayerDescriptor[] {
    const items: CompanionLayerDescriptor[] = [];
    const hasCustomBody = this.hasCustomBodyLayer();

    const pushDesc = (
      id: string,
      slot: CompanionLayerSlot,
      pass: CompanionRenderPass,
      zIndex: number,
      visible: boolean,
      builtin: boolean,
      spriteKey?: string,
      baseTransform?: CompanionLayerTransform,
    ) => {
      const ov = this.layerOverrides.get(id);
      items.push({
        id,
        slot,
        pass: ov?.pass ?? pass,
        zIndex: ov?.zIndex ?? zIndex,
        visible: ov?.visible ?? visible,
        builtin,
        spriteKey,
        transform: mergeTransforms(baseTransform, ov?.transform),
      });
    };

    if (!hasCustomBody) {
      pushDesc(BUILTIN_LAYER_IDS.body, 'body', 'body', DEFAULT_LAYER_Z.body, true, true, 'idle');
    }
    pushDesc(BUILTIN_LAYER_IDS.blush, 'blush', 'body', DEFAULT_LAYER_Z.blush, true, true);
    if (this.appearance.drawCustomFace) {
      pushDesc(BUILTIN_LAYER_IDS.customFace, 'face', 'body', DEFAULT_LAYER_Z.face, true, true);
    }

    for (const layer of this.appearanceLayers) {
      pushDesc(
        layer.id,
        layer.slot,
        layer.pass,
        layer.zIndex,
        layer.visible !== false,
        false,
        layer.spriteKey,
        layer.transform,
      );
    }

    const splitArms = this.appearance.splitArmLayers !== false;
    pushDesc(
      BUILTIN_LAYER_IDS.leftSleeve,
      splitArms ? 'leftSleeve' : 'leftArm',
      'foreground',
      DEFAULT_LAYER_Z.leftSleeve,
      true,
      true,
    );
    pushDesc(
      BUILTIN_LAYER_IDS.rightSleeve,
      splitArms ? 'rightSleeve' : 'rightArm',
      'foreground',
      DEFAULT_LAYER_Z.rightSleeve,
      true,
      true,
    );
    if (splitArms) {
      pushDesc(
        BUILTIN_LAYER_IDS.leftHand,
        'leftHand',
        'foreground',
        DEFAULT_LAYER_Z.leftHand,
        true,
        true,
      );
      pushDesc(
        BUILTIN_LAYER_IDS.rightHand,
        'rightHand',
        'foreground',
        DEFAULT_LAYER_Z.rightHand,
        true,
        true,
      );
    }

    return items.sort((a, b) => {
      if (a.pass !== b.pass) return a.pass === 'body' ? -1 : 1;
      return a.zIndex - b.zIndex;
    });
  }

  /** Reorders ANY component (built-in, paper-doll appearance layer, or action layer) by ID. */
  public setLayerOrder(id: string, zIndex: number, pass?: CompanionRenderPass): void {
    const prev = this.layerOverrides.get(id) ?? {};
    this.layerOverrides.set(id, {
      ...prev,
      zIndex,
      ...(pass !== undefined ? { pass } : {}),
    });
  }

  /** Shows or hides ANY component by ID. */
  public setLayerVisible(id: string, visible: boolean): void {
    const prev = this.layerOverrides.get(id) ?? {};
    this.layerOverrides.set(id, { ...prev, visible });
  }

  /** Adjusts offset, scale, rotation, or alpha on ANY component by ID. */
  public setLayerTransform(id: string, transform: Partial<CompanionLayerTransform>): void {
    const prev = this.layerOverrides.get(id) ?? {};
    this.layerOverrides.set(id, {
      ...prev,
      transform: { ...(prev.transform ?? {}), ...transform },
    });
  }

  /** Adds or updates a declarative paper-doll appearance layer. */
  public upsertAppearanceLayer(layer: CompanionAppearanceLayer): void {
    const copy: CompanionAppearanceLayer = {
      ...layer,
      transform: layer.transform ? { ...layer.transform } : undefined,
      stateSprites: layer.stateSprites ? { ...layer.stateSprites } : undefined,
    };
    const idx = this.appearanceLayers.findIndex((l) => l.id === copy.id);
    if (idx >= 0) {
      this.appearanceLayers[idx] = copy;
    } else {
      this.appearanceLayers.push(copy);
    }
  }

  /** Removes a declarative paper-doll appearance layer by ID. */
  public removeAppearanceLayer(id: string): void {
    const idx = this.appearanceLayers.findIndex((l) => l.id === id);
    if (idx >= 0) {
      this.appearanceLayers.splice(idx, 1);
    }
  }

  /**
   * One-call paper-doll slot equip/unequip (e.g. `replaceSlotLayer('outfit', newOutfit)`
   * or `replaceSlotLayer('headwear', null)`).
   */
  public replaceSlotLayer(slot: CompanionLayerSlot, layer: CompanionAppearanceLayer | null): void {
    this.appearanceLayers = this.appearanceLayers.filter((l) => l.slot !== slot);
    if (layer) {
      this.upsertAppearanceLayer({ ...layer, slot });
    }
  }

  /** Restores layer ordering, visibility, and transforms back to `appearance.layerOverrides`. */
  public resetLayerOverrides(): void {
    this.loadInitialLayerOverrides(this.appearance.layerOverrides);
  }

  public setMoodTiers(tiers: CompanionMoodTierSpec[]): void {
    this.moodTiers = [...tiers].sort((a, b) => a.tier - b.tier);
    this.currentTier = 0;
  }

  public registerAction(action: CompanionActionModule): void {
    const idx = this.actions.findIndex((a) => a.id === action.id);
    if (idx >= 0) {
      if (this.activeExclusiveAction?.id === action.id && this.lastLayout) {
        this.stopExclusiveAction(this.buildRuntimeView(this.lastLayout, performance.now()));
      }
      this.actions[idx].dispose?.();
      this.actions[idx] = action;
    } else {
      this.actions.push(action);
    }
  }

  public unregisterAction(id: string): void {
    const idx = this.actions.findIndex((a) => a.id === id);
    if (idx < 0) return;
    if (this.activeExclusiveAction?.id === id && this.lastLayout) {
      this.stopExclusiveAction(this.buildRuntimeView(this.lastLayout, performance.now()));
    }
    this.actions[idx].dispose?.();
    this.actions.splice(idx, 1);
  }

  public triggerAction(kind: CompanionActionKind, durationMs?: number): boolean {
    return this.onAction({ kind, durationMs, now: performance.now() });
  }

  // ---- CompanionRenderer Lifecycle & Host Hooks ----

  public releaseSprites(): void {
    for (const img of this.spriteCache.values()) {
      img.src = '';
    }
    this.spriteCache.clear();
  }

  public dispose(): void {
    for (const action of this.actions) {
      action.dispose?.();
    }
    this.activeExclusiveAction = null;
    this.releaseSprites();
  }

  public onPrivacyModeChanged(active: boolean): void {
    this.privacyMode = Boolean(active);
    if (this.privacyMode && this.activeExclusiveAction && this.lastLayout) {
      this.stopExclusiveAction(this.buildRuntimeView(this.lastLayout, performance.now()));
    }
  }

  public onPrivacyTyping(): void {
    this.privacyTypingAt = performance.now();
    this.lastInputAt = this.privacyTypingAt;
  }

  public resetLeftHandForMouse(): void {
    this.leftHand.heldVks.clear();
  }

  public onMouseAction(now: number = performance.now()): void {
    this.lastMouseActionAt = now;
    this.lastInputAt = now;
    if (this.activeExclusiveAction?.kind === 'idle' && this.lastLayout) {
      this.stopExclusiveAction(this.buildRuntimeView(this.lastLayout, now));
      this.scheduleNextIdleAction(now);
    }
  }

  public getHandBusyState(now: number): { leftHeld: number; rightHeld: number; rightBusy: boolean } {
    const leftHeld = this.leftHand.heldVks.size;
    const rightHeld = this.rightHand.heldVks.size;
    const rightBusy = rightHeld > 0 || now < this.rightHand.activeUntil;
    return { leftHeld, rightHeld, rightBusy };
  }

  public triggerTailPreview(pt: { x: number; y: number }, layout: CompanionLayout): void {
    const now = performance.now();
    this.lastLayout = layout;
    this.rightHand.tx = pt.x;
    this.rightHand.ty = pt.y;
    this.rightHand.squash = 1;
    this.rightHand.activeUntil = now + 220;
    this.lastInputAt = now;
  }

  public onKeyDown(
    vk: number,
    keyPt: { x: number; y: number },
    layout: CompanionLayout,
    repeat = false,
    _useTail = false,
  ): void {
    const now = performance.now();
    this.lastLayout = layout;
    this.lastInputAt = now;

    if (!repeat) {
      this.keyTimestamps.push(now);
    }

    if (this.activeExclusiveAction?.kind === 'idle') {
      this.stopExclusiveAction(this.buildRuntimeView(layout, now));
      this.scheduleNextIdleAction(now);
    }

    const useLeft = keyPt.x < layout.kbCenterX;
    const hand = useLeft ? this.leftHand : this.rightHand;
    hand.heldVks.add(vk);
    hand.tx = keyPt.x;
    hand.ty = keyPt.y;
    hand.squash = 1.0;
    hand.activeUntil = now + 180;
  }

  public onKeyUp(vk: number): void {
    this.leftHand.heldVks.delete(vk);
    this.rightHand.heldVks.delete(vk);
  }

  public triggerSleepDemo(): void {
    this.onAction({ kind: 'sleep', now: performance.now() });
  }

  public onAction(event: CompanionActionEvent): boolean {
    const runtime = this.lastLayout ? this.buildRuntimeView(this.lastLayout, event.now) : null;
    let handled = false;

    for (const action of this.actions) {
      if (!action.triggers?.includes(event.kind)) continue;
      if (action.kind === 'overlay' || action.kind === 'ambient') {
        if (runtime) action.onStart?.(runtime, event);
        handled = true;
        continue;
      }
      if (runtime) {
        if (action.canStart && !action.canStart(runtime)) continue;
        this.startExclusiveAction(action, runtime, event);
        handled = true;
        break;
      }
    }

    if (event.kind === 'wake' && this.activeExclusiveAction && runtime) {
      this.stopExclusiveAction(runtime);
      this.scheduleNextIdleAction(event.now);
      handled = true;
    }

    return handled;
  }

  public onInteraction(event: CompanionInteractionEvent): boolean {
    this.lastInteraction = event;
    this.lastInputAt = event.now;
    const runtime = this.lastLayout ? this.buildRuntimeView(this.lastLayout, event.now) : null;
    if (!runtime) return false;

    let handled = false;
    for (const action of this.actions) {
      if (!action.interactionKinds?.includes(event.kind)) continue;
      if (action.kind === 'overlay' || action.kind === 'ambient') {
        action.onStart?.(runtime, event);
      } else {
        if (action.canStart && !action.canStart(runtime)) continue;
        this.startExclusiveAction(action, runtime, event);
        handled = true;
        break;
      }
    }
    return handled;
  }

  public onDragState(event: CompanionDragEvent): void {
    this.dragging = event.dragging;
    this.lastDragEvent = event;
    if (event.dragging) {
      this.lastInputAt = event.now;
    }
  }

  public onGamepadState(state: GamepadInputState): void {
    this.lastGamepad = state;
  }

  public onTabletState(state: CompanionTabletState): void {
    this.lastTablet = state;
  }

  public onTreatState(state: CompanionTreatState): void {
    this.lastTreat = state;
  }

  public getDesiredFrameMs(now: number = performance.now()): number {
    const idleMs = Math.max(0, now - this.lastInputAt);
    const blinking = now < this.blinkEndAt || this.blinkAmount > 0.05;
    let desired = idleMs >= 3500 && !blinking && !this.activeExclusiveAction ? 90 : 66;
    const tierSpec = this.getCurrentTierSpec();
    if (tierSpec?.frameMs && this.isTypingRecently(now)) {
      desired = Math.min(desired, tierSpec.frameMs);
    }
    if (this.isTypingRecently(now) || this.isMousingRecently(now)) {
      desired = Math.min(desired, 24);
    }
    const runtime =
      this.lastRuntimeView ?? (this.lastLayout ? this.buildRuntimeView(this.lastLayout, now) : null);
    if (runtime) {
      if (this.activeExclusiveAction?.getDesiredFrameMs) {
        const ms = this.activeExclusiveAction.getDesiredFrameMs(runtime, now);
        if (typeof ms === 'number' && ms > 0) desired = Math.min(desired, ms);
      }
      for (const action of this.actions) {
        if (action.kind !== 'ambient' && action.kind !== 'overlay') continue;
        const ms = action.getDesiredFrameMs?.(runtime, now);
        if (typeof ms === 'number' && ms > 0) desired = Math.min(desired, ms);
      }
    }
    return Math.max(16, Math.round(desired));
  }

  public getPerfStats(): CompanionPerfStats {
    const activeActions =
      (this.activeExclusiveAction ? 1 : 0) +
      this.actions.filter((a) => a.kind === 'ambient' || a.kind === 'overlay').length;
    return {
      layerCount: this.lastLayerCount || this.getLayerList().length,
      activeActions,
      tier: this.currentTier,
    };
  }

  public getActiveMoodInfo(privacyMode = false, petEnergy = 0): CompanionActiveMoodInfo {
    if (privacyMode || this.privacyMode) {
      return {
        mode: 'privacy',
        tier: 0,
        expressionId: 'shy',
        idleActivity: 'none',
        label: this.privacyLabel,
      };
    }
    if (this.activeExclusiveAction) {
      return {
        mode: this.activeExclusiveAction.kind,
        tier: 0,
        expressionId: this.activeExclusiveAction.id,
        idleActivity: this.activeExclusiveAction.id,
        label: this.activeExclusiveAction.label,
      };
    }
    if (petEnergy > 0.35) {
      return {
        mode: 'happy',
        tier: 0,
        expressionId: 'happy',
        idleActivity: 'none',
        label: this.happyLabel,
      };
    }
    const spec = this.getCurrentTierSpec();
    if (spec) {
      return {
        mode: spec.id,
        tier: spec.tier,
        expressionId: spec.spriteKey ?? spec.id,
        idleActivity: 'none',
        label: spec.label,
      };
    }
    return {
      mode: 'idle',
      tier: 0,
      expressionId: 'idle',
      idleActivity: 'none',
      label: this.defaultIdleLabel,
    };
  }

  // ---- Per-Frame Update & Unified Pass+zIndex Rendering ----

  public update(dt: number, now: number, layout: CompanionLayout): void {
    this.lastLayout = layout;
    this.lastDt = dt;
    this.privacyMode = layout.privacyMode;
    this.breathPhase = (this.breathPhase + dt * 2.15) % (Math.PI * 2);

    const windowMs = 2000;
    while (this.keyTimestamps.length > 0 && now - this.keyTimestamps[0] > windowMs) {
      this.keyTimestamps.shift();
    }
    const instRate = this.keyTimestamps.length / (windowMs / 1000);
    this.typingRate += (instRate - this.typingRate) * (1 - Math.exp(-5.5 * dt));
    const targetEnergy = Math.min(1, this.typingRate / 9.0);
    this.typingEnergy += (targetEnergy - this.typingEnergy) * (1 - Math.exp(-6.0 * dt));
    this.updateMoodTier();

    if (now >= this.nextBlinkAt) {
      this.blinkEndAt = now + 130;
      this.nextBlinkAt = now + 2600 + Math.random() * 3400;
    }
    const targetBlink = now < this.blinkEndAt ? 1 : 0;
    this.blinkAmount += (targetBlink - this.blinkAmount) * (1 - Math.exp(-26 * dt));

    const placement = this.resolvePlacement(layout);
    const isMousing = this.isMousingRecently(now, layout);
    const isTyping = this.isTypingRecently(now);
    const targetShift = isMousing
      ? isTyping
        ? placement.mouseShiftTyping
        : placement.mouseShiftIdle
      : isTyping
        ? Math.sin(now * 0.004) * placement.typingShiftAmp * Math.min(1, this.typingEnergy * 1.2)
        : 0;
    this.shiftX += (targetShift - this.shiftX) * (1 - Math.exp(-6.5 * dt));

    const tierBlush = this.getCurrentTierSpec()?.blush ?? 0;
    const targetBlush = this.privacyMode
      ? 0.9
      : Math.max(tierBlush, Math.min(1, layout.petEnergy * 0.85));
    this.blushLevel += (targetBlush - this.blushLevel) * (1 - Math.exp(-4.0 * dt));

    const runtime = this.buildRuntimeView(layout, now);
    this.lastRuntimeView = runtime;
    this.cachedRenderFrame = null;
    if (this.activeExclusiveAction) {
      const keepRunning = this.activeExclusiveAction.update?.(runtime, dt, now);
      if (keepRunning === false) {
        this.stopExclusiveAction(runtime);
        this.scheduleNextIdleAction(now);
      }
    } else if (!this.privacyMode && !isTyping && !isMousing && now >= this.nextIdleActionAt) {
      this.tryStartAutonomousIdle(runtime, now);
    }

    for (const action of this.actions) {
      if (action.kind !== 'ambient' && action.kind !== 'overlay') continue;
      action.update?.(runtime, dt, now);
    }

    const armOverride = this.activeExclusiveAction?.getArmTargets?.(runtime, now) ?? null;
    this.updateArmTargets(runtime, layout, now, armOverride, dt);
  }

  public renderBody(
    ctx: CanvasRenderingContext2D,
    now: number,
    layout: CompanionLayout,
    _peekAmount = 0,
  ): void {
    this.renderPass(ctx, 'body', this.lastDt, now, layout);
  }

  public renderForeground(
    ctx: CanvasRenderingContext2D,
    dt: number,
    now: number,
    layout: CompanionLayout,
  ): void {
    this.renderPass(ctx, 'foreground', dt, now, layout);
  }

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

  // ---- Unified Pass + zIndex Render Pipeline ----

  private ensureFramePlan(dt: number, now: number, layout: CompanionLayout) {
    if (this.cachedRenderFrame && this.cachedRenderFrame.now === now) {
      return this.cachedRenderFrame;
    }
    this.lastLayout = layout;
    const runtime = this.buildRuntimeView(layout, now);
    this.lastRuntimeView = runtime;
    const bodyDelta = this.mergeBodyTransforms(runtime, now);
    const tierSpec = this.getCurrentTierSpec();
    const bobAmp = tierSpec?.bobAmp ?? this.rig.breathAmp;
    const breathY = Math.sin(this.breathPhase) * bobAmp;
    const pivotX = runtime.charX + (bodyDelta.offsetX ?? 0);
    const pivotY = runtime.charY + breathY + (bodyDelta.offsetY ?? 0);

    const allEntries = this.collectRenderEntries(runtime, dt, now, layout);
    const bodyEntries: ResolvedRenderEntry[] = [];
    const fgEntries: ResolvedRenderEntry[] = [];
    for (const entry of allEntries) {
      if (entry.pass === 'body') bodyEntries.push(entry);
      else fgEntries.push(entry);
    }
    const cmp = (a: ResolvedRenderEntry, b: ResolvedRenderEntry) =>
      a.zIndex !== b.zIndex ? a.zIndex - b.zIndex : a.order - b.order;
    bodyEntries.sort(cmp);
    fgEntries.sort(cmp);
    this.lastLayerCount = bodyEntries.length + fgEntries.length;

    this.cachedRenderFrame = {
      now,
      runtime,
      bodyDelta,
      pivotX,
      pivotY,
      bodyEntries,
      fgEntries,
    };
    return this.cachedRenderFrame;
  }

  private renderPass(
    ctx: CanvasRenderingContext2D,
    pass: CompanionRenderPass,
    dt: number,
    now: number,
    layout: CompanionLayout,
  ): void {
    const frame = this.ensureFramePlan(dt, now, layout);
    const { runtime, bodyDelta, pivotX, pivotY } = frame;
    const entries = pass === 'body' ? frame.bodyEntries : frame.fgEntries;

    for (const entry of entries) {
      ctx.save();
      const t = entry.transform;
      if (t?.alpha !== undefined && t.alpha !== 1) {
        ctx.globalAlpha *= Math.max(0, Math.min(1, t.alpha));
      }

      if (entry.isSpriteSpace) {
        const basePivotX = entry.followBodyTransform ? pivotX : runtime.charX;
        const basePivotY = entry.followBodyTransform ? pivotY : runtime.charY;
        ctx.translate(basePivotX + (t?.offsetX ?? 0), basePivotY + (t?.offsetY ?? 0));
        const rot = (entry.followBodyTransform ? bodyDelta.rotateRad ?? 0 : 0) + (t?.rotateRad ?? 0);
        if (rot) ctx.rotate(rot);
        const sx = (entry.followBodyTransform ? bodyDelta.scaleX ?? 1 : 1) * (t?.scaleX ?? 1);
        const sy = (entry.followBodyTransform ? bodyDelta.scaleY ?? 1 : 1) * (t?.scaleY ?? 1);
        if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
        entry.draw(ctx, runtime, now);
      } else {
        if (entry.followBodyTransform) {
          ctx.translate(pivotX, pivotY);
          if (bodyDelta.rotateRad) ctx.rotate(bodyDelta.rotateRad);
          if (bodyDelta.scaleX !== undefined || bodyDelta.scaleY !== undefined) {
            ctx.scale(bodyDelta.scaleX ?? 1, bodyDelta.scaleY ?? 1);
          }
          ctx.translate(-runtime.charX, -runtime.charY);
        }
        if (
          t &&
          ((t.offsetX ?? 0) !== 0 ||
            (t.offsetY ?? 0) !== 0 ||
            (t.scaleX ?? 1) !== 1 ||
            (t.scaleY ?? 1) !== 1 ||
            (t.rotateRad ?? 0) !== 0)
        ) {
          const cx = runtime.charX;
          const cy = runtime.charY - runtime.drawH * 0.5;
          ctx.translate(cx + (t.offsetX ?? 0), cy + (t.offsetY ?? 0));
          if (t.rotateRad) ctx.rotate(t.rotateRad);
          if ((t.scaleX ?? 1) !== 1 || (t.scaleY ?? 1) !== 1) {
            ctx.scale(t.scaleX ?? 1, t.scaleY ?? 1);
          }
          ctx.translate(-cx, -cy);
        }
        entry.draw(ctx, runtime, now);
      }
      ctx.restore();
    }
  }

  private collectRenderEntries(
    runtime: CompanionRuntimeView,
    dt: number,
    now: number,
    layout: CompanionLayout,
  ): ResolvedRenderEntry[] {
    const entries: ResolvedRenderEntry[] = [];
    let order = 0;

    const add = (
      id: string,
      pass: CompanionRenderPass,
      zIndex: number,
      visible: boolean,
      followBodyTransform: boolean,
      isSpriteSpace: boolean,
      baseTransform: CompanionLayerTransform | undefined,
      draw: (ctx: CanvasRenderingContext2D, runtime: CompanionRuntimeView, now: number) => void,
    ) => {
      const ov = this.layerOverrides.get(id);
      if ((ov?.visible ?? visible) === false) return;
      entries.push({
        id,
        pass: ov?.pass ?? pass,
        zIndex: ov?.zIndex ?? zIndex,
        order: order++,
        followBodyTransform: ov?.followBodyTransform ?? followBodyTransform,
        isSpriteSpace,
        transform: mergeTransforms(baseTransform, ov?.transform),
        draw,
      });
    };

    // 1) Default body sprite layer (automatically used unless appearance provides its own `body` slot)
    if (!this.hasCustomBodyLayer()) {
      add(
        BUILTIN_LAYER_IDS.body,
        'body',
        DEFAULT_LAYER_Z.body,
        true,
        true,
        true,
        undefined,
        (ctx, rt) => {
          const img = this.getSprite(rt.expressionState) ?? this.getSprite('idle');
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -rt.drawW * 0.5, -rt.drawH, rt.drawW, rt.drawH);
          } else {
            this.drawPlaceholderCharacter(ctx, rt);
          }
        },
      );
    }

    // 2) Declarative paper-doll appearance layers (`backHair`, `wings`, `body`, `outfit`, `frontHair`, `headwear`, ...)
    for (const layer of this.appearanceLayers) {
      const defaultFollow = layer.pass === 'body';
      if (layer.draw) {
        add(
          layer.id,
          layer.pass,
          layer.zIndex,
          layer.visible !== false,
          layer.followBodyTransform ?? defaultFollow,
          false,
          layer.transform,
          layer.draw,
        );
      } else {
        add(
          layer.id,
          layer.pass,
          layer.zIndex,
          layer.visible !== false,
          layer.followBodyTransform ?? defaultFollow,
          true,
          layer.transform,
          (ctx, rt) => {
            const key = this.resolveAppearanceLayerSpriteKey(layer, rt.expressionState);
            const img = key ? this.getSprite(key) : null;
            if (img && img.complete && img.naturalWidth > 0) {
              ctx.drawImage(img, -rt.drawW * 0.5, -rt.drawH, rt.drawW, rt.drawH);
            } else if (layer.slot === 'body') {
              this.drawPlaceholderCharacter(ctx, rt);
            }
          },
        );
      }
    }

    // 3) Soft blush overlay layer
    if (this.blushLevel > 0.04 && this.appearance.anchors.leftEye && this.appearance.anchors.rightEye) {
      add(
        BUILTIN_LAYER_IDS.blush,
        'body',
        DEFAULT_LAYER_Z.blush,
        true,
        true,
        true,
        undefined,
        (ctx, rt) => {
          const lx = (this.appearance.anchors.leftEye!.x - 0.5) * rt.drawW;
          const rx = (this.appearance.anchors.rightEye!.x - 0.5) * rt.drawW;
          const ly = (this.appearance.anchors.leftEye!.y - 1) * rt.drawH + rt.drawH * 0.055;
          const ry = (this.appearance.anchors.rightEye!.y - 1) * rt.drawH + rt.drawH * 0.055;
          ctx.fillStyle = this.appearance.blushColor ?? 'rgba(248, 128, 148, 0.38)';
          ctx.globalAlpha *= Math.min(0.75, this.blushLevel * 0.72);
          ctx.beginPath();
          ctx.ellipse(lx - 4, ly, 12, 6, 0, 0, Math.PI * 2);
          ctx.ellipse(rx + 4, ry, 12, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        },
      );
    }

    // 4) Optional custom face hook layer
    if (this.appearance.drawCustomFace) {
      const faceDraw = this.appearance.drawCustomFace;
      add(
        BUILTIN_LAYER_IDS.customFace,
        'body',
        DEFAULT_LAYER_Z.face,
        true,
        true,
        false,
        undefined,
        faceDraw,
      );
    }

    // 5) Arm layers (split into `sleeve` @ z=10/11 and `cuff_and_hand` @ z=30/31 by default
    //    so held props @ z=20 tuck naturally between sleeves and gripping chibi hands!)
    const armOverride = this.activeExclusiveAction?.getArmTargets?.(runtime, now) ?? null;
    const placement = this.resolvePlacement(layout);
    const splitArms = this.appearance.splitArmLayers !== false;

    const pushArmLayers = (
      side: 'left' | 'right',
      hand: HandRuntime,
      maxLen: number,
      hidden: boolean,
      targetOverride?: ArmPoseOverride['left'],
    ) => {
      if (hidden) return;
      const shoulder = side === 'left' ? runtime.leftShoulder : runtime.rightShoulder;
      const sleeveId = side === 'left' ? BUILTIN_LAYER_IDS.leftSleeve : BUILTIN_LAYER_IDS.rightSleeve;
      const handId = side === 'left' ? BUILTIN_LAYER_IDS.leftHand : BUILTIN_LAYER_IDS.rightHand;
      const basePass = targetOverride?.pass ?? 'foreground';
      const defaultSleeveZ = side === 'left' ? DEFAULT_LAYER_Z.leftSleeve : DEFAULT_LAYER_Z.rightSleeve;
      const defaultHandZ = side === 'left' ? DEFAULT_LAYER_Z.leftHand : DEFAULT_LAYER_Z.rightHand;

      const explicitPart = targetOverride?.part;
      if (!splitArms || explicitPart === 'full' || explicitPart === 'sleeve_and_cuff') {
        add(
          sleeveId,
          basePass,
          targetOverride?.sleeveZIndex ?? defaultSleeveZ,
          true,
          false,
          false,
          undefined,
          (ctx) => {
            drawStyledArm(
              ctx,
              {
                sx: shoulder.x,
                sy: shoulder.y,
                targetX: hand.x,
                targetY: hand.y,
                side,
                squash: targetOverride?.squash ?? hand.squash,
                maxLen,
                bendOverride: targetOverride?.bendOverride,
                part: explicitPart ?? 'full',
              },
              this.outfit,
              this.rig,
            );
          },
        );
        return;
      }

      if (explicitPart !== 'hand' && explicitPart !== 'cuff_and_hand') {
        add(
          sleeveId,
          basePass,
          targetOverride?.sleeveZIndex ?? defaultSleeveZ,
          true,
          false,
          false,
          undefined,
          (ctx) => {
            drawStyledArm(
              ctx,
              {
                sx: shoulder.x,
                sy: shoulder.y,
                targetX: hand.x,
                targetY: hand.y,
                side,
                squash: targetOverride?.squash ?? hand.squash,
                maxLen,
                bendOverride: targetOverride?.bendOverride,
                part: 'sleeve',
              },
              this.outfit,
              this.rig,
            );
          },
        );
      }

      if (explicitPart !== 'sleeve') {
        add(
          handId,
          basePass,
          targetOverride?.handZIndex ?? defaultHandZ,
          true,
          false,
          false,
          undefined,
          (ctx) => {
            drawStyledArm(
              ctx,
              {
                sx: shoulder.x,
                sy: shoulder.y,
                targetX: hand.x,
                targetY: hand.y,
                side,
                squash: targetOverride?.squash ?? hand.squash,
                maxLen,
                bendOverride: targetOverride?.bendOverride,
                part: explicitPart === 'hand' ? 'hand' : 'cuff_and_hand',
              },
              this.outfit,
              this.rig,
            );
          },
        );
      }
    };

    const leftMaxLen =
      armOverride?.left?.maxLen ??
      (this.isMousingRecently(now, layout)
        ? this.rig.mouseMaxReach + placement.maxMouseReachBonus
        : this.rig.typingMaxReach);
    const rightMaxLen = armOverride?.right?.maxLen ?? this.rig.typingMaxReach;

    pushArmLayers('left', this.leftHand, leftMaxLen, Boolean(armOverride?.hideLeft), armOverride?.left);
    pushArmLayers(
      'right',
      this.rightHand,
      rightMaxLen,
      Boolean(armOverride?.hideRight),
      armOverride?.right,
    );

    // 6) Active action layers (both full `getRenderLayers` items and shorthand hooks)
    for (const action of this.getActiveRenderActions()) {
      const customItems: CompanionRenderItem[] = action.getRenderLayers?.(runtime, now) ?? [];
      for (const item of customItems) {
        add(
          item.id,
          item.pass,
          item.zIndex,
          item.visible !== false,
          item.followBodyTransform ?? false,
          false,
          item.transform,
          item.draw,
        );
      }

      if (action.renderBehindBody) {
        const drawFn = action.renderBehindBody.bind(action);
        add(
          `action:${action.id}:behind`,
          'body',
          action.behindBodyZIndex ?? DEFAULT_LAYER_Z.background,
          true,
          false,
          false,
          undefined,
          drawFn,
        );
      }
      if (action.renderOnBody) {
        const drawFn = action.renderOnBody.bind(action);
        add(
          `action:${action.id}:on-body`,
          'body',
          action.onBodyZIndex ?? DEFAULT_LAYER_Z.bodyFx,
          true,
          false,
          false,
          undefined,
          drawFn,
        );
      }
      if (action.renderForeground) {
        const drawFn = action.renderForeground.bind(action);
        add(
          `action:${action.id}:foreground`,
          'foreground',
          action.foregroundZIndex ?? DEFAULT_LAYER_Z.foregroundFx,
          true,
          false,
          false,
          undefined,
          (ctx, rt, ts) => drawFn(ctx, rt, dt, ts),
        );
      }
    }

    return entries;
  }

  // ---- Internal Helpers ----

  private loadInitialLayerOverrides(raw?: Record<string, CompanionLayerOverride>): void {
    this.layerOverrides.clear();
    if (!raw) return;
    for (const [id, ov] of Object.entries(raw)) {
      if (!ov) continue;
      this.layerOverrides.set(id, {
        ...ov,
        transform: ov.transform ? { ...ov.transform } : undefined,
      });
    }
  }

  private hasCustomBodyLayer(): boolean {
    return this.appearanceLayers.some(
      (l) => l.slot === 'body' || l.id === BUILTIN_LAYER_IDS.body,
    );
  }

  private resolveAppearanceLayerSpriteKey(
    layer: CompanionAppearanceLayer,
    expressionState: string,
  ): string | undefined {
    if (layer.stateSprites) {
      if (layer.stateSprites[expressionState]) return layer.stateSprites[expressionState];
      if (expressionState === 'sleep' && layer.stateSprites.blink) return layer.stateSprites.blink;
      if (expressionState === 'dizzy' && layer.stateSprites.shy) return layer.stateSprites.shy;
      if (layer.stateSprites.idle) return layer.stateSprites.idle;
    }
    return layer.spriteKey;
  }

  private resolvePlacement(layout: CompanionLayout): CompanionLayoutPlacement {
    const key: KeyboardLayoutKey = layout.keyboardLayout ?? (layout.is108 ? '108' : '65');
    return {
      ...DEFAULT_PLACEMENTS[key],
      ...(this.appearance.placement?.[key] ?? {}),
    };
  }

  private getSprite(key: string): HTMLImageElement | null {
    const url = this.spriteUrls[key];
    if (!url) return null;
    let img = this.spriteCache.get(key);
    if (!img) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      this.spriteCache.set(key, img);
    }
    return img;
  }

  private isTypingRecently(now: number): boolean {
    return (
      this.leftHand.heldVks.size > 0 ||
      this.rightHand.heldVks.size > 0 ||
      now < this.leftHand.activeUntil ||
      now < this.rightHand.activeUntil ||
      this.typingRate > 0.35
    );
  }

  private isMousingRecently(now: number, layout?: CompanionLayout): boolean {
    const lastActive = Math.max(this.lastMouseActionAt, layout?.mouseActiveAt ?? -10000);
    return Boolean(layout?.mouseLeft || layout?.mouseRight || now - lastActive < 900);
  }

  private getCurrentTierSpec(): CompanionMoodTierSpec | null {
    if (this.currentTier <= 0) return null;
    return this.moodTiers.find((t) => t.tier === this.currentTier) ?? null;
  }

  private updateMoodTier(): void {
    if (this.moodTiers.length === 0) {
      this.currentTier = 0;
      return;
    }
    for (let i = this.moodTiers.length - 1; i >= 0; i--) {
      const spec = this.moodTiers[i];
      if (spec.tier > this.currentTier && this.typingRate >= spec.enterRate) {
        this.currentTier = spec.tier;
        return;
      }
    }
    const cur = this.getCurrentTierSpec();
    if (cur && this.typingRate < cur.exitRate) {
      let nextTier = 0;
      for (const spec of this.moodTiers) {
        if (spec.tier < cur.tier && this.typingRate >= spec.exitRate) {
          nextTier = spec.tier;
        }
      }
      this.currentTier = nextTier;
    }
  }

  private resolveExpressionState(petEnergy: number, actionOverride?: string | null): string {
    if (this.privacyMode) {
      return this.spriteUrls.shy ? 'shy' : 'idle';
    }
    if (actionOverride) {
      if (this.spriteUrls[actionOverride]) return actionOverride;
      if (actionOverride === 'sleep' && this.spriteUrls.blink) return 'blink';
      if (actionOverride === 'dizzy' && this.spriteUrls.shy) return 'shy';
      return actionOverride;
    }
    if (petEnergy > 0.35 && this.spriteUrls.happy) {
      return 'happy';
    }
    const tierKey = this.getCurrentTierSpec()?.spriteKey;
    if (tierKey && this.spriteUrls[tierKey]) {
      return tierKey;
    }
    if (this.blinkAmount > 0.55 && this.spriteUrls.blink) {
      return 'blink';
    }
    return 'idle';
  }

  private buildRuntimeView(layout: CompanionLayout, now: number): CompanionRuntimeView {
    const placement = this.resolvePlacement(layout);
    const aspect =
      this.appearance.spriteSize.height / Math.max(1, this.appearance.spriteSize.width);
    const drawW = placement.drawW * this.rig.bodyScale;
    const drawH = drawW * aspect;
    const charX = placement.charX + this.shiftX;
    const charY = placement.baseCharY + this.rig.bodyOffsetY;
    const topY = charY - drawH;
    const leftX = charX - drawW * 0.5;

    const toWorld = (pt: { x: number; y: number }): WorldPoint => ({
      x: leftX + pt.x * drawW,
      y: topY + pt.y * drawH,
    });

    const rawLS = toWorld(this.appearance.anchors.leftShoulder);
    const rawRS = toWorld(this.appearance.anchors.rightShoulder);
    const leftShoulder: WorldPoint = {
      x: rawLS.x - this.rig.pivotXSpread,
      y: rawLS.y + this.rig.pivotYOffset,
    };
    const rightShoulder: WorldPoint = {
      x: rawRS.x + this.rig.pivotXSpread,
      y: rawRS.y + this.rig.pivotYOffset,
    };

    const headTop = toWorld(this.appearance.anchors.headTop ?? { x: 0.5, y: 0.12 });
    const mouth = toWorld(this.appearance.anchors.mouth ?? { x: 0.5, y: 0.44 });
    const leftEye = toWorld(this.appearance.anchors.leftEye ?? { x: 0.39, y: 0.36 });
    const rightEye = toWorld(this.appearance.anchors.rightEye ?? { x: 0.61, y: 0.36 });

    const baseView: CompanionRuntimeView = {
      appearance: this.appearance,
      outfit: this.outfit,
      rig: this.rig,
      layout,
      charX,
      charY,
      drawW,
      drawH,
      leftShoulder,
      rightShoulder,
      headTop,
      mouth,
      leftEye,
      rightEye,
      expressionState: 'idle',
      typingRate: this.typingRate,
      typingEnergy: this.typingEnergy,
      currentTier: this.currentTier,
      currentTierSpec: this.getCurrentTierSpec(),
      petEnergy: layout.petEnergy,
      blushLevel: this.blushLevel,
      privacyMode: this.privacyMode,
      peekAmount: layout.peekAmount ?? 0,
      idleMs: Math.max(0, now - this.lastInputAt),
      isTyping: this.isTypingRecently(now),
      isMousing: this.isMousingRecently(now, layout),
      dragging: this.dragging,
      lastDragEvent: this.lastDragEvent,
      lastInteraction: this.lastInteraction,
      lastGamepad: this.lastGamepad,
      lastTablet: this.lastTablet,
      lastTreat: this.lastTreat,
      getSprite: (key) => this.getSprite(key),
      drawArm: (ctx, side, target) => {
        const sh = side === 'left' ? leftShoulder : rightShoulder;
        drawStyledArm(
          ctx,
          {
            sx: sh.x,
            sy: sh.y,
            targetX: target.x,
            targetY: target.y,
            side,
            squash: target.squash ?? 0,
            maxLen: target.maxLen ?? this.rig.typingMaxReach,
            bendOverride: target.bendOverride,
            part: target.part,
          },
          this.outfit,
          this.rig,
        );
      },
    };

    const actionExpr = this.activeExclusiveAction?.getExpressionOverride?.(baseView, now);
    return {
      ...baseView,
      expressionState: this.resolveExpressionState(layout.petEnergy, actionExpr),
    };
  }

  private updateArmTargets(
    runtime: CompanionRuntimeView,
    layout: CompanionLayout,
    now: number,
    override: ArmPoseOverride | null,
    dt: number,
  ): void {
    const smooth = 1 - Math.exp(-18 * dt);
    const squashDecay = Math.exp(-12 * dt);

    let targetLX = runtime.leftShoulder.x - this.rig.idleArmSpread;
    let targetLY = runtime.leftShoulder.y + this.rig.idleArmLen;
    let targetRX = runtime.rightShoulder.x + this.rig.idleArmSpread;
    let targetRY = runtime.rightShoulder.y + this.rig.idleArmLen;

    if (this.privacyMode) {
      const shyBob = now - this.privacyTypingAt < 350 ? Math.sin(now * 0.04) * 3 : 0;
      targetLX = runtime.leftEye.x;
      targetLY = runtime.leftEye.y + 4 + shyBob;
      targetRX = runtime.rightEye.x;
      targetRY = runtime.rightEye.y + 4 - shyBob;
    } else if (override?.left || override?.right) {
      if (override.left) {
        targetLX = override.left.x;
        targetLY = override.left.y;
      }
      if (override.right) {
        targetRX = override.right.x;
        targetRY = override.right.y;
      }
    } else {
      const leftBusy = this.leftHand.heldVks.size > 0 || now < this.leftHand.activeUntil;
      const rightBusy = this.rightHand.heldVks.size > 0 || now < this.rightHand.activeUntil;

      if (this.isMousingRecently(now, layout) && !leftBusy) {
        targetLX = layout.mouseBtnX + this.rig.mouseGripOffsetX;
        targetLY = layout.mouseBtnY + this.rig.mouseGripOffsetY;
      } else if (leftBusy) {
        targetLX = this.leftHand.tx;
        targetLY = this.leftHand.ty;
      } else if (layout.petEnergy > 0.35) {
        const wave = Math.sin(now * 0.01) * 8;
        targetLX = runtime.leftShoulder.x - 28;
        targetLY = runtime.leftShoulder.y - 16 + wave;
      }

      if (rightBusy) {
        targetRX = this.rightHand.tx;
        targetRY = this.rightHand.ty;
      } else if (layout.petEnergy > 0.35) {
        const wave = Math.cos(now * 0.01) * 8;
        targetRX = runtime.rightShoulder.x + 28;
        targetRY = runtime.rightShoulder.y - 16 + wave;
      }
    }

    this.leftHand.x += (targetLX - this.leftHand.x) * smooth;
    this.leftHand.y += (targetLY - this.leftHand.y) * smooth;
    this.rightHand.x += (targetRX - this.rightHand.x) * smooth;
    this.rightHand.y += (targetRY - this.rightHand.y) * smooth;
    this.leftHand.squash *= squashDecay;
    this.rightHand.squash *= squashDecay;
  }

  private startExclusiveAction(
    action: CompanionActionModule,
    runtime: CompanionRuntimeView,
    event?: CompanionActionEvent | CompanionInteractionEvent,
  ): void {
    if (this.activeExclusiveAction && this.activeExclusiveAction.id !== action.id) {
      this.activeExclusiveAction.onStop?.(runtime);
    }
    this.activeExclusiveAction = action;
    action.onStart?.(runtime, event);
  }

  private stopExclusiveAction(runtime: CompanionRuntimeView): void {
    if (!this.activeExclusiveAction) return;
    const prev = this.activeExclusiveAction;
    this.activeExclusiveAction = null;
    prev.onStop?.(runtime);
  }

  private scheduleNextIdleAction(now: number): void {
    const [minMs, maxMs] = this.idleRotationIntervalMs;
    this.nextIdleActionAt = now + minMs + Math.random() * Math.max(0, maxMs - minMs);
  }

  private tryStartAutonomousIdle(runtime: CompanionRuntimeView, now: number): void {
    const candidates = this.actions.filter((a) => {
      if (a.kind !== 'idle') return false;
      if ((a.idleWeight ?? 1) <= 0) return false;
      if (a.minIdleMs !== undefined && runtime.idleMs < a.minIdleMs) return false;
      if (a.canStart && !a.canStart(runtime)) return false;
      return true;
    });
    if (candidates.length === 0) {
      this.scheduleNextIdleAction(now);
      return;
    }
    const totalWeight = candidates.reduce((sum, a) => sum + (a.idleWeight ?? 1), 0);
    let pick = Math.random() * totalWeight;
    let chosen = candidates[candidates.length - 1];
    for (const c of candidates) {
      pick -= c.idleWeight ?? 1;
      if (pick <= 0) {
        chosen = c;
        break;
      }
    }
    this.startExclusiveAction(chosen, runtime);
  }

  private getActiveRenderActions(): CompanionActionModule[] {
    const list: CompanionActionModule[] = [];
    for (const action of this.actions) {
      if (action.kind === 'ambient' || action.kind === 'overlay') {
        list.push(action);
      }
    }
    if (this.activeExclusiveAction) {
      list.push(this.activeExclusiveAction);
    }
    return list;
  }

  private mergeBodyTransforms(runtime: CompanionRuntimeView, now: number): BodyTransformDelta {
    let offsetX = 0;
    let offsetY = 0;
    let rotateRad = 0;
    let scaleX = 1;
    let scaleY = 1;
    for (const action of this.getActiveRenderActions()) {
      const d = action.getBodyTransform?.(runtime, now);
      if (!d) continue;
      offsetX += d.offsetX ?? 0;
      offsetY += d.offsetY ?? 0;
      rotateRad += d.rotateRad ?? 0;
      if (d.scaleX !== undefined) scaleX *= d.scaleX;
      if (d.scaleY !== undefined) scaleY *= d.scaleY;
    }
    return { offsetX, offsetY, rotateRad, scaleX, scaleY };
  }

  private drawPlaceholderCharacter(
    ctx: CanvasRenderingContext2D,
    runtime: CompanionRuntimeView,
  ): void {
    const w = runtime.drawW;
    const h = runtime.drawH;
    const headR = w * 0.24;
    const headY = -h * 0.62;

    ctx.save();
    ctx.fillStyle = this.outfit.sleeveColors[1];
    ctx.strokeStyle = this.outfit.outlineColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-w * 0.23, headY + headR * 0.72, w * 0.46, h * 0.44, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.outfit.handColor;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.outfit.outlineColor;
    const eyeY = headY + headR * 0.06;
    const eyeOff = headR * 0.34;
    if (this.blinkAmount > 0.5 || this.privacyMode) {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-eyeOff, eyeY, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeOff, eyeY, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-eyeOff, eyeY, 4.5, 0, Math.PI * 2);
      ctx.arc(eyeOff, eyeY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = this.outfit.outlineColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, eyeY + 10, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}
