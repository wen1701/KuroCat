/**
 * 图片分层捏人场景（小样）
 *
 * 图层顺序：空白脸底模（变形 + 肤色）→ 代码五官（跟随变形锚点，可眨眼/看鼠标）
 *          → 头发图层（变形 + 发色）→ 配饰（可拖动 / 缩放 / 旋转，位置随变形跟随）
 */
import { computeAnchors, computeHeadGeometry, type AvatarAnchors } from '../geometry';
import { renderFaceFeatures, type AvatarRenderState } from '../renderer';
import { FEIFEI_BASE_AVATAR, type AvatarSpec } from '../types';
import { drawWarpedImage, localScale, unwarpPoint, warpPoint, type FaceWarpParams } from './meshWarp';
import { recolorHair, recolorSkin } from './recolor';

export interface PlacedAccessory {
  uid: string;
  id: string;
  /** 未变形 sprite space 中的中心点 */
  x: number;
  y: number;
  scale: number;
  /** 弧度 */
  rotation: number;
}

export interface LabState {
  base: string;
  warp: FaceWarpParams;
  skin: string;
  hair: string;
  /** null = 保持原发色 */
  hairColor: string | null;
  features: AvatarSpec;
  accessories: PlacedAccessory[];
}

export interface LabAssets {
  bases: Record<string, HTMLImageElement>;
  hairs: Record<string, HTMLImageElement | null>;
  accessories: Record<string, HTMLImageElement>;
}

/** 素材为 @2x，sprite space 为 240×312 */
const ASSET_SCALE = 2;
const SPRITE_W = 240;
const SPRITE_H = 312;

const FEIFEI_ANCHORS: AvatarAnchors = computeAnchors(FEIFEI_BASE_AVATAR, computeHeadGeometry(FEIFEI_BASE_AVATAR));

export function warpAnchors(warp: FaceWarpParams): AvatarAnchors {
  const a = FEIFEI_ANCHORS;
  const l = warpPoint(warp, a.lx, a.ey);
  const r = warpPoint(warp, a.rx, a.ey);
  const brow = warpPoint(warp, a.lx, a.browY);
  const nose = warpPoint(warp, a.mx, a.noseY);
  const mouth = warpPoint(warp, a.mx, a.my);
  const cl = warpPoint(warp, a.cheekLx, a.cheekY);
  const cr = warpPoint(warp, a.cheekRx, a.cheekY);
  return {
    lx: l.x,
    rx: r.x,
    ey: l.y,
    browY: brow.y,
    noseY: nose.y,
    mx: mouth.x,
    my: mouth.y,
    cheekLx: cl.x,
    cheekRx: cr.x,
    cheekY: cl.y,
  };
}

function makeLayerCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_W * ASSET_SCALE;
  c.height = SPRITE_H * ASSET_SCALE;
  return c;
}

export class LabScene {
  private readonly cache = new Map<string, HTMLCanvasElement>();
  private readonly alphaCache = new Map<string, ImageData>();

  constructor(private readonly assets: LabAssets) {}

