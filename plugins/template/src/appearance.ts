import {
  BUILTIN_LAYER_IDS,
  DEFAULT_LAYER_Z,
  type CompanionAppearanceSpec,
  type CompanionOutfitStyle,
} from '../../kit';

/**
 * 服装配色预设（换装只需要替换这一份数据 + 对应 PNG，不动动作代码）
 */
export const OUTFIT_PRESETS: Record<string, CompanionOutfitStyle> = {
  sailor: {
    sleeveStyle: 'straight',
    cuffStyle: 'stripe',
    sleeveColors: ['#dce8f8', '#f5f9ff', '#e4eefb'],
    cuffColor: '#365182',
    trimColor: '#ffffff',
    outlineColor: '#354463',
    handColor: '#fee4d2',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
  },
  hoodie: {
    sleeveStyle: 'puff',
    cuffStyle: 'band',
    sleeveColors: ['#a7d7c5', '#c8eadc', '#98cbb8'],
    cuffColor: '#6ea895',
    trimColor: 'rgba(255, 255, 255, 0.78)',
    outlineColor: '#3d584f',
    handColor: '#fee4d2',
    handBlushColor: 'rgba(244, 139, 130, 0.22)',
  },
};

/**
 * 形象层定义（纯美术路径 + 归一化锚点 + 服装风格 + 可选纸娃娃分层）
 *
 * 两种美术模式任选（可随时平滑升级到完整捏人）：
 * 1. 整图模式（默认）：只填 `sprites.idle / blink / happy / shy`，引擎自动挂 `builtin:body (z=0)`；
 * 2. 纸娃娃/捏人分层模式：在 `layers` 里按 `slot` + `pass` + `zIndex` 自由拆分
 *    `backHair (-10)` / `body (0)` / `outfit (10)` / `face (20)` / `frontHair (30)` / `headwear (40)`。
 */
export const TEMPLATE_APPEARANCE: CompanionAppearanceSpec = {
  id: 'my-companion',
  name: '示例伴侣',
  spriteSize: { width: 240, height: 312 },
  sprites: {
    idle: 'assets/idle.png',
    blink: 'assets/blink.png',
    happy: 'assets/happy.png',
    shy: 'assets/shy.png',
    // 纸娃娃/捏人部件示例（放到 assets/ 后在下方 layers 中开启即可）：
    // back_hair: 'assets/back_hair.png',
    // outfit_sailor: 'assets/outfit_sailor.png',
    // front_hair: 'assets/front_hair.png',
    // headwear_beret: 'assets/headwear_beret.png',
  },
  // 归一化锚点坐标（相对立绘宽高的 0..1 比例）
  anchors: {
    leftShoulder: { x: 0.34, y: 0.56 },
    rightShoulder: { x: 0.66, y: 0.56 },
    leftEye: { x: 0.39, y: 0.36 },
    rightEye: { x: 0.61, y: 0.36 },
    mouth: { x: 0.5, y: 0.44 },
    headTop: { x: 0.5, y: 0.12 },
  },
  outfit: OUTFIT_PRESETS.sailor,
  // 默认把手臂拆成 `leftSleeve/rightSleeve (z=10/11)` 和 `leftHand/rightHand (z=30/31)`，
  // 这样动作道具（如热茶杯 `z=20`）会自然夹在袖子前方、双手手掌后方！
  splitArmLayers: true,
  // 可选：任意调整内置组件的 `pass` / `zIndex` / `visible` / `transform`
  layerOverrides: {
    [BUILTIN_LAYER_IDS.blush]: { zIndex: DEFAULT_LAYER_Z.blush },
  },
  // 可选：纸娃娃多图层示例（直接支持后续捏人系统按槽位替换与调层）
  layers: [
    // {
    //   id: 'layer:back-hair',
    //   slot: 'backHair',
    //   pass: 'body',
    //   zIndex: DEFAULT_LAYER_Z.backHair,
    //   spriteKey: 'back_hair',
    // },
    // {
    //   id: 'layer:outfit',
    //   slot: 'outfit',
    //   pass: 'body',
    //   zIndex: DEFAULT_LAYER_Z.outfit,
    //   spriteKey: 'outfit_sailor',
    // },
    // {
    //   id: 'layer:front-hair',
    //   slot: 'frontHair',
    //   pass: 'body',
    //   zIndex: DEFAULT_LAYER_Z.frontHair,
    //   spriteKey: 'front_hair',
    // },
    // {
    //   id: 'layer:headwear',
    //   slot: 'headwear',
    //   pass: 'body',
    //   zIndex: DEFAULT_LAYER_Z.headwear,
    //   spriteKey: 'headwear_beret',
    //   transform: { offsetY: -4, scaleX: 1.0, scaleY: 1.0 },
    // },
  ],
  rig: {
    bodyScale: 0.95,
    armThickness: 0.88,
    armBend: 3.5,
  },
};
