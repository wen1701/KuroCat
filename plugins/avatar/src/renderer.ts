/**
 * 小飞飞捏人系统 —— 程序化 2D 渲染器
 *
 * 全部在 240×312 sprite space 内绘制，分层顺序：
 *   身体(可选) → 后发 → 脖子 → 耳朵 → 光头底模(头骨+脸型轮廓) → 光头高光 → 腮红/雀斑 → 鼻 → 眉 → 眼 → 嘴
 *   → 发冠+刘海 → 侧发 → 发饰
 * 若 spec.expression 指向小飞飞表情库预设，则眉/眼/嘴/特效交给 renderCustomFaceSpec 绘制。
 */
import {
  FEIFEI_FACE_PRESET_OPTIONS,
  renderCustomFaceSpec,
  type FaceAnchorMetrics,
} from '../../feifei/src/feifeiFaceBuilder';
import {
  computeAnchors,
  computeHeadGeometry,
  toFaceAnchorMetrics,
  traceSmoothClosed,
  type AvatarAnchors,
  type AvatarHeadGeometry,
} from './geometry';
import { drawHairAccessory, drawHairBack, drawHairFront, drawHairSides, getHairTop } from './hair';
import type { AvatarSpec } from './types';

const INK = '#4a281c';
const SOFT_INK = '#6a3e2e';
/** 小飞飞立绘实测描边色 */
const LINE_INK = '#8a5a3e';

export interface AvatarRenderState {
  /** 毫秒时间戳（驱动表情库中的动态特效） */
  now: number;
  /** 眼神偏移（px，约 -2.5~2.5） */
  gazeX: number;
  gazeY: number;
  /** 眨眼 0=睁开 1=闭合 */
  blink: number;
}

export const DEFAULT_AVATAR_RENDER_STATE: Readonly<AvatarRenderState> = { now: 0, gazeX: 0, gazeY: 0, blink: 0 };

// ---------------------------------------------------------------------------
// color helpers
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** 与目标色按 t 混合（t∈[0,1]） */
function mix(hex: string, target: string, t: number, alpha = 1): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

