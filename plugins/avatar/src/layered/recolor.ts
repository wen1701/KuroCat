/**
 * 图片部件重着色（保留水彩明暗与笔触）
 *
 * - 肤色：在头颈区域内按「暖色 + 高亮 + 低~中饱和」识别皮肤像素（软蒙版），
 *   对其做乘性染色 pixel × (目标肤色 / 参考肤色)。描边（深色）、裙子不受影响。
 * - 发色：按亮度重映射到目标色（target × lum / 参考亮度），保留发丝明暗；
 *   与发色色相差很远、且饱和的像素（如粉色发带）不改。
 */

export const REFERENCE_SKIN = '#fee3d0';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d > 0) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx === 0 ? 0 : d / mx, mx / 255];
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function toCanvas(img: CanvasImageSource & { width: number; height: number }): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  data: ImageData;
} {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { canvas, ctx, data: ctx.getImageData(0, 0, canvas.width, canvas.height) };
}

/** 皮肤区域（sprite space）：头部 y<150，以及脖子 x∈[98,141], y∈[150,166] */
function inSkinRegion(sx: number, sy: number): number {
  if (sy < 150) return 1;
  if (sy < 168 && sx > 98 && sx < 141) return 1 - smooth(160, 168, sy);
  return 0;
}

/**
 * @param scale 图片相对 sprite space 的倍率（@2x 素材传 2）
 */
export function recolorSkin(
  img: HTMLImageElement | HTMLCanvasElement,
  target: string,
  scale = 2,
): HTMLCanvasElement {
  const { canvas, ctx, data } = toCanvas(img);
  if (target.toLowerCase() === REFERENCE_SKIN) return canvas;
  const [tr, tg, tb] = hexToRgb(target);
  const [rr, rg, rb] = hexToRgb(REFERENCE_SKIN);
  const kr = tr / rr;
  const kg = tg / rg;
  const kb = tb / rb;
  const d = data.data;
  const w = canvas.width;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const px = (i / 4) % w;
    const py = Math.floor(i / 4 / w);
    const region = inSkinRegion(px / scale, py / scale);
    if (region <= 0) continue;
    const [h, s, v] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    const hueOk = h <= 40 || h >= 345 ? 1 : 0;
    // 皮肤：亮（v 高）、低~中饱和；腮红饱和度更高但同样染色；描边（暗）逐渐排除
    const m = region * hueOk * smooth(0.55, 0.78, v) * (1 - smooth(0.55, 0.7, s));
    if (m <= 0) continue;
    d[i] = d[i] * (1 - m) + Math.min(255, d[i] * kr) * m;
    d[i + 1] = d[i + 1] * (1 - m) + Math.min(255, d[i + 1] * kg) * m;
    d[i + 2] = d[i + 2] * (1 - m) + Math.min(255, d[i + 2] * kb) * m;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/**
 * 发色重着色。target 为 null 时返回原图。
 */
export function recolorHair(img: HTMLImageElement | HTMLCanvasElement, target: string | null): HTMLCanvasElement {
  const { canvas, ctx, data } = toCanvas(img);
  if (!target) return canvas;
  const d = data.data;
  // 统计原发色：不透明像素的平均色相 & 亮度
  let sumL = 0;
  let n = 0;
  let hx = 0;
  let hy = 0;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 200) continue;
    const [h, s] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sumL += l;
    n++;
    hx += Math.cos((h * Math.PI) / 180) * s;
    hy += Math.sin((h * Math.PI) / 180) * s;
  }
  if (!n) return canvas;
  const meanL = sumL / n;
  const hairHue = (Math.atan2(hy, hx) * 180) / Math.PI;
  const [tr, tg, tb] = hexToRgb(target);
  const tl = 0.299 * tr + 0.587 * tg + 0.114 * tb;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 4) continue;
    const [h, s] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    let dh = Math.abs(h - ((hairHue + 360) % 360));
    if (dh > 180) dh = 360 - dh;
    // 保护发带 / 发饰：色相差大且饱和
    const protect = smooth(28, 45, dh) * smooth(0.25, 0.4, s);
    const m = 1 - protect;
    if (m <= 0) continue;
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    // 亮度比：以原平均亮度对应目标色亮度；暗部（描边）保持暗
    const k = l / meanL;
    const lift = tl > meanL ? Math.pow(k, 0.85) : k;
    const nr = Math.min(255, tr * lift);
    const ng = Math.min(255, tg * lift);
    const nb = Math.min(255, tb * lift);
    d[i] = d[i] * (1 - m) + nr * m;
    d[i + 1] = d[i + 1] * (1 - m) + ng * m;
    d[i + 2] = d[i + 2] * (1 - m) + nb * m;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
