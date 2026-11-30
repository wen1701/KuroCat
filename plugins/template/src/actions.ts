import {
  DEFAULT_LAYER_Z,
  createDizzyAction,
  createHeartBurstAction,
  createSleepAction,
  createTierSparkleAction,
  type ArmPoseOverride,
  type CompanionActionModule,
  type CompanionMoodTierSpec,
  type CompanionRenderItem,
} from '../../kit';

/**
 * 示例：4 段打字节奏状态（可自由改成 0 段、2 段、3 段、4 段或任意 N 段）
 */
export const TEMPLATE_MOOD_TIERS: CompanionMoodTierSpec[] = [
  {
    tier: 1,
    id: 'relaxed',
    label: '悠闲敲键 ⌨️',
    enterRate: 0.5,
    exitRate: 0.2,
    spriteKey: 'idle',
    blush: 0.08,
    bobAmp: 1.5,
    frameMs: 33,
  },
  {
    tier: 2,
    id: 'steady',
    label: '进入状态 ✨',
    enterRate: 3.2,
    exitRate: 2.0,
    spriteKey: 'idle',
    blush: 0.22,
    bobAmp: 2.4,
    frameMs: 26,
  },
  {
    tier: 3,
    id: 'sprint',
    label: '高速输出 ⚡',
    enterRate: 6.2,
    exitRate: 4.5,
    spriteKey: 'happy',
    blush: 0.48,
    bobAmp: 3.5,
    frameMs: 20,
  },
  {
    tier: 4,
    id: 'overdrive',
    label: '超频暴走 🔥',
    enterRate: 9.5,
    exitRate: 7.2,
    spriteKey: 'happy',
    blush: 0.78,
    bobAmp: 4.8,
    frameMs: 16,
  },
];

/**
 * 示例自定义动作模块：捧热茶小憩（完全形象无关，可挂到任意角色上）
 */
export function createTeaSipAction(): CompanionActionModule {
  let startedAt = 0;
  const durationMs = 6500;

  return {
    id: 'tea-sip',
    label: '捧杯喝热茶 🍵',
    kind: 'idle',
    idleWeight: 1.2,
    minIdleMs: 12_000,
    durationMs,

    onStart() {
      startedAt = performance.now();
    },

    update(runtime, _dt, now) {
      if (runtime.privacyMode || runtime.isTyping || runtime.isMousing) return false;
      return now - startedAt < durationMs;
    },

    getExpressionOverride() {
      return 'happy';
    },

    getArmTargets(runtime, now): ArmPoseOverride {
      const t = (now - startedAt) / 1000;
      const sip = Math.sin(t * 2.1) * 5;
      const cupX = runtime.mouth.x;
      const cupY = runtime.mouth.y + 34 + sip;
      return {
        left: { x: cupX - 15, y: cupY, bendOverride: 6 },
        right: { x: cupX + 15, y: cupY, bendOverride: 6 },
      };
    },

    getDesiredFrameMs() {
      return 36;
    },

    // 使用 getRenderLayers 将热茶杯放到 `DEFAULT_LAYER_Z.prop (20)`：
    // 自动夹在左右袖子 (`z=10/11`) 之前、左右手掌 (`z=30/31`) 之后，实现自然双手捧杯！
    getRenderLayers(): CompanionRenderItem[] {
      return [
        {
          id: 'tea-sip:cup',
          slot: 'prop',
          pass: 'foreground',
          zIndex: DEFAULT_LAYER_Z.prop,
          draw(ctx, runtime, now) {
            const t = (now - startedAt) / 1000;
            const sip = Math.sin(t * 2.1) * 5;
            const cupX = runtime.mouth.x;
            const cupY = runtime.mouth.y + 32 + sip;

            ctx.save();
            ctx.translate(cupX, cupY);
            ctx.fillStyle = '#fffaf2';
            ctx.strokeStyle = runtime.outfit.outlineColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-13, -10, 26, 22, 6);
            ctx.fill();
            ctx.stroke();

            // 热气波浪
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1.6;
            for (const ox of [-5, 4]) {
              const lift = (t * 14 + (ox > 0 ? 5 : 0)) % 12;
              ctx.beginPath();
              ctx.moveTo(ox, -13 - lift * 0.4);
              ctx.quadraticCurveTo(ox + 3, -18 - lift * 0.6, ox - 1, -23 - lift * 0.8);
              ctx.stroke();
            }
            ctx.restore();
          },
        },
      ];
    },
  };
}

/**
 * 组合本角色挂载的全部动作模块（公共动作库 + 本角色自定义动作）
 */
export function createTemplateActions(): CompanionActionModule[] {
  return [
    createSleepAction({ minIdleMs: 24_000 }),
    createDizzyAction(),
    createHeartBurstAction({ color: '#ff8fb1' }),
    createTierSparkleAction({ minTier: 3 }),
    createTeaSipAction(),
  ];
}
