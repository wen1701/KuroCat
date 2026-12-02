/**
 * 小飞飞捏人系统 —— 发型层
 *
 * 发型拆为 5 个可独立组合的部件：
 *   后发 back（画在头后）→ 发冠 cap + 刘海 bangs（盖住颅顶，额头用「发际线窗口」挖空）
 *   → 侧发 sides（耳前）→ 发饰 accessory（最上层）
 *
 * 小飞飞默认发型的发际线、发冠外沿、侧发位置与发色均按 feifei_idle.png 实测：
 *   发冠外沿半宽 ≈ 60（x 59.5~179.5）、发顶 y≈27；发旋偏右 x≈132，额头三角露到 y≈57；
 *   左侧刘海压到 y≈77~89，右侧斜扫到 y≈86；耳前碎发垂到 (80,141)；发色 #a06a4d。
 */
import type { AvatarAnchors, AvatarHeadGeometry, Pt } from './geometry';
import type { AvatarBangsStyle, AvatarSpec } from './types';

// ---------------------------------------------------------------------------
// color helpers（与 renderer 保持一致的小工具，避免循环依赖）
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function mix(hex: string, target: string, t: number, alpha = 1): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

function lightness(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** 发丝描线色：发色向深可可色压暗（小飞飞 #a06a4d → ≈#6b402e，实测 #75452a） */
function hairInk(color: string): string {
  return mix(color, '#2a1208', lightness(color) > 0.75 ? 0.55 : 0.45);
}

const BOW_INK = '#8a5a3e';

// ---------------------------------------------------------------------------
// frame: 归一化坐标  u = (x - cx) / halfW,  v = (y - skullTop) / (eyeY - skullTop)
// ---------------------------------------------------------------------------

export interface HairFrame {
  cx: number;
  halfW: number;
  top: number;
  L: number;
  capTop: number;
  capHW: number;
  capWideY: number;
  capSideY: number;
  /** 盘发 / 丸子 / 发饰的顶部锚点 */
  crownY: number;
  toPt: (u: number, v: number) => Pt;
}

export function computeHairFrame(spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): HairFrame {
  const h = spec.hair;
  const L = a.ey - g.top;
  const vol = h.volume;
  const capHW = g.halfW * (h.cap === 'sleek' ? 1 + 0.12 * vol : 1 + 0.24 * vol);
  const lift = h.cap === 'updo' ? 25 : h.cap === 'round' ? 13 : 5;
  const capTop = g.top - lift * vol * spec.skull.crown;
  const capWideY = g.top + 0.62 * L;
  return {
    cx: g.cx,
    halfW: g.halfW,
    top: g.top,
    L,
    capTop,
    capHW,
    capWideY,
    capSideY: capWideY + 14,
    crownY: capTop,
    toPt: (u, v) => ({ x: g.cx + u * g.halfW, y: g.top + v * L }),
  };
}

/** 发型最高点（含发饰），供取景框使用 */
export function getHairTop(spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): number {
  if (spec.hair.cap === 'none' && spec.hair.back !== 'bun' && spec.hair.accessory !== 'bow') return g.top;
  const f = computeHairFrame(spec, g, a);
  let top = spec.hair.cap === 'none' ? g.top : spec.hair.cap === 'updo' ? f.capTop - 13 : f.capTop;
  if (spec.hair.back === 'bun') top = Math.min(top, f.capTop - 14 * spec.hair.volume);
  if (spec.hair.accessory === 'bow') top = Math.min(top, bowCenterY(f) - 26 * spec.hair.accessorySize);
  return top;
}

// ---------------------------------------------------------------------------
// path helpers
// ---------------------------------------------------------------------------

function traceSmoothOpen(ctx: CanvasRenderingContext2D, pts: Pt[], moveTo = true): void {
  if (moveTo) ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
}

// ---------------------------------------------------------------------------
// bangs (hairline) definitions
// ---------------------------------------------------------------------------

interface BangsDef {
  /** 太阳穴处发际线 v */
  temple: number;
  /** 发旋 / 分缝默认位置（u） */
  part: number;
  /** 发际线内点（u, v），从左到右 */
  pts: Array<[number, number]>;
}

const BANGS: Record<Exclude<AvatarBangsStyle, never>, BangsDef> = {
  // 小飞飞实测（top=52, eyeY=114.6）
  swept: {
    temple: 0.543,
    part: 0.26,
    pts: [
      [-0.88, 0.511],
      [-0.797, 0.591],
      [-0.694, 0.447],
      [-0.549, 0.495],
      [-0.404, 0.415],
      [-0.197, 0.399],
      [-0.031, 0.335],
      [0.135, 0.224],
      [0.259, 0.08],
      [0.383, 0.24],
      [0.507, 0.383],
      [0.631, 0.431],
      [0.756, 0.527],
      [0.859, 0.591],
    ],
  },
  straight: {
    temple: 0.56,
    part: 0,
    pts: [
      [-0.88, 0.52],
      [-0.76, 0.6],
      [-0.64, 0.53],
      [-0.5, 0.61],
      [-0.33, 0.55],
      [-0.17, 0.62],
      [0, 0.56],
      [0.17, 0.62],
      [0.33, 0.55],
      [0.5, 0.61],
      [0.64, 0.53],
      [0.76, 0.6],
      [0.88, 0.52],
    ],
  },
  side: {
    temple: 0.56,
    part: -0.42,
    pts: [
      [-0.86, 0.48],
      [-0.72, 0.33],
      [-0.56, 0.17],
      [-0.42, 0.06],
      [-0.25, 0.2],
      [-0.05, 0.33],
      [0.15, 0.43],
      [0.35, 0.5],
      [0.55, 0.57],
      [0.7, 0.62],
      [0.8, 0.68],
      [0.88, 0.6],
    ],
  },
  curtain: {
    temple: 0.6,
    part: 0,
    pts: [
      [-0.86, 0.6],
      [-0.72, 0.52],
      [-0.54, 0.38],
      [-0.34, 0.22],
      [-0.14, 0.09],
      [0, 0.04],
      [0.14, 0.09],
      [0.34, 0.22],
      [0.54, 0.38],
      [0.72, 0.52],
      [0.86, 0.6],
    ],
  },
  none: {
    temple: 0.5,
    part: 0,
    pts: [
      [-0.84, 0.42],
      [-0.6, 0.2],
      [-0.3, 0.08],
      [0, 0.05],
      [0.3, 0.08],
      [0.6, 0.2],
      [0.84, 0.42],
    ],
  },
};

/** 发际线（含两端太阳穴点），从左到右 */
function hairlinePoints(spec: AvatarSpec, g: AvatarHeadGeometry, f: HairFrame): Pt[] {
  const def = BANGS[spec.hair.bangs];
  const len = spec.hair.bangsLength;
  const vMin = Math.min(...def.pts.map(([, v]) => v));
  const shift = spec.hair.bangs === 'straight' || spec.hair.bangs === 'none' ? 0 : spec.hair.part - def.part;
  const templeY = f.top + def.temple * f.L;
  const tx = g.halfWidthAt(templeY) + 0.6;
  const pts: Pt[] = [{ x: f.cx - tx, y: templeY }];
  for (const [u, v] of def.pts) {
    const uu = u + shift * (1 - Math.abs(u));
    const vv = vMin + (v - vMin) * len;
    const p = f.toPt(uu, vv);
    // 发际线不能超出脸部轮廓
    const lim = g.halfWidthAt(p.y) - 0.5;
    p.x = Math.max(f.cx - lim, Math.min(f.cx + lim, p.x));
    pts.push(p);
  }
  pts.push({ x: f.cx + tx, y: templeY });
  return pts;
}

/** 发冠外轮廓（右半，从发顶到侧下缘） */
function capOuterRight(spec: AvatarSpec, g: AvatarHeadGeometry, f: HairFrame): Pt[] {
  const pts: Pt[] = [];
  const e = spec.hair.cap === 'updo' ? 2.05 : 2.3;
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * (Math.PI / 2);
    const v = Math.cos(t);
    const y = f.capWideY - (f.capWideY - f.capTop) * v;
    const x = f.capHW * Math.pow(Math.max(0, 1 - Math.pow(v, e)), 1 / e);
    pts.push({ x: f.cx + x, y });
  }
  const endX = g.halfWidthAt(f.capSideY) + 0.5;
  pts.push({ x: f.cx + f.capHW * 0.985, y: f.capWideY + 7 });
  pts.push({ x: f.cx + (f.capHW + endX) / 2 + 1.5, y: f.capSideY - 1 });
  pts.push({ x: f.cx + endX, y: f.capSideY });
  return pts;
}

