import type { CompanionOutfitStyle, CompanionShoulderOverlayConfig } from '../../kit';

export type FeiFeiOutfitStyle = CompanionOutfitStyle;

/** 通用分层服装的肩领前景遮挡部位预设（衣领/肩线自动覆于动态袖根之前） */
const LAYERED_SHOULDER_OVERLAY: Readonly<CompanionShoulderOverlayConfig> = {
  enabled: true,
  mode: 'collar-mask',
  yMin: 152,
  yMax: 188,
  featherPx: 10,
  taperSleeveRoot: false,
};

/**
 * 小飞飞默认服装样式（粉红荷叶边连衣裙 + 奶油白蕾丝袖口 + 暖棕描边）
 * 给小飞飞换衣服时：只需替换 `assets/` 下的立绘，并传入/修改此配色与肩领部位配置即可。
 */
export const DEFAULT_FEIFEI_OUTFIT: Readonly<FeiFeiOutfitStyle> = {
  sleeveStyle: 'puff',
  cuffStyle: 'lace',
  sleeveColors: ['#e398ab', '#fad0d8', '#f2adbc'],
  cuffColor: '#fff9f5',
  trimColor: 'rgba(255, 248, 245, 0.90)',
  trimAccentColor: '#fff9f5',
  outlineColor: '#6d473d',
  handColor: '#fee2d0',
  handBlushColor: 'rgba(244, 139, 130, 0.22)',
  shoulderOverlay: {
    enabled: true,
    mode: 'sprite-flanks',
    yMin: 151,
    yMax: 197,
    warmInkOnly: true,
    taperSleeveRoot: true,
  },
};

/**
 * 换装配色预设（配合衣橱服装图层，实时联动小飞飞打字/握鼠动态袖子、袖口与肩领遮挡部位，无需修改动画或表情代码）
 */
export const FEIFEI_OUTFIT_PRESETS: Readonly<Record<string, FeiFeiOutfitStyle>> = {
  'pink-lace': { ...DEFAULT_FEIFEI_OUTFIT },
  'sailor-navy': {
    sleeveStyle: 'straight',
    cuffStyle: 'stripe',
    sleeveColors: ['#efe4d8', '#fffaf3', '#f7ede2'],
    cuffColor: '#364470',
    trimColor: '#fff9f2',
    outlineColor: '#3b415e',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.12,
    shoulderInsetX: 3.0,
  },
  'mint-hoodie': {
    sleeveStyle: 'puff',
    cuffStyle: 'band',
    sleeveColors: ['#a4cbb6', '#d8eee1', '#b8dcc8'],
    cuffColor: '#7ea892',
    trimColor: 'rgba(255, 250, 245, 0.85)',
    outlineColor: '#56624d',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.10,
    shoulderInsetX: 3.0,
  },
  'sunflower-overalls': {
    sleeveStyle: 'puff',
    cuffStyle: 'band',
    sleeveColors: ['#f4cb6c', '#ffefb8', '#fbd985'],
    cuffColor: '#c98038',
    trimColor: '#fff9eb',
    outlineColor: '#7a4a24',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.10,
    shoulderInsetX: 3.5,
  },
  'berry-cardigan': {
    sleeveStyle: 'puff',
    cuffStyle: 'band',
    sleeveColors: ['#e9d8c9', '#fff7ef', '#f4e7db'],
    cuffColor: '#c5635c',
    trimColor: '#fff7f0',
    outlineColor: '#6d4039',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.10,
    shoulderInsetX: 3.5,
  },
  'forest-fairy': {
    sleeveStyle: 'puff',
    cuffStyle: 'lace',
    sleeveColors: ['#b7cf9f', '#eef3d0', '#d1e1b2'],
    cuffColor: '#fff9ec',
    trimColor: 'rgba(255, 250, 238, 0.90)',
    outlineColor: '#6d582e',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.08,
    shoulderInsetX: 4.5,
  },
  mermaid: {
    sleeveStyle: 'puff',
    cuffStyle: 'lace',
    sleeveColors: ['#d8c4ea', '#f7eafc', '#f3cfe0'],
    cuffColor: '#fff9fc',
    trimColor: 'rgba(220, 244, 255, 0.90)',
    outlineColor: '#755464',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { ...LAYERED_SHOULDER_OVERLAY },
    sleeveThicknessScale: 1.08,
    shoulderInsetX: 4.5,
  },
  'summer-short': {
    sleeveStyle: 'short',
    cuffStyle: 'none',
    sleeveColors: ['#ffd479', '#ffe8a8', '#ffd479'],
    cuffColor: '#fff9f5',
    trimColor: '#ffffff',
    outlineColor: '#6d473d',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderOverlay: { enabled: false },
  },
};
