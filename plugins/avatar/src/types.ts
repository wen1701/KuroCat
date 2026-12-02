/**
 * 小飞飞捏人系统 —— 数据模型
 *
 * 一个独立于任何伴侣插件的 2D 程序化头像（捏人）模型，以小飞飞（FeiFei）为基础模型：
 *   - 坐标系与小飞飞立绘一致（240 × 312 sprite space），五官锚点默认与小飞飞完全重合；
 *   - 拆分为「光头底模（skull）」「脸型（face）」「五官（eyes / brows / nose / mouth / cheeks）」三大层；
 *   - 画风沿用小飞飞的暖可可色绘本水彩风：圆润描边、奶油肤色、草莓牛奶粉腮红与嘴巴。
 */

export const AVATAR_SPEC_VERSION = 1 as const;

// ---------------------------------------------------------------------------
// 部件枚举
// ---------------------------------------------------------------------------

export type AvatarEarStyle = 'round' | 'small' | 'elf' | 'none';
export type AvatarFaceShape = 'round' | 'bun' | 'egg' | 'heart' | 'square' | 'long';
export type AvatarEyeStyle = 'doll' | 'bean' | 'almond' | 'droopy' | 'cat' | 'dot' | 'smile' | 'sleepy';
export type AvatarLashStyle = 'none' | 'soft' | 'long';
export type AvatarBrowStyle = 'soft' | 'straight' | 'arched' | 'thick' | 'worried' | 'none';
export type AvatarNoseStyle = 'dot' | 'button' | 'line' | 'tri' | 'none';
export type AvatarMouthStyle = 'smile' | 'cat' | 'open' | 'small_o' | 'flat' | 'grin' | 'pout' | 'tongue';
export type AvatarBlushStyle = 'round' | 'hatch' | 'wide' | 'none';
export type AvatarHairCap = 'updo' | 'round' | 'sleek' | 'none';
export type AvatarHairBack = 'short' | 'none' | 'bob' | 'long' | 'twintails' | 'bun';
export type AvatarBangsStyle = 'swept' | 'straight' | 'side' | 'curtain' | 'none';
export type AvatarSideLocks = 'wisps' | 'long' | 'none';
export type AvatarHairAccessory = 'bow' | 'clip' | 'flower' | 'none';

// ---------------------------------------------------------------------------
// Spec
// ---------------------------------------------------------------------------

/** 光头底模：头骨轮廓、耳朵、脖子与皮肤 */
export interface AvatarSkullSpec {
  /** 头宽倍率 */
  width: number;
  /** 头顶（颅顶）高度倍率 */
  crown: number;
  /** 光头高光强度 0~1 */
  shine: number;
  /** 肤色 */
  skin: string;
  ears: AvatarEarStyle;
  earSize: number;
  /** 耳朵上下偏移（px） */
  earY: number;
  /** 脖子粗细倍率 */
  neck: number;
}

/** 脸型：下半脸轮廓 */
export interface AvatarFaceSpec {
  shape: AvatarFaceShape;
  /** 脸长倍率（影响下巴与五官纵向分布） */
  length: number;
  /** 脸颊肉感 0~1 */
  cheek: number;
  /** 下颌宽度 0~1 */
  jaw: number;
  /** 下巴尖度 0~1 */
  chin: number;
}

export interface AvatarEyeSpec {
  style: AvatarEyeStyle;
  size: number;
  /** 眼距偏移（px，正=更开） */
  spacing: number;
  /** 眼睛上下偏移（px，正=下移） */
  y: number;
  /** 眼角倾斜（度，正=外眼角上挑） */
  tilt: number;
  iris: string;
  lashes: AvatarLashStyle;
}

export interface AvatarBrowSpec {
  style: AvatarBrowStyle;
  /** 眉毛与眼睛的距离偏移（px，正=更高） */
  lift: number;
  thickness: number;
  /** 眉尾倾斜（px，正=眉尾上扬） */
  tilt: number;
  color: string;
}

export interface AvatarNoseSpec {
  style: AvatarNoseStyle;
  size: number;
  y: number;
}

export interface AvatarMouthSpec {
  style: AvatarMouthStyle;
  width: number;
  y: number;
  color: string;
}

export interface AvatarCheekSpec {
  blush: AvatarBlushStyle;
  intensity: number;
  color: string;
  freckles: boolean;
}

/** 发型层：发冠（盖住颅顶）+ 刘海 + 侧发 + 后发 + 发饰，可独立组合；cap='none' 即光头 */
export interface AvatarHairSpec {
  cap: AvatarHairCap;
  back: AvatarHairBack;
  bangs: AvatarBangsStyle;
  sides: AvatarSideLocks;
  accessory: AvatarHairAccessory;
  color: string;
  accessoryColor: string;
  /** 发量（发冠蓬松度） */
  volume: number;
  /** 刘海长度倍率 */
  bangsLength: number;
  /** 发旋 / 分缝横向位置（-0.5 左 ~ 0.5 右，小飞飞 ≈ 0.26） */
  part: number;
  accessorySize: number;
}

