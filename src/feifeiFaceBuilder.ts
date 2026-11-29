/**
 * Modular, anchor-parameterized 2D facial expression builder & kaomoji studio for FeiFei
 * (reusable by any 2D companion supplying `FaceAnchorMetrics`).
 *
 * Visual style: soft warm-cocoa storybook watercolor picture-book aesthetic
 * (gentle rounded strokes, natural compact eye proportions, skin-direct comic marks,
 * pastel strawberry-milk pink organic mouths, nose-bridge pink hatch blush,
 * pale teal scared forehead washes, swirling sky-blue dizzy ribbons & fluffy cross sparkles).
 */

export type FeiFeiFaceFullMode =
  | 'none'
  | 'big_x'
  | 'big_x_tight'
  | 'big_dizzy'
  | 'big_faint'
  | 'big_question'
  | 'big_love';

export type FeiFeiFaceEyeStyle =
  | 'live'
  | 'sparkle'
  | 'cry'
  | 'white_shock'
  | 'chevron'
  | 'spiral'
  | 'x_eyes'
  | 'tired_line'
  | 'happy_arc'
  | 'gentle_down'
  | 'u_u'
  | 'wink_l'
  | 'wink_r'
  | 'star'
  | 'heart'
  | 'dot'
  | 'dizzy_o'
  | 'half_lid'
  | 'glare'
  | 'money';

export type FeiFeiFaceMouthStyle =
  | 'smile'
  | 'open_d'
  | 'peanut_wobble'
  | 'squiggle'
  | 'tiny_tri'
  | 'small_o'
  | 'cat_w'
  | 'uwu'
  | 'pout_3'
  | 'blep'
  | 'fang'
  | 'frown'
  | 'flat'
  | 'smug_grin'
  | 'grit'
  | 'drool'
  | 'zipper'
  | 'kiss_o';

export type FeiFeiFaceBrowStyle =
  | 'none'
  | 'soft'
  | 'happy'
  | 'worried'
  | 'angry'
  | 'flat'
  | 'surprised'
  | 'cocked';

export type FeiFeiFaceFxStyle =
  | 'none'
  | 'nose_hatch'
  | 'scared_blue'
  | 'sparkle_cross'
  | 'dizzy_ribbon'
  | 'sweat_splash'
  | 'steam_heat'
  | 'tears_spill'
  | 'question_pop'
  | 'anger'
  | 'puff_cheeks'
  | 'hearts'
  | 'milk_mustache';

export type FeiFeiFaceBindMode = 'manual' | 'idle' | 't1' | 't2' | 't3';

export interface FeiFeiCustomFaceSpec {
  fullFace: FeiFeiFaceFullMode;
  eyes: FeiFeiFaceEyeStyle;
  mouth: FeiFeiFaceMouthStyle;
  brows: FeiFeiFaceBrowStyle;
  fx: FeiFeiFaceFxStyle;
}

export interface FeiFeiSavedFacePreset {
  id: string;
  name: string;
  kaomoji: string;
  face: FeiFeiCustomFaceSpec;
  bindMode: FeiFeiFaceBindMode;
}

export interface FeiFeiFaceStudioConfig {
  active: boolean;
  current: FeiFeiCustomFaceSpec;
  saved: FeiFeiSavedFacePreset[];
}

export interface FacePartOption<T extends string> {
  id: T;
  glyph: string;
  label: string;
  tip: string;
}

export type FacePresetCategory = 'full' | 'cute' | 'shy' | 'sassy' | 'chaos';

export interface FeiFeiFacePresetOption {
  id: string;
  category: FacePresetCategory;
  kaomoji: string;
  label: string;
  tip: string;
  face: FeiFeiCustomFaceSpec;
}

/**
 * Character-agnostic facial landmark metrics in sprite space.
 * Pass another character's metrics to reuse this entire picture-book expression library directly!
 */
export interface FaceAnchorMetrics {
  lx: number;
  rx: number;
  ey: number;
  browY: number;
  mx: number;
  my: number;
  noseY: number;
  cheekLx: number;
  cheekRx: number;
  cheekY: number;
  eyeScale: number;
  ink: string;
  softInk: string;
  skinFill: string;
  gazeX: number;
  gazeY: number;
}

export interface FaceDrawHelpers {
  drawLiveSingleEye: (ctx: CanvasRenderingContext2D, side: -1 | 1, m: FaceAnchorMetrics) => void;
}

export type FacePartDrawer = (
  ctx: CanvasRenderingContext2D,
  m: FaceAnchorMetrics,
  now: number,
  helpers: FaceDrawHelpers,
) => void;

export const FEIFEI_FACE_FULL_OPTIONS: ReadonlyArray<FacePartOption<FeiFeiFaceFullMode>> = [
  { id: 'none', glyph: '🧩', label: '自由组合', tip: '自由拼装下方眼睛、嘴巴、眉毛与绘本特效' },
  { id: 'big_x', glyph: '╳〰', label: '吓坏大X脸', tip: '绘本经典：额头吓蓝 + 大叉叉 ╳ + 下方抖动波浪粉嘴' },
  { id: 'big_x_tight', glyph: '>╳<', label: '纯整脸大X', tip: '整张脸紧紧拧成一个大叉叉 ╳ 配红扑扑脸颊' },
  { id: 'big_dizzy', glyph: '@〰@', label: '撞晕转圈', tip: '皮肤直绘蚊香眼 + 小波浪嘴 + 浅蓝卷卷晕眩飘带' },
  { id: 'big_faint', glyph: '×△×', label: '叉叉晕倒', tip: '清爽叉叉眼 + 呆萌粉三角嘴 + 冒烟卷卷晕倒' },
  { id: 'big_question', glyph: '？', label: '懵圈问号', tip: '无辜豆豆眼 + 惊讶小嘴 + 头顶彩色小问号' },
  { id: 'big_love', glyph: '🩷', label: '满脸爱心', tip: '绘本水彩大粉心 + 温柔十字星芒' },
];

export const FEIFEI_FACE_EYE_OPTIONS: ReadonlyArray<FacePartOption<FeiFeiFaceEyeStyle>> = [
  { id: 'live', glyph: '● ●', label: '原画灵动', tip: '360° 跟随鼠标/按键的原画栗子大眼' },
  { id: 'sparkle', glyph: '✦ ✦', label: '亮晶晶眼', tip: '绘本招牌：深棕大眼内含大圆高光 + 闪亮白十字星' },
  { id: 'cry', glyph: '🥺', label: '泪眼汪汪', tip: '瞳孔里满是成簇亮白泪光，眼角溢出浅蓝泪珠' },
  { id: 'white_shock', glyph: 'O O', label: '惊呆白圆', tip: '呆住/震惊经典：纯白圆眼无瞳孔，喜剧感拉满' },
  { id: 'chevron', glyph: '> <', label: '软萌挤眼', tip: '绘本小巧紧闭 > < 挤眼，适合害羞/摇头/滑倒' },
  { id: 'spiral', glyph: '@ @', label: '蚊香晕眼', tip: '直接画在脸上的清爽暖棕旋转蚊香眼' },
  { id: 'x_eyes', glyph: '× ×', label: '叉叉晕眼', tip: '干净利落的暖棕小叉叉晕倒眼' },
  { id: 'tired_line', glyph: '— —', label: '热化线眼', tip: '又热又困软瘫的一字斜线闭眼' },
  { id: 'happy_arc', glyph: '^ ^', label: '弯月笑眼', tip: '软甜弯成月牙的开心笑眼' },
  { id: 'gentle_down', glyph: '˘ ˘', label: '惬意闭眼', tip: '温柔微垂的悠闲闭眼' },
  { id: 'u_u', glyph: 'u u', label: '软萌UwU', tip: '圆润柔软的下弧闭眼' },
  { id: 'wink_l', glyph: '> ●', label: '左Wink', tip: '左眼俏皮眨眼 + 右眼追随眼神' },
  { id: 'wink_r', glyph: '● <', label: '右Wink', tip: '左眼追随眼神 + 右眼俏皮眨眼' },
  { id: 'star', glyph: '★ ★', label: '金星星眼', tip: '深棕瞳孔里闪烁柔和暖金小星星' },
  { id: 'heart', glyph: '♥ ♥', label: '粉爱心眼', tip: '深棕瞳孔里跳动粉嫩小桃心' },
  { id: 'dot', glyph: '• •', label: '绘本豆眼', tip: '软糯极简绘本小豆豆眼' },
  { id: 'dizzy_o', glyph: '⊙ ⊙', label: '瞳孔地震', tip: '白圆眼眶里微颤的小黑点' },
  { id: 'half_lid', glyph: '¬ ¬', label: '半眯斜睨', tip: '无语或小得意的半眯斜眼' },
  { id: 'glare', glyph: 'ˋ ´', label: '奶凶瞪眼', tip: '微微斜眯的认真奶凶眼神' },
  { id: 'money', glyph: '$ $', label: '小财迷眼', tip: '奶油金眸里闪耀可爱 $ 符号' },
];

export const FEIFEI_FACE_MOUTH_OPTIONS: ReadonlyArray<FacePartOption<FeiFeiFaceMouthStyle>> = [
  { id: 'smile', glyph: 'ᵕ', label: '温柔微笑', tip: '轻柔干净的绘本小微笑' },
  { id: 'open_d', glyph: 'D', label: '元气粉笑', tip: '软粉嫩 D 形/小三角开心张嘴' },
  { id: 'peanut_wobble', glyph: '〰', label: '吓哭波浪嘴', tip: '绘本招牌：柔和粉色花生/波浪形惊恐或热化张嘴' },
  { id: 'squiggle', glyph: '﹏', label: '委屈小波浪', tip: '小巧可爱的三连小波浪线条嘴' },
  { id: 'tiny_tri', glyph: '△', label: '呆萌粉三角', tip: '软萌圆角小粉色三角张嘴' },
  { id: 'small_o', glyph: 'o', label: '惊讶小粉圆', tip: '圆滚滚的粉嫩小圆惊讶嘴' },
  { id: 'cat_w', glyph: 'ω', label: '软萌猫嘴', tip: '经典圆润小猫嘴 ω' },
  { id: 'uwu', glyph: 'w', label: '翘角猫嘴', tip: '轻巧上翘的 w 笑嘴' },
  { id: 'pout_3', glyph: '³', label: '嘟嘟嘴', tip: '哼歌卖萌的嘟嘟 3 嘴' },
  { id: 'blep', glyph: '😋', label: '俏皮吐舌', tip: '软甜微笑吐出一小截粉舌头' },
  { id: 'fang', glyph: '∀', label: '元气虎牙', tip: '粉色开心张嘴露出一颗小白虎牙' },
  { id: 'frown', glyph: 'へ', label: '委屈撇嘴', tip: '小巧可爱的倒弧撇嘴 へ' },
  { id: 'flat', glyph: '_', label: '呆呆一字', tip: '简洁轻柔的平直小嘴' },
  { id: 'smug_grin', glyph: '‿', label: '得意坏笑', tip: '嘴角俏皮上扬的小坏笑' },
  { id: 'grit', glyph: '皿', label: '咬牙切齿', tip: '微微发抖的小奶凶咬牙嘴' },
  { id: 'drool', glyph: '🤤', label: '馋哭口水', tip: '粉嫩小嘴挂着晶莹浅蓝口水滴' },
  { id: 'zipper', glyph: 'x', label: '米菲叉嘴', tip: '绘本极简小叉叉闭嘴' },
  { id: 'kiss_o', glyph: '₃', label: '鼓腮小嘴', tip: '憋气抿紧的可爱小 ₃ 嘴' },
];

