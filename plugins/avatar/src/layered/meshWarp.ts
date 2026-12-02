/**
 * 图片部件的网格变形（类 Live2D 贴图拉伸）
 *
 * 在 240×312 sprite space 内定义一个平滑变形场 warpPoint(p)：
 *   - 头宽 / 脸颊 / 下颌：按高度带权重的横向缩放（以脸中线为轴）；
 *   - 颅顶：眼睛以上纵向缩放；脸长：眼睛到下巴纵向缩放，下巴以下逐渐衰减到 0（脖子吸收）；
 *   - 身体（y > 182）完全不动。
 * 同一个变形场作用于底模、头发、五官锚点和配饰位置，保证所有部件始终贴合。
 */

export interface FaceWarpParams {
  /** 头宽倍率 */
  headWidth: number;
  /** 颅顶高度倍率 */
  crown: number;
  /** 脸颊肉感（-1 收 ~ 1 鼓） */
  cheek: number;
  /** 下颌宽度（-1 尖 ~ 1 宽） */
  jaw: number;
  /** 脸长倍率（眼睛到下巴） */
  faceLength: number;
}

export const DEFAULT_FACE_WARP: Readonly<FaceWarpParams> = {
  headWidth: 1,
  crown: 1,
  cheek: 0,
  jaw: 0,
  faceLength: 1,
};

export interface Pt {
  x: number;
  y: number;
}

const CX = 119.5;
const EYE_Y = 114.6;
const CHIN_Y = 154;
const BODY_Y0 = 158;
const BODY_Y1 = 182;

function bump(y: number, c: number, r: number): number {
  const t = (y - c) / r;
  return Math.exp(-t * t);
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function isIdentityWarp(p: FaceWarpParams): boolean {
  return p.headWidth === 1 && p.crown === 1 && p.cheek === 0 && p.jaw === 0 && p.faceLength === 1;
}

/** 变形场：未变形坐标 → 变形后坐标（sprite space） */
export function warpPoint(p: FaceWarpParams, x: number, y: number): Pt {
  // 头部区域权重：身体完全不动
  const head = 1 - smoothstep(BODY_Y0, BODY_Y1, y);
  const sx =
    1 +
    ((p.headWidth - 1) + p.cheek * 0.09 * bump(y, 128, 13) + p.jaw * 0.12 * bump(y, 146, 9)) * head;
  const nx = CX + (x - CX) * sx;

  let ny: number;
  const lowerDelta = (p.faceLength - 1) * (CHIN_Y - EYE_Y);
  if (y <= EYE_Y) {
    ny = EYE_Y - (EYE_Y - y) * p.crown;
  } else if (y <= CHIN_Y) {
    ny = EYE_Y + (y - EYE_Y) * p.faceLength;
  } else {
    ny = y + lowerDelta * (1 - smoothstep(CHIN_Y, BODY_Y1, y));
  }
  return { x: nx, y: ny };
}

/** 反解（拖拽配饰时把屏幕坐标换回未变形坐标），定点迭代 */
export function unwarpPoint(p: FaceWarpParams, x: number, y: number): Pt {
  let u = { x, y };
  for (let i = 0; i < 12; i++) {
    const w = warpPoint(p, u.x, u.y);
    u = { x: u.x + (x - w.x) * 0.9, y: u.y + (y - w.y) * 0.9 };
  }
  return u;
}

/** 局部缩放（用于配饰跟随变形缩放） */
export function localScale(p: FaceWarpParams, x: number, y: number): number {
  const a = warpPoint(p, x - 2, y);
  const b = warpPoint(p, x + 2, y);
  const c = warpPoint(p, x, y - 2);
  const d = warpPoint(p, x, y + 2);
  return Math.sqrt(((b.x - a.x) / 4) * ((d.y - c.y) / 4));
}

/**
 * 把图片（尺寸对应 240×312 sprite space，可为 @2x）按变形场画到 ctx（ctx 已处于 sprite space）。
 * 逐三角形仿射贴图；三角形向外扩 0.35px 以消除接缝。
 */
export function drawWarpedImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  params: FaceWarpParams,
  step = 6,
  spriteW = 240,
  spriteH = 312,
): void {
  if (isIdentityWarp(params)) {
    ctx.drawImage(img, 0, 0, spriteW, spriteH);
    return;
  }
  const cols = Math.ceil(spriteW / step);
  // 身体以下不受变形，直接整块绘制
  const warpRows = Math.ceil(BODY_Y1 / step);
  const grid: Pt[][] = [];
  for (let j = 0; j <= warpRows; j++) {
    const row: Pt[] = [];
    for (let i = 0; i <= cols; i++) row.push(warpPoint(params, i * step, j * step));
    grid.push(row);
  }
  const yCut = warpRows * step;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yCut, spriteW, spriteH - yCut);
  ctx.clip();
  ctx.drawImage(img, 0, 0, spriteW, spriteH);
  ctx.restore();

  for (let j = 0; j < warpRows; j++) {
    for (let i = 0; i < cols; i++) {
      const s00 = { x: i * step, y: j * step };
      const s10 = { x: (i + 1) * step, y: j * step };
      const s01 = { x: i * step, y: (j + 1) * step };
      const s11 = { x: (i + 1) * step, y: (j + 1) * step };
      const d00 = grid[j][i];
      const d10 = grid[j][i + 1];
      const d01 = grid[j + 1][i];
      const d11 = grid[j + 1][i + 1];
      drawTri(ctx, img, s00, s10, s11, d00, d10, d11, spriteW, spriteH);
      drawTri(ctx, img, s00, s11, s01, d00, d11, d01, spriteW, spriteH);
    }
  }
}

function drawTri(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  s0: Pt,
  s1: Pt,
  s2: Pt,
  d0: Pt,
  d1: Pt,
  d2: Pt,
  spriteW: number,
  spriteH: number,
): void {
  // 源三角 → 目标三角 的仿射矩阵
  const den = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
  if (Math.abs(den) < 1e-6) return;
  const a = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / den;
  const b = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / den;
  const c = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / den;
  const d = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / den;
  const e =
    (d0.x * (s1.x * s2.y - s2.x * s1.y) + d1.x * (s2.x * s0.y - s0.x * s2.y) + d2.x * (s0.x * s1.y - s1.x * s0.y)) / den;
  const f =
    (d0.y * (s1.x * s2.y - s2.x * s1.y) + d1.y * (s2.x * s0.y - s0.x * s2.y) + d2.y * (s0.x * s1.y - s1.x * s0.y)) / den;

  // 目标三角形外扩，消除相邻三角形之间的发丝缝
  const mx = (d0.x + d1.x + d2.x) / 3;
  const my = (d0.y + d1.y + d2.y) / 3;
  const grow = (p: Pt): Pt => {
    const dx = p.x - mx;
    const dy = p.y - my;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * 0.35, y: p.y + (dy / len) * 0.35 };
  };
  const g0 = grow(d0);
  const g1 = grow(d1);
  const g2 = grow(d2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(g0.x, g0.y);
  ctx.lineTo(g1.x, g1.y);
  ctx.lineTo(g2.x, g2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0, spriteW, spriteH);
  ctx.restore();
}