export interface AvatarSpec {
  version: typeof AVATAR_SPEC_VERSION;
  name: string;
  skull: AvatarSkullSpec;
  face: AvatarFaceSpec;
  eyes: AvatarEyeSpec;
  brows: AvatarBrowSpec;
  nose: AvatarNoseSpec;
  mouth: AvatarMouthSpec;
  cheeks: AvatarCheekSpec;
  hair: AvatarHairSpec;
  /** 叠加小飞飞表情库（FEIFEI_FACE_PRESET_OPTIONS 的 id，'none' = 使用捏出来的五官） */
  expression: string;
  /** 是否显示小飞飞粉色连衣裙半身 */
  showBody: boolean;
}

// ---------------------------------------------------------------------------
// 选项目录（供编辑器与校验共用）
// ---------------------------------------------------------------------------

export interface AvatarOption<T extends string> {
  id: T;
  label: string;
  tip: string;
}

export const AVATAR_EAR_OPTIONS: ReadonlyArray<AvatarOption<AvatarEarStyle>> = [
  { id: 'round', label: '圆耳', tip: '小飞飞同款圆润小耳朵' },
  { id: 'small', label: '小耳', tip: '更小巧贴头的耳朵' },
  { id: 'elf', label: '精灵耳', tip: '尖尖的精灵耳' },
  { id: 'none', label: '无耳', tip: '隐藏耳朵' },
];

export const AVATAR_FACE_SHAPE_OPTIONS: ReadonlyArray<AvatarOption<AvatarFaceShape>> = [
  { id: 'round', label: '圆脸', tip: '小飞飞基础脸型：圆润饱满' },
  { id: 'bun', label: '包子脸', tip: '脸颊肉嘟嘟、下颌更宽' },
  { id: 'egg', label: '鹅蛋脸', tip: '柔和椭圆，略长' },
  { id: 'heart', label: '瓜子脸', tip: '上宽下窄，尖下巴' },
  { id: 'square', label: '方圆脸', tip: '下颌宽、下巴平' },
  { id: 'long', label: '长脸', tip: '纵向更长、更成熟' },
];

export const AVATAR_EYE_OPTIONS: ReadonlyArray<AvatarOption<AvatarEyeStyle>> = [
  { id: 'doll', label: '娃娃眼', tip: '小飞飞同款：眼白 + 可可色大瞳 + 双高光' },
  { id: 'bean', label: '黑豆眼', tip: '圆滚滚的深色大眼珠 + 星星高光' },
  { id: 'almond', label: '杏仁眼', tip: '略扁的杏仁形眼眶' },
  { id: 'droopy', label: '下垂眼', tip: '外眼角下垂，无辜感' },
  { id: 'cat', label: '猫眼', tip: '外眼角上挑，眼尾拉长' },
  { id: 'dot', label: '豆豆眼', tip: '小小的圆点眼' },
  { id: 'smile', label: '笑眼', tip: '弯弯的 ^ ^ 笑眼' },
  { id: 'sleepy', label: '眯眯眼', tip: '安静的下弧线' },
];

export const AVATAR_LASH_OPTIONS: ReadonlyArray<AvatarOption<AvatarLashStyle>> = [
  { id: 'none', label: '无睫毛', tip: '' },
  { id: 'soft', label: '小翘睫', tip: '小飞飞同款单根眼尾翘睫' },
  { id: 'long', label: '长睫毛', tip: '三根卷翘睫毛' },
];

export const AVATAR_BROW_OPTIONS: ReadonlyArray<AvatarOption<AvatarBrowStyle>> = [
  { id: 'soft', label: '柔弧眉', tip: '小飞飞同款细长弧眉' },
  { id: 'straight', label: '平眉', tip: '平直温和' },
  { id: 'arched', label: '挑眉', tip: '高高拱起' },
  { id: 'thick', label: '粗眉', tip: '圆头粗短眉' },
  { id: 'worried', label: '八字眉', tip: '眉头上扬的委屈眉' },
  { id: 'none', label: '无眉', tip: '隐藏眉毛' },
];

export const AVATAR_NOSE_OPTIONS: ReadonlyArray<AvatarOption<AvatarNoseStyle>> = [
  { id: 'dot', label: '小圆点', tip: '小飞飞同款可可色小鼻点' },
  { id: 'button', label: '纽扣鼻', tip: '小小的弧形鼻底' },
  { id: 'line', label: '勾线鼻', tip: '一笔小勾' },
  { id: 'tri', label: '三角鼻', tip: '柔和三角阴影' },
  { id: 'none', label: '无鼻', tip: '隐藏鼻子' },
];

