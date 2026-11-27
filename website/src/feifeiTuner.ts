import './feifeiTuner.css';
import {
  DEFAULT_FEIFEI_TUNING,
  FEIFEI_EXPRESSION_OPTIONS,
  FEIFEI_IDLE_ACTIVITY_OPTIONS,
  type FeiFeiExpressionOverride,
  type FeiFeiIdleActivityOverride,
  type FeiFeiPoseOverride,
  type FeiFeiTuningConfig,
  type KuroCatEngine,
} from '../../src/catEngine';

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
  getCurrentSkinId: () => string;
  stopAutoDemoIfRunning: () => void;
}): FeiFeiTunerHandle {
  const { engine, getCurrentSkinId, stopAutoDemoIfRunning } = options;

  const skinRow = document.getElementById('skin-pills')?.closest('.dock-row');
  if (!skinRow || !skinRow.parentElement) {
    return { syncVisibility: () => {}, syncControls: () => {} };
  }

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
  const btnGizmo = mkActionBtn('btn-feifei-gizmo', '🎯 轴心辅助点', '在肩膀轴心与手部中心叠加十字辅助线');
  const btnCopy = mkActionBtn('btn-feifei-copy', '📋 复制参数', '复制当前调好的 JSON 参数');
  const btnReset = mkActionBtn('btn-feifei-reset', '↺ 重置', '恢复全部默认参数与自动状态');
  const btnCollapse = mkActionBtn('btn-feifei-collapse', '展开 ▾', '收起或展开调参滑块');
  actions.append(btnGizmo, btnCopy, btnReset, btnCollapse);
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

  idleRow.append(idleLbl, idleBtns, btnPlaneTrick, liveMood);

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

  // Collapsible sliders grid
  const tunerGrid = document.createElement('div');
  tunerGrid.className = 'feifei-tuner-grid';
  tunerGrid.id = 'feifei-tuner-grid';

  panel.append(bar, previewStrip, tunerGrid);
  skinRow.insertAdjacentElement('afterend', panel);

  const inputRefs = new Map<
    NumericFeiFeiKey,
    { range: HTMLInputElement; num: HTMLInputElement; digits: number }
  >();

  const syncMoodBadge = () => {
    if (getCurrentSkinId() !== 'feifei') return;
    const info = engine.getFeiFeiActiveMoodInfo();
    if (liveMood.textContent !== info.label) {
      liveMood.textContent = info.label;
    }
  };

  const syncControls = () => {
    const cfg = engine.getFeiFeiTuning();
    for (const [key, refs] of inputRefs.entries()) {
      const v = cfg[key];
      refs.range.value = String(v);
      refs.num.value = refs.digits > 0 ? Number(v.toFixed(refs.digits)).toString() : String(Math.round(v));
    }
    btnGizmo.classList.toggle('active', cfg.showPivotGizmo);
    const pose = engine.getFeiFeiPoseOverride();
    poseSeg.querySelectorAll<HTMLButtonElement>('[data-feifei-pose]').forEach((b) => {
      b.classList.toggle('active', b.dataset.feifeiPose === pose);
    });
    const idleAct = engine.getFeiFeiIdleActivityOverride();
    idleBtns.querySelectorAll<HTMLButtonElement>('[data-feifei-idle]').forEach((b) => {
      b.classList.toggle('active', b.dataset.feifeiIdle === idleAct);
    });
    const expr = engine.getFeiFeiExpressionOverride();
    exprGroups.querySelectorAll<HTMLButtonElement>('[data-feifei-expr]').forEach((b) => {
      b.classList.toggle('active', b.dataset.feifeiExpr === expr);
    });
    syncMoodBadge();
  };

  const syncVisibility = () => {
    panel.classList.toggle('hidden', getCurrentSkinId() !== 'feifei');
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
      engine.setFeiFeiIdleActivityOverride(val);
      syncControls();
    });
    idleBtns.appendChild(btn);
  };
  addIdleBtn('auto', '自动随机', '静默 12 秒后自动随机进入打瞌睡、画肖像或吃棒棒糖');
  FEIFEI_IDLE_ACTIVITY_OPTIONS.forEach((opt) => {
    addIdleBtn(opt.id, `${opt.emoji} ${opt.label}`, opt.tip);
  });

  // Airplane trick demo button
  btnPlaneTrick.addEventListener('click', () => {
    const chosen = engine.triggerFeiFeiPlaneTrickDemo();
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
    engine.setFeiFeiExpressionOverride('auto');
    syncControls();
  });
  exprGroups.appendChild(autoExprBtn);

  const tierMeta: ReadonlyArray<{ tier: 1 | 2 | 3; tag: string; tip: string }> = [
    { tier: 1, tag: '一级 · 微笑', tip: '约 ≥4.0 键/秒时随机抽取' },
    { tier: 2, tag: '二级 · ><', tip: '约 ≥5.8 键/秒时随机抽取' },
    { tier: 3, tag: '三级 · 过载', tip: '约 ≥7.4 键/秒时随机抽取（生气 + 蚊香眼 + 呆萌）' },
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
          engine.getFeiFeiExpressionOverride() === opt.id ? 'auto' : opt.id;
        if (next !== 'auto') stopAutoDemoIfRunning();
        engine.setFeiFeiExpressionOverride(next);
        syncControls();
      });
      group.appendChild(btn);
    });
    exprGroups.appendChild(group);
  }

  // Rigging sliders
  const initialCfg = engine.getFeiFeiTuning();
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
      const updated = engine.setFeiFeiTuning({ [spec.key]: rawVal });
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
        const updated = engine.setFeiFeiTuning({ [spec.key]: parsed });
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
      engine.setFeiFeiPoseOverride(pose);
      syncControls();
    });
  });

  // Utility action buttons
  btnGizmo.addEventListener('click', () => {
    const cur = engine.getFeiFeiTuning();
    engine.setFeiFeiTuning({ showPivotGizmo: !cur.showPivotGizmo });
    syncControls();
  });

  btnReset.addEventListener('click', () => {
    engine.resetFeiFeiTuning();
    engine.setFeiFeiPoseOverride('auto');
    engine.setFeiFeiExpressionOverride('auto');
    engine.setFeiFeiIdleActivityOverride('auto');
    syncControls();
  });

  btnCopy.addEventListener('click', () => {
    const { showPivotGizmo: _gizmo, ...exportParams } = engine.getFeiFeiTuning();
    void navigator.clipboard.writeText(JSON.stringify(exportParams, null, 2)).then(() => {
      btnCopy.textContent = '✅ 已复制参数';
      window.setTimeout(() => {
        btnCopy.textContent = '📋 复制参数';
      }, 1600);
    });
  });

  btnCollapse.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    btnCollapse.textContent = collapsed ? '展开 ▾' : '收起 ▴';
  });

  window.setInterval(syncMoodBadge, 240);
  syncControls();
  syncVisibility();

  return { syncVisibility, syncControls };
}