/** 0(黑)~1(白) 感知亮度 */
function lightness(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ---------------------------------------------------------------------------
// body / neck / ears / skull
// ---------------------------------------------------------------------------

function drawBody(ctx: CanvasRenderingContext2D, g: AvatarHeadGeometry): void {
  const cx = g.cx;
  const y0 = g.chinY + 9;
  const dress = '#f6b6c4';
  ctx.save();
  // 粉色连衣裙肩部
  ctx.beginPath();
  ctx.moveTo(cx - g.neckHalfW - 4, y0);
  ctx.bezierCurveTo(cx - 40, y0 + 2, cx - 58, y0 + 14, cx - 62, y0 + 60);
  ctx.lineTo(cx + 62, y0 + 60);
  ctx.bezierCurveTo(cx + 58, y0 + 14, cx + 40, y0 + 2, cx + g.neckHalfW + 4, y0);
  ctx.closePath();
  const dg = ctx.createLinearGradient(0, y0, 0, y0 + 60);
  dg.addColorStop(0, '#fbd0da');
  dg.addColorStop(1, dress);
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.strokeStyle = LINE_INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 奶油白荷叶边领口
  ctx.fillStyle = '#fff9f5';
  ctx.strokeStyle = 'rgba(122, 78, 62, 0.75)';
  ctx.lineWidth = 1.2;
  const scallops = 7;
  const w = 26 + g.neckHalfW;
  ctx.beginPath();
  ctx.moveTo(cx - w, y0 + 4);
  for (let i = 0; i < scallops; i++) {
    const x0 = cx - w + (2 * w * i) / scallops;
    const x1 = cx - w + (2 * w * (i + 1)) / scallops;
    const dip = 8 - Math.abs(i - (scallops - 1) / 2) * 1.2;
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 4 + dip * 1.6, x1, y0 + 4);
  }
  ctx.quadraticCurveTo(cx, y0 - 6, cx - w, y0 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 小蝴蝶结
  ctx.fillStyle = '#e990a6';
  ctx.strokeStyle = LINE_INK;
  ctx.lineWidth = 1.1;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, y0 + 9);
    ctx.quadraticCurveTo(cx + s * 9, y0 + 2, cx + s * 9, y0 + 9);
    ctx.quadraticCurveTo(cx + s * 9, y0 + 16, cx, y0 + 9);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, y0 + 9, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNeck(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry): void {
  const skin = spec.skull.skin;
  const hw = g.neckHalfW;
  const y0 = g.chinY - 12;
  const y1 = g.chinY + (spec.showBody ? 13 : 22);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(g.cx - hw, y0);
  ctx.lineTo(g.cx - hw - 1, y1);
  ctx.quadraticCurveTo(g.cx, y1 + 4, g.cx + hw + 1, y1);
  ctx.lineTo(g.cx + hw, y0);
  ctx.closePath();
  ctx.fillStyle = mix(skin, '#c98f78', 0.12);
  ctx.fill();
  ctx.strokeStyle = LINE_INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(g.cx - hw, y0);
  ctx.lineTo(g.cx - hw - 1, y1);
  ctx.moveTo(g.cx + hw, y0);
  ctx.lineTo(g.cx + hw + 1, y1);
  ctx.stroke();
  ctx.restore();
}

function drawEars(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry): void {
  const { ears, earSize, skin } = spec.skull;
  if (ears === 'none') return;
  const s = earSize * (ears === 'small' ? 0.72 : ears === 'elf' ? 0.72 : 1);
  const ey = g.earY;
  for (const side of [-1, 1] as const) {
    const ex = g.cx + side * (g.halfWidthAt(ey) - 1.5);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(side, 1);
    ctx.beginPath();
    if (ears === 'elf') {
      ctx.moveTo(0, -9 * s);
      ctx.quadraticCurveTo(14 * s, -14 * s, 22 * s, -22 * s);
      ctx.quadraticCurveTo(16 * s, 2 * s, 9 * s, 9 * s);
      ctx.quadraticCurveTo(4 * s, 12 * s, 0, 10 * s);
    } else {
      // 小飞飞实测：耳高约 28px、外扩约 13px，上宽下窄
      ctx.moveTo(0, -14 * s);
      ctx.bezierCurveTo(8 * s, -16.5 * s, 12.5 * s, -8 * s, 11.5 * s, 1 * s);
      ctx.bezierCurveTo(10.5 * s, 9 * s, 5.5 * s, 14 * s, 0, 13 * s);
    }
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.strokeStyle = LINE_INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // 内耳粉色晕染 + 耳廓小弧
    ctx.fillStyle = 'rgba(244, 150, 140, 0.30)';
    ctx.beginPath();
    ctx.ellipse(ears === 'elf' ? 8 * s : 6.2 * s, ears === 'elf' ? -3 * s : -0.5 * s, ears === 'elf' ? 3.6 * s : 4.2 * s, ears === 'elf' ? 5.2 * s : 7.5 * s, ears === 'elf' ? -0.6 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 78, 62, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (ears === 'elf') {
      ctx.moveTo(4 * s, -6 * s);
      ctx.quadraticCurveTo(12 * s, -8 * s, 15 * s, -14 * s);
    } else {
      ctx.moveTo(3.5 * s, -8 * s);
      ctx.quadraticCurveTo(10 * s, -7 * s, 8.8 * s, 3 * s);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawSkull(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry): void {
  const skin = spec.skull.skin;
  ctx.save();
  traceSmoothClosed(ctx, g.outline);
  const fill = ctx.createRadialGradient(g.cx - 10, g.cy - 18, 8, g.cx, g.cy, g.halfW * 1.35);
  const lum = lightness(skin);
  fill.addColorStop(0, mix(skin, '#ffffff', 0.12 + 0.22 * lum));
  fill.addColorStop(0.55, skin);
  fill.addColorStop(1, mix(skin, lum > 0.6 ? '#d89a82' : '#5a3424', 0.22));
  ctx.fillStyle = fill;
  ctx.fill();

  // 下颌柔和阴影（水彩感）
  ctx.save();
  traceSmoothClosed(ctx, g.outline);
  ctx.clip();
  const jaw = ctx.createLinearGradient(0, g.chinY - 26, 0, g.chinY + 2);
  jaw.addColorStop(0, rgba(skin, 0));
  jaw.addColorStop(1, mix(skin, '#e0a088', 0.35, 0.55));
  ctx.fillStyle = jaw;
  ctx.fillRect(g.cx - g.halfW - 4, g.chinY - 26, g.halfW * 2 + 8, 30);
  ctx.restore();

  traceSmoothClosed(ctx, g.outline);
  ctx.strokeStyle = LINE_INK;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawBaldShine(ctx: CanvasRenderingContext2D, spec: AvatarSpec, g: AvatarHeadGeometry): void {
  const k = spec.skull.shine * (0.45 + 0.55 * lightness(spec.skull.skin));
  if (k <= 0.01) return;
  const hx = g.cx - g.halfW * 0.38;
  const hy = g.top + (g.cy - g.top) * 0.32;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.55);
  const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
  grad.addColorStop(0, `rgba(255, 255, 255, ${0.85 * k})`);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * k})`;
  ctx.beginPath();
  ctx.ellipse(1, -0.5, 5.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 小星星闪光
  if (spec.skull.shine > 0.5) {
    const sx = g.cx - g.halfW * 0.14;
    const sy = g.top + 9;
    const r = 3.2 * k;
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${k})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx, sy, sx + r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + r);
    ctx.quadraticCurveTo(sx, sy, sx - r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - r);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// cheeks / nose
// ---------------------------------------------------------------------------

function drawCheeks(ctx: CanvasRenderingContext2D, spec: AvatarSpec, a: AvatarAnchors, boost = 0): void {
  const { blush, color, freckles } = spec.cheeks;
  const k = Math.min(1, spec.cheeks.intensity + boost);
  ctx.save();
  if (blush !== 'none' && k > 0.01) {
    for (const cx of [a.cheekLx, a.cheekRx]) {
      if (blush === 'round' || blush === 'hatch') {
        // 小飞飞实测腮红约 24×13px
        ctx.save();
        ctx.translate(cx, a.cheekY);
        ctx.scale(1, 0.62);
        const rg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 12.5);
        rg.addColorStop(0, rgba(color, 0.52 * k));
        rg.addColorStop(0.6, rgba(color, 0.34 * k));
        rg.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (blush === 'hatch') {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, a.cheekY, 9.5, 4.8, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = rgba(color, 0.32 * k);
        ctx.lineWidth = 0.8;
        for (let i = -4; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 2.6 - 3, a.cheekY + 5);
          ctx.lineTo(cx + i * 2.6 + 3, a.cheekY - 5);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (blush === 'wide') {
      const w = (a.cheekRx - a.cheekLx) / 2 + 8;
      const cy = a.cheekY - 3;
      const lg = ctx.createRadialGradient(a.mx, cy, 2, a.mx, cy, w);
      lg.addColorStop(0, rgba(color, 0.18 * k));
      lg.addColorStop(0.7, rgba(color, 0.30 * k));
      lg.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(a.mx, cy, w, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (freckles) {
    ctx.fillStyle = 'rgba(150, 92, 66, 0.55)';
    const dots: Array<[number, number]> = [
      [-4, -3],
      [0, -4.5],
      [4, -2.6],
      [-1.6, -0.8],
      [2.4, 0.2],
    ];
    for (const cx of [a.cheekLx, a.cheekRx]) {
      for (const [dx, dy] of dots) {
        ctx.beginPath();
        ctx.arc(cx + dx, a.cheekY + dy, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawNose(ctx: CanvasRenderingContext2D, spec: AvatarSpec, a: AvatarAnchors): void {
  const { style, size: s } = spec.nose;
  if (style === 'none') return;
  const x = a.mx;
  const y = a.noseY;
  ctx.save();
  ctx.lineCap = 'round';
  switch (style) {
    case 'dot':
      // 小飞飞同款：可可色小鼻点 + 上方淡淡的暖色光晕
      ctx.fillStyle = 'rgba(240, 180, 150, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x, y - 1.2 * s, 2.4 * s, 1.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(120, 71, 48, 0.9)';
      ctx.beginPath();
      ctx.arc(x, y, 1.05 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'button':
      ctx.strokeStyle = 'rgba(122, 78, 62, 0.75)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x - 2.6 * s, y - 0.4 * s);
      ctx.quadraticCurveTo(x, y + 2.2 * s, x + 2.6 * s, y - 0.4 * s);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(x - 0.6 * s, y - 2 * s, 0.9 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'line':
      ctx.strokeStyle = 'rgba(122, 78, 62, 0.8)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + 0.4 * s, y - 4 * s);
      ctx.quadraticCurveTo(x - 1.2 * s, y + 0.6 * s, x + 1.8 * s, y + 0.8 * s);
      ctx.stroke();
      break;
    case 'tri': {
      ctx.fillStyle = 'rgba(206, 132, 112, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x, y - 2.6 * s);
      ctx.quadraticCurveTo(x + 2.8 * s, y + 1.4 * s, x + 2.2 * s, y + 1.6 * s);
      ctx.quadraticCurveTo(x, y + 2.4 * s, x - 2.2 * s, y + 1.6 * s);
      ctx.quadraticCurveTo(x - 2.8 * s, y + 1.4 * s, x, y - 2.6 * s);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// brows
// ---------------------------------------------------------------------------

function drawBrows(ctx: CanvasRenderingContext2D, spec: AvatarSpec, a: AvatarAnchors): void {
  const { style, thickness, tilt, color } = spec.brows;
  if (style === 'none') return;
  const es = 0.75 + spec.eyes.size * 0.25;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const side of [-1, 1] as const) {
    // 小飞飞实测：眉心比眼心外移 ~3px、半宽 ~9px、两端低于眉峰 ~3.2px
    const bx = (side === -1 ? a.lx : a.rx) + side * 3;
    const by = a.browY + 2.2;
    const hw = 9 * es;
    // inner end (toward nose) and outer end
    const ix = bx - side * hw;
    const ox = bx + side * hw;
    let iy = by;
    let oy = by - tilt;
    let arch = -6.4;
    switch (style) {
      case 'straight':
        arch = -1.2;
        iy -= 1.6;
        oy -= 1.6;
        break;
      case 'arched':
        arch = -9;
        oy += 1.2;
        break;
      case 'worried':
        iy -= 4.4;
        oy += 0.6;
        arch = -3.4;
        break;
      case 'thick':
        arch = -3.6;
        iy -= 1;
        oy -= 1;
        break;
    }
    if (style === 'thick') {
      const t = 1.9 * thickness;
      ctx.beginPath();
      ctx.moveTo(ix, iy - t);
      ctx.quadraticCurveTo(bx, by + arch - t, ox, oy - t * 0.4);
      ctx.quadraticCurveTo(ox + side * 1.2, oy + t * 0.3, ox, oy + t * 0.5);
      ctx.quadraticCurveTo(bx, by + arch + t, ix, iy + t);
      ctx.quadraticCurveTo(ix - side * 1.8, iy, ix, iy - t);
      ctx.fill();
    } else {
      ctx.lineWidth = 1.5 * thickness;
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.quadraticCurveTo(bx, by + arch, ox, oy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// eyes
// ---------------------------------------------------------------------------

function drawClosedEye(ctx: CanvasRenderingContext2D, cx: number, ey: number, rw: number, side: -1 | 1, lashes: boolean): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - rw, ey);
  ctx.quadraticCurveTo(cx, ey + rw * 0.75, cx + rw, ey);
  ctx.stroke();
  if (lashes) {
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + side * rw, ey);
    ctx.lineTo(cx + side * (rw + 2.6), ey - 1.4);
    ctx.stroke();
  }
}

interface SocketEyeShape {
  srx: number;
  sry: number;
  irx: number;
  iry: number;
  /** 外眼角上挑弧度 */
  tilt: number;
  /** 上眼睑压低（0~1，下垂眼） */
  lid: number;
  /** 眼尾拉长 */
  tail: number;
}

/** 小飞飞同款「眼白 + 可可色大瞳 + 双高光」眼睛，参数化眼眶形状 */
function drawSocketEye(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  cx: number,
  ey: number,
  shape: SocketEyeShape,
  spec: AvatarSpec,
  st: AvatarRenderState,
): void {
  const es = spec.eyes.size;
  const iris = spec.eyes.iris;
  const { srx, sry, irx, iry } = shape;
  const blink = Math.min(1, Math.max(0, st.blink));
  if (blink > 0.7) {
    drawClosedEye(ctx, cx, ey, srx, side, spec.eyes.lashes !== 'none');
    return;
  }
  const openRy = sry * (1 - blink);
  const lidDrop = Math.max(0, st.gazeY * 0.85);
  const sockCy = ey + lidDrop * 0.6 + (sry - openRy) * 0.6;
  const sockRy = Math.max(2.5, openRy - lidDrop * 0.25);

  ctx.save();
  ctx.translate(cx, sockCy);
  ctx.rotate(-side * shape.tilt);

  // 眼眶 clip（下垂眼用上眼睑斜切）
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, srx, sockRy, 0, 0, Math.PI * 2);
  ctx.clip();
  if (shape.lid > 0) {
    ctx.beginPath();
    ctx.moveTo(-srx - 2, sockRy + 2);
    ctx.lineTo(-srx - 2, -sockRy + shape.lid * sockRy * (side === -1 ? 1.1 : 0.2));
    ctx.lineTo(srx + 2, -sockRy + shape.lid * sockRy * (side === -1 ? 0.2 : 1.1));
    ctx.lineTo(srx + 2, sockRy + 2);
    ctx.closePath();
    ctx.clip();
  }

  const sclera = ctx.createLinearGradient(0, -sockRy, 0, sockRy);
  sclera.addColorStop(0, '#d8c5b7');
  sclera.addColorStop(0.28, '#f0e4da');
  sclera.addColorStop(1, '#fcf7f2');
  ctx.fillStyle = sclera;
  ctx.fillRect(-srx - 2, -sockRy - 2, srx * 2 + 4, sockRy * 2 + 4);

  const icx = -side * 0.7 + st.gazeX;
  const icy = st.gazeY + (shape.lid > 0 ? shape.lid * 1.6 : 0);
  const ig = ctx.createLinearGradient(icx, icy - iry, icx, icy + iry);
  ig.addColorStop(0, mix(iris, '#000000', 0.32));
  ig.addColorStop(0.52, iris);
  ig.addColorStop(1, mix(iris, '#c08060', 0.35));
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.ellipse(icx, icy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(28, 12, 6, 0.6)';
  ctx.beginPath();
  if (spec.eyes.style === 'cat') {
    ctx.ellipse(icx, icy, irx * 0.24, iry * 0.68, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(icx, icy - 0.2, irx * 0.52, iry * 0.52, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 252, 249, 0.97)';
  ctx.beginPath();
  ctx.arc(icx - 2.2 * es, icy - 2.8 * es, 1.95 * es, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(252, 244, 238, 0.8)';
  ctx.beginPath();
  ctx.arc(icx + 1.9 * es, icy + 2.3 * es, 0.95 * es, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(138, 92, 74, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, srx, sockRy, 0, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();

  // 上眼线
  const lash = Math.sqrt(es);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.25 * lash;
  ctx.beginPath();
  if (shape.lid > 0) {
    const yIn = -sockRy + shape.lid * sockRy * 0.2;
    const yOut = -sockRy + shape.lid * sockRy * 1.1;
    const xOut = side * srx;
    ctx.moveTo(-xOut * 1.02, side === -1 ? yIn : yIn);
    ctx.quadraticCurveTo(0, -sockRy - 0.6, xOut * 1.02, yOut + 1.2);
  } else {
    ctx.ellipse(0, 0.3, srx + 0.35, sockRy + 0.25, 0, Math.PI * 1.03, Math.PI * 1.97);
  }
  ctx.stroke();

  // 眼尾
  const ox = side * (srx - 0.2);
  const oy = shape.lid > 0 ? -sockRy * (1 - shape.lid * 1.1) + 1.2 : -1.3 * es;
  if (shape.tail > 0) {
    ctx.lineWidth = 1.9 * lash;
    ctx.beginPath();
    ctx.moveTo(ox, oy + 0.8);
    ctx.quadraticCurveTo(ox + side * shape.tail * 0.6, oy - 0.2, ox + side * shape.tail, oy - 1.8);
    ctx.stroke();
  }
  drawLashes(ctx, side, ox, oy, es, spec.eyes.lashes);
  ctx.restore();
}

function drawLashes(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  ox: number,
  oy: number,
  es: number,
  lashes: AvatarSpec['eyes']['lashes'],
): void {
  if (lashes === 'none') return;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.7 * Math.sqrt(es);
  ctx.beginPath();
  ctx.moveTo(ox - side * 0.7 * es, oy + 0.6 * es);
  ctx.lineTo(ox + side * 2.6 * es, oy - 1.2 * es);
  if (lashes === 'long') {
    ctx.moveTo(ox - side * 2.2 * es, oy - 2.4 * es);
    ctx.lineTo(ox + side * 0.6 * es, oy - 4.6 * es);
    ctx.moveTo(ox - side * 4.6 * es, oy - 4.2 * es);
    ctx.lineTo(ox - side * 3.0 * es, oy - 6.8 * es);
  }
  ctx.stroke();
}

function drawBeanEye(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  cx: number,
  ey: number,
  spec: AvatarSpec,
  st: AvatarRenderState,
  small: boolean,
): void {
  const es = spec.eyes.size;
  const rx = (small ? 4.6 : 7.4) * es;
  const ry = (small ? 5.2 : 8.2) * es;
  if (st.blink > 0.6) {
    drawClosedEye(ctx, cx, ey, small ? 4.6 * es : rx, side, spec.eyes.lashes !== 'none');
    return;
  }
  const gx = st.gazeX * (small ? 0.5 : 0.35);
  const gy = st.gazeY * (small ? 0.5 : 0.35);
  ctx.save();
  const g = ctx.createLinearGradient(cx, ey - ry, cx, ey + ry);
  g.addColorStop(0, mix(spec.eyes.iris, '#000000', 0.45));
  g.addColorStop(0.65, mix(spec.eyes.iris, '#000000', 0.18));
  g.addColorStop(1, mix(spec.eyes.iris, '#d09070', 0.25));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx + gx, ey + gy, rx, ry * (1 - st.blink * 0.6), side * -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffefc';
  ctx.beginPath();
  if (small) {
    ctx.arc(cx + gx - 1.5 * es, ey + gy - 1.8 * es, 1.5 * es, 0, Math.PI * 2);
  } else {
    ctx.arc(cx + gx - 2.3 * es, ey + gy - 2.7 * es, 2.6 * es, 0, Math.PI * 2);
    ctx.arc(cx + gx + 2.4 * es, ey + gy + 2.6 * es, 1.2 * es, 0, Math.PI * 2);
  }
  ctx.fill();
  if (!small) {
    ctx.fillStyle = 'rgba(218, 152, 114, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx + gx, ey + gy + 4.6 * es, 4.6 * es, 2 * es, 0, 0, Math.PI * 2);
    ctx.fill();
    drawLashes(ctx, side, cx + side * rx * 0.92, ey - ry * 0.35, es, spec.eyes.lashes);
  }
  ctx.restore();
}

function drawArcEye(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  cx: number,
  ey: number,
  spec: AvatarSpec,
  happy: boolean,
): void {
  const es = spec.eyes.size;
  const rw = 7.2 * es;
  ctx.save();
  ctx.translate(cx, ey);
  ctx.rotate(-side * (spec.eyes.tilt * Math.PI) / 180);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.2 * Math.sqrt(es);
  ctx.beginPath();
  if (happy) {
    ctx.moveTo(-rw, 1.8);
    ctx.quadraticCurveTo(0, -rw * 1.15, rw, 1.8);
  } else {
    ctx.moveTo(-rw, -0.8);
    ctx.quadraticCurveTo(0, rw * 0.95, rw, -0.8);
  }
  ctx.stroke();
  if (spec.eyes.lashes !== 'none') {
    const ox = side * rw;
    const oy = happy ? 1.2 : -0.6;
    ctx.lineWidth = 1.6 * Math.sqrt(es);
    ctx.beginPath();
    ctx.moveTo(ox - side * 0.4, oy);
    ctx.lineTo(ox + side * 2.6 * es, oy - (happy ? 2.0 : 0.6) * es);
    if (spec.eyes.lashes === 'long' && !happy) {
      ctx.moveTo(ox - side * 2.6 * es, oy + 2.6 * es);
      ctx.lineTo(ox - side * 1.2 * es, oy + 4.6 * es);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawOneEye(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  cx: number,
  ey: number,
  spec: AvatarSpec,
  st: AvatarRenderState,
): void {
  const es = spec.eyes.size;
  const tilt = (spec.eyes.tilt * Math.PI) / 180;
  switch (spec.eyes.style) {
    case 'doll':
      drawSocketEye(ctx, side, cx, ey, { srx: 9.2 * es, sry: 8.2 * es, irx: 7.7 * es, iry: 8.2 * es, tilt, lid: 0, tail: 0 }, spec, st);
      break;
    case 'almond':
      drawSocketEye(ctx, side, cx, ey, { srx: 10.0 * es, sry: 7.2 * es, irx: 7.2 * es, iry: 7.6 * es, tilt: tilt + 0.06, lid: 0, tail: 2.2 * es }, spec, st);
      break;
    case 'droopy':
      drawSocketEye(ctx, side, cx, ey, { srx: 9.2 * es, sry: 7.8 * es, irx: 7.4 * es, iry: 7.8 * es, tilt: tilt - 0.12, lid: 0.42, tail: 0 }, spec, st);
      break;
    case 'cat':
      drawSocketEye(ctx, side, cx, ey, { srx: 9.4 * es, sry: 7.0 * es, irx: 6.8 * es, iry: 7.6 * es, tilt: tilt + 0.16, lid: 0, tail: 4.2 * es }, spec, st);
      break;
    case 'bean':
      drawBeanEye(ctx, side, cx, ey, spec, st, false);
      break;
    case 'dot':
      drawBeanEye(ctx, side, cx, ey, spec, st, true);
      break;
    case 'smile':
      drawArcEye(ctx, side, cx, ey, spec, true);
      break;
    case 'sleepy':
      drawArcEye(ctx, side, cx, ey, spec, false);
      break;
  }
}

function drawEyes(ctx: CanvasRenderingContext2D, spec: AvatarSpec, a: AvatarAnchors, st: AvatarRenderState): void {
  drawOneEye(ctx, -1, a.lx, a.ey, spec, st);
  drawOneEye(ctx, 1, a.rx, a.ey, spec, st);
}

// ---------------------------------------------------------------------------
// mouth
// ---------------------------------------------------------------------------

function drawMouth(ctx: CanvasRenderingContext2D, spec: AvatarSpec, a: AvatarAnchors): void {
  const w = spec.mouth.width;
  const lip = spec.mouth.color;
  const x = a.mx;
  const y = a.my;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.95;
  const filled = (trace: () => void, tongue = false) => {
    ctx.fillStyle = lip;
    trace();
    ctx.fill();
    if (tongue) {
      ctx.save();
      trace();
      ctx.clip();
      ctx.fillStyle = mix(lip, '#e05a6a', 0.45);
      ctx.beginPath();
      ctx.ellipse(x, y + 5.2, 4.2 * w, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.lineWidth = 1.7;
    trace();
    ctx.stroke();
  };
  switch (spec.mouth.style) {
    case 'smile':
      // 小飞飞实测：嘴角 (±7.75, my-1)、嘴底 my+1.4，嘴角带小小上翘
      ctx.strokeStyle = '#7a4a30';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 8.6 * w, y - 2.0);
      ctx.quadraticCurveTo(x - 8.2 * w, y - 0.6, x - 7.4 * w, y - 0.5);
      ctx.quadraticCurveTo(x, y + 3.6, x + 7.4 * w, y - 0.5);
      ctx.quadraticCurveTo(x + 8.2 * w, y - 0.6, x + 8.6 * w, y - 2.0);
      ctx.stroke();
      break;
    case 'cat':
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 6.4 * w, y - 1.2);
      ctx.quadraticCurveTo(x - 3.2 * w, y + 3.6, x, y - 0.2);
      ctx.quadraticCurveTo(x + 3.2 * w, y + 3.6, x + 6.4 * w, y - 1.2);
      ctx.stroke();
      break;
    case 'open':
      filled(() => {
        ctx.beginPath();
        ctx.moveTo(x - 6.8 * w, y - 1.8);
        ctx.quadraticCurveTo(x, y - 0.6, x + 6.8 * w, y - 1.8);
        ctx.quadraticCurveTo(x + 5.8 * w, y + 5.6, x, y + 6.2);
        ctx.quadraticCurveTo(x - 5.8 * w, y + 5.6, x - 6.8 * w, y - 1.8);
        ctx.closePath();
      }, true);
      break;
    case 'small_o':
      filled(() => {
        ctx.beginPath();
        ctx.ellipse(x, y + 1.2, 2.8 * w, 3.4, 0, 0, Math.PI * 2);
      });
      break;
    case 'flat':
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 4.6 * w, y + 0.6);
      ctx.quadraticCurveTo(x, y + 1.4, x + 4.6 * w, y + 0.6);
      ctx.stroke();
      break;
    case 'grin': {
      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(x - 8.4 * w, y - 2);
        ctx.quadraticCurveTo(x, y + 0.2, x + 8.4 * w, y - 2);
        ctx.quadraticCurveTo(x + 6.2 * w, y + 7.2, x, y + 7.4);
        ctx.quadraticCurveTo(x - 6.2 * w, y + 7.2, x - 8.4 * w, y - 2);
        ctx.closePath();
      };
      ctx.fillStyle = lip;
      trace();
      ctx.fill();
      ctx.save();
      trace();
      ctx.clip();
      ctx.fillStyle = '#fffdf9';
      ctx.fillRect(x - 9 * w, y - 3, 18 * w, 3.6);
      ctx.fillStyle = mix(lip, '#e05a6a', 0.4);
      ctx.beginPath();
      ctx.ellipse(x, y + 6.6, 4.6 * w, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 1.7;
      trace();
      ctx.stroke();
      break;
    }
    case 'pout':
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 1.2, y - 3.2);
      ctx.quadraticCurveTo(x + 3.4 * w, y - 2.6, x + 0.6, y);
      ctx.quadraticCurveTo(x + 3.4 * w, y + 2.6, x - 1.2, y + 3.2);
      ctx.stroke();
      break;
    case 'tongue':
      ctx.beginPath();
      ctx.moveTo(x - 6 * w, y - 1);
      ctx.quadraticCurveTo(x, y + 3.2, x + 6 * w, y - 1);
      ctx.stroke();
      ctx.fillStyle = mix(lip, '#e05a6a', 0.3);
      ctx.beginPath();
      ctx.moveTo(x - 0.2 - 3.2 * w, y + 1.4);
      ctx.quadraticCurveTo(x + 1.2, y + 9.4, x + 1.4 + 3.2 * w, y + 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160, 60, 70, 0.5)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x + 0.6, y + 2.4);
      ctx.lineTo(x + 0.8, y + 5.2);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// public API
// ---------------------------------------------------------------------------

/**
 * 只画眉 / 眼 / 嘴（不画头、腮红、鼻子），用于叠加在图片底模（如 gpt 生成的空白脸）上。
 * 锚点由调用方给出（例如经过网格变形后的位置）。
 */
export function renderFaceFeatures(
  ctx: CanvasRenderingContext2D,
  spec: AvatarSpec,
  anchors: AvatarAnchors,
  state: Partial<AvatarRenderState> = {},
): void {
  const st: AvatarRenderState = { ...DEFAULT_AVATAR_RENDER_STATE, ...state };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawBrows(ctx, spec, anchors);
  drawEyes(ctx, spec, anchors, st);
  drawMouth(ctx, spec, anchors);
  ctx.restore();
}

export interface AvatarRenderOptions {
  /** 跳过身体（例如只拼在小飞飞立绘头部时） */
  hideBody?: boolean;
  /** 只画光头底模（隐藏整个发型层） */
  hideHair?: boolean;
}

/**
 * 在 sprite space（240×312）中绘制完整头像。调用方负责 ctx 的缩放/平移。
 */
export function renderAvatar(
  ctx: CanvasRenderingContext2D,
  spec: AvatarSpec,
  state: Partial<AvatarRenderState> = {},
  options: AvatarRenderOptions = {},
): void {
  const st: AvatarRenderState = { ...DEFAULT_AVATAR_RENDER_STATE, ...state };
  const g = computeHeadGeometry(spec);
  const a = computeAnchors(spec, g);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (spec.showBody && !options.hideBody) drawBody(ctx, g);
  if (!options.hideHair) drawHairBack(ctx, spec, g, a);
  drawNeck(ctx, spec, g);
  drawEars(ctx, spec, g);
  drawSkull(ctx, spec, g);
  if (spec.hair.cap === 'none' || options.hideHair) drawBaldShine(ctx, spec, g);

  const preset =
    spec.expression !== 'none' ? FEIFEI_FACE_PRESET_OPTIONS.find((p) => p.id === spec.expression) : undefined;

  drawCheeks(ctx, spec, a, preset ? 0.15 : 0);
  drawNose(ctx, spec, a);

  if (preset) {
    const m: FaceAnchorMetrics = toFaceAnchorMetrics(spec, a, st.gazeX, st.gazeY);
    renderCustomFaceSpec(ctx, preset.face, m, st.now, {
      drawLiveSingleEye: (c, side, metrics) =>
        drawOneEye(c, side, side === -1 ? metrics.lx : metrics.rx, metrics.ey, spec, {
          ...st,
          gazeX: metrics.gazeX,
          gazeY: metrics.gazeY,
        }),
    });
  } else {
    drawBrows(ctx, spec, a);
    drawEyes(ctx, spec, a, st);
    drawMouth(ctx, spec, a);
  }
  if (!options.hideHair) {
    drawHairFront(ctx, spec, g, a);
    drawHairSides(ctx, spec, g, a);
    drawHairAccessory(ctx, spec, g, a);
  }
  ctx.restore();
}

/** 获取头像在 sprite space 中的推荐取景框（编辑器/缩略图使用） */
export function getAvatarFrame(spec: AvatarSpec, part: AvatarFramePart = 'full'): { x: number; y: number; w: number; h: number } {
  const g = computeHeadGeometry(spec);
  const a = computeAnchors(spec, g);
  switch (part) {
    case 'head':
      return square(g.cx, (g.top + g.chinY) / 2 + 2, Math.max(g.halfW * 2 + 30, g.chinY - g.top + 16));
    case 'eyes':
      return square(g.cx, a.ey - 2, a.rx - a.lx + 34);
    case 'brows':
      return square(g.cx, (a.browY + a.ey) / 2, a.rx - a.lx + 30);
    case 'nose':
      return square(g.cx, a.noseY + 2, 34);
    case 'mouth':
      return square(g.cx, a.my + 2, 34);
    case 'cheeks':
      return square(g.cx, a.cheekY - 4, a.cheekRx - a.cheekLx + 34);
    case 'ears':
      return square(g.cx, g.earY - 4, g.halfW * 2 + 52);
    case 'hair': {
      const top = getHairTop(spec, g, a) - 6;
      const bottom = spec.hair.back === 'long' || spec.hair.back === 'twintails' || spec.hair.sides === 'long' ? g.chinY + 56 : g.chinY + 8;
      return square(g.cx, (top + bottom) / 2, Math.max(bottom - top, g.halfW * 2.9));
    }
    default: {
      const top = Math.min(g.top - 12, getHairTop(spec, g, a) - 8);
      const bottom = spec.showBody ? g.chinY + 66 : g.chinY + 30;
      return square(g.cx, (top + bottom) / 2, bottom - top);
    }
  }
}

export type AvatarFramePart = 'full' | 'hair' | 'head' | 'eyes' | 'brows' | 'nose' | 'mouth' | 'cheeks' | 'ears';

function square(cx: number, cy: number, size: number) {
  return { x: cx - size / 2, y: cy - size / 2, w: size, h: size };
}

/** 便捷函数：把头像按取景框画进任意尺寸的画布 */
export function renderAvatarToCanvas(
  canvas: HTMLCanvasElement,
  spec: AvatarSpec,
  state: Partial<AvatarRenderState> = {},
  part: AvatarFramePart = 'full',
  options: AvatarRenderOptions = {},
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const f = getAvatarFrame(spec, part);
  const s = Math.min(canvas.width / f.w, canvas.height / f.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(s, 0, 0, s, (canvas.width - f.w * s) / 2 - f.x * s, (canvas.height - f.h * s) / 2 - f.y * s);
  renderAvatar(ctx, spec, state, options);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