  private cached(key: string, build: () => HTMLCanvasElement): HTMLCanvasElement {
    let c = this.cache.get(key);
    if (!c) {
      c = build();
      this.cache.set(key, c);
      // 简单限流：只保留最近 24 个
      if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value as string);
    }
    return c;
  }

  private warped(key: string, src: () => HTMLCanvasElement, warp: FaceWarpParams): HTMLCanvasElement {
    return this.cached(`${key}|w:${JSON.stringify(warp)}`, () => {
      const out = makeLayerCanvas();
      const ctx = out.getContext('2d')!;
      ctx.scale(ASSET_SCALE, ASSET_SCALE);
      drawWarpedImage(ctx, src(), warp);
      return out;
    });
  }

  baseLayer(state: LabState): HTMLCanvasElement {
    const img = this.assets.bases[state.base];
    const key = `base:${state.base}|skin:${state.skin}`;
    return this.warped(key, () => this.cached(key, () => recolorSkin(img, state.skin, ASSET_SCALE)), state.warp);
  }

  hairLayer(state: LabState): HTMLCanvasElement | null {
    const img = this.assets.hairs[state.hair];
    if (!img) return null;
    const key = `hair:${state.hair}|c:${state.hairColor ?? 'orig'}`;
    return this.warped(key, () => this.cached(key, () => recolorHair(img, state.hairColor)), state.warp);
  }

  /** ctx 需处于 sprite space（1 单位 = 1 sprite 像素） */
  render(ctx: CanvasRenderingContext2D, state: LabState, live: Partial<AvatarRenderState> = {}, selected?: string): void {
    ctx.drawImage(this.baseLayer(state), 0, 0, SPRITE_W, SPRITE_H);
    renderFaceFeatures(ctx, state.features, warpAnchors(state.warp), live);
    const hair = this.hairLayer(state);
    if (hair) ctx.drawImage(hair, 0, 0, SPRITE_W, SPRITE_H);
    for (const acc of state.accessories) this.drawAccessory(ctx, state, acc, acc.uid === selected);
  }

  accessoryTransform(state: LabState, acc: PlacedAccessory): { x: number; y: number; s: number; w: number; h: number } {
    const img = this.assets.accessories[acc.id];
    const p = warpPoint(state.warp, acc.x, acc.y);
    const s = acc.scale * localScale(state.warp, acc.x, acc.y);
    return { x: p.x, y: p.y, s, w: img.width / ASSET_SCALE, h: img.height / ASSET_SCALE };
  }

  private drawAccessory(ctx: CanvasRenderingContext2D, state: LabState, acc: PlacedAccessory, selected: boolean): void {
    const img = this.assets.accessories[acc.id];
    if (!img) return;
    const t = this.accessoryTransform(state, acc);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(acc.rotation);
    ctx.scale(t.s, t.s);
    ctx.drawImage(img, -t.w / 2, -t.h / 2, t.w, t.h);
    if (selected) {
      ctx.strokeStyle = 'rgba(217, 98, 136, 0.9)';
      ctx.setLineDash([3 / t.s, 2 / t.s]);
      ctx.lineWidth = 1 / t.s;
      ctx.strokeRect(-t.w / 2 - 2, -t.h / 2 - 2, t.w + 4, t.h + 4);
    }
    ctx.restore();
  }

  private alphaOf(id: string): ImageData {
    let a = this.alphaCache.get(id);
    if (!a) {
      const img = this.assets.accessories[id];
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const cx = c.getContext('2d', { willReadFrequently: true })!;
      cx.drawImage(img, 0, 0);
      a = cx.getImageData(0, 0, c.width, c.height);
      this.alphaCache.set(id, a);
    }
    return a;
  }

  /** 命中测试（sprite space 坐标），返回最上层命中的配饰 uid；按像素 alpha 判定，外扩 3px 容差 */
  hitTest(state: LabState, x: number, y: number): string | null {
    for (let i = state.accessories.length - 1; i >= 0; i--) {
      const acc = state.accessories[i];
      const t = this.accessoryTransform(state, acc);
      const dx = x - t.x;
      const dy = y - t.y;
      const cos = Math.cos(-acc.rotation);
      const sin = Math.sin(-acc.rotation);
      const lx = (dx * cos - dy * sin) / t.s + t.w / 2;
      const ly = (dx * sin + dy * cos) / t.s + t.h / 2;
      if (lx < -3 || ly < -3 || lx > t.w + 3 || ly > t.h + 3) continue;
      const a = this.alphaOf(acc.id);
      const tol = 3;
      for (let oy = -tol; oy <= tol; oy += tol) {
        for (let ox = -tol; ox <= tol; ox += tol) {
          const px = Math.round((lx + ox) * ASSET_SCALE);
          const py = Math.round((ly + oy) * ASSET_SCALE);
          if (px < 0 || py < 0 || px >= a.width || py >= a.height) continue;
          if (a.data[(py * a.width + px) * 4 + 3] > 40) return acc.uid;
        }
      }
    }
    return null;
  }

  /** 拖拽：把屏幕（已变形）位置换回未变形坐标 */
  unwarp(state: LabState, x: number, y: number): { x: number; y: number } {
    return unwarpPoint(state.warp, x, y);
  }
}