export const FEIFEI_FACE_BROW_OPTIONS: ReadonlyArray<FacePartOption<FeiFeiFaceBrowStyle>> = [
  { id: 'none', glyph: '∅', label: '无眉(绘本)', tip: '绘本风最推荐：留白更清爽可爱' },
  { id: 'soft', glyph: '︵', label: '温柔短眉', tip: '纤细自然的绘本小弯眉' },
  { id: 'happy', glyph: '◠', label: '开心微扬', tip: '轻快上扬的小弯眉' },
  { id: 'worried', glyph: '八', label: '八字委屈', tip: '楚楚可怜的小八字眉' },
  { id: 'angry', glyph: 'ˋ ´', label: '倒八字凶', tip: '奶凶小斜眉' },
  { id: 'flat', glyph: '—', label: '平直无语', tip: '淡淡的一字眉' },
  { id: 'surprised', glyph: '⌒', label: '惊讶高挑', tip: '高高抬起的惊讶小眉' },
  { id: 'cocked', glyph: '🤨', label: '俏皮挑眉', tip: '一高一低的得意小挑眉' },
];

export const FEIFEI_FACE_FX_OPTIONS: ReadonlyArray<FacePartOption<FeiFeiFaceFxStyle>> = [
  { id: 'none', glyph: '○', label: '清爽原颊', tip: '保留原画温柔腮红' },
  { id: 'nose_hatch', glyph: '////', label: '鼻梁斜红晕', tip: '绘本招牌：鼻梁中段粉色铅笔斜线红晕' },
  { id: 'scared_blue', glyph: '😰', label: '吓蓝额头晕', tip: '柔和浅青蓝水彩额头阴影（惊吓/委屈绝配）' },
  { id: 'sparkle_cross', glyph: '✦', label: '十字星闪闪', tip: '奶油白与淡鹅黄柔和十字星芒环绕' },
  { id: 'dizzy_ribbon', glyph: '➰', label: '晕眩蓝卷卷', tip: '手绘浅蓝弹簧卷卷飘带 + 小黄星' },
  { id: 'sweat_splash', glyph: '💦', label: '慌张小水滴', tip: '两侧向外飞溅的奶白浅蓝小汗滴' },
  { id: 'steam_heat', glyph: '♨', label: '热化冒热气', tip: '头顶弯曲红热气 + 鼻梁红晕 + 小汗滴' },
  { id: 'tears_spill', glyph: '💧', label: '委屈掉泪珠', tip: '眼角晶莹浅蓝泪珠持续滑落飞溅' },
  { id: 'question_pop', glyph: '？', label: '彩色小问号', tip: '粉蓝小问号在头边轻轻晃动' },
  { id: 'anger', glyph: '💢', label: '跳动青筋', tip: '额角噗噗跳动的可爱漫画青筋' },
  { id: 'puff_cheeks', glyph: '🎈', label: '气鼓鼓腮', tip: '圆鼓鼓的粉嫩小腮帮' },
  { id: 'hearts', glyph: '🩷', label: '粉红小爱心', tip: '脸颊旁漂浮的小粉心' },
  { id: 'milk_mustache', glyph: '🥛', label: '小奶胡子', tip: '喝完奶留下的萌萌奶油白胡子' },
];

export const FEIFEI_FACE_PRESET_OPTIONS: ReadonlyArray<FeiFeiFacePresetOption> = [
  // 整脸 / 绘本招牌
  {
    id: 'p_big_x',
    category: 'full',
    kaomoji: '( ╳〰 )',
    label: '吓坏大X脸',
    tip: '绘本皮丘同款：额头吓蓝 + 大叉叉 ╳ + 抖动粉色波浪嘴',
    face: { fullFace: 'big_x', eyes: 'chevron', mouth: 'peanut_wobble', brows: 'none', fx: 'scared_blue' },
  },
  {
    id: 'p_big_x_tight',
    category: 'full',
    kaomoji: '( >╳< )',
    label: '纯整脸大X',
    tip: '整张脸拧成一个大大叉叉 ╳ 配红晕',
    face: { fullFace: 'big_x_tight', eyes: 'chevron', mouth: 'squiggle', brows: 'none', fx: 'nose_hatch' },
  },
  {
    id: 'p_big_dizzy',
    category: 'full',
    kaomoji: '( @〰@ )➰',
    label: '撞晕转圈',
    tip: '绘本伊布/皮卡丘同款：皮肤直绘蚊香眼 + 浅蓝卷卷晕眩飘带',
    face: { fullFace: 'big_dizzy', eyes: 'spiral', mouth: 'squiggle', brows: 'none', fx: 'dizzy_ribbon' },
  },
  {
    id: 'p_big_faint',
    category: 'full',
    kaomoji: '( ×△× )➰',
    label: '叉叉晕倒',
    tip: '绘本滑倒晕厥同款：干净 × × + 呆萌小粉嘴 + 蓝卷卷',
    face: { fullFace: 'big_faint', eyes: 'x_eyes', mouth: 'tiny_tri', brows: 'none', fx: 'dizzy_ribbon' },
  },
  {
    id: 'p_big_q',
    category: 'full',
    kaomoji: '( • o • )？',
    label: '懵圈问号',
    tip: '绘本皮皮同款：无辜豆眼配粉蓝小问号',
    face: { fullFace: 'big_question', eyes: 'dot', mouth: 'small_o', brows: 'none', fx: 'question_pop' },
  },
  {
    id: 'p_big_love',
    category: 'full',
    kaomoji: '( 🩷 )✦',
    label: '满脸爱心',
    tip: '整张脸冒出温柔水彩大粉心 + 十字星闪闪',
    face: { fullFace: 'big_love', eyes: 'heart', mouth: 'open_d', brows: 'none', fx: 'sparkle_cross' },
  },

  // 开心 / 亮晶晶 / 卖萌
  {
    id: 'p_little_smug',
    category: 'cute',
    kaomoji: '( ¬ ω ¬ )',
    label: '小得瑟',
    tip: '半眯斜眼 + 软萌猫嘴 + 温柔短眉 + 清爽原颊，悠闲小得瑟',
    face: { fullFace: 'none', eyes: 'half_lid', mouth: 'cat_w', brows: 'soft', fx: 'none' },
  },
  {
    id: 'p_sparkle_hatch',
    category: 'cute',
    kaomoji: '( ✦ D ✦ )',
    label: '亮晶晶期待',
    tip: '绘本“要孵化啦”同款：满眼星光高光 + 鼻梁粉斜线 + 软粉张嘴',
    face: { fullFace: 'none', eyes: 'sparkle', mouth: 'open_d', brows: 'happy', fx: 'sparkle_cross' },
  },
  {
    id: 'p_laugh',
    category: 'cute',
    kaomoji: '( ^ D ^ )',
    label: '弯眼粉笑',
    tip: '软甜弯月眼配元气小粉张嘴',
    face: { fullFace: 'none', eyes: 'happy_arc', mouth: 'open_d', brows: 'happy', fx: 'nose_hatch' },
  },
  {
    id: 'p_cat',
    category: 'cute',
    kaomoji: '( ^ ω ^ )',
    label: '猫嘴浅笑',
    tip: '软萌弯眼配经典猫嘴 ω',
    face: { fullFace: 'none', eyes: 'happy_arc', mouth: 'cat_w', brows: 'soft', fx: 'nose_hatch' },
  },
  {
    id: 'p_uwu',
    category: 'cute',
    kaomoji: '( u w u )',
    label: '软萌UwU',
    tip: '治愈软萌 UwU 配鼻梁粉红晕',
    face: { fullFace: 'none', eyes: 'u_u', mouth: 'uwu', brows: 'none', fx: 'nose_hatch' },
  },
  {
    id: 'p_star_fang',
    category: 'cute',
    kaomoji: '( ★ ∀ ★ )✦',
    label: '星星小虎牙',
    tip: '暖金星星眼 + 元气小虎牙 + 十字星闪闪',
    face: { fullFace: 'none', eyes: 'star', mouth: 'fang', brows: 'happy', fx: 'sparkle_cross' },
  },
  {
    id: 'p_heart_eye',
    category: 'cute',
    kaomoji: '( ♥ D ♥ )🩷',
    label: '爱心花痴',
    tip: '眼里全是粉红小桃心的心动脸',
    face: { fullFace: 'none', eyes: 'heart', mouth: 'open_d', brows: 'happy', fx: 'hearts' },
  },
  {
    id: 'p_wink_blep',
    category: 'cute',
    kaomoji: '( > ● 😋 )',
    label: '俏皮Wink',
    tip: '左眼俏皮眨眼 + 吐小舌头卖萌',
    face: { fullFace: 'none', eyes: 'wink_l', mouth: 'blep', brows: 'happy', fx: 'nose_hatch' },
  },
  {
    id: 'p_pout_hum',
    category: 'cute',
    kaomoji: '( ˘ ³˘ )',
    label: '嘟嘴哼歌',
    tip: '惬意闭眼嘟嘴哼小曲',
    face: { fullFace: 'none', eyes: 'gentle_down', mouth: 'pout_3', brows: 'soft', fx: 'none' },
  },
  {
    id: 'p_dot_tri',
    category: 'cute',
    kaomoji: '( • △ • )',
    label: '豆眼小呆萌',
    tip: '绘本极简豆豆眼配粉嫩小三角嘴',
    face: { fullFace: 'none', eyes: 'dot', mouth: 'tiny_tri', brows: 'none', fx: 'none' },
  },
  {
    id: 'p_miffy',
    category: 'cute',
    kaomoji: '( • x • )',
    label: '米菲叉嘴',
    tip: '经典豆豆眼配极简小叉叉闭嘴',
    face: { fullFace: 'none', eyes: 'dot', mouth: 'zipper', brows: 'none', fx: 'none' },
  },
  {
    id: 'p_drool',
    category: 'cute',
    kaomoji: '( ✦ 🤤 ✦ )',
    label: '馋哭口水',
    tip: '亮晶晶大眼盯着美食流口水',
    face: { fullFace: 'none', eyes: 'sparkle', mouth: 'drool', brows: 'happy', fx: 'nose_hatch' },
  },
  {
    id: 'p_milk_face',
    category: 'cute',
    kaomoji: '( ^ D ^ )🥛',
    label: '奶胡子笑',
    tip: '刚喝完牛奶一脸幸福配奶胡子',
    face: { fullFace: 'none', eyes: 'happy_arc', mouth: 'open_d', brows: 'happy', fx: 'milk_mustache' },
  },

  // 委屈 / 哭哭 / 害羞 / 热化
  {
    id: 'p_cry_scared',
    category: 'shy',
    kaomoji: '( 🥺 〰 )😰',
    label: '吓哭泪汪汪',
    tip: '绘本皮卡丘同款：成簇白泪光大眼 + 额头吓蓝 + 波浪抖嘴',
    face: { fullFace: 'none', eyes: 'cry', mouth: 'peanut_wobble', brows: 'worried', fx: 'scared_blue' },
  },
  {
    id: 'p_cry_spill',
    category: 'shy',
    kaomoji: '( 🥺 ﹏ )💧',
    label: '委屈掉眼泪',
    tip: '眼眶含泪配委屈小波浪嘴 + 噗噗掉泪珠',
    face: { fullFace: 'none', eyes: 'cry', mouth: 'squiggle', brows: 'worried', fx: 'tears_spill' },
  },
  {
    id: 'p_heat_melt',
    category: 'shy',
    kaomoji: '( — 〰 — )♨',
    label: '热化瘫软',
    tip: '绘本“太热了什么都干不了”同款：疲惫一字眼 + 鼻梁红晕 + 冒热气',
    face: { fullFace: 'none', eyes: 'tired_line', mouth: 'peanut_wobble', brows: 'none', fx: 'steam_heat' },
  },
  {
    id: 'p_shy_wiggle',
    category: 'shy',
    kaomoji: '( > ﹏ < )',
    label: '委屈挤眼',
    tip: '绘本皮丘同款：小巧 > < 挤眼配波浪小嘴与红晕',
    face: { fullFace: 'none', eyes: 'chevron', mouth: 'squiggle', brows: 'none', fx: 'nose_hatch' },
  },
  {
    id: 'p_shake_head',
    category: 'shy',
    kaomoji: '( > へ < )',
    label: '疯狂摇头',
    tip: '绘本皮丘摇头同款：紧闭 > < 配可爱倒弧撇嘴',
    face: { fullFace: 'none', eyes: 'chevron', mouth: 'frown', brows: 'none', fx: 'nose_hatch' },
  },
  {
    id: 'p_puff',
    category: 'shy',
    kaomoji: '( > ₃ < )🎈',
    label: '鼓腮憋气',
    tip: '挤眼鼓起圆圆小腮帮',
    face: { fullFace: 'none', eyes: 'chevron', mouth: 'kiss_o', brows: 'soft', fx: 'puff_cheeks' },
  },

  // 生气 / 坏笑 / 无语
  {
    id: 'p_grit',
    category: 'sassy',
    kaomoji: '( ˋ 皿 ´ )💢',
    label: '咬牙暴走',
    tip: '气到咬牙切齿额角冒青筋',
    face: { fullFace: 'none', eyes: 'chevron', mouth: 'grit', brows: 'angry', fx: 'anger' },
  },
  {
    id: 'p_huff',
    category: 'sassy',
    kaomoji: '( ˋ へ ´ )💢',
    label: '奶凶气鼓鼓',
    tip: '奶凶瞪眼配倒八字撇嘴',
    face: { fullFace: 'none', eyes: 'glare', mouth: 'frown', brows: 'angry', fx: 'anger' },
  },
  {
    id: 'p_smug',
    category: 'sassy',
    kaomoji: '( ¬ ‿ ¬ )',
    label: '得意坏笑',
    tip: '半眯斜睨配小恶魔得意坏笑',
    face: { fullFace: 'none', eyes: 'half_lid', mouth: 'smug_grin', brows: 'cocked', fx: 'none' },
  },
  {
    id: 'p_deadpan',
    category: 'sassy',
    kaomoji: '( — _ — )💦',
    label: '无语线眼',
    tip: '淡淡的一字眼配小汗滴无语凝噎',
    face: { fullFace: 'none', eyes: 'tired_line', mouth: 'flat', brows: 'none', fx: 'sweat_splash' },
  },
  {
    id: 'p_money',
    category: 'sassy',
    kaomoji: '( $ ‿ $ )✦',
    label: '小财迷眼',
    tip: '奶油金眸闪亮亮的小财迷表情',
    face: { fullFace: 'none', eyes: 'money', mouth: 'smug_grin', brows: 'happy', fx: 'sparkle_cross' },
  },

  // 震惊 / 晕眩 / 宕机
  {
    id: 'p_white_shock',
    category: 'chaos',
    kaomoji: '( O o O )💦',
    label: '惊呆白圆眼',
    tip: '绘本“不是啊！”同款：纯白圆眼 + 惊讶小粉嘴 + 飞溅水滴',
    face: { fullFace: 'none', eyes: 'white_shock', mouth: 'small_o', brows: 'none', fx: 'sweat_splash' },
  },
  {
    id: 'p_dizzy_spiral',
    category: 'chaos',
    kaomoji: '( @ o @ )➰',
    label: '晕头转向',
    tip: '皮肤直绘旋转蚊香眼 + 小粉圆嘴 + 浅蓝卷卷飘带',
    face: { fullFace: 'none', eyes: 'spiral', mouth: 'small_o', brows: 'none', fx: 'dizzy_ribbon' },
  },
  {
    id: 'p_shock_dot',
    category: 'chaos',
    kaomoji: '( ⊙ △ ⊙ )💦',
    label: '瞳孔地震',
    tip: '白圆眼小震颤瞳孔 + 呆萌粉三角嘴',
    face: { fullFace: 'none', eyes: 'dizzy_o', mouth: 'tiny_tri', brows: 'surprised', fx: 'sweat_splash' },
  },
];

