import type { CompanionOutfitStyle } from '../../kit';

export type FeiFeiOutfitStyle = CompanionOutfitStyle;

/**
 * 小飞飞默认服装样式（粉红荷叶边连衣裙 + 奶油白蕾丝袖口 + 暖棕描边）
 * 给小飞飞换衣服时：只需替换 `assets/` 下的 4 张 240x312 立绘，并传入/修改此配色对象即可。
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
  shoulderRuffle: {
    enabled: true,
    yMin: 151,
    yMax: 197,
    warmInkOnly: true,
  },
};

/**
 * 示例换装配色预设（配合同机位新立绘 PNG 即可无缝换装，无需修改动画或表情代码）
 */
export const FEIFEI_OUTFIT_PRESETS: Readonly<Record<string, FeiFeiOutfitStyle>> = {
  'pink-lace': { ...DEFAULT_FEIFEI_OUTFIT },
  'sailor-navy': {
    sleeveStyle: 'straight',
    cuffStyle: 'stripe',
    sleeveColors: ['#dce8f8', '#f5f9ff', '#e4eefb'],
    cuffColor: '#2f4b7c',
    trimColor: '#ffffff',
    outlineColor: '#3b4a68',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderRuffle: { enabled: false },
  },
  'mint-hoodie': {
    sleeveStyle: 'puff',
    cuffStyle: 'band',
    sleeveColors: ['#9fd4c0', '#c7ebdd', '#96ccb8'],
    cuffColor: '#6ea895',
    trimColor: 'rgba(255, 255, 255, 0.78)',
    outlineColor: '#3e5950',
    handColor: '#fee2d0',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
    shoulderRuffle: { enabled: false },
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
    shoulderRuffle: { enabled: false },
  },
};