export const AVATAR_MOUTH_OPTIONS: ReadonlyArray<AvatarOption<AvatarMouthStyle>> = [
  { id: 'smile', label: '微笑', tip: '小飞飞同款浅浅微笑' },
  { id: 'cat', label: '猫咪嘴', tip: 'ω 形猫咪嘴' },
  { id: 'open', label: '开心张嘴', tip: '草莓牛奶粉 D 字嘴' },
  { id: 'small_o', label: '小 o 嘴', tip: '惊讶的小圆嘴' },
  { id: 'flat', label: '一字嘴', tip: '平静的短线' },
  { id: 'grin', label: '露齿笑', tip: '咧嘴大笑露小白牙' },
  { id: 'pout', label: '嘟嘴', tip: '3 字嘟嘴' },
  { id: 'tongue', label: '吐舌', tip: '调皮吐小舌头' },
];

export const AVATAR_BLUSH_OPTIONS: ReadonlyArray<AvatarOption<AvatarBlushStyle>> = [
  { id: 'round', label: '圆腮红', tip: '柔和水彩圆形晕染（无斜线）' },
  { id: 'hatch', label: '斜线腮红', tip: '小飞飞同款绘本斜线红晕' },
  { id: 'wide', label: '横向腮红', tip: '横跨鼻梁的大片红晕' },
  { id: 'none', label: '无腮红', tip: '' },
];

export const AVATAR_HAIR_CAP_OPTIONS: ReadonlyArray<AvatarOption<AvatarHairCap>> = [
  { id: 'updo', label: '盘发', tip: '小飞飞同款：头顶蓬松盘起扎成小揪' },
  { id: 'round', label: '蓬松', tip: '圆润蓬松的短发顶' },
  { id: 'sleek', label: '贴头', tip: '服帖顺滑的发顶' },
  { id: 'none', label: '光头', tip: '露出光头底模' },
];

export const AVATAR_BANGS_OPTIONS: ReadonlyArray<AvatarOption<AvatarBangsStyle>> = [
  { id: 'swept', label: '斜扫刘海', tip: '小飞飞同款：偏分斜扫，额头露出小三角' },
  { id: 'straight', label: '齐刘海', tip: '整齐的空气齐刘海' },
  { id: 'side', label: '侧分', tip: '大侧分长刘海' },
  { id: 'curtain', label: '八字刘海', tip: '中分八字刘海' },
  { id: 'none', label: '无刘海', tip: '露出整个额头' },
];

export const AVATAR_SIDE_LOCK_OPTIONS: ReadonlyArray<AvatarOption<AvatarSideLocks>> = [
  { id: 'wisps', label: '耳前碎发', tip: '小飞飞同款：耳前一缕细碎发' },
  { id: 'long', label: '长鬓发', tip: '垂到胸前的长鬓发' },
  { id: 'none', label: '无', tip: '不留鬓发' },
];

export const AVATAR_HAIR_BACK_OPTIONS: ReadonlyArray<AvatarOption<AvatarHairBack>> = [
  { id: 'short', label: '耳后短发', tip: '小飞飞同款：盘发后耳后垂下的一截短发' },
  { id: 'none', label: '无后发', tip: '头发全部盘起' },
  { id: 'bob', label: '波波头', tip: '齐下巴的内扣短发' },
  { id: 'long', label: '长直发', tip: '披肩长发' },
  { id: 'twintails', label: '双马尾', tip: '两侧扎起的双马尾' },
  { id: 'bun', label: '丸子头', tip: '脑后一颗圆丸子' },
];

export const AVATAR_HAIR_ACCESSORY_OPTIONS: ReadonlyArray<AvatarOption<AvatarHairAccessory>> = [
  { id: 'bow', label: '大蝴蝶结', tip: '小飞飞同款奶油白大蝴蝶结 + 粉色发结' },
  { id: 'clip', label: '星星发夹', tip: '侧边小星星发夹' },
  { id: 'flower', label: '小花', tip: '耳上一朵小花' },
  { id: 'none', label: '无', tip: '不戴发饰' },
];

export const AVATAR_HAIR_SWATCHES: ReadonlyArray<string> = [
  '#a06a4d', // 小飞飞
  '#6b4430',
  '#3a2a24',
  '#d9a35e',
  '#c96a3c',
  '#f2a7b8',
  '#d9d3e3',
  '#7ea6d8',
];

export const AVATAR_ACCESSORY_SWATCHES: ReadonlyArray<string> = [
  '#fff6ec', // 小飞飞奶油白
  '#ff9ebb',
  '#f7d26a',
  '#9fd4c0',
  '#a9c4f2',
  '#e8707e',
];