export const DEFAULT_CUSTOM_FACE: Readonly<FeiFeiCustomFaceSpec> = {
  fullFace: 'big_x',
  eyes: 'chevron',
  mouth: 'peanut_wobble',
  brows: 'none',
  fx: 'scared_blue',
};

export const DEFAULT_SAVED_FACES: ReadonlyArray<FeiFeiSavedFacePreset> = [
  {
    id: 'saved_big_x',
    name: '吓坏大X脸',
    kaomoji: '( ╳〰 )',
    face: { fullFace: 'big_x', eyes: 'chevron', mouth: 'peanut_wobble', brows: 'none', fx: 'scared_blue' },
    bindMode: 'manual',
  },
  {
    id: 'saved_sparkle',
    name: '亮晶晶期待',
    kaomoji: '( ✦ D ✦ )',
    face: { fullFace: 'none', eyes: 'sparkle', mouth: 'open_d', brows: 'happy', fx: 'sparkle_cross' },
    bindMode: 'manual',
  },
  {
    id: 'saved_cry',
    name: '吓哭泪汪汪',
    kaomoji: '( 🥺 〰 )😰',
    face: { fullFace: 'none', eyes: 'cry', mouth: 'peanut_wobble', brows: 'worried', fx: 'scared_blue' },
    bindMode: 'manual',
  },
  {
    id: 'saved_shock',
    name: '惊呆白圆眼',
    kaomoji: '( O o O )💦',
    face: { fullFace: 'none', eyes: 'white_shock', mouth: 'small_o', brows: 'none', fx: 'sweat_splash' },
    bindMode: 'manual',
  },
  {
    id: 'saved_dizzy',
    name: '撞晕蚊香眼',
    kaomoji: '( @〰@ )➰',
    face: { fullFace: 'big_dizzy', eyes: 'spiral', mouth: 'squiggle', brows: 'none', fx: 'dizzy_ribbon' },
    bindMode: 'manual',
  },
];

export const DEFAULT_FACE_STUDIO_CONFIG: Readonly<FeiFeiFaceStudioConfig> = {
  active: false,
  current: { ...DEFAULT_CUSTOM_FACE },
  saved: DEFAULT_SAVED_FACES.map((s) => ({ ...s, face: { ...s.face } })),
};

const FULL_SET = new Set<string>(FEIFEI_FACE_FULL_OPTIONS.map((o) => o.id));
const EYE_SET = new Set<string>(FEIFEI_FACE_EYE_OPTIONS.map((o) => o.id));
const MOUTH_SET = new Set<string>(FEIFEI_FACE_MOUTH_OPTIONS.map((o) => o.id));
const BROW_SET = new Set<string>(FEIFEI_FACE_BROW_OPTIONS.map((o) => o.id));
const FX_SET = new Set<string>(FEIFEI_FACE_FX_OPTIONS.map((o) => o.id));
const BIND_SET = new Set<string>(['manual', 'idle', 't1', 't2', 't3']);

// Seamless migration aliases for any legacy v1 exported JSON configs
const FULL_ALIASES: Record<string, FeiFeiFaceFullMode> = {
  big_x_sour: 'big_x_tight',
  big_loading: 'big_dizzy',
  big_error: 'big_faint',
};
const EYE_ALIASES: Record<string, FeiFeiFaceEyeStyle> = {
  blank: 'white_shock',
  flat: 'tired_line',
  smug: 'half_lid',
};
const MOUTH_ALIASES: Record<string, FeiFeiFaceMouthStyle> = {
  open_laugh: 'open_d',
  wave: 'squiggle',
  triangle: 'tiny_tri',
  circle_o: 'small_o',
  daze_arc: 'peanut_wobble',
};
const FX_ALIASES: Record<string, FeiFeiFaceFxStyle> = {
  blush: 'nose_hatch',
  sweat: 'sweat_splash',
  sparkle: 'sparkle_cross',
  gloom: 'scared_blue',
  soul: 'dizzy_ribbon',
  dizzy_stars: 'dizzy_ribbon',
  tears_burst: 'tears_spill',
};

export function sanitizeCustomFaceSpec(
  raw: Partial<FeiFeiCustomFaceSpec> | null | undefined,
  base: FeiFeiCustomFaceSpec = { ...DEFAULT_CUSTOM_FACE },
): FeiFeiCustomFaceSpec {
  if (!raw || typeof raw !== 'object') return { ...base };
  const rawFull = typeof raw.fullFace === 'string' ? (FULL_ALIASES[raw.fullFace] ?? raw.fullFace) : '';
  const rawEye = typeof raw.eyes === 'string' ? (EYE_ALIASES[raw.eyes] ?? raw.eyes) : '';
  const rawMouth = typeof raw.mouth === 'string' ? (MOUTH_ALIASES[raw.mouth] ?? raw.mouth) : '';
  const rawBrow = typeof raw.brows === 'string' ? raw.brows : '';
  const rawFx = typeof raw.fx === 'string' ? (FX_ALIASES[raw.fx] ?? raw.fx) : '';
  return {
    fullFace: FULL_SET.has(rawFull) ? (rawFull as FeiFeiFaceFullMode) : base.fullFace,
    eyes: EYE_SET.has(rawEye) ? (rawEye as FeiFeiFaceEyeStyle) : base.eyes,
    mouth: MOUTH_SET.has(rawMouth) ? (rawMouth as FeiFeiFaceMouthStyle) : base.mouth,
    brows: BROW_SET.has(rawBrow) ? (rawBrow as FeiFeiFaceBrowStyle) : base.brows,
    fx: FX_SET.has(rawFx) ? (rawFx as FeiFeiFaceFxStyle) : base.fx,
  };
}