// ---------------------------------------------------------------------------
// back hair
// ---------------------------------------------------------------------------

function fillHair(ctx: CanvasRenderingContext2D, color: string, y0: number, y1: number, dark = 0): void {
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, mix(color, '#ffffff', 0.16 - dark * 0.5));
  grad.addColorStop(0.5, mix(color, '#000000', dark));
  grad.addColorStop(1, mix(color, '#3a1a0c', 0.14 + dark));
  ctx.fillStyle = grad;
  ctx.fill();
}

export function drawHairBack(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): void {
  const h = spec.hair;
  if (h.back === 'none') return;
  const f = computeHairFrame(spec, g, a);
  const ink = hairInk(h.color);
  const top = h.cap === 'none' ? g.top - 4 : f.capTop;
  const hw = h.cap === 'none' ? g.halfW * 1.12 : f.capHW;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;

  if (h.back === 'bob' || h.back === 'long' || h.back === 'short') {
    const long = h.back === 'long';
    // 小飞飞实测：耳后短发垂到 y≈140（chin-14）
    const bottom = long ? g.chinY + 64 : h.back === 'short' ? g.chinY - 14 : g.chinY + 2;
    const flare = long ? 1.08 : h.back === 'short' ? 0.97 : 1.04;
    ctx.beginPath();
    ctx.moveTo(f.cx, top + 2);
    for (const side of [1, -1] as const) {
      const pts: Pt[] = [
        { x: f.cx + side * hw * 0.72, y: top + (f.capWideY - top) * 0.18 },
        { x: f.cx + side * hw, y: f.capWideY },
        { x: f.cx + side * hw * flare, y: (f.capWideY + bottom) / 2 + (long ? 0 : 6) },
      ];
      if (long) {
        pts.push({ x: f.cx + side * hw * 1.02, y: bottom - 4 });
        pts.push({ x: f.cx + side * hw * 0.9, y: bottom + 3 });
        pts.push({ x: f.cx + side * hw * 0.82, y: bottom - 5 });
        pts.push({ x: f.cx + side * hw * 0.72, y: bottom + 1 });
        pts.push({ x: f.cx + side * g.halfW * 0.62, y: g.chinY + 18 });
        pts.push({ x: f.cx + side * g.halfW * 0.4, y: g.chinY - 6 });
      } else if (h.back === 'short') {
        pts.push({ x: f.cx + side * hw * 0.9, y: bottom - 2 });
        pts.push({ x: f.cx + side * hw * 0.84, y: bottom + 2 });
        pts.push({ x: f.cx + side * hw * 0.78, y: bottom - 6 });
        pts.push({ x: f.cx + side * g.halfW * 0.5, y: g.chinY - 24 });
      } else {
        pts.push({ x: f.cx + side * hw * 0.96, y: bottom });
        pts.push({ x: f.cx + side * g.halfW * 0.7, y: bottom + 2 });
        pts.push({ x: f.cx + side * g.halfW * 0.3, y: g.chinY - 6 });
      }
      if (side === 1) {
        traceSmoothOpen(ctx, [{ x: f.cx, y: top + 2 }, ...pts], false);
        ctx.lineTo(f.cx, g.chinY - 8);
      } else {
        traceSmoothOpen(ctx, [{ x: f.cx, y: g.chinY - 8 }, ...pts.slice().reverse(), { x: f.cx, y: top + 2 }], false);
      }
    }
    ctx.closePath();
    fillHair(ctx, h.color, top, bottom, 0.1);
    ctx.stroke();
    // 发丝
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = mix(h.color, '#2a1208', 0.35, 0.45);
    ctx.lineWidth = 0.9;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x0 = f.cx + side * hw * (0.82 + k * 0.06);
        ctx.beginPath();
        ctx.moveTo(x0, f.capWideY + 4);
        ctx.quadraticCurveTo(x0 + side * 4, (f.capWideY + bottom) / 2, x0 - side * (2 + k * 2), bottom - 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (h.back === 'twintails') {
    for (const side of [-1, 1] as const) {
      const ax = f.cx + side * hw * 0.9;
      const ay = f.capWideY - 14;
      const tipX = f.cx + side * (hw + 10);
      const tipY = g.chinY + 44;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 4);
      ctx.bezierCurveTo(ax + side * 30, ay - 2, ax + side * 30, ay + 46, tipX + side * 4, tipY - 18);
      ctx.quadraticCurveTo(tipX + side * 2, tipY - 4, tipX - side * 2, tipY);
      ctx.quadraticCurveTo(tipX - side * 4, tipY - 14, ax + side * 6, ay + 40);
      ctx.bezierCurveTo(ax + side * 2, ay + 24, ax - side * 2, ay + 8, ax, ay - 4);
      ctx.closePath();
      fillHair(ctx, h.color, ay, tipY, 0.06);
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = mix(h.color, '#2a1208', 0.35, 0.45);
      ctx.lineWidth = 0.9;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(ax + side * (6 + k * 5), ay + 4);
        ctx.quadraticCurveTo(ax + side * (22 + k * 3), ay + 30, tipX - side * (2 - k * 2), tipY - 10);
        ctx.stroke();
      }
      ctx.restore();
      // 发圈
      ctx.fillStyle = h.accessory === 'none' ? '#f5b8c4' : h.accessoryColor;
      ctx.strokeStyle = BOW_INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(ax + side * 2, ay, 4.2, 5.6, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
    }
  } else if (h.back === 'bun') {
    const r = 16 * h.volume;
    const by = top - r * 0.45;
    ctx.beginPath();
    ctx.arc(f.cx, by, r, 0, Math.PI * 2);
    fillHair(ctx, h.color, by - r, by + r);
    ctx.stroke();
    ctx.strokeStyle = mix(h.color, '#2a1208', 0.35, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(f.cx - 2, by + 1, r * 0.55, -2.6, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(f.cx + 1, by - 2, r * 0.28, 0.4, 3.6);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// front hair: cap + bangs
// ---------------------------------------------------------------------------

export function drawHairFront(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): void {
  const h = spec.hair;
  if (h.cap === 'none') return;
  const f = computeHairFrame(spec, g, a);
  const ink = hairInk(h.color);
  const line = hairlinePoints(spec, g, f);
  const right = capOuterRight(spec, g, f);
  const left = right.map((p) => ({ x: 2 * f.cx - p.x, y: p.y })).reverse();

  const traceMass = () => {
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (const p of left) ctx.lineTo(p.x, p.y);
    for (const p of right) ctx.lineTo(p.x, p.y);
    ctx.closePath();
  };

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 额头窗口：发际线以下的脸部区域被挖空
  const N = 18;
  const templeY = line[0].y;
  ctx.beginPath();
  ctx.rect(f.cx - 200, f.capTop - 200, 400, 600);
  ctx.moveTo(line[0].x, line[0].y);
  traceSmoothOpen(ctx, line, false);
  for (let i = 1; i <= N; i++) {
    const y = templeY + ((g.chinY + 6 - templeY) * i) / N;
    ctx.lineTo(f.cx + g.halfWidthAt(Math.min(y, g.chinY - 0.01)) + 0.6, y);
  }
  for (let i = N; i >= 0; i--) {
    const y = templeY + ((g.chinY + 6 - templeY) * i) / N;
    ctx.lineTo(f.cx - g.halfWidthAt(Math.min(y, g.chinY - 0.01)) - 0.6, y);
  }
  ctx.closePath();
  ctx.clip('evenodd');

  traceMass();
  const grad = ctx.createLinearGradient(0, f.capTop, 0, f.capSideY);
  grad.addColorStop(0, mix(h.color, '#ffffff', 0.12));
  grad.addColorStop(0.55, h.color);
  grad.addColorStop(1, mix(h.color, '#3a1a0c', 0.18));
  ctx.fillStyle = grad;
  ctx.fill();

  // 发丝纹理 + 高光（裁剪在头发内）
  ctx.save();
  traceMass();
  ctx.clip();
  const partX = f.cx + h.part * g.halfW;
  const crown = { x: partX, y: f.capTop + (f.top - f.capTop) * 0.4 + 2 };
  ctx.strokeStyle = mix(h.color, '#2a1208', 0.4, 0.5);
  ctx.lineWidth = 0.95;
  const strandTargets: Pt[] = [];
  for (let i = 1; i < line.length - 1; i++) {
    strandTargets.push(line[i]);
    const n = line[i + 1];
    strandTargets.push({ x: (line[i].x + n.x) / 2, y: (line[i].y + n.y) / 2 - 3 });
  }
  for (const p of strandTargets) {
    const side = p.x < partX ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(crown.x, crown.y);
    ctx.quadraticCurveTo(crown.x + side * Math.abs(p.x - crown.x) * 0.65, crown.y + (p.y - crown.y) * 0.25, p.x, p.y);
    ctx.stroke();
  }
  // 两侧外圈发丝
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.moveTo(crown.x, crown.y);
      ctx.quadraticCurveTo(
        f.cx + side * f.capHW * (0.9 - k * 0.12),
        f.top + f.L * 0.05,
        f.cx + side * (f.capHW * (0.92 - k * 0.1)),
        f.capSideY - 3 - k * 6,
      );
      ctx.stroke();
    }
  }
  // 柔光高光带（小飞飞的橙棕发丝高光）
  ctx.strokeStyle = mix(h.color, '#ffd7a0', 0.45, 0.55);
  ctx.lineWidth = 2.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(crown.x + side * 6, crown.y + 8);
    ctx.quadraticCurveTo(
      f.cx + side * f.capHW * 0.62,
      f.top + f.L * 0.02,
      f.cx + side * f.capHW * 0.74,
      f.top + f.L * 0.3,
    );
    ctx.stroke();
  }
  ctx.restore();

  // 外轮廓描边
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (const p of left) ctx.lineTo(p.x, p.y);
  for (const p of right) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.restore();

  // 发际线描边（不受窗口裁剪）
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  traceSmoothOpen(ctx, line);
  ctx.stroke();
  ctx.restore();

  // 盘发小揪 + 发圈
  if (h.cap === 'updo' && h.accessory !== 'bow') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(f.cx, f.capTop - 6, 8, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = h.color;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.restore();
  }
  if (h.cap === 'updo') {
    ctx.save();
    ctx.fillStyle = '#f5b8c4';
    ctx.strokeStyle = BOW_INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(f.cx - 5.5, f.capTop - 3.5, 11, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// side locks
// ---------------------------------------------------------------------------

/** 一缕锥形发丝：根部藏在发冠下（不描根部横边），向发梢收尖并微微内卷 */
function drawLock(ctx: CanvasRenderingContext2D, root: Pt, mid: Pt, tip: Pt, w: number, side: -1 | 1, color: string): void {
  const outerA = { x: root.x - side * w * 0.5, y: root.y };
  const innerA = { x: root.x + side * w * 0.5, y: root.y };
  const outerC = { x: mid.x - side * w * 0.42, y: mid.y };
  const innerC = { x: mid.x + side * w * 0.2, y: mid.y + 2 };
  ctx.beginPath();
  ctx.moveTo(outerA.x, outerA.y);
  ctx.quadraticCurveTo(outerC.x, outerC.y, tip.x, tip.y);
  ctx.quadraticCurveTo(innerC.x, innerC.y, innerA.x, innerA.y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, root.y, 0, tip.y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, mix(color, '#3a1a0c', 0.15));
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(outerA.x, outerA.y);
  ctx.quadraticCurveTo(outerC.x, outerC.y, tip.x, tip.y);
  ctx.quadraticCurveTo(innerC.x, innerC.y, innerA.x, innerA.y);
  ctx.stroke();
}

export function drawHairSides(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): void {
  const h = spec.hair;
  if (h.sides === 'none' || h.cap === 'none') return;
  const f = computeHairFrame(spec, g, a);
  ctx.save();
  ctx.strokeStyle = hairInk(h.color);
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  for (const side of [-1, 1] as const) {
    const rootY = f.capSideY - 6;
    const rootX = f.cx + side * (g.halfWidthAt(rootY) + 1);
    if (h.sides === 'wisps') {
      // 小飞飞实测：耳前一缕贴脸碎发垂到 (cx ∓ 0.8·halfW, chin-13)，发梢向脸颊内卷
      const tip = { x: f.cx + side * g.halfW * 0.8, y: g.chinY - 13 };
      const midY = rootY + (tip.y - rootY) * 0.55;
      const mid = { x: f.cx + side * (g.halfWidthAt(midY) - 0.5), y: midY };
      drawLock(ctx, { x: rootX, y: rootY }, mid, tip, 6.5, side, h.color);
    } else {
      // 长鬓发：从发冠侧面整片垂到胸前（盖住耳朵），中段饱满、发梢收尖
      const faceX = g.halfWidthAt(rootY);
      const rx = f.cx + side * ((faceX + f.capHW) / 2);
      const w = f.capHW - faceX + 5;
      const tip = { x: f.cx + side * (g.halfW * 1.0), y: g.chinY + 44 };
      const midY = g.chinY - 4;
      const mid = { x: f.cx + side * (g.halfWidthAt(midY - 16) + 3), y: midY };
      drawLock(ctx, { x: rx - side * 1.5, y: rootY - 6 }, mid, tip, w * 1.1, side, h.color);
      const rootXL = rx;
      ctx.save();
      ctx.strokeStyle = mix(h.color, '#2a1208', 0.35, 0.5);
      ctx.lineWidth = 0.8;
      for (const k of [-0.25, 0.2]) {
        ctx.beginPath();
        ctx.moveTo(rootXL + side * k * 10, rootY + 6);
        ctx.quadraticCurveTo(mid.x + side * k * 8, mid.y, tip.x - side * 2, tip.y - 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// accessories
// ---------------------------------------------------------------------------

function bowCenterY(f: HairFrame): number {
  return f.capTop - 5;
}

function drawBow(ctx: CanvasRenderingContext2D, spec: AvatarSpec, f: HairFrame): void {
  const s = spec.hair.accessorySize;
  const col = spec.hair.accessoryColor;
  const cx = f.cx;
  const cy = bowCenterY(f);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.scale(side, 1);
    // 大蝴蝶结单侧环（小飞飞实测：两环横跨 x 57~183，纵向 y 5~50）
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.bezierCurveTo(-20, -24, -50, -24, -60, -10);
    ctx.bezierCurveTo(-67, 2, -64, 22, -53, 30);
    ctx.bezierCurveTo(-38, 28, -16, 12, -4, 4);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, -22, 0, 26);
    grad.addColorStop(0, mix(col, '#ffffff', 0.5));
    grad.addColorStop(1, mix(col, '#e8c8b4', 0.35));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = BOW_INK;
    ctx.lineWidth = 1.7 / s;
    ctx.stroke();
    // 褶皱
    ctx.strokeStyle = 'rgba(138, 90, 62, 0.45)';
    ctx.lineWidth = 1 / s;
    ctx.beginPath();
    ctx.moveTo(-8, -1);
    ctx.quadraticCurveTo(-30, -10, -52, -8);
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(-28, 10, -48, 22);
    ctx.stroke();
    ctx.restore();
  }
  // 粉色结
  ctx.fillStyle = mix(col, '#f0a0b0', lightness(col) > 0.8 ? 0.7 : 0.35);
  ctx.strokeStyle = BOW_INK;
  ctx.lineWidth = 1.5 / s;
  ctx.beginPath();
  ctx.roundRect(-7, -7, 14, 13, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-2, -3, 3, 1.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarClip(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.48;
    const t = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = BOW_INK;
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.25, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = BOW_INK;
  ctx.lineWidth = 1.2;
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const t = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(t) * r * 0.55, Math.sin(t) * r * 0.55, r * 0.48, r * 0.36, t, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#f7d26a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHairAccessory(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry, a: AvatarAnchors): void {
  const h = spec.hair;
  if (h.accessory === 'none') return;
  const f = computeHairFrame(spec, g, a);
  const s = h.accessorySize;
  if (h.accessory === 'bow') {
    drawBow(ctx, spec, f);
  } else if (h.accessory === 'clip') {
    const side = h.part >= 0 ? -1 : 1;
    const p = f.toPt(side * 0.62, 0.3);
    drawStarClip(ctx, p.x, p.y, 7.5 * s, h.accessoryColor);
  } else {
    const p = { x: f.cx - f.capHW * 0.86, y: f.capWideY - 6 };
    drawFlower(ctx, p.x, p.y, 10 * s, h.accessoryColor);
  }
}