export const AVATAR_SKIN_SWATCHES: ReadonlyArray<string> = [
  '#fee3d0', // 小飞飞
  '#fff0e6',
  '#f9d9c2',
  '#f1c4a3',
  '#d9a27e',
  '#a8704e',
  '#e8f1ff',
  '#d8f0dd',
];

export const AVATAR_IRIS_SWATCHES: ReadonlyArray<string> = [
  '#4c2615', // 小飞飞可可棕
  '#2b1b17',
  '#6b4a2a',
  '#3d6a9a',
  '#3f7a5a',
  '#8a4fa8',
  '#c2503e',
  '#9a7a2a',
];

export const AVATAR_BROW_SWATCHES: ReadonlyArray<string> = [
  '#8a5a3e', // 小飞飞
  '#6a3e2e',
  '#4a281c',
  '#9a6a4a',
  '#c9a27a',
  '#2b2b2b',
  '#d88a9c',
];

export const AVATAR_LIP_SWATCHES: ReadonlyArray<string> = [
  '#f7b2bc', // 小飞飞草莓牛奶粉
  '#f29aa6',
  '#e8707e',
  '#f4b48c',
  '#d98aa8',
  '#c76a6a',
];

export const AVATAR_BLUSH_SWATCHES: ReadonlyArray<string> = [
  '#f48b82',
  '#ff9ebb',
  '#f2a07b',
  '#e57373',
  '#c58bd6',
];

// ---------------------------------------------------------------------------
// 数值参数范围（UI 滑杆 + sanitize 共用）
// ---------------------------------------------------------------------------

export interface AvatarRange {
  min: number;
  max: number;
  step: number;
}

export const AVATAR_RANGES = {
  'skull.width': { min: 0.82, max: 1.18, step: 0.01 },
  'skull.crown': { min: 0.85, max: 1.2, step: 0.01 },
  'skull.shine': { min: 0, max: 1, step: 0.05 },
  'skull.earSize': { min: 0.6, max: 1.5, step: 0.02 },
  'skull.earY': { min: -10, max: 10, step: 0.5 },
  'skull.neck': { min: 0.7, max: 1.4, step: 0.02 },
  'face.length': { min: 0.85, max: 1.35, step: 0.01 },
  'face.cheek': { min: 0, max: 1, step: 0.02 },
  'face.jaw': { min: 0, max: 1, step: 0.02 },
  'face.chin': { min: 0, max: 1, step: 0.02 },
  'eyes.size': { min: 0.65, max: 1.45, step: 0.02 },
  'eyes.spacing': { min: -8, max: 10, step: 0.5 },
  'eyes.y': { min: -8, max: 8, step: 0.5 },
  'eyes.tilt': { min: -14, max: 14, step: 0.5 },
  'brows.lift': { min: -5, max: 8, step: 0.5 },
  'brows.thickness': { min: 0.6, max: 2.2, step: 0.05 },
  'brows.tilt': { min: -4, max: 4, step: 0.25 },
  'nose.size': { min: 0.6, max: 1.8, step: 0.05 },
  'nose.y': { min: -5, max: 5, step: 0.5 },
  'mouth.width': { min: 0.6, max: 1.6, step: 0.02 },
  'mouth.y': { min: -6, max: 6, step: 0.5 },
  'cheeks.intensity': { min: 0, max: 1, step: 0.05 },
  'hair.volume': { min: 0.7, max: 1.4, step: 0.02 },
  'hair.bangsLength': { min: 0.6, max: 1.35, step: 0.02 },
  'hair.part': { min: -0.5, max: 0.5, step: 0.01 },
  'hair.accessorySize': { min: 0.6, max: 1.3, step: 0.02 },
} as const satisfies Record<string, AvatarRange>;

export type AvatarNumericPath = keyof typeof AVATAR_RANGES;

/** 每种脸型对应的脸部参数基线（选择脸型时套用，滑杆可再微调） */
export const AVATAR_FACE_SHAPE_PARAMS: Readonly<
  Record<AvatarFaceShape, Pick<AvatarFaceSpec, 'length' | 'cheek' | 'jaw' | 'chin'>>
> = {
  // round = 小飞飞实测：下半脸超椭圆 p=2.8, q=2
  round: { length: 1.0, cheek: 0.5, jaw: 0.5, chin: 0.2 },
  bun: { length: 0.95, cheek: 0.95, jaw: 0.75, chin: 0.1 },
  egg: { length: 1.12, cheek: 0.4, jaw: 0.3, chin: 0.42 },
  heart: { length: 1.08, cheek: 0.35, jaw: 0.12, chin: 0.78 },
  square: { length: 1.0, cheek: 0.5, jaw: 1.0, chin: 0.05 },
  long: { length: 1.22, cheek: 0.3, jaw: 0.5, chin: 0.35 },
};