export function formatCustomFaceKaomoji(face: FeiFeiCustomFaceSpec): string {
  const fxGlyph =
    face.fx === 'none'
      ? ''
      : FEIFEI_FACE_FX_OPTIONS.find((o) => o.id === face.fx)?.glyph ?? '';
  const tail =
    fxGlyph && fxGlyph !== '////' && fxGlyph !== '🎈' && fxGlyph !== '😰' ? fxGlyph : '';
  if (face.fullFace !== 'none') {
    const fullGlyph =
      FEIFEI_FACE_FULL_OPTIONS.find((o) => o.id === face.fullFace)?.glyph ?? '╳';
    return `( ${fullGlyph} )${tail}`;
  }
  const eyeStr = FEIFEI_FACE_EYE_OPTIONS.find((o) => o.id === face.eyes)?.glyph ?? '● ●';
  const parts = eyeStr.split(' ');
  const eL = parts[0];
  const eR = parts[1] ?? eL;
  const mGlyph = FEIFEI_FACE_MOUTH_OPTIONS.find((o) => o.id === face.mouth)?.glyph ?? 'ᵕ';
  return `( ${eL} ${mGlyph} ${eR} )${tail}`;
}

export function sanitizeFaceStudioConfig(raw: unknown): FeiFeiFaceStudioConfig {
  const fallback: FeiFeiFaceStudioConfig = {
    active: false,
    current: { ...DEFAULT_CUSTOM_FACE },
    saved: DEFAULT_SAVED_FACES.map((s) => ({ ...s, face: { ...s.face } })),
  };
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const current = sanitizeCustomFaceSpec(
    obj.current as Partial<FeiFeiCustomFaceSpec> | undefined,
    fallback.current,
  );
  const active = typeof obj.active === 'boolean' ? obj.active : false;
  let saved = fallback.saved;
  if (Array.isArray(obj.saved)) {
    const cleaned: FeiFeiSavedFacePreset[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(24, obj.saved.length); i++) {
      const item = obj.saved[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const face = sanitizeCustomFaceSpec(rec.face as Partial<FeiFeiCustomFaceSpec> | undefined);
      const rawId = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `saved_${i + 1}`;
      const id = seen.has(rawId) ? `${rawId}_${i + 1}` : rawId;
      seen.add(id);
      const kaomoji =
        typeof rec.kaomoji === 'string' && rec.kaomoji.trim()
          ? rec.kaomoji.trim().slice(0, 24)
          : formatCustomFaceKaomoji(face);
      const name =
        typeof rec.name === 'string' && rec.name.trim()
          ? rec.name.trim().slice(0, 16)
          : `自定义 ${cleaned.length + 1}`;
      const bindMode: FeiFeiFaceBindMode =
        typeof rec.bindMode === 'string' && BIND_SET.has(rec.bindMode)
          ? (rec.bindMode as FeiFeiFaceBindMode)
          : 'manual';
      cleaned.push({ id, name, kaomoji, face, bindMode });
    }
    saved = cleaned;
  }
  return { active, current, saved };
}

export function randomCustomFaceSpec(): FeiFeiCustomFaceSpec {
  if (Math.random() < 0.20) {
    const fullPool = FEIFEI_FACE_FULL_OPTIONS.filter((o) => o.id !== 'none');
    const fullFace = fullPool[Math.floor(Math.random() * fullPool.length)].id;
    const fxPool: FeiFeiFaceFxStyle[] = [
      'none',
      'nose_hatch',
      'scared_blue',
      'sparkle_cross',
      'dizzy_ribbon',
      'sweat_splash',
    ];
    const fx = fxPool[Math.floor(Math.random() * fxPool.length)];
    return { fullFace, eyes: 'chevron', mouth: 'peanut_wobble', brows: 'none', fx };
  }
  const eyes = FEIFEI_FACE_EYE_OPTIONS[Math.floor(Math.random() * FEIFEI_FACE_EYE_OPTIONS.length)].id;
  const mouth = FEIFEI_FACE_MOUTH_OPTIONS[Math.floor(Math.random() * FEIFEI_FACE_MOUTH_OPTIONS.length)].id;
  // Bias toward clean storybook brows ('none' or 'soft'/'happy')
  const browPool: FeiFeiFaceBrowStyle[] = ['none', 'none', 'soft', 'happy', 'worried', 'angry', 'surprised', 'cocked'];
  const brows = browPool[Math.floor(Math.random() * browPool.length)];
  const fx = FEIFEI_FACE_FX_OPTIONS[Math.floor(Math.random() * FEIFEI_FACE_FX_OPTIONS.length)].id;
  return { fullFace: 'none', eyes, mouth, brows, fx };
}

export function getCustomFaceDesiredFrameMs(face: FeiFeiCustomFaceSpec): number {
  if (
    face.fullFace === 'big_dizzy' ||
    face.fullFace === 'big_x_tight' ||
    (face.fullFace === 'none' && (face.eyes === 'spiral' || face.mouth === 'grit' || face.eyes === 'dizzy_o')) ||
    face.fx === 'dizzy_ribbon' ||
    face.fx === 'tears_spill'
  ) {
    return 16.67;
  }
  if (
    face.fullFace !== 'none' ||
    face.eyes === 'cry' ||
    face.eyes === 'sparkle' ||
    face.eyes === 'star' ||
    face.eyes === 'heart' ||
    face.eyes === 'money' ||
    face.mouth === 'peanut_wobble' ||
    face.mouth === 'drool' ||
    face.fx === 'sweat_splash' ||
    face.fx === 'steam_heat' ||
    face.fx === 'sparkle_cross' ||
    face.fx === 'question_pop' ||
    face.fx === 'anger' ||
    face.fx === 'hearts'
  ) {
    return 33.33;
  }
  return 50;
}

export function getCustomFaceBlushBoost(face: FeiFeiCustomFaceSpec): number {
  if (face.fx === 'scared_blue') return 0.10;
  let b = 0;
  if (face.fx === 'nose_hatch' || face.fx === 'steam_heat') b = Math.max(b, 0.56);
  else if (face.fx === 'hearts' || face.fx === 'puff_cheeks' || face.fx === 'milk_mustache') b = Math.max(b, 0.44);
  else if (face.fx === 'anger') b = Math.max(b, 0.52);

  if (face.fullFace === 'big_x_tight' || face.fullFace === 'big_love') b = Math.max(b, 0.54);
  else if (face.fullFace === 'big_x') b = Math.max(b, 0.36);
  else if (face.fullFace === 'none') {
    if (face.eyes === 'sparkle' || face.eyes === 'heart' || face.eyes === 'happy_arc' || face.eyes === 'u_u') {
      b = Math.max(b, 0.34);
    }
  }
  return b;
}

// ---------------------------------------------------------------------------
// Soft Storybook Watercolor Primitives & Decoupled Registries
// ---------------------------------------------------------------------------

const PASTEL_PINK_MOUTH = '#f7b2bc';
const PASTEL_PINK_HIGHLIGHT = 'rgba(255, 224, 228, 0.72)';
const COCOA_PUPIL = '#4e2d1e';
const COCOA_PUPIL_LIGHT = '#754631';

function drawFourPointCross(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOuter : rInner;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFiveStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  rot = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? rOuter : rInner;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.76);
  ctx.bezierCurveTo(
    cx - size * 1.12,
    cy + size * 0.08,
    cx - size * 1.12,
    cy - size * 0.86,
    cx - size * 0.46,
    cy - size * 0.86,
  );
  ctx.bezierCurveTo(
    cx - size * 0.12,
    cy - size * 0.86,
    cx,
    cy - size * 0.50,
    cx,
    cy - size * 0.34,
  );
  ctx.bezierCurveTo(
    cx,
    cy - size * 0.50,
    cx + size * 0.12,
    cy - size * 0.86,
    cx + size * 0.46,
    cy - size * 0.86,
  );
  ctx.bezierCurveTo(
    cx + size * 1.12,
    cy - size * 0.86,
    cx + size * 1.12,
    cy + size * 0.08,
    cx,
    cy + size * 0.76,
  );
  ctx.closePath();
}

