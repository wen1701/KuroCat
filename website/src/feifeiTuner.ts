import './feifeiTuner.css';
import type { KuroCatEngine } from '../../src/catEngine';
import {
  BUNDLED_WARDROBE_ASSET_URLS,
  DEFAULT_FEIFEI_TUNING,
  FEIFEI_EXPRESSION_OPTIONS,
  FEIFEI_FACE_BROW_OPTIONS,
  FEIFEI_FACE_EYE_OPTIONS,
  FEIFEI_FACE_FULL_OPTIONS,
  FEIFEI_FACE_FX_OPTIONS,
  FEIFEI_FACE_MOUTH_OPTIONS,
  FEIFEI_FACE_PRESET_OPTIONS,
  FEIFEI_HAIR_SWATCHES,
  FEIFEI_IDLE_ACTIVITY_OPTIONS,
  FEIFEI_WARDROBE_ACCESSORIES,
  FEIFEI_WARDROBE_HAIRS,
  FEIFEI_WARDROBE_OUTFITS,
  FEIFEI_WARDROBE_PRESETS,
  FEIFEI_WARDROBE_STORAGE_KEY,
  formatCustomFaceKaomoji,
  isDefaultClassicWardrobe,
  type FacePartOption,
  type FacePresetCategory,
  type FeiFeiExpressionOverride,
  type FeiFeiFaceBindMode,
  type FeiFeiIdleActivityOverride,
  type FeiFeiLollipopPhaseOverride,
  type FeiFeiPoseOverride,
  type FeiFeiRenderer,
  type FeiFeiTuningConfig,
} from '../../plugins/feifei/src/bundled';

export interface FeiFeiTunerHandle {
  syncVisibility: () => void;
  syncControls: () => void;
}

type NumericFeiFeiKey = Exclude<keyof FeiFeiTuningConfig, 'showPivotGizmo'>;

const FEIFEI_SLIDER_SPECS: ReadonlyArray<{
  key: NumericFeiFeiKey;
  label: string;
  tip: string;
  min: number;
  max: number;
  step: number;
  digits: number;
}> = [
  { key: 'pivotYOffset', label: '轴心上下 (px)', tip: '正值=肩膀轴心下移，负值=上移（点击标签重置此项）', min: -30, max: 30, step: 0.5, digits: 1 },
  { key: 'pivotXSpread', label: '轴心外扩 (px)', tip: '正值=双肩向外扩，负值=向内收（点击标签重置此项）', min: -25, max: 25, step: 0.5, digits: 1 },
  { key: 'idleArmLen', label: '待机手长 (px)', tip: '平时不打字时垂放手臂的长度', min: 20, max: 95, step: 1, digits: 0 },
  { key: 'idleArmSpread', label: '待机外展 (px)', tip: '待机手臂向外张开的水平距离', min: 0, max: 42, step: 1, digits: 0 },
  { key: 'armBend', label: '手臂外弯 (px)', tip: '正值=手肘向外侧圆润弯曲，0=笔直，负值=向内弯', min: -25, max: 32, step: 0.5, digits: 1 },
  { key: 'typingMaxReach', label: '打字手长 (px)', tip: '敲键盘时手臂最大伸展长度', min: 50, max: 150, step: 1, digits: 0 },
  { key: 'happyArmLen', label: '欢呼手长 (px)', tip: '摸头开心欢呼时举起的小手长度', min: 20, max: 95, step: 1, digits: 0 },
  { key: 'mouseMaxReach', label: '握鼠手长 (px)', tip: '握住鼠标时左臂最大伸展长度', min: 65, max: 155, step: 1, digits: 0 },
  { key: 'mouseGripOffsetY', label: '握鼠后移 (px)', tip: '正值=手往鼠标后掌移（远离按键），负值=靠近鼠标按键', min: -25, max: 25, step: 0.5, digits: 1 },
  { key: 'mouseGripOffsetX', label: '握鼠横移 (px)', tip: '握鼠标时手部左右微调偏移', min: -20, max: 20, step: 0.5, digits: 1 },
  { key: 'armThickness', label: '袖子粗细 (×)', tip: '粉色花边袖与蕾丝袖口粗细倍率', min: 0.55, max: 1.6, step: 0.02, digits: 2 },
  { key: 'handScale', label: '小圆手倍率 (×)', tip: '圆形小手掌的大小倍率', min: 0.55, max: 1.6, step: 0.02, digits: 2 },
  { key: 'eyeScale', label: '眼睛大小 (×)', tip: '眼眶与瞳仁整体缩放倍率', min: 0.65, max: 1.45, step: 0.02, digits: 2 },
  { key: 'eyeFollowGain', label: '眼神追随 (×)', tip: '眼睛跟随鼠标/按键转动的灵敏幅度（0=固定不转）', min: 0, max: 2.0, step: 0.05, digits: 2 },
  { key: 'bodyOffsetY', label: '身体上下 (px)', tip: '角色立绘在键盘后方的上下位置偏移（正=下移，负=上移）', min: -35, max: 35, step: 1, digits: 0 },
  { key: 'bodyScale', label: '身体缩放 (×)', tip: '小飞飞立绘整体缩放倍率', min: 0.8, max: 1.25, step: 0.01, digits: 2 },
  { key: 'lollipopElbowDropY', label: '🍭 棒棒糖肘部下沉', tip: '棒棒糖右臂手肘往下垂落的距离（正值更靠近腰部，点标签重置）', min: 16, max: 58, step: 0.5, digits: 1 },
  { key: 'lollipopElbowFlareX', label: '🍭 棒棒糖肘部外展', tip: '棒棒糖手肘向外张开的距离（越小越贴近身体、不外旋）', min: -16, max: 24, step: 0.5, digits: 1 },
  { key: 'lollipopRestX', label: '🍭 欣赏态手横移', tip: '棒棒糖欣赏阶段手部相对嘴巴的水平偏移', min: 4, max: 56, step: 0.5, digits: 1 },
  { key: 'lollipopRestY', label: '🍭 欣赏态手纵移', tip: '棒棒糖欣赏阶段手部相对嘴巴的上下偏移', min: 28, max: 84, step: 0.5, digits: 1 },
  { key: 'lollipopLickX', label: '🍭 嘬糖态手横移', tip: '棒棒糖贴嘴嘬阶段手部相对嘴巴的水平偏移', min: 0, max: 36, step: 0.5, digits: 1 },
  { key: 'lollipopLickY', label: '🍭 嘬糖态手纵移', tip: '棒棒糖贴嘴嘬阶段手部相对嘴巴的上下偏移', min: 20, max: 66, step: 0.5, digits: 1 },
  { key: 'sleepArmBend', label: '💤 打瞌睡外弯弧度', tip: '打瞌睡时双臂先外弯再内收的弧度大小', min: 0, max: 24, step: 0.5, digits: 1 },
  { key: 'milkElbowDropY', label: '🍼 喝奶肘部下沉', tip: '喝奶时双臂手肘往下垂落的距离', min: 16, max: 54, step: 0.5, digits: 1 },
  { key: 'milkElbowFlareX', label: '🍼 喝奶肘部外展', tip: '喝奶时双臂手肘向外张开的距离', min: -12, max: 26, step: 0.5, digits: 1 },
];

