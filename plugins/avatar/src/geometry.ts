import type { FaceAnchorMetrics } from '../../feifei/src/feifeiFaceBuilder';
import type { AvatarSpec } from './types';

/** 与小飞飞立绘一致的 sprite 坐标系 */
export const AVATAR_SPRITE_W = 240;
export const AVATAR_SPRITE_H = 312;

/** 小飞飞面部中心（与 feifeiRenderer.getFeiFeiFaceMetrics 对齐：眼睛 y=114.6、眼距 48） */
export const AVATAR_FACE_CX = 119.5;
export const AVATAR_FACE_CY = 112;

export interface Pt {
  x: number;
  y: number;
}

export interface AvatarHeadGeometry {
  cx: number;
  cy: number;
  halfW: number;
  top: number;
  chinY: number;
  /** 闭合轮廓控制点（Catmull-Rom 平滑） */
  outline: Pt[];
  /** 给定 y 处头部右半宽（近似，用于耳朵/腮红收边） */
  halfWidthAt: (y: number) => number;
  earY: number;
  neckHalfW: number;
}

export interface AvatarAnchors {
  lx: number;
  rx: number;
  ey: number;
  browY: number;
  noseY: number;
  mx: number;
  my: number;
  cheekLx: number;
  cheekRx: number;
  cheekY: number;
}

/**
 * 小飞飞立绘实测（feifei_idle.png 逐像素扫描，数值均为 2.5px 描边的中线）：
 *   - 脸部最宽半宽 48.3px，位于 y≈110；
 *   - 下半脸为偏饱满的超椭圆（p=2.8, q=2）：y 110 → 下巴底 y=154；
 *   - 上半头（头发下的颅骨）按超椭圆补全，颅顶约 y=52（立绘发旋处额头露到 y≈57）。
 * 默认参数（round 脸型）下本函数输出的轮廓与小飞飞逐行误差约 ≤1px。
 */
export const FEIFEI_HEAD_HALF_W = 48.3;
export const FEIFEI_HEAD_WIDEST_Y = 110;
export const FEIFEI_HEAD_LOWER_H = 44;
export const FEIFEI_HEAD_UPPER_H = 58;
/** 小飞飞耳朵中心 y */
export const FEIFEI_EAR_Y = 120;

/** 脸型参数 → 下半脸超椭圆指数 */
export function lowerFaceExponents(face: AvatarSpec['face']): { p: number; q: number } {
  return {
    // 下颌越宽，侧边越晚收（p 越大越方）
    p: 1.6 + face.jaw * 2.4,
    // 下巴越尖，底部越收拢（q 越小越尖）；保留下限防止出现尖刺
    q: Math.max(1.3, 2.2 - face.chin * 1.0),
  };
}

export function computeHeadGeometry(spec: AvatarSpec): AvatarHeadGeometry {
  const cx = AVATAR_FACE_CX;
  const cy = AVATAR_FACE_CY;
  const { skull, face } = spec;
  const halfW = FEIFEI_HEAD_HALF_W * skull.width;
  const wy = FEIFEI_HEAD_WIDEST_Y;
  const top = wy - FEIFEI_HEAD_UPPER_H * skull.crown;
  const lowerH = FEIFEI_HEAD_LOWER_H * face.length;
  const chinY = wy + lowerH;
  const { p, q } = lowerFaceExponents(face);
  const cheekBulge = (face.cheek - 0.5) * 0.12;
  const UPPER_EXP = 2.6;

  const halfWidthAt = (y: number): number => {
    if (y <= top || y >= chinY) return 0;
    if (y <= wy) {
      const v = (wy - y) / (wy - top);
      return halfW * Math.pow(Math.max(0, 1 - Math.pow(v, UPPER_EXP)), 1 / UPPER_EXP);
    }
    const u = (y - wy) / lowerH;
    const base = Math.pow(Math.max(0, 1 - Math.pow(u, p)), 1 / q);
    return halfW * base * (1 + cheekBulge * Math.sin(Math.PI * Math.min(1, u * 1.4)));
  };

  // 致密采样右半轮廓（上半按角度采样保证颅顶圆润，下半按 y 采样）
  const right: Pt[] = [];
  const N_UP = 28;
  for (let i = 1; i <= N_UP; i++) {
    const t = (i / N_UP) * (Math.PI / 2);
    const v = Math.cos(t);
    const y = wy - (wy - top) * v;
    right.push({ x: cx + halfWidthAt(y), y });
  }
  const N_LOW = 32;
  for (let i = 1; i < N_LOW; i++) {
    const t = (i / N_LOW) * (Math.PI / 2);
    const y = wy + lowerH * Math.sin(t);
    right.push({ x: cx + halfWidthAt(y), y });
  }
  const outline: Pt[] = [
    { x: cx, y: top },
    ...right,
    { x: cx, y: chinY },
    ...right
      .slice()
      .reverse()
      .map((pt) => ({ x: 2 * cx - pt.x, y: pt.y })),
  ];

  return {
    cx,
    cy,
    halfW,
    top,
    chinY,
    outline,
    halfWidthAt,
    earY: FEIFEI_EAR_Y + skull.earY,
    neckHalfW: 15 * skull.neck,
  };
}

export function computeAnchors(spec: AvatarSpec, g: AvatarHeadGeometry): AvatarAnchors {
  const len = spec.face.length;
  const half = 24 + spec.eyes.spacing;
  const ey = g.cy + 2.6 + spec.eyes.y;
  const lx = g.cx - half;
  const rx = g.cx + half;
  const my = ey + 20.6 * len + spec.mouth.y + (len - 1) * 6;
  const noseY = ey + 9.6 * (0.5 + len * 0.5) + spec.nose.y;
  const cheekY = ey + 14.2 * len;
  const maxCheek = g.halfWidthAt(cheekY) - 9;
  const cheekOff = Math.min(half + 8.5, maxCheek);
  return {
    lx,
    rx,
    ey,
    browY: ey - 22 * (0.6 + spec.eyes.size * 0.4) - spec.brows.lift,
    noseY,
    mx: g.cx,
    my,
    cheekLx: g.cx - cheekOff,
    cheekRx: g.cx + cheekOff,
    cheekY,
  };
}

/** 转换为小飞飞表情库通用的 FaceAnchorMetrics，可直接驱动 renderCustomFaceSpec */
export function toFaceAnchorMetrics(
  spec: AvatarSpec,
  a: AvatarAnchors,
  gazeX = 0,
  gazeY = 0,
): FaceAnchorMetrics {
  return {
    lx: a.lx,
    rx: a.rx,
    ey: a.ey,
    browY: a.browY,
    mx: a.mx,
    my: a.my,
    noseY: a.noseY,
    cheekLx: a.cheekLx,
    cheekRx: a.cheekRx,
    cheekY: a.cheekY,
    eyeScale: spec.eyes.size,
    ink: '#4a281c',
    softInk: '#6a3e2e',
    skinFill: spec.skull.skin,
    gazeX,
    gazeY,
  };
}

/** 闭合 Catmull-Rom → 三次贝塞尔路径 */
export function traceSmoothClosed(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
  ctx.closePath();
}