function drawPeanutOpenMouth(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  ink: string,
  scale = 1,
  now = 0,
): void {
  // Reference-inspired soft scalloped/peanut scared & melting pastel-pink open mouth!
  const shX = Math.sin(now * 0.042) * 0.45;
  const shY = Math.cos(now * 0.036) * 0.3;
  ctx.save();
  ctx.translate(mx + shX, my + 0.6 + shY);
  ctx.scale(scale, scale);

  ctx.fillStyle = PASTEL_PINK_MOUTH;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-6.2, -2.6);
  ctx.bezierCurveTo(-3.2, -5.0, -1.2, -2.0, 0, -2.4);
  ctx.bezierCurveTo(1.2, -2.0, 3.2, -5.0, 6.2, -2.6);
  ctx.bezierCurveTo(8.8, -0.4, 8.6, 4.4, 5.2, 5.4);
  ctx.bezierCurveTo(2.4, 6.2, 1.2, 4.4, 0, 4.5);
  ctx.bezierCurveTo(-1.2, 4.4, -2.4, 6.2, -5.2, 5.4);
  ctx.bezierCurveTo(-8.6, 4.4, -8.8, -0.4, -6.2, -2.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PASTEL_PINK_HIGHLIGHT;
  ctx.beginPath();
  ctx.ellipse(0, 2.6, 4.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTinySquiggleMouth(ctx: CanvasRenderingContext2D, mx: number, my: number, ink: string): void {
  // Neat, dainty 3-bump picture-book squiggle mouth (reference IMG_1323 & IMG_1324!)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.95;
  ctx.beginPath();
  ctx.moveTo(mx - 7.6, my + 0.6);
  ctx.quadraticCurveTo(mx - 5.2, my - 2.3, mx - 2.6, my + 0.6);
  ctx.quadraticCurveTo(mx, my + 3.2, mx + 2.6, my + 0.4);
  ctx.quadraticCurveTo(mx + 5.2, my - 2.3, mx + 7.6, my + 0.6);
  ctx.stroke();
}

function drawDaintyPastelTriangleMouth(ctx: CanvasRenderingContext2D, mx: number, my: number, ink: string): void {
  // Reference IMG_1322 Eevee & IMG_1324 fainted Pikachu soft pastel-pink rounded triangle!
  ctx.fillStyle = PASTEL_PINK_MOUTH;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(mx, my - 3.6);
  ctx.quadraticCurveTo(mx + 5.6, my + 1.4, mx + 4.8, my + 3.8);
  ctx.quadraticCurveTo(mx, my + 5.2, mx - 4.8, my + 3.8);
  ctx.quadraticCurveTo(mx - 5.6, my + 1.4, mx, my - 3.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCurlyDizzyRibbon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: -1 | 1,
  now: number,
): void {
  // Hand-drawn pastel sky-blue curly spiral ribbon (reference IMG_1324 & IMG_1325!)
  const sway = Math.sin(now * 0.007 + dir) * 2.2;
  ctx.save();
  ctx.translate(x, y + sway);
  ctx.scale(dir, 1);

  const traceCurl = () => {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(10, 10, 12, -2, 4, -3);
    ctx.bezierCurveTo(-2, -4, 0, 5, 7, 3);
    ctx.bezierCurveTo(15, 0, 16, -12, 8, -14);
    ctx.bezierCurveTo(3, -15, 5, -7, 12, -10);
    ctx.bezierCurveTo(17, -12, 20, -18, 17, -23);
  };

  ctx.strokeStyle = 'rgba(255, 252, 248, 0.92)';
  ctx.lineWidth = 5.2;
  traceCurl();
  ctx.stroke();

  ctx.strokeStyle = '#6ebff0';
  ctx.lineWidth = 2.45;
  traceCurl();
  ctx.stroke();

  // Tiny soft butter-yellow star floating beside the curl
  ctx.fillStyle = '#ffeb85';
  ctx.strokeStyle = '#c99b42';
  ctx.lineWidth = 1.0;
  drawFiveStar(ctx, 18, 4, 4.4, 2.2, now * 0.002 * dir);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSoftBrowArc(
  ctx: CanvasRenderingContext2D,
  m: FaceAnchorMetrics,
  side: -1 | 1,
  dy: number,
  tilt: number,
  arch = -2.4,
): void {
  // Delicate dainty storybook brows (shorter & softer than harsh anime lines!)
  const bx = side === -1 ? m.lx - 0.5 : m.rx + 0.5;
  const by = m.browY + dy;
  ctx.strokeStyle = m.softInk;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(bx - 6.8, by + side * tilt);
  ctx.quadraticCurveTo(bx, by + arch, bx + 6.8, by - side * tilt);
  ctx.stroke();
}

function drawSkinSpiralEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  es: number,
  side: -1 | 1,
  ink: string,
  now: number,
): void {
  // Direct-on-skin warm-brown spiral (reference IMG_1324 Eevee & Pikachu!) — NO awkward white circle!
  const spin = now * 0.0068;
  const maxR = 7.8 * es;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9 * Math.sqrt(es);
  ctx.beginPath();
  const turns = 2.15;
  const steps = 38;
  const dir = side === -1 ? 1 : -1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = dir * (t * turns * Math.PI * 2 + spin);
    const rad = t * maxR;
    const px = cx + Math.cos(theta) * rad;
    const py = cy + Math.sin(theta) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawCompactXEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  es: number,
  ink: string,
): void {
  // Reference IMG_1324 & IMG_1325 crisp compact rounded "×" right on skin!
  const r = 5.8 * es;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.45 * Math.sqrt(es);
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r * 0.88);
  ctx.lineTo(cx + r, cy + r * 0.88);
  ctx.moveTo(cx + r, cy - r * 0.88);
  ctx.lineTo(cx - r, cy + r * 0.88);
  ctx.stroke();
}

function drawCompactChevronEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  es: number,
  side: -1 | 1,
  ink: string,
): void {
  // Reference IMG_1322/1323/1324 neat storybook "> <" chevrons (compact & cozy!)
  const w = 6.6 * es;
  const h = 4.6 * es;
  const innerX = cx - side * (w * 0.58);
  const outerX = cx + side * (w * 0.72);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.35 * Math.sqrt(es);
  ctx.beginPath();
  ctx.moveTo(outerX, cy - h);
  ctx.quadraticCurveTo(cx - side * 0.8, cy - h * 0.25, innerX, cy);
  ctx.quadraticCurveTo(cx - side * 0.8, cy + h * 0.25, outerX, cy + h);
  ctx.stroke();
}

function drawArcEye(
  ctx: CanvasRenderingContext2D,
  m: FaceAnchorMetrics,
  side: -1 | 1,
  downward: boolean,
  lashes: boolean,
): void {
  const es = m.eyeScale;
  const cx = side === -1 ? m.lx : m.rx;
  const rw = 8.4 * es;
  const rh = 4.9 * es;
  ctx.strokeStyle = m.ink;
  ctx.lineWidth = 2.3 * Math.sqrt(es);
  ctx.beginPath();
  if (downward) {
    ctx.moveTo(cx - rw, m.ey - 0.8);
    ctx.quadraticCurveTo(cx, m.ey + rh * 1.12, cx + rw, m.ey - 0.8);
  } else {
    ctx.moveTo(cx - rw, m.ey + 1.8);
    ctx.quadraticCurveTo(cx, m.ey - rh * 1.20, cx + rw, m.ey + 1.8);
  }
  ctx.stroke();

  if (lashes) {
    ctx.lineWidth = 1.6 * Math.sqrt(es);
    ctx.beginPath();
    const ox = cx + side * rw;
    const oy = downward ? m.ey - 0.6 : m.ey + 1.2;
    ctx.moveTo(ox - side * 0.4, oy);
    ctx.lineTo(ox + side * 2.5 * es, oy - (downward ? 0.3 : 2.1) * es);
    ctx.stroke();
  }
}

// ---- BROW REGISTRY ----
const BROW_DRAWERS: Record<FeiFeiFaceBrowStyle, FacePartDrawer> = {
  none: () => {},
  soft: (ctx, m) => {
    drawSoftBrowArc(ctx, m, -1, 0.2, 0.4, -2.4);
    drawSoftBrowArc(ctx, m, 1, 0.2, 0.4, -2.4);
  },
  happy: (ctx, m) => {
    drawSoftBrowArc(ctx, m, -1, -1.6, 0.8, -3.1);
    drawSoftBrowArc(ctx, m, 1, -1.6, 0.8, -3.1);
  },
  worried: (ctx, m) => {
    drawSoftBrowArc(ctx, m, -1, 1.0, -2.8, -0.8);
    drawSoftBrowArc(ctx, m, 1, 1.0, -2.8, -0.8);
  },
  angry: (ctx, m) => {
    for (const side of [-1, 1] as const) {
      const bx = side === -1 ? m.lx : m.rx;
      const by = m.browY + 2.8;
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 2.15;
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(bx - 7.8, by - 2.2);
        ctx.quadraticCurveTo(bx + 0.5, by + 0.4, bx + 8.0, by + 3.8);
      } else {
        ctx.moveTo(bx + 7.8, by - 2.2);
        ctx.quadraticCurveTo(bx - 0.5, by + 0.4, bx - 8.0, by + 3.8);
      }
      ctx.stroke();
    }
  },
  flat: (ctx, m) => {
    ctx.strokeStyle = m.softInk;
    ctx.lineWidth = 1.75;
    for (const side of [-1, 1] as const) {
      const bx = side === -1 ? m.lx : m.rx;
      ctx.beginPath();
      ctx.moveTo(bx - 7.2, m.browY + 2.2);
      ctx.lineTo(bx + 7.2, m.browY + 2.2);
      ctx.stroke();
    }
  },
  surprised: (ctx, m) => {
    drawSoftBrowArc(ctx, m, -1, -3.4, 0.4, -3.8);
    drawSoftBrowArc(ctx, m, 1, -3.4, 0.4, -3.8);
  },
  cocked: (ctx, m) => {
    drawSoftBrowArc(ctx, m, -1, -2.4, 1.8, -3.4);
    drawSoftBrowArc(ctx, m, 1, 1.6, 1.6, -0.9);
  },
};

