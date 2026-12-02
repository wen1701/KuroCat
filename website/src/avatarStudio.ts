import './avatarStudio.css';
import {
  AVATAR_BLUSH_OPTIONS,
  AVATAR_ACCESSORY_SWATCHES,
  AVATAR_BANGS_OPTIONS,
  AVATAR_BLUSH_SWATCHES,
  AVATAR_BROW_OPTIONS,
  AVATAR_BROW_SWATCHES,
  AVATAR_EAR_OPTIONS,
  AVATAR_EYE_OPTIONS,
  AVATAR_FACE_SHAPE_OPTIONS,
  AVATAR_FACE_SHAPE_PARAMS,
  AVATAR_HAIR_ACCESSORY_OPTIONS,
  AVATAR_HAIR_BACK_OPTIONS,
  AVATAR_HAIR_CAP_OPTIONS,
  AVATAR_HAIR_SWATCHES,
  AVATAR_IRIS_SWATCHES,
  AVATAR_LASH_OPTIONS,
  AVATAR_LIP_SWATCHES,
  AVATAR_MOUTH_OPTIONS,
  AVATAR_NOSE_OPTIONS,
  AVATAR_PRESETS,
  AVATAR_RANGES,
  AVATAR_SIDE_LOCK_OPTIONS,
  AVATAR_SKIN_SWATCHES,
  FEIFEI_BASE_AVATAR,
  cloneAvatarSpec,
  getAvatarNumber,
  getAvatarFrame,
  randomAvatarSpec,
  renderAvatar,
  renderAvatarToCanvas,
  sanitizeAvatarSpec,
  setAvatarNumber,
  type AvatarFramePart,
  type AvatarNumericPath,
  type AvatarOption,
  type AvatarRenderOptions,
  type AvatarSpec,
} from '../../plugins/avatar/src';
import { FEIFEI_FACE_PRESET_OPTIONS } from '../../plugins/feifei/src/feifeiFaceBuilder';
import feifeiIdleUrl from '../../plugins/feifei/assets/feifei_idle.png';

const feifeiRef = new Image();
feifeiRef.src = feifeiIdleUrl;

const STORAGE_KEY = 'kurocat.avatar.v1';

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------

function loadSpec(): AvatarSpec {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeAvatarSpec(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return cloneAvatarSpec(FEIFEI_BASE_AVATAR);
}

let spec: AvatarSpec = loadSpec();
const syncers: Array<() => void> = [];

function commit(next?: AvatarSpec): void {
  if (next) spec = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(spec));
  } catch {
    /* ignore */
  }
  for (const s of syncers) s();
}

// ---------------------------------------------------------------------------
// dom helpers
// ---------------------------------------------------------------------------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const DPR = Math.min(2, window.devicePixelRatio || 1);

function makeCanvas(cssW: number, cssH: number): HTMLCanvasElement {
  const c = el('canvas');
  c.width = Math.round(cssW * DPR);
  c.height = Math.round(cssH * DPR);
  c.style.width = `${cssW}px`;
  c.style.height = `${cssH}px`;
  return c;
}

// ---------------------------------------------------------------------------
// layout
// ---------------------------------------------------------------------------

const root = document.getElementById('avatar-studio')!;
root.innerHTML = '';

const header = el('header', 'as-header');
const title = el('div', 'as-title');
title.innerHTML = '<span class="as-logo">✈️</span><div><h1>小飞飞捏人工坊</h1><p>以小飞飞为基础模型 · 光头底模 × 发型 × 脸型 × 五官</p></div>';
const actions = el('div', 'as-actions');
header.append(title, actions);

const main = el('main', 'as-main');
const stageWrap = el('section', 'as-stage');
const panel = el('section', 'as-panel');
main.append(stageWrap, panel);
root.append(header, main);

function button(label: string, onClick: () => void, cls = 'as-btn'): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// ---- header actions
const toast = el('div', 'as-toast');
document.body.append(toast);
let toastTimer = 0;
function showToast(msg: string): void {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1600);
}

actions.append(
  button('🎲 随机捏一个', () => commit(randomAvatarSpec()), 'as-btn primary'),
  button('🖼️ 随机图鉴', () => openGallery()),
  button('↺ 还原小飞飞', () => commit(cloneAvatarSpec(FEIFEI_BASE_AVATAR))),
  button('⬇️ 导出 PNG', () => exportPng()),
  button('📋 复制 JSON', () => {
    void navigator.clipboard?.writeText(JSON.stringify(spec, null, 2)).then(
      () => showToast('已复制捏脸数据'),
      () => showToast('复制失败'),
    );
  }),
  button('📥 导入 JSON', () => {
    const raw = window.prompt('粘贴捏脸 JSON：');
    if (!raw) return;
    try {
      commit(sanitizeAvatarSpec(JSON.parse(raw)));
      showToast('导入成功');
    } catch {
      showToast('JSON 格式不正确');
    }
  }),
);