// ---------------------------------------------------------------------------
// 基础模型 & 预设
// ---------------------------------------------------------------------------

/** 小飞飞发型（按 feifei_idle.png 实测发际线、发色校准） */
export const FEIFEI_HAIR: Readonly<AvatarHairSpec> = Object.freeze({
  cap: 'updo',
  back: 'short',
  bangs: 'swept',
  sides: 'wisps',
  accessory: 'bow',
  color: '#a06a4d',
  accessoryColor: '#fff6ec',
  volume: 1,
  bangsLength: 1,
  part: 0.26,
  accessorySize: 1,
}) as AvatarHairSpec;

/** 小飞飞基础模型：脸型、五官、发型均与小飞飞立绘对齐 */
export const FEIFEI_BASE_AVATAR: Readonly<AvatarSpec> = Object.freeze({
  version: AVATAR_SPEC_VERSION,
  name: '小飞飞',
  skull: { width: 1.0, crown: 1.0, shine: 0.5, skin: '#fee3d0', ears: 'round', earSize: 1.0, earY: 0, neck: 1.0 },
  face: { shape: 'round', ...AVATAR_FACE_SHAPE_PARAMS.round },
  eyes: { style: 'doll', size: 1.0, spacing: 0, y: 0, tilt: 0, iris: '#4c2615', lashes: 'soft' },
  brows: { style: 'soft', lift: 0, thickness: 1.0, tilt: 0, color: '#8a5a3e' },
  nose: { style: 'dot', size: 1.0, y: 0 },
  mouth: { style: 'smile', width: 1.0, y: 0, color: '#f7b2bc' },
  cheeks: { blush: 'hatch', intensity: 0.8, color: '#f48b82', freckles: false },
  hair: { ...FEIFEI_HAIR },
  expression: 'none',
  showBody: true,
}) as AvatarSpec;

export function cloneAvatarSpec(spec: AvatarSpec): AvatarSpec {
  return JSON.parse(JSON.stringify(spec)) as AvatarSpec;
}

function variant(name: string, patch: DeepPartial<AvatarSpec>): AvatarSpec {
  return mergeAvatarSpec(cloneAvatarSpec(FEIFEI_BASE_AVATAR), { ...patch, name });
}

export const AVATAR_PRESETS: ReadonlyArray<AvatarSpec> = [
  cloneAvatarSpec(FEIFEI_BASE_AVATAR),
  variant('光头小飞飞', {
    hair: { cap: 'none', back: 'none', bangs: 'none', sides: 'none', accessory: 'none' },
  }),
  variant('团子', {
    hair: { cap: 'round', back: 'bun', bangs: 'straight', sides: 'none', accessory: 'flower', color: '#3a2a24', accessoryColor: '#ff9ebb' },
    face: { shape: 'bun', ...AVATAR_FACE_SHAPE_PARAMS.bun },
    eyes: { style: 'bean', size: 1.08 },
    mouth: { style: 'cat' },
    cheeks: { blush: 'hatch', intensity: 0.8 },
    nose: { style: 'dot' },
  }),
  variant('小机灵', {
    face: { shape: 'heart', ...AVATAR_FACE_SHAPE_PARAMS.heart },
    eyes: { style: 'cat', tilt: 6, iris: '#3f7a5a', lashes: 'long' },
    brows: { style: 'arched', tilt: 1.5 },
    mouth: { style: 'tongue' },
    skull: { ears: 'elf' },
    hair: { cap: 'round', back: 'twintails', bangs: 'side', sides: 'none', accessory: 'clip', color: '#f2a7b8', accessoryColor: '#f7d26a', part: -0.3 },
  }),
  variant('瞌睡虫', {
    face: { shape: 'egg', ...AVATAR_FACE_SHAPE_PARAMS.egg },
    eyes: { style: 'sleepy' },
    brows: { style: 'worried' },
    mouth: { style: 'small_o', width: 0.8 },
    cheeks: { blush: 'wide', intensity: 0.5, freckles: true },
    hair: { cap: 'sleek', back: 'long', bangs: 'curtain', sides: 'long', accessory: 'none', color: '#d9a35e', part: 0 },
  }),
  variant('小卤蛋', {
    skull: { crown: 1.14, shine: 1.0, skin: '#f9d9c2' },
    face: { shape: 'square', ...AVATAR_FACE_SHAPE_PARAMS.square },
    eyes: { style: 'dot', size: 1.2 },
    brows: { style: 'thick', thickness: 1.4, color: '#4a281c' },
    nose: { style: 'button' },
    mouth: { style: 'grin' },
    hair: { cap: 'none', back: 'none', bangs: 'none', sides: 'none', accessory: 'none' },
  }),
];