// ---- EYE REGISTRY ----
const EYE_DRAWERS: Record<FeiFeiFaceEyeStyle, FacePartDrawer> = {
  live: (ctx, m, _now, helpers) => {
    helpers.drawLiveSingleEye(ctx, -1, m);
    helpers.drawLiveSingleEye(ctx, 1, m);
  },
  sparkle: (ctx, m, now) => {
    // Reference IMG_1327 ("要孵化啦!"): plump dark-cocoa storybook ovals with big white shine + crisp white 4-point cross!
    const es = m.eyeScale;
    const tw = 0.90 + Math.sin(now * 0.011) * 0.14;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      const rxE = 7.7 * es;
      const ryE = 8.4 * es;

      const ig = ctx.createLinearGradient(cx, m.ey - ryE, cx, m.ey + ryE);
      ig.addColorStop(0, '#3a1d11');
      ig.addColorStop(0.65, COCOA_PUPIL);
      ig.addColorStop(1, COCOA_PUPIL_LIGHT);
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(cx, m.ey, rxE, ryE, side * -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm lower glow crescent inside pupil
      ctx.fillStyle = 'rgba(218, 152, 114, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, m.ey + 4.4 * es, 4.8 * es, 2.2 * es, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp white primary bubble + tiny secondary bubble + sparkling 4-point cross!
      ctx.fillStyle = '#fffefc';
      ctx.beginPath();
      ctx.arc(cx - 2.3 * es, m.ey - 2.7 * es, 2.65 * es, 0, Math.PI * 2);
      ctx.arc(cx - 3.2 * es, m.ey + 1.8 * es, 1.25 * es, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointCross(ctx, cx + 2.3 * es, m.ey + 2.1 * es, 3.3 * es * tw, 1.0 * es * tw);
      ctx.fill();
    }
  },
  cry: (ctx, m, now) => {
    // Reference IMG_1326 Pikachu: dark-cocoa ovals filled with shimmering clustered white tear bubbles + sky-blue outer teardrops!
    const es = m.eyeScale;
    const wob = Math.sin(now * 0.014) * 0.45;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      const rxE = 7.6 * es;
      const ryE = 8.0 * es;

      ctx.fillStyle = COCOA_PUPIL;
      ctx.beginPath();
      ctx.ellipse(cx, m.ey + 0.4, rxE, ryE, side * -0.10, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering white flower-cluster of wet tear highlights (exact IMG_1326 look!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      ctx.arc(cx - 2.4 * es, m.ey - 2.2 * es + wob * 0.3, 2.4 * es, 0, Math.PI * 2);
      ctx.arc(cx + 2.1 * es, m.ey - 1.8 * es - wob * 0.3, 1.8 * es, 0, Math.PI * 2);
      ctx.arc(cx - 1.8 * es, m.ey + 2.4 * es, 2.1 * es, 0, Math.PI * 2);
      ctx.arc(cx + 2.2 * es, m.ey + 2.6 * es + wob * 0.3, 1.9 * es, 0, Math.PI * 2);
      ctx.fill();

      // Translucent pastel sky-blue teardrop spilling downward-outward from outer eye corner (IMG_1326!)
      const tx = cx + side * (rxE + 1.0);
      const ty = m.ey + 5.6 * es + wob * 0.6;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(side * 0.55);
      const tg = ctx.createRadialGradient(0, -1, 0.6, 0, 0, 5.4 * es);
      tg.addColorStop(0, 'rgba(244, 253, 255, 0.96)');
      tg.addColorStop(0.52, 'rgba(154, 222, 255, 0.92)');
      tg.addColorStop(1, 'rgba(104, 188, 244, 0.80)');
      ctx.fillStyle = tg;
      ctx.strokeStyle = 'rgba(84, 152, 204, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4.8 * es * side, -0.4 * es);
      ctx.bezierCurveTo(
        -0.5 * es * side,
        -3.6 * es,
        4.6 * es * side,
        -2.6 * es,
        4.6 * es * side,
        0.2 * es,
      );
      ctx.bezierCurveTo(
        4.6 * es * side,
        3.0 * es,
        -0.5 * es * side,
        3.6 * es,
        -4.8 * es * side,
        -0.4 * es,
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },
  white_shock: (ctx, m) => {
    // Reference IMG_1322 ("不是啊!"): pure clean matte-white shock circles with warm-brown outline, ZERO pupils!
    const es = m.eyeScale;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 2.1 * Math.sqrt(es);
      ctx.beginPath();
      ctx.ellipse(cx, m.ey, 7.2 * es, 7.8 * es, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },
  chevron: (ctx, m) => {
    drawCompactChevronEye(ctx, m.lx, m.ey, m.eyeScale, -1, m.ink);
    drawCompactChevronEye(ctx, m.rx, m.ey, m.eyeScale, 1, m.ink);
  },
  spiral: (ctx, m, now) => {
    drawSkinSpiralEye(ctx, m.lx, m.ey, m.eyeScale, -1, m.ink, now);
    drawSkinSpiralEye(ctx, m.rx, m.ey, m.eyeScale, 1, m.ink, now);
  },
  x_eyes: (ctx, m) => {
    drawCompactXEye(ctx, m.lx, m.ey, m.eyeScale, m.ink);
    drawCompactXEye(ctx, m.rx, m.ey, m.eyeScale, m.ink);
  },
  tired_line: (ctx, m) => {
    // Reference IMG_1323 ("太热了"): super clean, slightly drooping soft cocoa dashes right on skin!
    const es = m.eyeScale;
    const rw = 7.4 * es;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.4 * Math.sqrt(es);
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.beginPath();
      ctx.moveTo(cx - rw, m.ey + side * -0.9);
      ctx.quadraticCurveTo(cx, m.ey + 1.0, cx + rw, m.ey + side * 0.9);
      ctx.stroke();
    }
  },
  happy_arc: (ctx, m) => {
    drawArcEye(ctx, m, -1, false, true);
    drawArcEye(ctx, m, 1, false, true);
  },
  gentle_down: (ctx, m) => {
    drawArcEye(ctx, m, -1, true, true);
    drawArcEye(ctx, m, 1, true, true);
  },
  u_u: (ctx, m) => {
    const es = m.eyeScale;
    const rw = 7.2 * es;
    const rh = 6.2 * es;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.25 * Math.sqrt(es);
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.beginPath();
      ctx.moveTo(cx - rw, m.ey - 2.0 * es);
      ctx.bezierCurveTo(cx - rw * 0.88, m.ey + rh, cx + rw * 0.88, m.ey + rh, cx + rw, m.ey - 2.0 * es);
      ctx.stroke();
    }
  },
  wink_l: (ctx, m, _now, helpers) => {
    drawCompactChevronEye(ctx, m.lx, m.ey, m.eyeScale, -1, m.ink);
    helpers.drawLiveSingleEye(ctx, 1, m);
  },
  wink_r: (ctx, m, _now, helpers) => {
    helpers.drawLiveSingleEye(ctx, -1, m);
    drawCompactChevronEye(ctx, m.rx, m.ey, m.eyeScale, 1, m.ink);
  },
  star: (ctx, m, now) => {
    const es = m.eyeScale;
    const pulse = 1 + Math.sin(now * 0.010) * 0.07;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.fillStyle = COCOA_PUPIL;
      ctx.beginPath();
      ctx.ellipse(cx, m.ey, 7.8 * es, 8.2 * es, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, m.ey + 0.3 * es);
      ctx.rotate(Math.sin(now * 0.005 + side) * 0.12);
      const sg = ctx.createRadialGradient(0, -1, 0.5, 0, 0, 6.2 * es);
      sg.addColorStop(0, '#fffce2');
      sg.addColorStop(0.55, '#ffe378');
      sg.addColorStop(1, '#f4b242');
      ctx.fillStyle = sg;
      drawFiveStar(ctx, 0, 0, 6.0 * es * pulse, 2.9 * es * pulse);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.arc(cx - 2.7 * es, m.ey - 2.8 * es, 1.55 * es, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  heart: (ctx, m, now) => {
    const es = m.eyeScale;
    const beat = 1 + Math.sin(now * 0.013) * 0.08;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.fillStyle = '#562934';
      ctx.beginPath();
      ctx.ellipse(cx, m.ey, 7.7 * es, 8.1 * es, 0, 0, Math.PI * 2);
      ctx.fill();

      const hg = ctx.createLinearGradient(cx, m.ey - 5 * es, cx, m.ey + 5 * es);
      hg.addColorStop(0, '#ffd4e4');
      hg.addColorStop(0.5, '#ff8cb4');
      hg.addColorStop(1, '#ef6090');
      ctx.fillStyle = hg;
      drawHeart(ctx, cx, m.ey + 0.4 * es, 5.2 * es * beat);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(cx - 2.3 * es, m.ey - 2.4 * es, 1.5 * es, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  dot: (ctx, m) => {
    const es = m.eyeScale;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.fillStyle = COCOA_PUPIL;
      ctx.beginPath();
      ctx.ellipse(cx, m.ey + 0.8, 4.1 * es, 4.6 * es, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 252, 248, 0.92)';
      ctx.beginPath();
      ctx.arc(cx - 1.2 * es, m.ey - 0.6 * es, 1.1 * es, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  dizzy_o: (ctx, m, now) => {
    const es = m.eyeScale;
    const vibX = Math.sin(now * 0.052) * 0.55;
    const vibY = Math.cos(now * 0.044) * 0.45;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 2.0 * Math.sqrt(es);
      ctx.beginPath();
      ctx.ellipse(cx, m.ey, 7.6 * es, 7.8 * es, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.ink;
      ctx.beginPath();
      ctx.arc(cx + vibX, m.ey + vibY, 2.0 * es, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  half_lid: (ctx, m, now) => {
    const es = m.eyeScale;
    const glance = 2.3 + Math.sin(now * 0.0028) * 0.6;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      const rw = 8.0 * es;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - rw, m.ey - 0.4);
      ctx.quadraticCurveTo(cx, m.ey + 0.8, cx + rw, m.ey - 0.4);
      ctx.quadraticCurveTo(cx, m.ey + 8.0 * es, cx - rw, m.ey - 0.4);
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = '#fffaf4';
      ctx.fillRect(cx - rw - 2, m.ey - 3, (rw + 2) * 2, 13 * es);
      ctx.fillStyle = COCOA_PUPIL;
      ctx.beginPath();
      ctx.arc(cx + glance * es, m.ey + 2.0 * es, 4.0 * es, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(cx + (glance - 1.1) * es, m.ey + 1.0 * es, 1.1 * es, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 2.25 * Math.sqrt(es);
      ctx.beginPath();
      ctx.moveTo(cx - rw - 0.8, m.ey - 0.6);
      ctx.quadraticCurveTo(cx, m.ey + 1.0, cx + rw + 0.8, m.ey - 0.6);
      ctx.stroke();
    }
  },
  glare: (ctx, m) => {
    const es = m.eyeScale;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      const rxE = 7.8 * es;
      const ryE = 5.8 * es;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, m.ey + 1.0, rxE, ryE, side * -0.14, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#fff9f3';
      ctx.fillRect(cx - rxE - 2, m.ey - ryE - 2, (rxE + 2) * 2, (ryE + 2) * 2);
      ctx.fillStyle = COCOA_PUPIL;
      ctx.beginPath();
      ctx.ellipse(cx - side * 0.4, m.ey + 1.2, 5.6 * es, 5.8 * es, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 252, 249, 0.95)';
      ctx.beginPath();
      ctx.arc(cx - 1.8 * es, m.ey - 0.9 * es, 1.5 * es, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 2.25 * Math.sqrt(es);
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(cx - rxE - 1.0, m.ey - 3.2 * es);
        ctx.quadraticCurveTo(cx + 0.8, m.ey - 1.8 * es, cx + rxE + 0.6, m.ey - 0.2 * es);
      } else {
        ctx.moveTo(cx + rxE + 1.0, m.ey - 3.2 * es);
        ctx.quadraticCurveTo(cx - 0.8, m.ey - 1.8 * es, cx - rxE - 0.6, m.ey - 0.2 * es);
      }
      ctx.stroke();
    }
  },
  money: (ctx, m, now) => {
    const es = m.eyeScale;
    const gleam = 1 + Math.sin(now * 0.011) * 0.06;
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.lx : m.rx;
      const mg = ctx.createRadialGradient(cx - 1.5, m.ey - 1.5, 0.8, cx, m.ey, 8.0 * es);
      mg.addColorStop(0, '#fff9cc');
      mg.addColorStop(0.55, '#ffe078');
      mg.addColorStop(1, '#e6a838');
      ctx.fillStyle = mg;
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 1.8 * Math.sqrt(es);
      ctx.beginPath();
      ctx.arc(cx, m.ey, 7.6 * es, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, m.ey + 0.5);
      ctx.scale(es * gleam, es * gleam);
      ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#754614';
      ctx.fillText('$', 0, 0);
      ctx.restore();
    }
  },
};

// ---- MOUTH REGISTRY ----
const MOUTH_DRAWERS: Record<FeiFeiFaceMouthStyle, FacePartDrawer> = {
  smile: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 6.0, m.my - 1.0);
    ctx.quadraticCurveTo(m.mx, m.my + 3.8, m.mx + 6.0, m.my - 1.0);
    ctx.stroke();
  },
  open_d: (ctx, m) => {
    // Reference IMG_1327 ("要孵化啦!"): adorable soft pastel-pink rounded D/triangle happy mouth!
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(m.mx - 6.8, m.my - 1.8);
      ctx.quadraticCurveTo(m.mx, m.my - 0.6, m.mx + 6.8, m.my - 1.8);
      ctx.quadraticCurveTo(m.mx + 5.8, m.my + 5.6, m.mx, m.my + 6.0);
      ctx.quadraticCurveTo(m.mx - 5.8, m.my + 5.6, m.mx - 6.8, m.my - 1.8);
      ctx.closePath();
    };
    ctx.fillStyle = PASTEL_PINK_MOUTH;
    trace();
    ctx.fill();
    ctx.save();
    trace();
    ctx.clip();
    ctx.fillStyle = PASTEL_PINK_HIGHLIGHT;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.my + 4.0, 4.4, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.85;
    trace();
    ctx.stroke();
  },
  peanut_wobble: (ctx, m, now) => {
    drawPeanutOpenMouth(ctx, m.mx, m.my, m.ink, 1.0, now);
  },
  squiggle: (ctx, m) => {
    drawTinySquiggleMouth(ctx, m.mx, m.my, m.ink);
  },
  tiny_tri: (ctx, m) => {
    drawDaintyPastelTriangleMouth(ctx, m.mx, m.my, m.ink);
  },
  small_o: (ctx, m) => {
    // Reference IMG_1322 & IMG_1324 plump soft pastel-pink oval "o"
    ctx.fillStyle = PASTEL_PINK_MOUTH;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.my + 0.8, 4.5, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },
  cat_w: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 7.0, m.my - 1.0);
    ctx.quadraticCurveTo(m.mx - 3.5, m.my + 3.4, m.mx, m.my - 0.5);
    ctx.quadraticCurveTo(m.mx + 3.5, m.my + 3.4, m.mx + 7.0, m.my - 1.0);
    ctx.stroke();
  },
  uwu: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 7.8, m.my - 1.6);
    ctx.lineTo(m.mx - 3.9, m.my + 2.4);
    ctx.lineTo(m.mx, m.my - 1.0);
    ctx.lineTo(m.mx + 3.9, m.my + 2.4);
    ctx.lineTo(m.mx + 7.8, m.my - 1.6);
    ctx.stroke();
  },
  pout_3: (ctx, m, now) => {
    const hum = Math.sin(now * 0.009) * 0.5;
    ctx.fillStyle = 'rgba(247, 178, 188, 0.36)';
    ctx.beginPath();
    ctx.ellipse(m.mx + 0.4, m.my + 0.4, 5.6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 2.3, m.my - 2.6 + hum * 0.3);
    ctx.bezierCurveTo(m.mx + 3.2, m.my - 3.2, m.mx + 3.2, m.my - 0.1, m.mx - 0.7, m.my + 0.2);
    ctx.bezierCurveTo(m.mx + 3.5, m.my + 0.5, m.mx + 3.4, m.my + 3.8, m.mx - 2.1, m.my + 3.0 + hum * 0.3);
    ctx.stroke();
  },
  blep: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 6.6, m.my - 0.8);
    ctx.quadraticCurveTo(m.mx, m.my + 2.5, m.mx + 6.6, m.my - 0.9);
    ctx.stroke();

    ctx.fillStyle = PASTEL_PINK_MOUTH;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(m.mx - 1.0, m.my + 0.7);
    ctx.bezierCurveTo(m.mx - 1.4, m.my + 6.8, m.mx + 5.2, m.my + 7.4, m.mx + 5.6, m.my + 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
  fang: (ctx, m) => {
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(m.mx - 7.2, m.my - 1.6);
      ctx.quadraticCurveTo(m.mx, m.my - 0.2, m.mx + 7.2, m.my - 1.6);
      ctx.quadraticCurveTo(m.mx + 6.0, m.my + 5.6, m.mx, m.my + 6.0);
      ctx.quadraticCurveTo(m.mx - 6.0, m.my + 5.6, m.mx - 7.2, m.my - 1.6);
      ctx.closePath();
    };
    ctx.fillStyle = PASTEL_PINK_MOUTH;
    trace();
    ctx.fill();

    ctx.fillStyle = '#fffdf9';
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(m.mx + 2.2, m.my - 0.9);
    ctx.lineTo(m.mx + 4.1, m.my + 2.4);
    ctx.lineTo(m.mx + 5.8, m.my - 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.85;
    trace();
    ctx.stroke();
  },
  frown: (ctx, m) => {
    // Reference IMG_1322 Pichu shaking head: dainty soft curved inverted arc
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.05;
    ctx.beginPath();
    ctx.moveTo(m.mx - 6.4, m.my + 2.0);
    ctx.quadraticCurveTo(m.mx, m.my - 3.0, m.mx + 6.4, m.my + 2.0);
    ctx.stroke();
  },
  flat: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(m.mx - 6.0, m.my + 0.6);
    ctx.lineTo(m.mx + 6.0, m.my + 0.6);
    ctx.stroke();
  },
  smug_grin: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(m.mx - 6.0, m.my + 1.2);
    ctx.quadraticCurveTo(m.mx + 1.2, m.my + 2.4, m.mx + 7.6, m.my - 2.6);
    ctx.stroke();
  },
  grit: (ctx, m, now) => {
    const shakeX = Math.sin(now * 0.068) * 0.8;
    const shakeY = Math.cos(now * 0.055) * 0.4;
    ctx.save();
    ctx.translate(m.mx + shakeX, m.my + 0.6 + shakeY);
    const mw = 17.0;
    const mh = 7.4;
    ctx.fillStyle = '#fffaf4';
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.roundRect(-mw / 2, -mh / 2, mw, mh, 3.0);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(74, 40, 28, 0.68)';
    ctx.beginPath();
    ctx.moveTo(-mw / 2 + 1.4, 0);
    ctx.lineTo(mw / 2 - 1.4, 0);
    for (const tx of [-4.0, 0, 4.0]) {
      ctx.moveTo(tx, -mh / 2 + 0.8);
      ctx.lineTo(tx, mh / 2 - 0.8);
    }
    ctx.stroke();
    ctx.restore();
  },
  drool: (ctx, m, now) => {
    const drip = Math.sin(now * 0.008) * 1.2;
    ctx.fillStyle = PASTEL_PINK_MOUTH;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.my + 0.8, 5.4, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const dx = m.mx + 4.4;
    const dy = m.my + 2.0;
    const dg = ctx.createLinearGradient(dx, dy, dx, dy + 9.5);
    dg.addColorStop(0, 'rgba(242, 252, 255, 0.94)');
    dg.addColorStop(1, 'rgba(146, 214, 252, 0.86)');
    ctx.fillStyle = dg;
    ctx.strokeStyle = '#629bc4';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(dx - 1.4, dy);
    ctx.bezierCurveTo(dx - 2.3, dy + 5.6 + drip, dx - 2.0, dy + 9.4 + drip, dx + 0.4, dy + 9.4 + drip);
    ctx.bezierCurveTo(dx + 2.8, dy + 9.4 + drip, dx + 2.8, dy + 5.2 + drip, dx + 1.5, dy - 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
  zipper: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(m.mx - 3.8, m.my - 2.8);
    ctx.lineTo(m.mx + 3.8, m.my + 3.0);
    ctx.moveTo(m.mx + 3.8, m.my - 2.8);
    ctx.lineTo(m.mx - 3.8, m.my + 3.0);
    ctx.stroke();
  },
  kiss_o: (ctx, m) => {
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(m.mx - 3.2, m.my - 2.0);
    ctx.bezierCurveTo(m.mx + 2.1, m.my - 2.5, m.mx + 2.0, m.my + 0.2, m.mx - 0.9, m.my + 0.4);
    ctx.bezierCurveTo(m.mx + 2.3, m.my + 0.7, m.mx + 2.1, m.my + 3.2, m.mx - 3.0, m.my + 2.7);
    ctx.stroke();
  },
};

// ---- FULL-FACE SPECIAL REGISTRY ----
const FULL_FACE_DRAWERS: Record<Exclude<FeiFeiFaceFullMode, 'none'>, FacePartDrawer> = {
  big_x: (ctx, m, now) => {
    // Reference IMG_1326 Pichu: iconic big clean warm-brown "╳" across eye zone + shaky pastel-pink wavy open mouth underneath!
    const shX = Math.sin(now * 0.036) * 0.45;
    const shY = Math.cos(now * 0.030) * 0.30;
    const cx = m.mx + shX;
    const cy = m.ey - 0.5 + shY;
    const halfW = (m.rx - m.lx) * 0.62;
    const halfH = 14.5;

    // Cover tiny static nose dot cleanly
    ctx.fillStyle = m.skinFill;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.noseY, 6.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big crisp storybook warm-brown X across the eyes (slightly gentle organic bow!)
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy - halfH);
    ctx.quadraticCurveTo(cx - 2.0, cy - 0.6, cx, cy);
    ctx.quadraticCurveTo(cx + 2.0, cy + 0.6, cx + halfW, cy + halfH);
    ctx.moveTo(cx + halfW, cy - halfH);
    ctx.quadraticCurveTo(cx + 2.0, cy - 0.6, cx, cy);
    ctx.quadraticCurveTo(cx - 2.0, cy + 0.6, cx - halfW, cy + halfH);
    ctx.stroke();

    // Shaky pastel-pink scalloped open mouth right below the big X (exact Pichu IMG_1326 charm!)
    drawPeanutOpenMouth(ctx, m.mx, m.my + 1.2, m.ink, 1.05, now);
  },
  big_x_tight: (ctx, m, now) => {
    // Pure giant pinched "╳" spanning the whole face with rosy cheeks!
    const shX = Math.sin(now * 0.048) * 0.7;
    const shY = Math.cos(now * 0.042) * 0.5;
    const cx = m.mx + shX;
    const cy = (m.ey + m.my) * 0.5 - 3.5 + shY;
    const halfW = (m.rx - m.lx) * 0.70;
    const halfH = 21.0;

    ctx.fillStyle = m.skinFill;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.noseY, 6.5, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy - halfH);
    ctx.quadraticCurveTo(cx - 7.5, cy - 1.5, cx, cy);
    ctx.quadraticCurveTo(cx + 7.5, cy + 1.5, cx + halfW, cy + halfH);
    ctx.moveTo(cx + halfW, cy - halfH);
    ctx.quadraticCurveTo(cx + 7.5, cy - 1.5, cx, cy);
    ctx.quadraticCurveTo(cx - 7.5, cy + 1.5, cx - halfW, cy + halfH);
    ctx.stroke();
  },
  big_dizzy: (ctx, m, now) => {
    // Reference IMG_1324 Eevee & Pikachu bonked dizzy!
    drawSkinSpiralEye(ctx, m.lx, m.ey, m.eyeScale, -1, m.ink, now);
    drawSkinSpiralEye(ctx, m.rx, m.ey, m.eyeScale, 1, m.ink, now);
    drawTinySquiggleMouth(ctx, m.mx, m.my, m.ink);
  },
  big_faint: (ctx, m) => {
    // Reference IMG_1324 & IMG_1325 fainted pile!
    drawCompactXEye(ctx, m.lx, m.ey, m.eyeScale, m.ink);
    drawCompactXEye(ctx, m.rx, m.ey, m.eyeScale, m.ink);
    drawDaintyPastelTriangleMouth(ctx, m.mx, m.my, m.ink);
  },
  big_question: (ctx, m, now, helpers) => {
    // Reference IMG_1325 Clefairy confused "?" look!
    EYE_DRAWERS.dot(ctx, m, now, helpers);
    MOUTH_DRAWERS.small_o(ctx, m, now, helpers);
  },
  big_love: (ctx, m, now) => {
    const cx = m.mx;
    const cy = (m.ey + m.my) * 0.5 - 3.0;
    const beat = 1 + Math.sin(now * 0.010) * 0.065;

    ctx.fillStyle = m.skinFill;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.noseY, 6.5, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(beat, beat);
    const hg = ctx.createLinearGradient(0, -18, 0, 18);
    hg.addColorStop(0, '#ffd8e6');
    hg.addColorStop(0.5, '#ff98bc');
    hg.addColorStop(1, '#f26d9a');
    ctx.fillStyle = hg;
    ctx.strokeStyle = m.ink;
    ctx.lineWidth = 2.2;
    drawHeart(ctx, 0, 0, 20.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    ctx.ellipse(-7.5, -6.8, 3.8, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};

// ---- FX REGISTRY ----
const FX_DRAWERS: Record<FeiFeiFaceFxStyle, FacePartDrawer> = {
  none: () => {},
  nose_hatch: (ctx, m) => {
    // Reference IMG_1323 & IMG_1327 signature picture-book pink diagonal pencil-hatch blush across nose bridge!
    ctx.save();
    const g = ctx.createRadialGradient(m.mx, m.noseY - 1, 2, m.mx, m.noseY - 1, 18);
    g.addColorStop(0, 'rgba(246, 146, 162, 0.42)');
    g.addColorStop(1, 'rgba(246, 146, 162, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.noseY - 1, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 114, 134, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = -3; i <= 3; i++) {
      const ox = m.mx + i * 3.4;
      ctx.moveTo(ox - 1.5, m.noseY + 3.0);
      ctx.lineTo(ox + 1.7, m.noseY - 4.2);
    }
    ctx.stroke();
    ctx.restore();
  },
  scared_blue: (ctx, m) => {
    // Reference IMG_1326 Pikachu & Pichu soft pale teal-blue scared forehead watercolor wash!
    ctx.save();
    const grad = ctx.createRadialGradient(m.mx, m.browY + 6, 4, m.mx, m.browY + 6, 36);
    grad.addColorStop(0, 'rgba(104, 174, 196, 0.46)');
    grad.addColorStop(0.65, 'rgba(128, 192, 212, 0.24)');
    grad.addColorStop(1, 'rgba(128, 192, 212, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(m.mx, m.browY + 6, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  sparkle_cross: (ctx, m, now) => {
    // Reference IMG_1327 ("要孵化啦!"): fluffy glowing cream-white & pale butter-yellow 4-point cross sparkles!
    const spots: ReadonlyArray<{ x: number; y: number; r: number; ph: number; warm: boolean }> = [
      { x: m.lx - 18, y: m.browY + 1, r: 6.4, ph: 0, warm: false },
      { x: m.rx + 18, y: m.browY + 4, r: 5.4, ph: 1.4, warm: true },
      { x: m.rx + 17, y: m.cheekY + 6, r: 6.8, ph: 2.3, warm: false },
      { x: m.lx - 15, y: m.cheekY + 7, r: 4.8, ph: 3.6, warm: true },
    ];
    for (const sp of spots) {
      const tw = 0.78 + Math.sin(now * 0.010 + sp.ph) * 0.24;
      ctx.save();
      ctx.fillStyle = sp.warm ? 'rgba(255, 240, 168, 0.94)' : 'rgba(255, 253, 248, 0.95)';
      ctx.strokeStyle = sp.warm ? 'rgba(222, 178, 86, 0.48)' : 'rgba(164, 206, 232, 0.48)';
      ctx.lineWidth = 1.0;
      drawFourPointCross(ctx, sp.x, sp.y, sp.r * tw, sp.r * 0.32 * tw);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },
  dizzy_ribbon: (ctx, m, now) => {
    // Reference IMG_1324 & IMG_1325 soft sky-blue curly dizzy ribbons flanking upper head!
    drawCurlyDizzyRibbon(ctx, m.lx - 34, m.ey - 22, -1, now);
    drawCurlyDizzyRibbon(ctx, m.rx + 34, m.ey - 22, 1, now);
  },
  sweat_splash: (ctx, m, now) => {
    // Reference IMG_1322 ("不是啊!") & IMG_1323 puffy radial white/sky-blue panic droplets!
    const pulse = (now * 0.0014) % 1;
    const dropSpecs: ReadonlyArray<{ side: -1 | 1; dy: number; ang: number; ph: number }> = [
      { side: -1, dy: -12, ang: -2.4, ph: 0 },
      { side: -1, dy: 4, ang: -2.9, ph: 0.45 },
      { side: 1, dy: -11, ang: -0.7, ph: 0.25 },
      { side: 1, dy: 5, ang: -0.25, ph: 0.7 },
    ];
    for (const ds of dropSpecs) {
      const u = (pulse + ds.ph) % 1;
      const dist = 16 + u * 10;
      const bx = (ds.side === -1 ? m.lx : m.rx) + ds.side * dist;
      const by = m.ey + ds.dy - Math.sin(u * Math.PI) * 3.5;
      const alpha = Math.min(1, u * 4.2) * Math.min(1, (1 - u) * 3.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bx, by);
      ctx.rotate(ds.ang);
      ctx.fillStyle = '#e8f7ff';
      ctx.strokeStyle = '#7bb8e0';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(5.2, 0);
      ctx.bezierCurveTo(1.2, -3.4, -4.6, -2.8, -4.6, 0);
      ctx.bezierCurveTo(-4.6, 2.8, 1.2, 3.4, 5.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },
  steam_heat: (ctx, m, now) => {
    // Reference IMG_1323 ("太热了"): nose-bridge pink hatch blush + temple sweat drop + wavy coral heat steam above forehead!
    FX_DRAWERS.nose_hatch(ctx, m, now, { drawLiveSingleEye: () => {} });

    // Soft wavy coral heat steam lines rising cleanly beside upper-left crown/veil (IMG_1323!)
    const phase = now * 0.006;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sx = m.lx - 28 + i * 5.6;
      const sy = m.browY - 18;
      const traceSteam = () => {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(
          sx - 2.8,
          sy - 5 + Math.sin(phase + i) * 1.5,
          sx + 2.8,
          sy - 11 + Math.cos(phase + i) * 1.5,
          sx - 0.5,
          sy - 16,
        );
      };
      ctx.strokeStyle = 'rgba(255, 250, 246, 0.85)';
      ctx.lineWidth = 3.8;
      traceSteam();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(235, 108, 124, 0.90)';
      ctx.lineWidth = 1.9;
      traceSteam();
      ctx.stroke();
    }
    ctx.restore();

    // Cute soft temple sweat drop on right
    const du = (now * 0.0007) % 1;
    const dx = m.rx + 14;
    const dy = m.browY + du * 8;
    const da = Math.min(1, du * 4) * Math.min(1, (1 - du) * 3.5);
    ctx.save();
    ctx.globalAlpha = da;
    ctx.fillStyle = '#d4f1ff';
    ctx.strokeStyle = '#6da9d4';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 4.5);
    ctx.bezierCurveTo(dx + 3.4, dy + 0.5, dx + 3.2, dy + 5.2, dx, dy + 5.4);
    ctx.bezierCurveTo(dx - 3.2, dy + 5.2, dx - 3.4, dy + 0.5, dx, dy - 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  tears_spill: (ctx, m, now) => {
    for (const side of [-1, 1] as const) {
      for (let k = 0; k < 2; k++) {
        const u = (now * 0.0012 + k * 0.5 + (side === 1 ? 0.25 : 0)) % 1;
        const ox = (side === -1 ? m.lx - 8 : m.rx + 8) + side * (u * 15);
        const oy = m.ey + 4 - Math.sin(u * Math.PI) * 6 + u * 12;
        const alpha = Math.min(1, u * 4.5) * Math.min(1, (1 - u) * 3.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(ox, oy);
        ctx.rotate(side * (0.45 + u * 0.5));
        ctx.fillStyle = '#bfe8ff';
        ctx.strokeStyle = '#6ca7d4';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  },
  question_pop: (ctx, m, now) => {
    // Reference IMG_1325 Clefairy pastel pink & sky-blue floating "?"
    const qs: ReadonlyArray<{ x: number; y: number; color: string; size: number; rot: number; ph: number }> = [
      { x: m.rx + 22, y: m.browY - 4, color: '#f38ca8', size: 17, rot: 0.18, ph: 0 },
      { x: m.rx + 33, y: m.browY + 6, color: '#7cc2f2', size: 13, rot: 0.30, ph: 1.5 },
    ];
    for (const q of qs) {
      const bob = Math.sin(now * 0.0065 + q.ph) * 2.2;
      ctx.save();
      ctx.translate(q.x, q.y + bob);
      ctx.rotate(q.rot);
      ctx.font = `800 ${q.size}px "Comic Sans MS", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = '#fff9f5';
      ctx.strokeText('?', 0, 0);
      ctx.fillStyle = q.color;
      ctx.fillText('?', 0, 0);
      ctx.restore();
    }
  },
  anger: (ctx, m, now) => {
    const pulse = 1 + Math.sin(now * 0.020) * 0.12;
    ctx.save();
    ctx.translate(m.rx + 17, m.browY - 10);
    ctx.rotate(-0.16);
    ctx.scale(1.12 * pulse, 1.12 * pulse);
    const drawArcs = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      const r = 4.0;
      const off = 4.7;
      ctx.beginPath();
      ctx.arc(-off, -off, r, 0.08 * Math.PI, 0.44 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(off, -off, r, 0.56 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(off, off, r, 1.08 * Math.PI, 1.44 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-off, off, r, 1.56 * Math.PI, 1.92 * Math.PI);
      ctx.stroke();
    };
    drawArcs('#fff9f4', 4.4);
    drawArcs('#e8645c', 2.1);
    ctx.restore();
  },
  puff_cheeks: (ctx, m) => {
    for (const side of [-1, 1] as const) {
      const cx = side === -1 ? m.cheekLx : m.cheekRx;
      const cy = m.cheekY;
      ctx.fillStyle = 'rgba(246, 142, 148, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9.2, 7.2, side * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(138, 78, 66, 0.52)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      if (side === -1) {
        ctx.arc(cx - 1.6, cy + 0.4, 6.0, Math.PI * 0.68, Math.PI * 1.35);
      } else {
        ctx.arc(cx + 1.6, cy + 0.4, 6.0, -Math.PI * 0.35, Math.PI * 0.32);
      }
      ctx.stroke();
    }
  },
  hearts: (ctx, m, now) => {
    for (const side of [-1, 1] as const) {
      const hx = side === -1 ? m.cheekLx - 15 : m.cheekRx + 15;
      const hy = m.ey + 5 + Math.sin(now * 0.008 + side) * 2.0;
      const sc = 5.0 + Math.sin(now * 0.011 + side) * 0.55;
      ctx.save();
      ctx.fillStyle = '#ff98bc';
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = 1.25;
      drawHeart(ctx, hx, hy, sc);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },
  milk_mustache: (ctx, m) => {
    ctx.save();
    ctx.fillStyle = '#fffef9';
    ctx.strokeStyle = 'rgba(138, 102, 86, 0.40)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(m.mx - 8.0, m.my - 2.0);
    ctx.quadraticCurveTo(m.mx - 4.2, m.my - 5.6, m.mx, m.my - 3.5);
    ctx.quadraticCurveTo(m.mx + 4.2, m.my - 5.6, m.mx + 8.0, m.my - 2.0);
    ctx.quadraticCurveTo(m.mx + 4.0, m.my - 0.6, m.mx, m.my - 1.5);
    ctx.quadraticCurveTo(m.mx - 4.0, m.my - 0.6, m.mx - 8.0, m.my - 2.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
};

/**
 * Renders any composable `FeiFeiCustomFaceSpec` onto a clean face patch using character-agnostic `FaceAnchorMetrics`.
 */
export function renderCustomFaceSpec(
  ctx: CanvasRenderingContext2D,
  spec: FeiFeiCustomFaceSpec,
  m: FaceAnchorMetrics,
  now: number,
  helpers: FaceDrawHelpers,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Background watercolor forehead washes go cleanly BEHIND brows/eyes/big-X!
  if (spec.fx === 'scared_blue') {
    FX_DRAWERS.scared_blue(ctx, m, now, helpers);
  }

  if (spec.fullFace !== 'none') {
    FULL_FACE_DRAWERS[spec.fullFace](ctx, m, now, helpers);
  } else {
    BROW_DRAWERS[spec.brows](ctx, m, now, helpers);
    EYE_DRAWERS[spec.eyes](ctx, m, now, helpers);
    MOUTH_DRAWERS[spec.mouth](ctx, m, now, helpers);
  }

  if (spec.fx !== 'scared_blue') {
    FX_DRAWERS[spec.fx](ctx, m, now, helpers);
  }
  ctx.restore();
}