// ---------------------------------------------------------------------------
// stage
// ---------------------------------------------------------------------------

const STAGE = 420;
const stageCanvas = makeCanvas(STAGE, STAGE);
stageCanvas.className = 'as-stage-canvas';
const nameInput = el('input', 'as-name');
nameInput.maxLength = 24;
nameInput.placeholder = '给 TA 起个名字';
nameInput.addEventListener('input', () => {
  spec.name = nameInput.value.trim() || '未命名';
  commit();
});
syncers.push(() => {
  if (document.activeElement !== nameInput) nameInput.value = spec.name;
});

const presetRow = el('div', 'as-presets');
for (const p of AVATAR_PRESETS) {
  const chip = el('button', 'as-preset');
  chip.type = 'button';
  const c = makeCanvas(44, 44);
  renderAvatarToCanvas(c, p, {}, 'head');
  chip.append(c, el('span', '', p.name));
  chip.addEventListener('click', () => commit(cloneAvatarSpec(p)));
  presetRow.append(chip);
}

const stageOpts = el('div', 'as-stage-opts');
const bodyToggle = el('label', 'as-check');
const bodyCb = el('input');
bodyCb.type = 'checkbox';
bodyCb.addEventListener('change', () => {
  spec.showBody = bodyCb.checked;
  commit();
});
bodyToggle.append(bodyCb, document.createTextNode(' 显示小飞飞半身'));
syncers.push(() => (bodyCb.checked = spec.showBody));
const followToggle = el('label', 'as-check');
const followCb = el('input');
followCb.type = 'checkbox';
followCb.checked = true;
followToggle.append(followCb, document.createTextNode(' 眨眼 & 眼神追随'));
const refToggle = el('label', 'as-check');
const refCb = el('input');
refCb.type = 'checkbox';
refToggle.title = '捏人坐标与小飞飞立绘一致，可半透明叠加核对脸型与五官位置';
refToggle.append(refCb, document.createTextNode(' 叠加小飞飞立绘对照'));
stageOpts.append(bodyToggle, followToggle, refToggle);

stageWrap.append(nameInput, stageCanvas, stageOpts, el('div', 'as-sub', '预设'), presetRow);

// animation
let gazeTX = 0;
let gazeTY = 0;
let gazeX = 0;
let gazeY = 0;
let nextBlink = performance.now() + 2200;
let blinkStart = -1;

window.addEventListener('pointermove', (e) => {
  const r = stageCanvas.getBoundingClientRect();
  const f = getAvatarFrame(spec, 'full');
  const s = r.width / f.w;
  const ex = r.left + (119.5 - f.x) * s;
  const ey = r.top + (114.6 - f.y) * s;
  const dx = e.clientX - ex;
  const dy = e.clientY - ey;
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, d / 260);
  gazeTX = (dx / d) * 2.4 * k;
  gazeTY = (dy / d) * 2.0 * k;
});