const POSE_OPTIONS: ReadonlyArray<{ val: FeiFeiPoseOverride; label: string; tip: string }> = [
  { val: 'auto', label: '自动交互', tip: '正常跟随键盘鼠标实时交互' },
  { val: 'idle', label: '🧍 待机', tip: '固定待机垂手姿态，方便调轴心和待机手长' },
  { val: 'typing', label: '⌨️ 打字', tip: '固定双手按键盘姿态，方便调打字手长' },
  { val: 'mouse', label: '🖱️ 握鼠', tip: '固定左手握鼠标姿态，方便调握鼠手长与前后位置' },
  { val: 'happy', label: '🙌 欢呼', tip: '固定摸头开心欢呼姿态，方便调欢呼手长' },
];

/**
 * Mounts FeiFei's live preview & rigging tuner panel right after the skin selector row
 * without modifying static website HTML templates across locales.
 */
export function initFeiFeiTuner(options: {
  engine: KuroCatEngine;
  feifei: FeiFeiRenderer;
  getCurrentSkinId: () => string;
  stopAutoDemoIfRunning: () => void;
}): FeiFeiTunerHandle {
  const { engine, feifei, getCurrentSkinId, stopAutoDemoIfRunning } = options;

  const skinRow = document.getElementById('skin-pills')?.closest('.dock-row');
  if (!skinRow || !skinRow.parentElement) {
    return { syncVisibility: () => {}, syncControls: () => {} };
  }

  const playgroundCard = skinRow.closest('.playground-card') as HTMLElement | null;

  const panel = document.createElement('div');
  panel.className = 'feifei-tuner collapsed hidden';
  panel.id = 'feifei-tuner-panel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', '小飞飞实时参数调优面板');

  // Top bar
  const bar = document.createElement('div');
  bar.className = 'feifei-tuner-bar';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'feifei-tuner-title-wrap';

  const badge = document.createElement('span');
  badge.className = 'feifei-tuner-badge';
  badge.textContent = '🎛️ 小飞飞实时调参';

  const poseSeg = document.createElement('div');
  poseSeg.className = 'seg-control feifei-pose-seg';
  poseSeg.setAttribute('role', 'group');
  poseSeg.setAttribute('aria-label', '姿态锁定预览');

  POSE_OPTIONS.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = opt.val === 'auto' ? 'seg-btn active' : 'seg-btn';
    btn.dataset.feifeiPose = opt.val;
    btn.textContent = opt.label;
    btn.title = opt.tip;
    poseSeg.appendChild(btn);
  });
  titleWrap.append(badge, poseSeg);

  const actions = document.createElement('div');
  actions.className = 'feifei-tuner-actions';

  const mkActionBtn = (id: string, text: string, title: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-btn feifei-mini-chip';
    b.id = id;
    b.textContent = text;
    b.title = title;
    return b;
  };
  const btnWardrobe = mkActionBtn(
    'btn-feifei-wardrobe',
    '👗 衣橱换装 ▾',
    '打开小飞飞专属衣橱：保留原脸型，实时换衣服（袖子自动联动）、换发型发色、叠戴发饰',
  );
  const btnFaceStudio = mkActionBtn(
    'btn-feifei-face-studio',
    '🎨 捏表情 ▾',
    '打开自由捏表情配置面板：支持整脸大X、20款眼睛、18款嘴巴、8款眉毛、12款特效与多表情保存',
  );
  const btnGizmo = mkActionBtn('btn-feifei-gizmo', '🎯 轴心辅助点', '在肩膀、手肘与手部中心叠加辅助点与连线');
  const btnCopy = mkActionBtn('btn-feifei-copy', '📋 复制参数', '复制当前调好的 JSON 参数');
  const btnReset = mkActionBtn('btn-feifei-reset', '↺ 重置', '恢复全部默认参数与自动状态');
  const btnCollapse = mkActionBtn('btn-feifei-collapse', '⚙️ 轴心/调参 ▾', '展开或收起轴心、手臂、棒棒糖与喝奶等 25 项调参滑块');
  actions.append(btnWardrobe, btnFaceStudio, btnGizmo, btnCopy, btnReset, btnCollapse);
  bar.append(titleWrap, actions);

  // Preview strip (idle activities, plane tricks, 3-tier expressions, live mood badge)
  const previewStrip = document.createElement('div');
  previewStrip.className = 'feifei-preview-strip';
  previewStrip.id = 'feifei-preview-strip';

  const idleRow = document.createElement('div');
  idleRow.className = 'feifei-preview-row';

  const idleLbl = document.createElement('span');
  idleLbl.className = 'feifei-preview-lbl';
  idleLbl.textContent = '🌙 待机动作';

  const idleBtns = document.createElement('div');
  idleBtns.className = 'seg-control feifei-idle-seg';
  idleBtns.id = 'feifei-idle-btns';
  idleBtns.setAttribute('role', 'group');
  idleBtns.setAttribute('aria-label', '小飞飞待机动作预览');

  const lollipopPhaseSeg = document.createElement('div');
  lollipopPhaseSeg.className = 'seg-control feifei-idle-seg hidden';
  lollipopPhaseSeg.id = 'feifei-lollipop-phase-seg';
  lollipopPhaseSeg.setAttribute('role', 'group');
  lollipopPhaseSeg.setAttribute('aria-label', '棒棒糖动作定格调试');

  const btnPlaneTrick = mkActionBtn(
    'btn-feifei-plane-trick',
    '✈️ 飞越/翻滚',
    '预览小飞机低空横穿飞越或 360° 空中回旋翻筋斗（连续打字二/三级也会自动触发）',
  );

  const liveMood = document.createElement('span');
  liveMood.className = 'feifei-live-mood';
  liveMood.id = 'feifei-live-mood';
  liveMood.title = '实时显示当前触发的表情分级或待机状态';
  liveMood.textContent = '✨ 常驻待机';

  idleRow.append(idleLbl, idleBtns, lollipopPhaseSeg, btnPlaneTrick, liveMood);

  const exprRow = document.createElement('div');
  exprRow.className = 'feifei-preview-row feifei-expr-row';

  const exprLbl = document.createElement('span');
  exprLbl.className = 'feifei-preview-lbl';
  exprLbl.textContent = '🎭 打字表情';

  const exprGroups = document.createElement('div');
  exprGroups.className = 'feifei-expr-groups';
  exprGroups.id = 'feifei-expr-groups';
  exprGroups.setAttribute('role', 'group');
  exprGroups.setAttribute('aria-label', '小飞飞三级打字表情预览');

  exprRow.append(exprLbl, exprGroups);
  previewStrip.append(idleRow, exprRow);

  // Modular Face Sculptor Studio ("🎨 捏表情" collapsible workbench)
  const faceStudio = document.createElement('div');
  faceStudio.className = 'feifei-face-studio hidden';
  faceStudio.id = 'feifei-face-studio';
  faceStudio.setAttribute('role', 'region');
  faceStudio.setAttribute('aria-label', '小飞飞捏表情与常用颜表情配置面板');

  const studioBar = document.createElement('div');
  studioBar.className = 'feifei-studio-bar';

  const studioTitleWrap = document.createElement('div');
  studioTitleWrap.className = 'feifei-studio-title-wrap';

  const studioTitle = document.createElement('span');
  studioTitle.className = 'feifei-studio-title';
  studioTitle.textContent = '🎨 捏表情配置（可独立换眼/嘴/眉/特效）';

  const studioRecipeBadge = document.createElement('span');
  studioRecipeBadge.className = 'feifei-studio-recipe';
  studioRecipeBadge.id = 'feifei-studio-recipe';
  studioTitleWrap.append(studioTitle, studioRecipeBadge);

  const studioActions = document.createElement('div');
  studioActions.className = 'feifei-studio-actions';
  const btnFaceToggle = mkActionBtn('btn-face-active', '✨ 实时预览', '开启或关闭自定义捏表情实时锁定预览');
  const btnFaceRandom = mkActionBtn('btn-face-random', '🎲 随机捏脸', '随机组合眼睛、嘴巴、眉毛与特效');
  const faceNameInput = document.createElement('input');
  faceNameInput.type = 'text';
  faceNameInput.className = 'feifei-face-name-input';
  faceNameInput.id = 'feifei-face-name';
  faceNameInput.maxLength = 16;
  faceNameInput.placeholder = '名称(可选)';
  const btnFaceSave = mkActionBtn('btn-face-save', '💾 保存表情', '将当前捏好的表情保存到下方「我的表情」列表');
  const btnFaceCopyJson = mkActionBtn('btn-face-copy-json', '📋 复制配置', '复制完整捏表情配置 JSON（含全部已保存表情）');
  const btnFaceImportJson = mkActionBtn('btn-face-import-json', '📥 导入', '粘贴导入捏表情 JSON 配置');
  const btnFaceReset = mkActionBtn('btn-face-reset', '↺ 默认', '恢复默认预设表情库');
  studioActions.append(
    btnFaceToggle,
    btnFaceRandom,
    faceNameInput,
    btnFaceSave,
    btnFaceCopyJson,
    btnFaceImportJson,
    btnFaceReset,
  );
  studioBar.append(studioTitleWrap, studioActions);

  // Quick section tabs so you can jump straight to eyes/mouth/brows/fx with zero scrolling
  type StudioTab = 'all' | 'presets' | 'fullFace' | 'eyes' | 'mouth' | 'brows' | 'fx' | 'saved';
  let activeStudioTab: StudioTab = 'all';
  const studioTabSeg = document.createElement('div');
  studioTabSeg.className = 'seg-control feifei-studio-tabs';
  studioTabSeg.setAttribute('role', 'tablist');
  studioTabSeg.setAttribute('aria-label', '捏表情分区切换');
  const STUDIO_TABS: ReadonlyArray<{ id: StudioTab; label: string }> = [
    { id: 'all', label: '全部' },
    { id: 'presets', label: '😊 预设' },
    { id: 'fullFace', label: '🎭 整脸' },
    { id: 'eyes', label: '👀 眼睛' },
    { id: 'mouth', label: '👄 嘴巴' },
    { id: 'brows', label: '🤨 眉毛' },
    { id: 'fx', label: '✨ 特效' },
    { id: 'saved', label: '⭐ 我的' },
  ];
  STUDIO_TABS.forEach((tab) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = tab.id === 'all' ? 'seg-btn active' : 'seg-btn';
    b.dataset.studioTab = tab.id;
    b.textContent = tab.label;
    studioTabSeg.appendChild(b);
  });

  // Saved multi-slot expressions shelf
  const savedSection = document.createElement('div');
  savedSection.className = 'feifei-studio-section';
  savedSection.dataset.studioSec = 'saved';
  const savedHeader = document.createElement('div');
  savedHeader.className = 'feifei-studio-sec-head';
  const savedLbl = document.createElement('span');
  savedLbl.className = 'feifei-studio-sec-lbl';
  savedLbl.textContent = '⭐ 我的表情（可存多个 · 点右侧标签绑定常驻或打字分级）';
  savedHeader.append(savedLbl);
  const savedListEl = document.createElement('div');
  savedListEl.className = 'feifei-saved-list';
  savedListEl.id = 'feifei-saved-faces';
  savedSection.append(savedHeader, savedListEl);

  // Kaomoji presets shelf with category filter tabs
  const presetSection = document.createElement('div');
  presetSection.className = 'feifei-studio-section';
  presetSection.dataset.studioSec = 'presets';
  const presetHeader = document.createElement('div');
  presetHeader.className = 'feifei-studio-sec-head';
  const presetLbl = document.createElement('span');
  presetLbl.className = 'feifei-studio-sec-lbl';
  presetLbl.textContent = '😊 常用颜表情一键套用';
  const presetCatSeg = document.createElement('div');
  presetCatSeg.className = 'seg-control feifei-cat-seg';
  const PRESET_CATS: ReadonlyArray<{ id: 'all' | FacePresetCategory; label: string }> = [
    { id: 'all', label: '全部' },
    { id: 'full', label: '整脸大X' },
    { id: 'cute', label: '开心卖萌' },
    { id: 'shy', label: '委屈害羞' },
    { id: 'sassy', label: '生气坏笑' },
    { id: 'chaos', label: '晕眩宕机' },
  ];
  let activePresetCat: 'all' | FacePresetCategory = 'all';
  PRESET_CATS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = c.id === 'all' ? 'seg-btn active' : 'seg-btn';
    b.dataset.faceCat = c.id;
    b.textContent = c.label;
    presetCatSeg.appendChild(b);
  });
  presetHeader.append(presetLbl, presetCatSeg);

  const presetGrid = document.createElement('div');
  presetGrid.className = 'feifei-preset-grid';
  presetGrid.id = 'feifei-face-presets';
  presetSection.append(presetHeader, presetGrid);

  // Modular composable parts section (Full-Face / Eyes / Mouth / Brows / FX)
  const partsSection = document.createElement('div');
  partsSection.className = 'feifei-studio-section feifei-parts-section';
  partsSection.dataset.studioSec = 'parts';
  const partsGridWrap = document.createElement('div');
  partsGridWrap.className = 'feifei-parts-rows';

  const mkPartRow = <T extends string>(
    partKey: 'fullFace' | 'eyes' | 'mouth' | 'brows' | 'fx',
    title: string,
    options: ReadonlyArray<FacePartOption<T>>,
  ) => {
    const row = document.createElement('div');
    row.className = 'feifei-part-row';
    row.dataset.partRow = partKey;
    const lbl = document.createElement('span');
    lbl.className = 'feifei-part-lbl';
    lbl.textContent = title;
    const list = document.createElement('div');
    list.className = 'feifei-part-pills';
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'feifei-part-btn';
      btn.dataset.facePart = partKey;
      btn.dataset.faceVal = opt.id;
      btn.title = `${opt.glyph} ${opt.label} — ${opt.tip}`;

      const gSpan = document.createElement('span');
      gSpan.className = 'glyph';
      gSpan.textContent = opt.glyph;
      const nSpan = document.createElement('span');
      nSpan.className = 'name';
      nSpan.textContent = opt.label;
      btn.append(gSpan, nSpan);
      btn.addEventListener('click', () => {
        stopAutoDemoIfRunning();
        feifei.setCustomFace({ [partKey]: opt.id }, true);
        engine.requestWake();
        syncControls();
      });
      list.appendChild(btn);
    });
    row.append(lbl, list);
    partsGridWrap.appendChild(row);
  };

  mkPartRow('fullFace', '🎭 整脸特写', FEIFEI_FACE_FULL_OPTIONS);
  mkPartRow('eyes', `👀 眼睛(${FEIFEI_FACE_EYE_OPTIONS.length})`, FEIFEI_FACE_EYE_OPTIONS);
  mkPartRow('mouth', `👄 嘴巴(${FEIFEI_FACE_MOUTH_OPTIONS.length})`, FEIFEI_FACE_MOUTH_OPTIONS);
  mkPartRow('brows', `🤨 眉毛(${FEIFEI_FACE_BROW_OPTIONS.length})`, FEIFEI_FACE_BROW_OPTIONS);
  mkPartRow('fx', `✨ 特效(${FEIFEI_FACE_FX_OPTIONS.length})`, FEIFEI_FACE_FX_OPTIONS);
  partsSection.appendChild(partsGridWrap);

  faceStudio.append(studioBar, studioTabSeg, savedSection, presetSection, partsSection);

  // Live Wardrobe Drawer ("👗 衣橱换装" collapsible panel)
  const wardrobeDrawer = document.createElement('div');
  wardrobeDrawer.className = 'feifei-face-studio feifei-wardrobe-drawer hidden';
  wardrobeDrawer.id = 'feifei-wardrobe-drawer';
  wardrobeDrawer.setAttribute('role', 'region');
  wardrobeDrawer.setAttribute('aria-label', '小飞飞衣橱换装面板');

  const wdBar = document.createElement('div');
  wdBar.className = 'feifei-studio-bar';
  const wdTitleWrap = document.createElement('div');
  wdTitleWrap.className = 'feifei-studio-title-wrap';
  const wdTitle = document.createElement('span');
  wdTitle.className = 'feifei-studio-title';
  wdTitle.textContent = '👗 小飞飞衣橱（保留原脸型 · 袖子配色自动联动）';
  wdTitleWrap.appendChild(wdTitle);

  const wdActions = document.createElement('div');
  wdActions.className = 'feifei-studio-actions';
  const btnWdStudioLink = document.createElement('a');
  btnWdStudioLink.className = 'chip-btn feifei-mini-chip feifei-wardrobe-link';
  btnWdStudioLink.href = '/avatar-lab.html';
  btnWdStudioLink.target = '_blank';
  btnWdStudioLink.rel = 'noopener';
  btnWdStudioLink.textContent = '🪞 打开衣橱工坊 ↗';
  btnWdStudioLink.title = '打开独立「小飞飞衣橱」页面：支持发饰自由拖拽/缩放/旋转与高清 PNG 导出，改动实时同步回这里';
  const btnWdReset = mkActionBtn('btn-wd-reset', '↺ 还原经典', '恢复小飞飞原版粉裙 + 斜刘海 + 蕾丝头纱');
  wdActions.append(btnWdStudioLink, btnWdReset);
  wdBar.append(wdTitleWrap, wdActions);

  // Curated presets row
  const wdPresetSec = document.createElement('div');
  wdPresetSec.className = 'feifei-studio-section';
  const wdPresetLbl = document.createElement('span');
  wdPresetLbl.className = 'feifei-studio-sec-lbl';
  wdPresetLbl.textContent = '✨ 一键穿搭套装';
  const wdPresetRow = document.createElement('div');
  wdPresetRow.className = 'feifei-wd-presets';
  FEIFEI_WARDROBE_PRESETS.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feifei-expr-btn feifei-wd-preset-btn';
    b.dataset.wdPreset = p.id;
    b.title = p.tip;
    b.innerHTML = `<span class="kao">${p.emoji}</span><span class="name">${p.label}</span>`;
    b.addEventListener('click', () => {
      stopAutoDemoIfRunning();
      feifei.applyWardrobePreset(p.id);
      engine.requestWake();
      syncControls();
    });
    wdPresetRow.appendChild(b);
  });
  wdPresetSec.append(wdPresetLbl, wdPresetRow);

  // Outfits grid
  const wdOutfitSec = document.createElement('div');
  wdOutfitSec.className = 'feifei-studio-section';
  const wdOutfitLbl = document.createElement('span');
  wdOutfitLbl.className = 'feifei-studio-sec-lbl';
  wdOutfitLbl.textContent = `👗 衣服 (${FEIFEI_WARDROBE_OUTFITS.length} · 动态袖子同步换色)`;
  const wdOutfitGrid = document.createElement('div');
  wdOutfitGrid.className = 'feifei-wd-card-grid';
  FEIFEI_WARDROBE_OUTFITS.forEach((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feifei-wd-card';
    b.dataset.wdOutfit = o.id;
    b.title = o.tip;
    const img = document.createElement('img');
    img.src = BUNDLED_WARDROBE_ASSET_URLS[o.assetKey] ?? '';
    img.alt = o.label;
    img.className = 'feifei-wd-thumb feifei-wd-thumb-outfit';
    const lbl = document.createElement('span');
    lbl.className = 'feifei-wd-label';
    lbl.textContent = `${o.emoji} ${o.label}`;
    b.append(img, lbl);
    b.addEventListener('click', () => {
      stopAutoDemoIfRunning();
      feifei.setWardrobeConfig({ outfitId: o.id });
      engine.requestWake();
      syncControls();
    });
    wdOutfitGrid.appendChild(b);
  });
  wdOutfitSec.append(wdOutfitLbl, wdOutfitGrid);

  // Hairstyles + Hair Color
  const wdHairSec = document.createElement('div');
  wdHairSec.className = 'feifei-studio-section';
  const wdHairHead = document.createElement('div');
  wdHairHead.className = 'feifei-studio-sec-head';
  const wdHairLbl = document.createElement('span');
  wdHairLbl.className = 'feifei-studio-sec-lbl';
  wdHairLbl.textContent = `💇 发型与发色 (${FEIFEI_WARDROBE_HAIRS.length})`;
  const wdColorRow = document.createElement('div');
  wdColorRow.className = 'feifei-wd-swatches';
  FEIFEI_HAIR_SWATCHES.forEach((sw) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'feifei-wd-swatch';
    dot.dataset.wdHairColor = sw.color ?? 'orig';
    dot.style.background = sw.preview;
    dot.title = sw.label;
    dot.addEventListener('click', () => {
      stopAutoDemoIfRunning();
      feifei.setWardrobeConfig({ hairColor: sw.color });
      engine.requestWake();
      syncControls();
    });
    wdColorRow.appendChild(dot);
  });
  wdHairHead.append(wdHairLbl, wdColorRow);

  const wdHairGrid = document.createElement('div');
  wdHairGrid.className = 'feifei-wd-card-grid';
  FEIFEI_WARDROBE_HAIRS.forEach((h) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feifei-wd-card';
    b.dataset.wdHair = h.id;
    b.title = h.tip;
    const img = document.createElement('img');
    img.src = BUNDLED_WARDROBE_ASSET_URLS[h.frontAssetKey] ?? '';
    img.alt = h.label;
    img.className = 'feifei-wd-thumb feifei-wd-thumb-hair';
    const lbl = document.createElement('span');
    lbl.className = 'feifei-wd-label';
    lbl.textContent = `${h.emoji} ${h.label}`;
    b.append(img, lbl);
    b.addEventListener('click', () => {
      stopAutoDemoIfRunning();
      feifei.setWardrobeConfig({ hairId: h.id });
      engine.requestWake();
      syncControls();
    });
    wdHairGrid.appendChild(b);
  });
  wdHairSec.append(wdHairHead, wdHairGrid);

  // Hair Accessories & Floating Charms (multi-toggle)
  const wdAccSec = document.createElement('div');
  wdAccSec.className = 'feifei-studio-section';
  const hairAccList = FEIFEI_WARDROBE_ACCESSORIES.filter((a) => a.group !== 'charm');
  const charmList = FEIFEI_WARDROBE_ACCESSORIES.filter((a) => a.group === 'charm');

  const mkAccGrid = (items: typeof FEIFEI_WARDROBE_ACCESSORIES) => {
    const grid = document.createElement('div');
    grid.className = 'feifei-wd-acc-grid';
    items.forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'feifei-wd-card feifei-wd-acc-card';
      b.dataset.wdAcc = a.id;
      b.title = a.tip;
      const img = document.createElement('img');
      img.src = BUNDLED_WARDROBE_ASSET_URLS[a.assetKey] ?? '';
      img.alt = a.label;
      img.className = a.fullFrame
        ? 'feifei-wd-thumb feifei-wd-thumb-veil'
        : 'feifei-wd-thumb feifei-wd-thumb-acc';
      const lbl = document.createElement('span');
      lbl.className = 'feifei-wd-label';
      lbl.textContent = a.label;
      b.append(img, lbl);
      b.addEventListener('click', () => {
        stopAutoDemoIfRunning();
        feifei.toggleWardrobeAccessory(a.id);
        engine.requestWake();
        syncControls();
      });
      grid.appendChild(b);
    });
    return grid;
  };

  const wdAccLbl = document.createElement('span');
  wdAccLbl.className = 'feifei-studio-sec-lbl';
  wdAccLbl.textContent = `🎀 发饰 (${hairAccList.length} · 点击穿戴/取下，支持叠戴)`;
  const wdCharmLbl = document.createElement('span');
  wdCharmLbl.className = 'feifei-studio-sec-lbl';
  wdCharmLbl.style.marginTop = '6px';
  wdCharmLbl.textContent = `✨ 独立悬浮挂件 (${charmList.length} · 蝴蝶/泡泡/星芒/花瓣，可自由叠戴)`;
  wdAccSec.append(wdAccLbl, mkAccGrid(hairAccList), wdCharmLbl, mkAccGrid(charmList));

  wardrobeDrawer.append(wdBar, wdPresetSec, wdOutfitSec, wdHairSec, wdAccSec);

  // Collapsible sliders grid
  const tunerGrid = document.createElement('div');
  tunerGrid.className = 'feifei-tuner-grid';
  tunerGrid.id = 'feifei-tuner-grid';

  panel.append(bar, previewStrip, wardrobeDrawer, faceStudio, tunerGrid);
  skinRow.insertAdjacentElement('afterend', panel);

  const inputRefs = new Map<
    NumericFeiFeiKey,
    { range: HTMLInputElement; num: HTMLInputElement; digits: number }
  >();

  const syncMoodBadge = () => {
    if (getCurrentSkinId() !== 'feifei') return;
    const summary = engine.getStateSummary();
    if (liveMood.textContent !== summary.mood) {
      liveMood.textContent = summary.mood;
    }
  };

  const BIND_CYCLE: ReadonlyArray<FeiFeiFaceBindMode> = ['manual', 'idle', 't1', 't2', 't3'];
  const BIND_LABELS: Record<FeiFeiFaceBindMode, { text: string; tip: string }> = {
    manual: { text: '手动', tip: '仅手动点击预览（点此切换为常驻或打字分级随机池）' },
    idle: { text: '常驻', tip: '设为平静待机时的默认表情（点此切换下一档）' },
    t1: { text: '一级', tip: '加入一级连打随机表情池（点此切换下一档）' },
    t2: { text: '二级', tip: '加入二级加速随机表情池（点此切换下一档）' },
    t3: { text: '三级', tip: '加入三级过载随机表情池（点此切换下一档）' },
  };

  const renderSavedFaces = () => {
    const st = feifei.getFaceStudioConfig();
    savedListEl.innerHTML = '';
    if (st.saved.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'feifei-saved-empty';
      empty.textContent = '暂无已保存表情，点右上角「💾 保存表情」即可收藏多套自定义表情';
      savedListEl.appendChild(empty);
      return;
    }
    const curSig = JSON.stringify(st.current);
    st.saved.forEach((item) => {
      const chip = document.createElement('div');
      chip.className =
        st.active && JSON.stringify(item.face) === curSig
          ? 'feifei-saved-chip active'
          : 'feifei-saved-chip';

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'feifei-saved-apply';
      applyBtn.title = `套用 ${item.kaomoji} ${item.name} 并载入五官编辑器`;
      const kSpan = document.createElement('span');
      kSpan.className = 'kao';
      kSpan.textContent = item.kaomoji;
      const nSpan = document.createElement('span');
      nSpan.className = 'name';
      nSpan.textContent = item.name;
      applyBtn.append(kSpan, nSpan);
      applyBtn.addEventListener('click', () => {
        stopAutoDemoIfRunning();
        feifei.applySavedFace(item.id);
        engine.requestWake();
        syncControls();
      });

      const bindMeta = BIND_LABELS[item.bindMode];
      const bindBtn = document.createElement('button');
      bindBtn.type = 'button';
      bindBtn.className = `feifei-saved-bind bind-${item.bindMode}`;
      bindBtn.textContent = bindMeta.text;
      bindBtn.title = bindMeta.tip;
      bindBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextIdx = (BIND_CYCLE.indexOf(item.bindMode) + 1) % BIND_CYCLE.length;
        feifei.updateSavedFaceBind(item.id, BIND_CYCLE[nextIdx]);
        engine.requestWake();
        syncControls();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'feifei-saved-del';
      delBtn.textContent = '×';
      delBtn.title = `删除「${item.name}」`;
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        feifei.deleteSavedFace(item.id);
        engine.requestWake();
        syncControls();
      });

      chip.append(applyBtn, bindBtn, delBtn);
      savedListEl.appendChild(chip);
    });
  };

  const renderPresetGrid = () => {
    const st = feifei.getFaceStudioConfig();
    const curSig = JSON.stringify(st.current);
    presetGrid.innerHTML = '';
    const list =
      activePresetCat === 'all'
        ? FEIFEI_FACE_PRESET_OPTIONS
        : FEIFEI_FACE_PRESET_OPTIONS.filter((p) => p.category === activePresetCat);
    list.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        st.active && JSON.stringify(p.face) === curSig
          ? 'feifei-expr-btn feifei-preset-btn active'
          : 'feifei-expr-btn feifei-preset-btn';
      btn.dataset.facePreset = p.id;
      btn.title = `${p.kaomoji} ${p.label} — ${p.tip}（套用后可继续单独换眼/换嘴）`;
      const kSpan = document.createElement('span');
      kSpan.className = 'kao';
      kSpan.textContent = p.kaomoji;
      const nSpan = document.createElement('span');
      nSpan.className = 'name';
      nSpan.textContent = p.label;
      btn.append(kSpan, nSpan);
      btn.addEventListener('click', () => {
        stopAutoDemoIfRunning();
        feifei.setCustomFace({ ...p.face }, true);
        engine.requestWake();
        syncControls();
      });
      presetGrid.appendChild(btn);
    });
  };

  const syncFaceStudio = () => {
    const st = feifei.getFaceStudioConfig();
    const isOpen = !faceStudio.classList.contains('hidden');
    btnFaceStudio.classList.toggle('active', isOpen || st.active);
    btnFaceStudio.textContent = isOpen ? '🎨 捏表情 ▴' : '🎨 捏表情 ▾';
    btnFaceToggle.classList.toggle('active', st.active);
    btnFaceToggle.textContent = st.active ? '✅ 预览中(点此恢复自动)' : '✨ 启用预览';
    studioRecipeBadge.textContent = formatCustomFaceKaomoji(st.current);

    faceStudio.querySelectorAll<HTMLButtonElement>('[data-face-part]').forEach((b) => {
      const part = b.dataset.facePart as keyof typeof st.current | undefined;
      const val = b.dataset.faceVal;
      if (!part || !val) return;
      const isSelected = st.current[part] === val;
      const isDimmed = st.current.fullFace !== 'none' && (part === 'eyes' || part === 'mouth' || part === 'brows');
      b.classList.toggle('active', isSelected && !isDimmed);
      b.classList.toggle('dimmed', isDimmed);
    });

    presetCatSeg.querySelectorAll<HTMLButtonElement>('[data-face-cat]').forEach((b) => {
      b.classList.toggle('active', b.dataset.faceCat === activePresetCat);
    });
    studioTabSeg.querySelectorAll<HTMLButtonElement>('[data-studio-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.studioTab === activeStudioTab);
    });
    const isPartTab =
      activeStudioTab === 'fullFace' ||
      activeStudioTab === 'eyes' ||
      activeStudioTab === 'mouth' ||
      activeStudioTab === 'brows' ||
      activeStudioTab === 'fx';
    savedSection.classList.toggle('tab-hidden', activeStudioTab !== 'all' && activeStudioTab !== 'saved');
    presetSection.classList.toggle('tab-hidden', activeStudioTab !== 'all' && activeStudioTab !== 'presets');
    partsSection.classList.toggle('tab-hidden', activeStudioTab !== 'all' && !isPartTab);
    partsGridWrap.querySelectorAll<HTMLElement>('[data-part-row]').forEach((row) => {
      row.classList.toggle('tab-hidden', isPartTab && row.dataset.partRow !== activeStudioTab);
    });
    renderSavedFaces();
    renderPresetGrid();
  };

  const syncWardrobe = () => {
    const wd = feifei.getWardrobeConfig();
    const isOpen = !wardrobeDrawer.classList.contains('hidden');
    const isCustom = !isDefaultClassicWardrobe(wd);
    btnWardrobe.classList.toggle('active', isOpen || isCustom);
    btnWardrobe.textContent = isOpen ? '👗 衣橱换装 ▴' : '👗 衣橱换装 ▾';
    wardrobeDrawer.querySelectorAll<HTMLButtonElement>('[data-wd-outfit]').forEach((b) => {
      b.classList.toggle('active', b.dataset.wdOutfit === wd.outfitId);
    });
    wardrobeDrawer.querySelectorAll<HTMLButtonElement>('[data-wd-hair]').forEach((b) => {
      b.classList.toggle('active', b.dataset.wdHair === wd.hairId);
    });
    const curColor = wd.hairColor ?? 'orig';
    wardrobeDrawer.querySelectorAll<HTMLButtonElement>('[data-wd-hair-color]').forEach((b) => {
      b.classList.toggle('active', b.dataset.wdHairColor === curColor);
    });
    const wornAcc = new Set(wd.accessories.map((a) => a.id));
    wardrobeDrawer.querySelectorAll<HTMLButtonElement>('[data-wd-acc]').forEach((b) => {
      b.classList.toggle('active', Boolean(b.dataset.wdAcc && wornAcc.has(b.dataset.wdAcc as typeof wd.accessories[number]['id'])));
    });
  };

  const syncControls = () => {
    const cfg = feifei.getTuning();
    for (const [key, refs] of inputRefs.entries()) {
      const v = cfg[key];
      refs.range.value = String(v);
      refs.num.value = refs.digits > 0 ? Number(v.toFixed(refs.digits)).toString() : String(Math.round(v));
    }
    btnGizmo.classList.toggle('active', cfg.showPivotGizmo);
    const pose = feifei.getPoseOverride();
    poseSeg.querySelectorAll<HTMLButtonElement>('[data-feifei-pose]').forEach((b) => {
      b.classList.toggle('active', b.dataset.feifeiPose === pose);
    });
    const idleAct = feifei.getIdleActivityOverride();
    idleBtns.querySelectorAll<HTMLButtonElement>('[data-feifei-idle]').forEach((b) => {
      b.classList.toggle('active', b.dataset.feifeiIdle === idleAct);
    });
    lollipopPhaseSeg.classList.toggle('hidden', idleAct !== 'lollipop');
    const lpPhase = feifei.getLollipopPhaseOverride();
    lollipopPhaseSeg.querySelectorAll<HTMLButtonElement>('[data-lollipop-phase]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lollipopPhase === lpPhase);
    });
    const expr = feifei.getExpressionOverride();
    const faceActive = feifei.getFaceStudioConfig().active;
    exprGroups.querySelectorAll<HTMLButtonElement>('[data-feifei-expr]').forEach((b) => {
      const isAutoBtn = b.dataset.feifeiExpr === 'auto';
      b.classList.toggle('active', isAutoBtn ? expr === 'auto' && !faceActive : b.dataset.feifeiExpr === expr);
    });
    syncWardrobe();
    syncFaceStudio();
    syncMoodBadge();
  };

  const syncStagePin = () => {
    if (!playgroundCard) return;
    const isFeiFei = getCurrentSkinId() === 'feifei';
    const isStudioOpen =
      isFeiFei && (!faceStudio.classList.contains('hidden') || !wardrobeDrawer.classList.contains('hidden'));
    const prevStudioOpen = playgroundCard.classList.contains('feifei-studio-open');
    playgroundCard.classList.toggle('feifei-sticky-stage', isFeiFei);
    playgroundCard.classList.toggle('feifei-studio-open', isStudioOpen);
    if (prevStudioOpen !== isStudioOpen) {
      window.requestAnimationFrame(() => engine.resize());
    }
  };

  const syncVisibility = () => {
    panel.classList.toggle('hidden', getCurrentSkinId() !== 'feifei');
    syncStagePin();
    syncMoodBadge();
  };

  // Idle activity preview buttons
  const addIdleBtn = (val: FeiFeiIdleActivityOverride, label: string, tip: string) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-btn';
    btn.dataset.feifeiIdle = val;
    btn.textContent = label;
    btn.title = tip;
    btn.addEventListener('click', () => {
      if (val !== 'auto') stopAutoDemoIfRunning();
      feifei.setIdleActivityOverride(val);
      engine.requestWake();
      syncControls();
    });
    idleBtns.appendChild(btn);
  };
  addIdleBtn('auto', '自动随机', '静默 12 秒后自动随机进入打瞌睡、画肖像、吃棒棒糖或开心喝奶');
  FEIFEI_IDLE_ACTIVITY_OPTIONS.forEach((opt) => {
    addIdleBtn(opt.id, `${opt.emoji} ${opt.label}`, opt.tip);
  });

  // Lollipop phase freeze controls so user can tune rest vs lick poses calmly without the arm moving away
  const LOLLIPOP_PHASE_OPTIONS: ReadonlyArray<{
    val: FeiFeiLollipopPhaseOverride;
    label: string;
    tip: string;
  }> = [
    { val: 'auto', label: '循环', tip: '自动一凑一退循环嘬棒棒糖' },
    { val: 'rest', label: '定格欣赏', tip: '定格在欣赏棒棒糖姿态，方便调手肘与欣赏坐标' },
    { val: 'lick', label: '定格嘬糖', tip: '定格在贴嘴嘬棒棒糖姿态，方便调手肘与贴嘴坐标' },
  ];
  LOLLIPOP_PHASE_OPTIONS.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = opt.val === 'auto' ? 'seg-btn active' : 'seg-btn';
    btn.dataset.lollipopPhase = opt.val;
    btn.textContent = opt.label;
    btn.title = opt.tip;
    btn.addEventListener('click', () => {
      stopAutoDemoIfRunning();
      if (feifei.getIdleActivityOverride() !== 'lollipop') {
        feifei.setIdleActivityOverride('lollipop');
      }
      feifei.setLollipopPhaseOverride(opt.val);
      if (opt.val !== 'auto' && panel.classList.contains('collapsed')) {
        panel.classList.remove('collapsed');
        btnCollapse.textContent = '⚙️ 收起调参 ▴';
      }
      engine.requestWake();
      syncControls();
    });
    lollipopPhaseSeg.appendChild(btn);
  });

  // Airplane trick demo button
  btnPlaneTrick.addEventListener('click', () => {
    const chosen = feifei.triggerPlaneTrickDemo();
    engine.requestWake();
    btnPlaneTrick.textContent = chosen === 'loop' ? '✈️ 360°翻滚中' : '✈️ 头顶飞越中';
    window.setTimeout(() => {
      btnPlaneTrick.textContent = '✈️ 飞越/翻滚';
    }, 1350);
  });

  // 3-tier expression preview buttons
  const autoExprBtn = document.createElement('button');
  autoExprBtn.type = 'button';
  autoExprBtn.className = 'feifei-expr-btn';
  autoExprBtn.dataset.feifeiExpr = 'auto';
  autoExprBtn.textContent = '✨ 自动三级随机';
  autoExprBtn.title = '恢复连续打字按三级手速自动随机触发对应表情';
  autoExprBtn.addEventListener('click', () => {
    feifei.setExpressionOverride('auto');
    engine.requestWake();
    syncControls();
  });
  exprGroups.appendChild(autoExprBtn);

  const tierMeta: ReadonlyArray<{ tier: 1 | 2 | 3; tag: string; tip: string }> = [
    { tier: 1, tag: '一级 · 轻快', tip: '约 ≥4.0 键/秒时随机抽取（小得瑟 / 亮晶晶 / 俏皮Wink）' },
    { tier: 2, tag: '二级 · 加速', tip: '约 ≥5.8 键/秒时随机抽取（手忙脚乱 / 惊呆白圆眼 / 鼓腮憋气）' },
    { tier: 3, tag: '三级 · 过载', tip: '约 ≥7.4 键/秒时随机抽取（咬牙 / 气鼓鼓 / 蚊香眼 / 吓坏大X脸）' },
  ];
  for (const tm of tierMeta) {
    const group = document.createElement('div');
    group.className = 'feifei-tier-group';
    group.dataset.tier = String(tm.tier);
    const tag = document.createElement('span');
    tag.className = 'feifei-tier-tag';
    tag.textContent = tm.tag;
    tag.title = tm.tip;
    group.appendChild(tag);

    FEIFEI_EXPRESSION_OPTIONS.filter((o) => o.tier === tm.tier).forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'feifei-expr-btn';
      btn.dataset.feifeiExpr = opt.id;
      btn.title = `${opt.kaomoji} ${opt.label} — ${opt.tip}`;

      const kaoSpan = document.createElement('span');
      kaoSpan.className = 'kao';
      kaoSpan.textContent = opt.kaomoji;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'name';
      nameSpan.textContent = opt.label;
      btn.append(kaoSpan, nameSpan);

      btn.addEventListener('click', () => {
        const next: FeiFeiExpressionOverride =
          feifei.getExpressionOverride() === opt.id ? 'auto' : opt.id;
        if (next !== 'auto') stopAutoDemoIfRunning();
        feifei.setExpressionOverride(next);
        engine.requestWake();
        syncControls();
      });
      group.appendChild(btn);
    });
    exprGroups.appendChild(group);
  }

  // Rigging sliders
  const initialCfg = feifei.getTuning();
  FEIFEI_SLIDER_SPECS.forEach((spec) => {
    const row = document.createElement('div');
    row.className = 'feifei-ctrl-item';

    const lbl = document.createElement('label');
    lbl.className = 'feifei-ctrl-lbl';
    lbl.textContent = spec.label;
    lbl.title = `${spec.tip}（默认: ${DEFAULT_FEIFEI_TUNING[spec.key]}）`;

    const range = document.createElement('input');
    range.type = 'range';
    range.className = 'feifei-ctrl-range';
    range.min = String(spec.min);
    range.max = String(spec.max);
    range.step = String(spec.step);
    range.value = String(initialCfg[spec.key]);

    const num = document.createElement('input');
    num.type = 'number';
    num.className = 'feifei-ctrl-num';
    num.min = String(spec.min);
    num.max = String(spec.max);
    num.step = String(spec.step);
    num.value = String(initialCfg[spec.key]);

    const applyVal = (rawVal: number) => {
      if (!Number.isFinite(rawVal)) return;
      const updated = feifei.setTuning({ [spec.key]: rawVal });
      engine.requestWake();
      const applied = updated[spec.key];
      range.value = String(applied);
      num.value =
        spec.digits > 0 ? Number(applied.toFixed(spec.digits)).toString() : String(Math.round(applied));
    };

    range.addEventListener('input', () => applyVal(Number(range.value)));
    num.addEventListener('change', () => applyVal(Number(num.value)));
    num.addEventListener('input', () => {
      const parsed = parseFloat(num.value);
      if (Number.isFinite(parsed)) {
        const updated = feifei.setTuning({ [spec.key]: parsed });
        engine.requestWake();
        range.value = String(updated[spec.key]);
      }
    });
    lbl.addEventListener('click', () => applyVal(DEFAULT_FEIFEI_TUNING[spec.key]));

    row.append(lbl, range, num);
    tunerGrid.appendChild(row);
    inputRefs.set(spec.key, { range, num, digits: spec.digits });
  });

  // Pose lock buttons
  poseSeg.querySelectorAll<HTMLButtonElement>('[data-feifei-pose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.dataset.feifeiPose;
      const pose: FeiFeiPoseOverride =
        raw === 'idle' || raw === 'typing' || raw === 'mouse' || raw === 'happy' ? raw : 'auto';
      if (pose !== 'auto') stopAutoDemoIfRunning();
      feifei.setPoseOverride(pose);
      engine.requestWake();
      syncControls();
    });
  });

  // Face Studio interactions
  btnFaceStudio.addEventListener('click', () => {
    const opening = faceStudio.classList.contains('hidden');
    faceStudio.classList.toggle('hidden', !opening);
    if (opening) wardrobeDrawer.classList.add('hidden');
    syncStagePin();
    syncControls();
  });

  studioTabSeg.querySelectorAll<HTMLButtonElement>('[data-studio-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.studioTab as StudioTab | undefined;
      if (!tab) return;
      activeStudioTab = tab;
      syncFaceStudio();
    });
  });

  btnFaceToggle.addEventListener('click', () => {
    const next = !feifei.getFaceStudioConfig().active;
    if (next) stopAutoDemoIfRunning();
    feifei.setCustomFaceActive(next);
    engine.requestWake();
    syncControls();
  });

  btnFaceRandom.addEventListener('click', () => {
    stopAutoDemoIfRunning();
    feifei.randomizeCustomFace();
    engine.requestWake();
    syncControls();
  });

  btnFaceSave.addEventListener('click', () => {
    feifei.saveCustomFace(faceNameInput.value);
    engine.requestWake();
    faceNameInput.value = '';
    btnFaceSave.textContent = '✅ 已保存';
    window.setTimeout(() => {
      btnFaceSave.textContent = '💾 保存表情';
    }, 1200);
    syncControls();
  });

  btnFaceCopyJson.addEventListener('click', () => {
    const cfg = feifei.getFaceStudioConfig();
    void navigator.clipboard.writeText(JSON.stringify(cfg, null, 2)).then(() => {
      btnFaceCopyJson.textContent = '✅ 已复制';
      window.setTimeout(() => {
        btnFaceCopyJson.textContent = '📋 复制配置';
      }, 1500);
    });
  });

  btnFaceImportJson.addEventListener('click', () => {
    const raw = window.prompt('粘贴捏表情 JSON 配置（来自「复制配置」）：');
    if (!raw || !raw.trim()) return;
    try {
      const parsed = JSON.parse(raw);
      feifei.importFaceStudioConfig(parsed);
      engine.requestWake();
      syncControls();
    } catch {
      window.alert('JSON 格式有误，请粘贴有效的捏表情配置 JSON。');
    }
  });

  btnFaceReset.addEventListener('click', () => {
    feifei.resetFaceStudioConfig();
    engine.requestWake();
    syncControls();
  });

  presetCatSeg.querySelectorAll<HTMLButtonElement>('[data-face-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.faceCat as 'all' | FacePresetCategory | undefined;
      if (!cat) return;
      activePresetCat = cat;
      syncFaceStudio();
    });
  });

  // Utility action buttons
  btnGizmo.addEventListener('click', () => {
    const cur = feifei.getTuning();
    const nextGizmo = !cur.showPivotGizmo;
    feifei.setTuning({ showPivotGizmo: nextGizmo });
    engine.requestWake();
    if (nextGizmo && panel.classList.contains('collapsed')) {
      panel.classList.remove('collapsed');
      btnCollapse.textContent = '⚙️ 收起调参 ▴';
    }
    syncControls();
  });

  btnReset.addEventListener('click', () => {
    feifei.resetTuning();
    feifei.setPoseOverride('auto');
    feifei.setExpressionOverride('auto');
    feifei.setIdleActivityOverride('auto');
    feifei.setLollipopPhaseOverride('auto');
    feifei.setCustomFaceActive(false);
    engine.requestWake();
    syncControls();
  });

  btnCopy.addEventListener('click', () => {
    const { showPivotGizmo: _gizmo, ...exportParams } = feifei.getTuning();
    void navigator.clipboard.writeText(JSON.stringify(exportParams, null, 2)).then(() => {
      btnCopy.textContent = '✅ 已复制参数';
      window.setTimeout(() => {
        btnCopy.textContent = '📋 复制参数';
      }, 1600);
    });
  });

  btnCollapse.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    btnCollapse.textContent = collapsed ? '⚙️ 轴心/调参 ▾' : '⚙️ 收起调参 ▴';
  });

  // Wardrobe toggle + reset + cross-tab sync
  feifei.setWardrobeUpdateHandler(() => {
    engine.requestWake();
  });

  btnWardrobe.addEventListener('click', () => {
    const opening = wardrobeDrawer.classList.contains('hidden');
    wardrobeDrawer.classList.toggle('hidden', !opening);
    if (opening) faceStudio.classList.add('hidden');
    syncStagePin();
    syncControls();
  });

  btnWdReset.addEventListener('click', () => {
    feifei.resetWardrobe();
    engine.requestWake();
    syncControls();
  });

  window.addEventListener('storage', (e) => {
    if (e.key === FEIFEI_WARDROBE_STORAGE_KEY) {
      feifei.reloadWardrobeFromStorage();
      engine.requestWake();
      syncControls();
    }
  });

  window.setInterval(syncMoodBadge, 240);
  syncControls();
  syncVisibility();

  return { syncVisibility, syncControls };
}
