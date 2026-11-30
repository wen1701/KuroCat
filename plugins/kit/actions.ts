import {
  DEFAULT_LAYER_Z,
  type ArmPoseOverride,
  type BodyTransformDelta,
  type CompanionActionModule,
  type CompanionRuntimeView,
} from './types';

/**
 * Reusable idle & demo sleep action (nodding breath + tucked arms + floating watercolor `Zzz`).
 * Works automatically on any character using `headTop` and `layout.kbCenterY`.
 */
export function createSleepAction(options?: {
  minIdleMs?: number;
  idleWeight?: number;
  label?: string;
  bubbleColor?: string;
  zIndex?: number;
}): CompanionActionModule {
  const minIdleMs = options?.minIdleMs ?? 24_000;
  const idleWeight = options?.idleWeight ?? 1;
  const label = options?.label ?? '打瞌睡 Zzz';
  const bubbleColor = options?.bubbleColor ?? '#7a8ec8';
  const onBodyZIndex = options?.zIndex ?? DEFAULT_LAYER_Z.bodyFx;

  let startedAt = 0;

  return {
    id: 'sleep',
    label,
    kind: 'idle',
    triggers: ['sleep', 'doze'],
    minIdleMs,
    idleWeight,
    durationMs: 0, // runs until woken by input
    onBodyZIndex,

    onStart(_runtime) {
      startedAt = performance.now();
    },

    update(runtime) {
      if (runtime.privacyMode || runtime.isTyping || runtime.isMousing || runtime.petEnergy > 0.35) {
        return false;
      }
      return true;
    },

    getExpressionOverride() {
      return 'sleep';
    },

    getBodyTransform(_runtime, now): BodyTransformDelta {
      const elapsed = Math.max(0, (now - startedAt) / 1000);
      const nod = Math.sin(elapsed * 1.45);
      return {
        offsetY: 3.5 + nod * 2.2,
        rotateRad: Math.sin(elapsed * 0.95) * 0.032,
      };
    },

    getArmTargets(runtime, now): ArmPoseOverride {
      const kbY = runtime.layout.kbCenterY - runtime.layout.kbHeight * 0.32;
      const sway = Math.sin((now - startedAt) * 0.0018) * 2.2;
      return {
        left: { x: runtime.charX - 24, y: kbY + sway, bendOverride: 5 },
        right: { x: runtime.charX + 24, y: kbY - sway, bendOverride: 5 },
      };
    },

    getDesiredFrameMs() {
      return 85;
    },

    renderOnBody(ctx, runtime, now) {
      const elapsed = Math.max(0, (now - startedAt) / 1000);
      const baseX = runtime.headTop.x + runtime.drawW * 0.2;
      const baseY = runtime.headTop.y + 8;

      ctx.save();
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) {
        const cycle = (elapsed * 0.48 + i / 3) % 1;
        const alpha = Math.sin(cycle * Math.PI) * 0.85;
        if (alpha <= 0.02) continue;
        const x = baseX + cycle * 22 + Math.sin(cycle * 5 + i) * 4;
        const y = baseY - cycle * 34;
        const scale = 0.72 + cycle * 0.45;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeText('Z', 0, 0);
        ctx.fillStyle = bubbleColor;
        ctx.fillText('Z', 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },
  };
}

/**
 * Reusable dizzy reaction action (triggered by shaking the dragged window or host `'dizzy'` demo).
 * Renders drunken sway + orbiting golden stars around the character's `headTop`.
 */
export function createDizzyAction(options?: {
  durationMs?: number;
  label?: string;
  starColor?: string;
  zIndex?: number;
}): CompanionActionModule {
  const defaultDuration = options?.durationMs ?? 3600;
  const label = options?.label ?? '被晃晕啦 😵‍💫';
  const starColor = options?.starColor ?? '#ffcf56';
  const onBodyZIndex = options?.zIndex ?? DEFAULT_LAYER_Z.bodyFx + 5;

  let startedAt = 0;
  let until = 0;

  return {
    id: 'dizzy',
    label,
    kind: 'reaction',
    triggers: ['dizzy'],
    durationMs: defaultDuration,
    onBodyZIndex,

    onStart(_runtime, event) {
      const now = event?.now ?? performance.now();
      const dur =
        event && 'durationMs' in event && typeof event.durationMs === 'number'
          ? event.durationMs
          : defaultDuration;
      startedAt = now;
      until = Math.max(until, now + dur);
    },

    update(_runtime, _dt, now) {
      return now < until;
    },

    getExpressionOverride() {
      return 'dizzy';
    },

    getBodyTransform(_runtime, now): BodyTransformDelta {
      const t = (now - startedAt) / 1000;
      const env = Math.min(1, (until - now) / 450);
      return {
        offsetX: Math.sin(t * 7.5) * 4.5 * env,
        rotateRad: Math.sin(t * 6.0) * 0.08 * env,
      };
    },

    getDesiredFrameMs() {
      return 20;
    },

    renderOnBody(ctx, runtime, now) {
      const t = (now - startedAt) / 1000;
      const env = Math.max(0, Math.min(1, (until - now) / 450));
      if (env <= 0.01) return;

      const cx = runtime.headTop.x;
      const cy = runtime.headTop.y - 6;
      ctx.save();
      ctx.globalAlpha = env;
      for (let i = 0; i < 3; i++) {
        const ang = t * 4.2 + (i * Math.PI * 2) / 3;
        const sx = cx + Math.cos(ang) * 32;
        const sy = cy + Math.sin(ang) * 9;
        const r = 5.4 + Math.sin(ang) * 1.4;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * 3 + i);
        ctx.fillStyle = starColor;
        ctx.strokeStyle = runtime.outfit.outlineColor;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const outerA = (p * Math.PI * 2) / 5 - Math.PI / 2;
          const innerA = outerA + Math.PI / 5;
          const ox = Math.cos(outerA) * r;
          const oy = Math.sin(outerA) * r;
          const ix = Math.cos(innerA) * (r * 0.45);
          const iy = Math.sin(innerA) * (r * 0.45);
          if (p === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
          ctx.lineTo(ix, iy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
  };
}

/**
 * Reusable joyful heart-burst overlay triggered by petting, tapping, or host `'happy'`/`'boop'`/`'chin'`.
 */
export function createHeartBurstAction(options?: {
  color?: string;
  zIndex?: number;
}): CompanionActionModule {
  const heartColor = options?.color ?? '#ff7fa3';
  const onBodyZIndex = options?.zIndex ?? DEFAULT_LAYER_Z.bodyFx + 2;

  interface HeartParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    bornAt: number;
    lifeMs: number;
  }

  const hearts: HeartParticle[] = [];
  let lastPetSpawnAt = 0;

  const spawn = (runtime: CompanionRuntimeView, count: number, now: number) => {
    for (let i = 0; i < count; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      hearts.push({
        x: runtime.headTop.x + side * (22 + Math.random() * 28),
        y: runtime.headTop.y + 18 + Math.random() * 18,
        vx: side * (8 + Math.random() * 14),
        vy: -28 - Math.random() * 18,
        size: 7 + Math.random() * 4,
        bornAt: now,
        lifeMs: 1100 + Math.random() * 450,
      });
    }
    if (hearts.length > 18) {
      hearts.splice(0, hearts.length - 18);
    }
  };

  return {
    id: 'heart-burst',
    label: '开心爱心 ✨',
    kind: 'overlay',
    triggers: ['happy', 'boop', 'chin'],
    interactionKinds: ['tap', 'pet'],
    onBodyZIndex,

    onStart(runtime, event) {
      spawn(runtime, 3, event?.now ?? performance.now());
    },

    update(runtime, dt, now) {
      if (runtime.petEnergy > 0.45 && now - lastPetSpawnAt > 520) {
        lastPetSpawnAt = now;
        spawn(runtime, 1, now);
      }
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy *= Math.exp(-0.9 * dt);
        if (now - h.bornAt >= h.lifeMs) {
          hearts.splice(i, 1);
        }
      }
    },

    getDesiredFrameMs() {
      return hearts.length > 0 ? 25 : null;
    },

    renderOnBody(ctx, _runtime, now) {
      if (hearts.length === 0) return;
      ctx.save();
      for (const h of hearts) {
        const p = (now - h.bornAt) / h.lifeMs;
        if (p < 0 || p >= 1) continue;
        const alpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
        const s = h.size * (0.75 + 0.35 * Math.sin(p * Math.PI));
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha * 0.9);
        ctx.translate(h.x, h.y);
        ctx.fillStyle = heartColor;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s * 0.9, -s * 0.3, -s * 0.5, -s * 1.1, 0, -s * 0.42);
        ctx.bezierCurveTo(s * 0.5, -s * 1.1, s * 0.9, -s * 0.3, 0, s * 0.35);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  };
}

/**
 * Ambient sparkle overlay that automatically reacts to arbitrary mood tier counts (2, 3, 4, N tiers).
 * Emits rising rhythm sparkles once typing reaches `minTier`.
 */
export function createTierSparkleAction(options?: {
  minTier?: number;
  colors?: readonly string[];
  zIndex?: number;
}): CompanionActionModule {
  const minTier = options?.minTier ?? 3;
  const colors = options?.colors ?? ['#ffd166', '#ff8fb1', '#7bdff2', '#c8b6ff'];
  const behindBodyZIndex = options?.zIndex ?? DEFAULT_LAYER_Z.background;

  interface Spark {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    color: string;
    bornAt: number;
    lifeMs: number;
  }

  const sparks: Spark[] = [];
  let lastEmitAt = 0;

  return {
    id: 'tier-sparkle',
    label: '连击火花',
    kind: 'ambient',
    behindBodyZIndex,

    update(runtime, dt, now) {
      if (runtime.currentTier >= minTier && runtime.isTyping && !runtime.privacyMode) {
        const interval = Math.max(90, 260 - (runtime.currentTier - minTier) * 55);
        if (now - lastEmitAt >= interval) {
          lastEmitAt = now;
          const side = Math.random() < 0.5 ? -1 : 1;
          sparks.push({
            x: runtime.charX + side * (runtime.drawW * (0.28 + Math.random() * 0.16)),
            y: runtime.headTop.y + runtime.drawH * (0.12 + Math.random() * 0.3),
            vx: side * (14 + Math.random() * 18),
            vy: -26 - Math.random() * 24,
            r: 3.5 + Math.random() * 3.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            bornAt: now,
            lifeMs: 650 + Math.random() * 320,
          });
          if (sparks.length > 24) sparks.splice(0, sparks.length - 24);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (now - sp.bornAt >= sp.lifeMs) {
          sparks.splice(i, 1);
        }
      }
    },

    getDesiredFrameMs() {
      return sparks.length > 0 ? 22 : null;
    },

    renderBehindBody(ctx, _runtime, now) {
      if (sparks.length === 0) return;
      ctx.save();
      for (const sp of sparks) {
        const p = (now - sp.bornAt) / sp.lifeMs;
        if (p < 0 || p >= 1) continue;
        const alpha = (1 - p) * 0.92;
        const r = sp.r * (1 - p * 0.35);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  };
}