// ---------------------------------------------------------------------------
// Merge / sanitize / random
// ---------------------------------------------------------------------------

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

export function mergeAvatarSpec(base: AvatarSpec, patch: DeepPartial<AvatarSpec>): AvatarSpec {
  const out = cloneAvatarSpec(base) as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof out[k] === 'object') {
      out[k] = { ...(out[k] as object), ...(v as object) };
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as unknown as AvatarSpec;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function pickEnum<T extends string>(v: unknown, opts: ReadonlyArray<AvatarOption<T>>, fb: T): T {
  return typeof v === 'string' && opts.some((o) => o.id === v) ? (v as T) : fb;
}

function pickColor(v: unknown, fb: string): string {
  return typeof v === 'string' && HEX_RE.test(v) ? v.toLowerCase() : fb;
}

function clampRange(path: AvatarNumericPath, v: unknown, fb: number): number {
  const r = AVATAR_RANGES[path];
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fb;
  return Math.min(r.max, Math.max(r.min, n));
}

/** 读取外部 JSON / localStorage 时使用，保证所有字段合法 */
export function sanitizeAvatarSpec(raw: unknown): AvatarSpec {
  const b = FEIFEI_BASE_AVATAR;
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Record<string, unknown> | unknown>;
  const g = (k: string): Record<string, unknown> =>
    (r[k] && typeof r[k] === 'object' ? r[k] : {}) as Record<string, unknown>;
  const sk = g('skull');
  const fa = g('face');
  const ey = g('eyes');
  const br = g('brows');
  const no = g('nose');
  const mo = g('mouth');
  const ch = g('cheeks');
  const ha = g('hair');
  const bh = b.hair;
  return {
    version: AVATAR_SPEC_VERSION,
    name: typeof r.name === 'string' && r.name.trim() ? (r.name as string).slice(0, 24) : b.name,
    skull: {
      width: clampRange('skull.width', sk.width, b.skull.width),
      crown: clampRange('skull.crown', sk.crown, b.skull.crown),
      shine: clampRange('skull.shine', sk.shine, b.skull.shine),
      skin: pickColor(sk.skin, b.skull.skin),
      ears: pickEnum(sk.ears, AVATAR_EAR_OPTIONS, b.skull.ears),
      earSize: clampRange('skull.earSize', sk.earSize, b.skull.earSize),
      earY: clampRange('skull.earY', sk.earY, b.skull.earY),
      neck: clampRange('skull.neck', sk.neck, b.skull.neck),
    },
    face: {
      shape: pickEnum(fa.shape, AVATAR_FACE_SHAPE_OPTIONS, b.face.shape),
      length: clampRange('face.length', fa.length, b.face.length),
      cheek: clampRange('face.cheek', fa.cheek, b.face.cheek),
      jaw: clampRange('face.jaw', fa.jaw, b.face.jaw),
      chin: clampRange('face.chin', fa.chin, b.face.chin),
    },
    eyes: {
      style: pickEnum(ey.style, AVATAR_EYE_OPTIONS, b.eyes.style),
      size: clampRange('eyes.size', ey.size, b.eyes.size),
      spacing: clampRange('eyes.spacing', ey.spacing, b.eyes.spacing),
      y: clampRange('eyes.y', ey.y, b.eyes.y),
      tilt: clampRange('eyes.tilt', ey.tilt, b.eyes.tilt),
      iris: pickColor(ey.iris, b.eyes.iris),
      lashes: pickEnum(ey.lashes, AVATAR_LASH_OPTIONS, b.eyes.lashes),
    },
    brows: {
      style: pickEnum(br.style, AVATAR_BROW_OPTIONS, b.brows.style),
      lift: clampRange('brows.lift', br.lift, b.brows.lift),
      thickness: clampRange('brows.thickness', br.thickness, b.brows.thickness),
      tilt: clampRange('brows.tilt', br.tilt, b.brows.tilt),
      color: pickColor(br.color, b.brows.color),
    },
    nose: {
      style: pickEnum(no.style, AVATAR_NOSE_OPTIONS, b.nose.style),
      size: clampRange('nose.size', no.size, b.nose.size),
      y: clampRange('nose.y', no.y, b.nose.y),
    },
    mouth: {
      style: pickEnum(mo.style, AVATAR_MOUTH_OPTIONS, b.mouth.style),
      width: clampRange('mouth.width', mo.width, b.mouth.width),
      y: clampRange('mouth.y', mo.y, b.mouth.y),
      color: pickColor(mo.color, b.mouth.color),
    },
    cheeks: {
      blush: pickEnum(ch.blush, AVATAR_BLUSH_OPTIONS, b.cheeks.blush),
      intensity: clampRange('cheeks.intensity', ch.intensity, b.cheeks.intensity),
      color: pickColor(ch.color, b.cheeks.color),
      freckles: typeof ch.freckles === 'boolean' ? ch.freckles : b.cheeks.freckles,
    },
    hair: {
      cap: pickEnum(ha.cap, AVATAR_HAIR_CAP_OPTIONS, bh.cap),
      back: pickEnum(ha.back, AVATAR_HAIR_BACK_OPTIONS, bh.back),
      bangs: pickEnum(ha.bangs, AVATAR_BANGS_OPTIONS, bh.bangs),
      sides: pickEnum(ha.sides, AVATAR_SIDE_LOCK_OPTIONS, bh.sides),
      accessory: pickEnum(ha.accessory, AVATAR_HAIR_ACCESSORY_OPTIONS, bh.accessory),
      color: pickColor(ha.color, bh.color),
      accessoryColor: pickColor(ha.accessoryColor, bh.accessoryColor),
      volume: clampRange('hair.volume', ha.volume, bh.volume),
      bangsLength: clampRange('hair.bangsLength', ha.bangsLength, bh.bangsLength),
      part: clampRange('hair.part', ha.part, bh.part),
      accessorySize: clampRange('hair.accessorySize', ha.accessorySize, bh.accessorySize),
    },
    expression: typeof r.expression === 'string' ? (r.expression as string) : 'none',
    showBody: typeof r.showBody === 'boolean' ? (r.showBody as boolean) : b.showBody,
  };
}

export function getAvatarNumber(spec: AvatarSpec, path: AvatarNumericPath): number {
  const [group, key] = path.split('.') as [keyof AvatarSpec, string];
  return (spec[group] as unknown as Record<string, number>)[key];
}

export function setAvatarNumber(spec: AvatarSpec, path: AvatarNumericPath, value: number): void {
  const [group, key] = path.split('.') as [keyof AvatarSpec, string];
  const r = AVATAR_RANGES[path];
  (spec[group] as unknown as Record<string, number>)[key] = Math.min(r.max, Math.max(r.min, value));
}

function rnd<T>(arr: ReadonlyArray<T>): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rndRange(path: AvatarNumericPath, spread = 0.6): number {
  const r = AVATAR_RANGES[path];
  const mid = (r.min + r.max) / 2;
  const v = mid + (Math.random() - 0.5) * (r.max - r.min) * spread;
  return Math.round(v / r.step) * r.step;
}

function weighted<T>(entries: ReadonlyArray<readonly [T, number]>): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of entries) {
    r -= w;
    if (r <= 0) return v;
  }
  return entries[entries.length - 1][0];
}