function frame(now: number): void {
  const follow = followCb.checked;
  gazeX += ((follow ? gazeTX : 0) - gazeX) * 0.18;
  gazeY += ((follow ? gazeTY : 0) - gazeY) * 0.18;
  let blink = 0;
  if (follow) {
    if (blinkStart < 0 && now > nextBlink) blinkStart = now;
    if (blinkStart >= 0) {
      const t = (now - blinkStart) / 170;
      blink = t < 1 ? Math.sin(t * Math.PI) : 0;
      if (t >= 1) {
        blinkStart = -1;
        nextBlink = now + 2400 + Math.random() * 2800;
      }
    }
  }
  const ctx = stageCanvas.getContext('2d')!;
  const f = getAvatarFrame(spec, 'full');
  const s = stageCanvas.width / f.w;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, stageCanvas.width, stageCanvas.height);
  const breathe = Math.sin(now * 0.0021) * 0.6;
  ctx.setTransform(s, 0, 0, s, -f.x * s, -f.y * s + breathe * s);
  renderAvatar(ctx, spec, { now, gazeX, gazeY, blink });
  if (refCb.checked && feifeiRef.complete && feifeiRef.naturalWidth) {
    ctx.setTransform(s, 0, 0, s, -f.x * s, -f.y * s);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(feifeiRef, 0, 0);
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function exportPng(): void {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 960;
  renderAvatarToCanvas(c, spec, { now: performance.now() }, 'full');
  const a = document.createElement('a');
  a.download = `${spec.name || 'avatar'}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}

// ---------------------------------------------------------------------------
// panel: tabs
// ---------------------------------------------------------------------------

type TabBuilder = (body: HTMLElement) => void;

const tabsBar = el('nav', 'as-tabs');
const tabBody = el('div', 'as-tab-body');
panel.append(tabsBar, tabBody);

let tabSyncers: Array<() => void> = [];
syncers.push(() => tabSyncers.forEach((s) => s()));

function section(body: HTMLElement, label: string): HTMLElement {
  const s = el('div', 'as-section');
  s.append(el('div', 'as-sub', label));
  body.append(s);
  return s;
}

function optionGrid<T extends string>(
  body: HTMLElement,
  label: string,
  options: ReadonlyArray<AvatarOption<T>>,
  get: () => T,
  set: (next: AvatarSpec, id: T) => void,
  part: AvatarFramePart,
  renderOpts: AvatarRenderOptions = {},
): void {
  const s = section(body, label);
  const grid = el('div', 'as-grid');
  s.append(grid);
  const items = options.map((opt) => {
    const b = el('button', 'as-opt');
    b.type = 'button';
    b.title = opt.tip;
    const c = makeCanvas(66, 66);
    b.append(c, el('span', '', opt.label));
    b.addEventListener('click', () => {
      const next = cloneAvatarSpec(spec);
      set(next, opt.id);
      commit(next);
    });
    grid.append(b);
    return { opt, b, c };
  });
  const sync = () => {
    for (const it of items) {
      it.b.classList.toggle('active', get() === it.opt.id);
      const preview = cloneAvatarSpec(spec);
      set(preview, it.opt.id);
      preview.expression = 'none';
      renderAvatarToCanvas(it.c, preview, {}, part, renderOpts);
    }
  };
  tabSyncers.push(sync);
  sync();
}

function slider(body: HTMLElement, label: string, path: AvatarNumericPath, digits = 2): void {
  const r = AVATAR_RANGES[path];
  const row = el('label', 'as-slider');
  const name = el('span', 'as-slider-name', label);
  name.title = '双击恢复小飞飞默认值';
  const input = el('input');
  input.type = 'range';
  input.min = String(r.min);
  input.max = String(r.max);
  input.step = String(r.step);
  const val = el('span', 'as-slider-val');
  row.append(name, input, val);
  body.append(row);
  input.addEventListener('input', () => {
    setAvatarNumber(spec, path, Number(input.value));
    commit();
  });
  name.addEventListener('dblclick', () => {
    setAvatarNumber(spec, path, getAvatarNumber(FEIFEI_BASE_AVATAR, path));
    commit();
  });
  const sync = () => {
    const v = getAvatarNumber(spec, path);
    if (document.activeElement !== input) input.value = String(v);
    val.textContent = v.toFixed(digits);
  };
  tabSyncers.push(sync);
  sync();
}

function swatches(body: HTMLElement, label: string, colors: ReadonlyArray<string>, get: () => string, set: (c: string) => void): void {
  const s = section(body, label);
  const row = el('div', 'as-swatches');
  s.append(row);
  const btns = colors.map((c) => {
    const b = el('button', 'as-swatch');
    b.type = 'button';
    b.style.background = c;
    b.addEventListener('click', () => {
      set(c);
      commit();
    });
    row.append(b);
    return { c, b };
  });
  const picker = el('input', 'as-picker');
  picker.type = 'color';
  picker.title = '自定义颜色';
  picker.addEventListener('input', () => {
    set(picker.value);
    commit();
  });
  row.append(picker);
  const sync = () => {
    const cur = get().toLowerCase();
    btns.forEach(({ c, b }) => b.classList.toggle('active', c.toLowerCase() === cur));
    if (document.activeElement !== picker) picker.value = cur;
  };
  tabSyncers.push(sync);
  sync();
}

function toggle(body: HTMLElement, label: string, get: () => boolean, set: (v: boolean) => void): void {
  const l = el('label', 'as-check');
  const cb = el('input');
  cb.type = 'checkbox';
  cb.addEventListener('change', () => {
    set(cb.checked);
    commit();
  });
  l.append(cb, document.createTextNode(` ${label}`));
  body.append(l);
  tabSyncers.push(() => (cb.checked = get()));
  cb.checked = get();
}

const TABS: Array<{ id: string; label: string; build: TabBuilder }> = [
  {
    id: 'skull',
    label: '🥚 光头',
    build: (b) => {
      swatches(b, '肤色', AVATAR_SKIN_SWATCHES, () => spec.skull.skin, (c) => (spec.skull.skin = c));
      const s = section(b, '头骨');
      slider(s, '头宽', 'skull.width');
      slider(s, '颅顶高度', 'skull.crown');
      slider(s, '光头高光', 'skull.shine');
      slider(s, '脖子粗细', 'skull.neck');
      optionGrid(b, '耳朵', AVATAR_EAR_OPTIONS, () => spec.skull.ears, (n, id) => (n.skull.ears = id), 'ears', { hideHair: true });
      const e = section(b, '耳朵微调');
      slider(e, '耳朵大小', 'skull.earSize');
      slider(e, '耳朵高低', 'skull.earY', 1);
    },
  },
  {
    id: 'hair',
    label: '💇 发型',
    build: (b) => {
      optionGrid(b, '发冠（头顶）', AVATAR_HAIR_CAP_OPTIONS, () => spec.hair.cap, (n, id) => (n.hair.cap = id), 'hair');
      optionGrid(b, '刘海', AVATAR_BANGS_OPTIONS, () => spec.hair.bangs, (n, id) => (n.hair.bangs = id), 'hair');
      optionGrid(b, '鬓发 / 侧发', AVATAR_SIDE_LOCK_OPTIONS, () => spec.hair.sides, (n, id) => (n.hair.sides = id), 'hair');
      optionGrid(b, '后发', AVATAR_HAIR_BACK_OPTIONS, () => spec.hair.back, (n, id) => (n.hair.back = id), 'hair');
      swatches(b, '发色', AVATAR_HAIR_SWATCHES, () => spec.hair.color, (c) => (spec.hair.color = c));
      const s = section(b, '微调');
      slider(s, '发量', 'hair.volume');
      slider(s, '刘海长度', 'hair.bangsLength');
      slider(s, '分缝位置', 'hair.part');
      optionGrid(b, '发饰', AVATAR_HAIR_ACCESSORY_OPTIONS, () => spec.hair.accessory, (n, id) => (n.hair.accessory = id), 'hair');
      swatches(b, '发饰颜色', AVATAR_ACCESSORY_SWATCHES, () => spec.hair.accessoryColor, (c) => (spec.hair.accessoryColor = c));
      const a = section(b, '发饰微调');
      slider(a, '发饰大小', 'hair.accessorySize');
    },
  },
  {
    id: 'face',
    label: '🙂 脸型',
    build: (b) => {
      optionGrid(
        b,
        '脸型',
        AVATAR_FACE_SHAPE_OPTIONS,
        () => spec.face.shape,
        (n, id) => (n.face = { shape: id, ...AVATAR_FACE_SHAPE_PARAMS[id] }),
        'head',
        { hideHair: true },
      );
      const s = section(b, '轮廓微调');
      slider(s, '脸长', 'face.length');
      slider(s, '脸颊肉感', 'face.cheek');
      slider(s, '下颌宽度', 'face.jaw');
      slider(s, '下巴尖度', 'face.chin');
    },
  },
  {
    id: 'eyes',
    label: '👀 眼睛',
    build: (b) => {
      optionGrid(b, '眼型', AVATAR_EYE_OPTIONS, () => spec.eyes.style, (n, id) => (n.eyes.style = id), 'eyes');
      optionGrid(b, '睫毛', AVATAR_LASH_OPTIONS, () => spec.eyes.lashes, (n, id) => (n.eyes.lashes = id), 'eyes');
      swatches(b, '瞳色', AVATAR_IRIS_SWATCHES, () => spec.eyes.iris, (c) => (spec.eyes.iris = c));
      const s = section(b, '位置与大小');
      slider(s, '眼睛大小', 'eyes.size');
      slider(s, '眼距', 'eyes.spacing', 1);
      slider(s, '高低', 'eyes.y', 1);
      slider(s, '眼角倾斜', 'eyes.tilt', 1);
    },
  },
  {
    id: 'brows',
    label: '〰️ 眉毛',
    build: (b) => {
      optionGrid(b, '眉形', AVATAR_BROW_OPTIONS, () => spec.brows.style, (n, id) => (n.brows.style = id), 'brows');
      swatches(b, '眉色', AVATAR_BROW_SWATCHES, () => spec.brows.color, (c) => (spec.brows.color = c));
      const s = section(b, '微调');
      slider(s, '眉眼距离', 'brows.lift', 1);
      slider(s, '粗细', 'brows.thickness');
      slider(s, '眉尾倾斜', 'brows.tilt');
    },
  },
  {
    id: 'nose',
    label: '👃 鼻子',
    build: (b) => {
      optionGrid(b, '鼻型', AVATAR_NOSE_OPTIONS, () => spec.nose.style, (n, id) => (n.nose.style = id), 'nose');
      const s = section(b, '微调');
      slider(s, '大小', 'nose.size');
      slider(s, '高低', 'nose.y', 1);
    },
  },
  {
    id: 'mouth',
    label: '👄 嘴巴',
    build: (b) => {
      optionGrid(b, '嘴型', AVATAR_MOUTH_OPTIONS, () => spec.mouth.style, (n, id) => (n.mouth.style = id), 'mouth');
      swatches(b, '唇色', AVATAR_LIP_SWATCHES, () => spec.mouth.color, (c) => (spec.mouth.color = c));
      const s = section(b, '微调');
      slider(s, '嘴巴宽度', 'mouth.width');
      slider(s, '高低', 'mouth.y', 1);
    },
  },
  {
    id: 'cheeks',
    label: '🌸 腮红',
    build: (b) => {
      optionGrid(b, '腮红', AVATAR_BLUSH_OPTIONS, () => spec.cheeks.blush, (n, id) => (n.cheeks.blush = id), 'cheeks');
      swatches(b, '腮红色', AVATAR_BLUSH_SWATCHES, () => spec.cheeks.color, (c) => (spec.cheeks.color = c));
      const s = section(b, '微调');
      slider(s, '浓淡', 'cheeks.intensity');
      toggle(s, '小雀斑', () => spec.cheeks.freckles, (v) => (spec.cheeks.freckles = v));
    },
  },
  {
    id: 'expr',
    label: '🎭 表情',
    build: (b) => {
      const s = section(b, '叠加小飞飞表情库（会临时替换眉/眼/嘴）');
      const grid = el('div', 'as-grid as-grid-expr');
      s.append(grid);
      const all = [{ id: 'none', label: '捏的五官', kaomoji: '(・ω・)' }, ...FEIFEI_FACE_PRESET_OPTIONS];
      const items = all.map((p) => {
        const btn = el('button', 'as-opt as-expr');
        btn.type = 'button';
        btn.append(el('b', '', p.kaomoji), el('span', '', p.label));
        btn.addEventListener('click', () => {
          spec.expression = p.id;
          commit();
        });
        grid.append(btn);
        return { p, btn };
      });
      tabSyncers.push(() => items.forEach(({ p, btn }) => btn.classList.toggle('active', spec.expression === p.id)));
      tabSyncers[tabSyncers.length - 1]();
    },
  },
];

let activeTab = TABS[0].id;
const tabBtns = TABS.map((t) => {
  const b = button(t.label, () => selectTab(t.id), 'as-tab');
  tabsBar.append(b);
  return { t, b };
});

function selectTab(id: string): void {
  activeTab = id;
  tabSyncers = [];
  tabBody.innerHTML = '';
  tabBtns.forEach(({ t, b }) => b.classList.toggle('active', t.id === id));
  TABS.find((t) => t.id === id)!.build(tabBody);
}

selectTab(activeTab);
commit();

// ---------------------------------------------------------------------------
// gallery
// ---------------------------------------------------------------------------

function openGallery(): void {
  const overlay = el('div', 'as-gallery');
  const box = el('div', 'as-gallery-box');
  const top = el('div', 'as-gallery-top');
  top.append(el('h2', '', '🖼️ 随机图鉴'));
  const grid = el('div', 'as-gallery-grid');
  const fill = () => {
    grid.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      const s = randomAvatarSpec();
      s.name = `随机 #${i + 1}`;
      const card = el('button', 'as-gallery-card');
      card.type = 'button';
      const c = makeCanvas(150, 150);
      renderAvatarToCanvas(c, s, {}, 'full');
      card.append(c, el('span', '', s.name));
      card.addEventListener('click', () => {
        commit(s);
        overlay.remove();
      });
      grid.append(card);
    }
  };
  top.append(
    button('换一批', fill, 'as-btn primary'),
    button('关闭', () => overlay.remove()),
  );
  box.append(top, grid);
  overlay.append(box);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.body.append(overlay);
  fill();
}

if (new URLSearchParams(location.search).has('gallery')) openGallery();

// 调试/测试入口
(window as unknown as Record<string, unknown>).__avatarStudio = {
  getSpec: () => spec,
  setSpec: (s: unknown) => commit(sanitizeAvatarSpec(s)),
  random: randomAvatarSpec,
  renderToDataUrl: (s: unknown, size = 240) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    renderAvatarToCanvas(c, sanitizeAvatarSpec(s), {}, 'full');
    return c.toDataURL('image/png');
  },
};