/**
 * 随机捏一个 —— 带「审美约束」的随机：
 *  - 光头必须有眉毛，否则面部重心丢失、显得怪异；
 *  - 瞳色以暖棕为主（小飞飞画风），彩色瞳仅给有眼白的眼型；
 *  - 豆豆眼/眯眯眼等小眼型强制更大尺寸、搭配温和眉形；
 *  - 精灵耳只配中等尺寸；深肤色降低光头高光。
 * 数值只在中段范围内随机，避免极端比例。
 */
export function randomAvatarSpec(): AvatarSpec {
  const shape = weighted<AvatarFaceShape>([
    ['round', 4],
    ['bun', 3],
    ['egg', 3],
    ['heart', 2],
    ['square', 1],
    ['long', 1],
  ]);
  const eyeStyle = weighted<AvatarEyeStyle>([
    ['doll', 5],
    ['bean', 4],
    ['almond', 3],
    ['droopy', 2],
    ['cat', 2],
    ['dot', 2],
    ['smile', 2],
    ['sleepy', 1],
  ]);
  const hasSocket = ['doll', 'almond', 'droopy', 'cat'].includes(eyeStyle);
  const tinyEye = eyeStyle === 'dot';
  const arcEye = eyeStyle === 'smile' || eyeStyle === 'sleepy';
  const iris = hasSocket && Math.random() < 0.35 ? rnd(AVATAR_IRIS_SWATCHES.slice(3)) : rnd(AVATAR_IRIS_SWATCHES.slice(0, 3));
  const browStyle = weighted<AvatarBrowStyle>(
    tinyEye
      ? [['soft', 4], ['straight', 2], ['thick', 3]]
      : [['soft', 5], ['straight', 2], ['arched', 2], ['thick', 2], ['worried', arcEye ? 0 : 1]],
  );
  const mouthStyle = weighted<AvatarMouthStyle>([
    ['smile', 5],
    ['cat', 3],
    ['open', 3],
    ['tongue', 2],
    ['grin', 1],
    ['pout', 1],
    ['small_o', browStyle === 'worried' ? 2 : 1],
    ['flat', 1],
  ]);
  const skin = weighted<string>([
    [AVATAR_SKIN_SWATCHES[0], 5],
    [AVATAR_SKIN_SWATCHES[1], 2],
    [AVATAR_SKIN_SWATCHES[2], 3],
    [AVATAR_SKIN_SWATCHES[3], 2],
    [AVATAR_SKIN_SWATCHES[4], 1.5],
    [AVATAR_SKIN_SWATCHES[5], 1.5],
  ]);
  const ears = weighted<AvatarEarStyle>([['round', 5], ['small', 2], ['elf', 1.5]]);
  return sanitizeAvatarSpec({
    name: '随机娃娃',
    skull: {
      width: rndRange('skull.width', 0.4),
      crown: rndRange('skull.crown', 0.4),
      shine: 0.3 + Math.random() * 0.5,
      skin,
      ears,
      earSize: ears === 'elf' ? 0.85 + Math.random() * 0.2 : rndRange('skull.earSize', 0.3),
      earY: 0,
      neck: 1,
    },
    face: { shape, ...AVATAR_FACE_SHAPE_PARAMS[shape] },
    eyes: {
      style: eyeStyle,
      size: tinyEye ? 1.22 + Math.random() * 0.18 : 0.92 + Math.random() * 0.22,
      spacing: rndRange('eyes.spacing', 0.25),
      y: 0,
      tilt: eyeStyle === 'cat' ? 3 + Math.random() * 5 : eyeStyle === 'droopy' ? -Math.random() * 3 : rndRange('eyes.tilt', 0.2),
      iris,
      lashes: weighted<AvatarLashStyle>([['soft', 4], ['long', 2], ['none', 1.5]]),
    },
    brows: {
      style: browStyle,
      lift: rndRange('brows.lift', 0.3),
      thickness: browStyle === 'thick' ? 1 + Math.random() * 0.4 : 0.9 + Math.random() * 0.4,
      tilt: rndRange('brows.tilt', 0.3),
      color: rnd(AVATAR_BROW_SWATCHES.slice(0, 3)),
    },
    nose: {
      style: weighted<AvatarNoseStyle>([['none', 3], ['dot', 3], ['button', 2], ['line', 1], ['tri', 1]]),
      size: 0.9 + Math.random() * 0.3,
      y: 0,
    },
    mouth: { style: mouthStyle, width: 0.85 + Math.random() * 0.3, y: 0, color: rnd(AVATAR_LIP_SWATCHES.slice(0, 4)) },
    cheeks: {
      blush: weighted<AvatarBlushStyle>([['round', 5], ['hatch', 3], ['wide', 1.5]]),
      intensity: 0.45 + Math.random() * 0.35,
      color: rnd(AVATAR_BLUSH_SWATCHES.slice(0, 3)),
      freckles: Math.random() < 0.18,
    },
    hair: randomHair(),
    expression: 'none',
    showBody: true,
  });
}

/**
 * 发型随机也带审美约束：发冠为光头时不配刘海/侧发；双马尾/长发不配长鬓发以免太杂；
 * 发色以自然色为主，偶尔出现粉、银、蓝等梦幻色。
 */
function randomHair(): AvatarHairSpec {
  const cap = weighted<AvatarHairCap>([['round', 5], ['updo', 3], ['sleek', 2], ['none', 1]]);
  if (cap === 'none') {
    return { ...FEIFEI_HAIR, cap, back: 'none', bangs: 'none', sides: 'none', accessory: 'none' };
  }
  const back = weighted<AvatarHairBack>(
    cap === 'updo' ? [['short', 3], ['none', 2], ['bun', 1]] : [['none', 2], ['bob', 3], ['long', 3], ['twintails', 2], ['bun', 1.5]],
  );
  const sides = weighted<AvatarSideLocks>(
    back === 'long' || back === 'twintails' ? [['wisps', 2], ['none', 3]] : [['wisps', 3], ['long', 1.5], ['none', 2]],
  );
  const natural = Math.random() < 0.8;
  return {
    cap,
    back,
    bangs: weighted<AvatarBangsStyle>([['swept', 3], ['straight', 3], ['side', 2], ['curtain', 2], ['none', cap === 'updo' ? 0 : 0.6]]),
    sides,
    accessory: weighted<AvatarHairAccessory>([['none', 3], ['bow', 2], ['clip', 2], ['flower', 2]]),
    color: natural ? rnd(AVATAR_HAIR_SWATCHES.slice(0, 5)) : rnd(AVATAR_HAIR_SWATCHES.slice(5)),
    accessoryColor: rnd(AVATAR_ACCESSORY_SWATCHES),
    volume: 0.9 + Math.random() * 0.25,
    bangsLength: 0.85 + Math.random() * 0.25,
    part: (Math.random() - 0.5) * 0.6,
    accessorySize: 0.8 + Math.random() * 0.25,
  };
}
