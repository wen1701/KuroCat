import './avatarStudio.css';
import {
  BUNDLED_WARDROBE_ASSET_URLS,
  DEFAULT_FEIFEI_WARDROBE,
  FEIFEI_HAIR_SWATCHES,
  FEIFEI_WARDROBE_ACCESSORIES,
  FEIFEI_WARDROBE_HAIRS,
  FEIFEI_WARDROBE_OUTFITS,
  FEIFEI_WARDROBE_PRESETS,
  FEIFEI_WARDROBE_STORAGE_KEY,
  FeiFeiWardrobeCompositor,
  bundledWardrobeAssetResolver,
  cloneWardrobeConfig,
  getAccessoryMeta,
  getHairMeta,
  getOutfitMeta,
  loadStoredWardrobeConfig,
  makeDefaultAccessory,
  sanitizeWardrobeConfig,
  saveStoredWardrobeConfig,
  type FeiFeiWardrobeConfig,
  type PlacedHairAccessory,
  type WardrobeExprKey,
} from '../../plugins/feifei/src/bundled';

type WardrobeTab = 'outfit' | 'hair' | 'accessory' | 'preset';

let state: FeiFeiWardrobeConfig = loadStoredWardrobeConfig();
let activeTab: WardrobeTab = 'outfit';
let selectedUid: string | null = null;
let previewExpr: WardrobeExprKey | 'auto' = 'auto';
const syncers: Array<() => void> = [];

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

function button(label: string, onClick: () => void, cls = 'as-btn'): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function showToast(msg: string): void {
  let toast = document.querySelector<HTMLElement>('.as-toast');
  if (!toast) {
    toast = el('div', 'as-toast');
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  window.clearTimeout(Number(toast.dataset.timer || 0));
  toast.dataset.timer = String(window.setTimeout(() => toast?.classList.remove('show'), 2000));
}

function commit(): void {
  saveStoredWardrobeConfig(state);
  if (selectedUid && !state.accessories.some((a) => a.uid === selectedUid)) {
    selectedUid = null;
  }
  for (const s of syncers) s();
}

function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

function randomWardrobe(): FeiFeiWardrobeConfig {
  const outfit = FEIFEI_WARDROBE_OUTFITS[Math.floor(Math.random() * FEIFEI_WARDROBE_OUTFITS.length)];
  const hair = FEIFEI_WARDROBE_HAIRS[Math.floor(Math.random() * FEIFEI_WARDROBE_HAIRS.length)];
  // 55% natural watercolor chestnut, 45% curated pastel/cocoa hair colors
  const hairColor =
    Math.random() < 0.55
      ? null
      : FEIFEI_HAIR_SWATCHES[1 + Math.floor(Math.random() * (FEIFEI_HAIR_SWATCHES.length - 1))].color;
  const topPool = FEIFEI_WARDROBE_ACCESSORIES.filter((a) =>
    ['veil_bow', 'bow', 'beret', 'cat_ears', 'crown', 'mermaid_tiara', 'headband'].includes(a.id),
  );
  const clipPool = FEIFEI_WARDROBE_ACCESSORIES.filter((a) =>
    ['plane_clip', 'star_clip', 'flower_clip', 'strawberry_clip'].includes(a.id),
  );
  const charmPool = FEIFEI_WARDROBE_ACCESSORIES.filter((a) => a.group === 'charm');
  const accessories: PlacedHairAccessory[] = [];
  const pickTop = topPool[Math.floor(Math.random() * topPool.length)];
  accessories.push(makeDefaultAccessory(pickTop.id));
  if (Math.random() < 0.4) {
    const pickClip = clipPool[Math.floor(Math.random() * clipPool.length)];
    accessories.push(makeDefaultAccessory(pickClip.id));
  }
  if (charmPool.length > 0 && Math.random() < 0.55) {
    const pickCharm = charmPool[Math.floor(Math.random() * charmPool.length)];
    accessories.push(makeDefaultAccessory(pickCharm.id));
  }
  return { outfitId: outfit.id, hairId: hair.id, hairColor, accessories };
}

async function boot(): Promise<void> {
  const compositor = new FeiFeiWardrobeCompositor(bundledWardrobeAssetResolver);
  const feifeiRefUrl = new URL('../../plugins/feifei/assets/feifei_idle.png', import.meta.url).href;
  const [, feifeiRef] = await Promise.all([compositor.preloadAllCatalog(), loadImage(feifeiRefUrl)]);

  const root = document.getElementById('avatar-lab')!;
  root.innerHTML = '';

  // ---- Header
  const header = el('header', 'as-header');
  const title = el('div', 'as-title');
  title.innerHTML =
    '<span class="as-logo">👗</span><div><h1>小飞飞衣橱</h1><p>保留原脸型 · 绘本水彩风分层换装（衣服 × 发型 × 发饰 · 实时同步首页动态小飞飞）</p></div>';
  const actions = el('div', 'as-actions');
  header.append(title, actions);

  const backHome = el('a', 'as-btn', '🏠 首页看动态效果');
  backHome.href = '/';
  backHome.style.textDecoration = 'none';

  actions.append(
    backHome,
    button('🎲 随机穿搭', () => {
      state = randomWardrobe();
      selectedUid = state.accessories[0]?.uid ?? null;
      commit();
      showToast('已随机搭配一套新造型 ✨');
    }),
    button('↺ 还原经典', () => {
      state = cloneWardrobeConfig(DEFAULT_FEIFEI_WARDROBE);
      selectedUid = null;
      commit();
      showToast('已还原经典原版小飞飞 🎀');
    }),
    button('📋 复制 JSON', () => {
      void navigator.clipboard.writeText(JSON.stringify(state, null, 2)).then(() => {
        showToast('已复制衣橱穿搭 JSON');
      });
    }),
    button('📥 导入 JSON', () => {
      const raw = window.prompt('粘贴小飞飞衣橱穿搭 JSON：');
      if (!raw || !raw.trim()) return;
      try {
        state = sanitizeWardrobeConfig(JSON.parse(raw));
        selectedUid = null;
        commit();
        showToast('已导入穿搭配置 ✅');
      } catch {
        window.alert('JSON 格式有误，请检查后重试。');
      }
    }),
    button(
      '⬇️ 导出透明 PNG',
      () => {
        const c = document.createElement('canvas');
        c.width = 960;
        c.height = 1248;
        const x = c.getContext('2d')!;
        x.scale(4, 4);
        compositor.renderToContext(x, state, {
          expr: previewExpr === 'auto' ? 'idle' : previewExpr,
        });
        const a = document.createElement('a');
        a.download = `feifei-${state.outfitId}-${state.hairId}.png`;
        a.href = c.toDataURL('image/png');
        a.click();
        showToast('已导出 960×1248 透明 PNG');
      },
      'as-btn primary',
    ),
  );

  // ---- Main Layout
  const main = el('main', 'as-main');
  const stageWrap = el('section', 'as-stage');
  const panel = el('section', 'as-panel');
  main.append(stageWrap, panel);
  root.append(header, main);

  // ---- Stage (Full 240x312 sprite space)
  const VIEW = { x: 0, y: 0, w: 240, h: 312 };
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const CSS_W = 360;
  const CSS_H = Math.round((CSS_W * VIEW.h) / VIEW.w);
  const stage = el('canvas', 'as-stage-canvas');
  stage.width = Math.round(CSS_W * DPR);
  stage.height = Math.round(CSS_H * DPR);
  stage.style.width = `${CSS_W}px`;
  stage.style.height = `${CSS_H}px`;
  stage.style.touchAction = 'none';

  // Summary badge of current look
  const lookSummary = el('div', 'as-look-summary');

  // Expression preview row
  const exprRow = el('div', 'as-presets');
  const EXPR_BTNS: ReadonlyArray<{ id: WardrobeExprKey | 'auto'; label: string }> = [
    { id: 'auto', label: '✨ 自动眨眼' },
    { id: 'idle', label: '🙂 常驻' },
    { id: 'shy', label: '😊 害羞' },
    { id: 'happy', label: '😄 开心' },
    { id: 'blink', label: '😌 闭眼' },
  ];
  const exprBtnRefs = EXPR_BTNS.map((item) => {
    const b = button(
      item.label,
      () => {
        previewExpr = item.id;
        for (const r of exprBtnRefs) r.b.classList.toggle('active', r.id === previewExpr);
      },
      'as-tab',
    );
    b.classList.toggle('active', item.id === previewExpr);
    exprRow.appendChild(b);
    return { id: item.id, b };
  });

  const hint = el('div', 'as-sub', '画面上拖动发饰调位置 · 滚轮缩放选中发饰 · Delete 取下');
  hint.style.textAlign = 'center';

  const compareToggle = el('label', 'as-check');
  const compareCb = el('input');
  compareCb.type = 'checkbox';
  compareToggle.append(compareCb, document.createTextNode(' 叠加原版小飞飞核对脸型对齐'));

  stageWrap.append(stage, lookSummary, exprRow, hint, compareToggle);

  // ---- Stage Drag / Wheel / Delete for Hair Accessories
  const toSprite = (e: PointerEvent | WheelEvent) => {
    const r = stage.getBoundingClientRect();
    return {
      x: VIEW.x + ((e.clientX - r.left) / r.width) * VIEW.w,
      y: VIEW.y + ((e.clientY - r.top) / r.height) * VIEW.h,
    };
  };

  let drag: { uid: string; dx: number; dy: number } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    const p = toSprite(e);
    const uid = compositor.hitTestAccessory(state, p.x, p.y);
    selectedUid = uid;
    if (uid) {
      const acc = state.accessories.find((a) => a.uid === uid)!;
      drag = { uid, dx: acc.x - p.x, dy: acc.y - p.y };
      stage.setPointerCapture(e.pointerId);
    }
    commit();
  });
  stage.addEventListener('pointermove', (e) => {
    const p = toSprite(e);
    if (drag) {
      const acc = state.accessories.find((a) => a.uid === drag!.uid);
      if (acc) {
        acc.x = Math.max(-20, Math.min(260, p.x + drag.dx));
        acc.y = Math.max(-20, Math.min(310, p.y + drag.dy));
      }
    } else {
      stage.style.cursor = compositor.hitTestAccessory(state, p.x, p.y) ? 'grab' : 'default';
    }
  });
  const endDrag = () => {
    if (drag) {
      drag = null;
      commit();
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener(
    'wheel',
    (e) => {
      const acc = state.accessories.find((a) => a.uid === selectedUid);
      if (!acc) return;
      e.preventDefault();
      acc.scale = Math.min(2.2, Math.max(0.2, acc.scale * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
      commit();
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedUid && document.activeElement === document.body) {
      state.accessories = state.accessories.filter((a) => a.uid !== selectedUid);
      selectedUid = null;
      commit();
    }
  });

  // ---- Animation Loop (Natural Blink + Smooth Preview)
  let nextBlink = performance.now() + 2400;
  let blinkUntil = 0;
  const frame = (now: number) => {
    let expr: WardrobeExprKey = previewExpr === 'auto' ? 'idle' : previewExpr;
    if (previewExpr === 'auto') {
      if (now >= nextBlink) {
        blinkUntil = now + 150;
        nextBlink = now + 2600 + Math.random() * 2600;
      }
      if (now < blinkUntil) expr = 'blink';
    }
    const ctx = stage.getContext('2d')!;
    const s = stage.width / VIEW.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, stage.width, stage.height);
    ctx.setTransform(s, 0, 0, s, -VIEW.x * s, -VIEW.y * s);
    compositor.renderToContext(ctx, state, { expr, selectedAccUid: selectedUid });
    if (compareCb.checked) {
      ctx.globalAlpha = 0.42;
      ctx.drawImage(feifeiRef, 0, 0, 240, 312);
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // ---- Right Panel Tabs
  const tabsBar = el('div', 'as-tabs');
  const TABS: ReadonlyArray<{ id: WardrobeTab; label: string }> = [
    { id: 'outfit', label: `👗 衣服 (${FEIFEI_WARDROBE_OUTFITS.length})` },
    { id: 'hair', label: `💇 发型 (${FEIFEI_WARDROBE_HAIRS.length})` },
    { id: 'accessory', label: `🎀 发饰 (${FEIFEI_WARDROBE_ACCESSORIES.length})` },
    { id: 'preset', label: `✨ 推荐套装 (${FEIFEI_WARDROBE_PRESETS.length})` },
  ];
  const tabBtns = TABS.map((t) => {
    const b = button(
      t.label,
      () => {
        activeTab = t.id;
        syncTabs();
      },
      'as-tab',
    );
    tabsBar.appendChild(b);
    return { id: t.id, b };
  });

  const tabContent = el('div', 'as-tab-body');
  panel.append(tabsBar, tabContent);

  // ---- Tab 1: Outfits
  const paneOutfit = el('div', 'as-pane');
  const secOutfit = el('div', 'as-section');
  secOutfit.append(el('div', 'as-sub', '选择衣服（切换后动态小飞飞的打字袖子配色也会同步联动）'));
  const outfitGrid = el('div', 'as-grid as-wardrobe-grid');
  const outfitCards = FEIFEI_WARDROBE_OUTFITS.map((o) => {
    const card = el('button', 'as-opt as-wardrobe-card');
    card.type = 'button';
    card.title = o.tip;
    const img = el('img', 'as-wardrobe-img as-wardrobe-img-outfit');
    img.src = BUNDLED_WARDROBE_ASSET_URLS[o.assetKey] ?? '';
    img.alt = o.label;
    const name = el('span', 'as-wardrobe-name', `${o.emoji} ${o.label}`);
    // Sleeve color preview pill strip
    const sleeveStrip = el('div', 'as-sleeve-strip');
    sleeveStrip.title = '联动动态袖子与袖口配色';
    for (const c of [o.sleeveStyle.sleeveColors[1], o.sleeveStyle.cuffColor, o.sleeveStyle.outlineColor]) {
      const dot = el('span', 'as-sleeve-dot');
      dot.style.background = c;
      sleeveStrip.appendChild(dot);
    }
    card.append(img, name, sleeveStrip);
    card.addEventListener('click', () => {
      state.outfitId = o.id;
      commit();
    });
    outfitGrid.appendChild(card);
    return { id: o.id, card };
  });
  secOutfit.appendChild(outfitGrid);
  paneOutfit.appendChild(secOutfit);

  // ---- Tab 2: Hairstyles + Hair Color
  const paneHair = el('div', 'as-pane');
  const secHair = el('div', 'as-section');
  secHair.append(el('div', 'as-sub', '选择发型（保留小飞飞原脸型与灵动大眼）'));
  const hairGrid = el('div', 'as-grid as-wardrobe-grid');
  const hairCards = FEIFEI_WARDROBE_HAIRS.map((h) => {
    const card = el('button', 'as-opt as-wardrobe-card');
    card.type = 'button';
    card.title = h.tip;
    const img = el('img', 'as-wardrobe-img as-wardrobe-img-hair');
    img.src = BUNDLED_WARDROBE_ASSET_URLS[h.frontAssetKey] ?? '';
    img.alt = h.label;
    const name = el('span', 'as-wardrobe-name', `${h.emoji} ${h.label}`);
    card.append(img, name);
    card.addEventListener('click', () => {
      state.hairId = h.id;
      commit();
    });
    hairGrid.appendChild(card);
    return { id: h.id, card };
  });
  secHair.appendChild(hairGrid);

  const secHairColor = el('div', 'as-section');
  secHairColor.append(el('div', 'as-sub', '发色（保留水彩发丝明暗，并自动保护双马尾小粉结）'));
  const swatchRow = el('div', 'as-swatches');
  const swatchBtns = FEIFEI_HAIR_SWATCHES.map((sw) => {
    const b = el('button', 'as-swatch');
    b.type = 'button';
    b.style.background = sw.preview;
    b.title = sw.label;
    b.addEventListener('click', () => {
      state.hairColor = sw.color;
      commit();
    });
    swatchRow.appendChild(b);
    return { sw, b };
  });
  const picker = el('input', 'as-picker');
  picker.type = 'color';
  picker.title = '自定义任意发色';
  picker.addEventListener('input', () => {
    state.hairColor = picker.value.toLowerCase();
    commit();
  });
  const origBtn = button('原发色', () => {
    state.hairColor = null;
    commit();
  });
  swatchRow.append(picker, origBtn);
  secHairColor.appendChild(swatchRow);
  paneHair.append(secHair, secHairColor);

  // ---- Tab 3: Hair Accessories & Floating Charms
  const paneAcc = el('div', 'as-pane');
  const secAcc = el('div', 'as-section');
  const hairAccItems = FEIFEI_WARDROBE_ACCESSORIES.filter((a) => a.group !== 'charm');
  const charmItems = FEIFEI_WARDROBE_ACCESSORIES.filter((a) => a.group === 'charm');
  secAcc.append(el('div', 'as-sub', `🎀 发饰 (${hairAccItems.length} · 点击佩戴，可在画面拖动/滚轮缩放)`));
  const accGrid = el('div', 'as-grid as-wardrobe-grid');
  const charmGrid = el('div', 'as-grid as-wardrobe-grid');
  const makeAccCard = (a: (typeof FEIFEI_WARDROBE_ACCESSORIES)[number]) => {
    const card = el('button', 'as-opt as-wardrobe-card');
    card.type = 'button';
    card.title = a.tip;
    const img = el('img', a.fullFrame ? 'as-wardrobe-img as-wardrobe-img-veil' : 'as-wardrobe-img as-wardrobe-img-acc');
    img.src = BUNDLED_WARDROBE_ASSET_URLS[a.assetKey] ?? '';
    img.alt = a.label;
    const name = el('span', 'as-wardrobe-name', a.label);
    card.append(img, name);
    card.addEventListener('click', () => {
      if (a.fullFrame) {
        const existing = state.accessories.find((x) => x.id === a.id);
        if (existing) {
          state.accessories = state.accessories.filter((x) => x.id !== a.id);
          if (selectedUid === existing.uid) selectedUid = null;
        } else {
          const item = makeDefaultAccessory(a.id);
          state.accessories.push(item);
          selectedUid = item.uid;
        }
      } else {
        const item = makeDefaultAccessory(a.id);
        state.accessories.push(item);
        selectedUid = item.uid;
      }
      commit();
    });
    return { id: a.id, card };
  };
  const accCards = [
    ...hairAccItems.map((a) => {
      const entry = makeAccCard(a);
      accGrid.appendChild(entry.card);
      return entry;
    }),
    ...charmItems.map((a) => {
      const entry = makeAccCard(a);
      charmGrid.appendChild(entry.card);
      return entry;
    }),
  ];
  secAcc.append(accGrid);
  const secCharms = el('div', 'as-section');
  secCharms.append(
    el('div', 'as-sub', `✨ 独立悬浮挂件 (${charmItems.length} · 精灵蝴蝶 / 人鱼泡泡 / 星芒 / 樱花瓣，可自由摆放)`),
    charmGrid,
  );

  // Worn accessories list & fine-tuning sliders
  const secWorn = el('div', 'as-section');
  const wornHead = el('div', 'as-worn-head');
  wornHead.append(
    el('div', 'as-sub', '已佩戴发饰（点选后精调大小/旋转）'),
    button('清空发饰', () => {
      state.accessories = [];
      selectedUid = null;
      commit();
    }),
  );
  const wornChips = el('div', 'as-presets');
  wornChips.style.justifyContent = 'flex-start';

  const selBox = el('div', 'as-sel-box');
  const makeSlider = (
    label: string,
    min: number,
    max: number,
    step: number,
    get: () => number,
    set: (v: number) => void,
  ) => {
    const row = el('label', 'as-slider');
    const name = el('span', 'as-slider-name', label);
    const input = el('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const val = el('span', 'as-slider-val');
    row.append(name, input, val);
    input.addEventListener('input', () => {
      set(Number(input.value));
      commit();
    });
    syncers.push(() => {
      const v = get();
      if (document.activeElement !== input) input.value = String(v);
      val.textContent = v.toFixed(2);
    });
    return row;
  };

  selBox.append(
    makeSlider(
      '大小',
      0.2,
      2.0,
      0.01,
      () => state.accessories.find((a) => a.uid === selectedUid)?.scale ?? 0.6,
      (v) => {
        const a = state.accessories.find((x) => x.uid === selectedUid);
        if (a) a.scale = v;
      },
    ),
    makeSlider(
      '旋转',
      -1.2,
      1.2,
      0.01,
      () => state.accessories.find((a) => a.uid === selectedUid)?.rotation ?? 0,
      (v) => {
        const a = state.accessories.find((x) => x.uid === selectedUid);
        if (a) a.rotation = v;
      },
    ),
  );
  const selBtns = el('div', 'as-actions');
  selBtns.style.marginTop = '6px';
  selBtns.append(
    button('复位默认位置', () => {
      const a = state.accessories.find((x) => x.uid === selectedUid);
      if (!a) return;
      const meta = getAccessoryMeta(a.id);
      a.x = meta.defaultX;
      a.y = meta.defaultY;
      a.scale = meta.defaultScale;
      a.rotation = meta.defaultRotation ?? 0;
      commit();
    }),
    button('取下选中发饰', () => {
      state.accessories = state.accessories.filter((a) => a.uid !== selectedUid);
      selectedUid = null;
      commit();
    }),
  );
  selBox.appendChild(selBtns);
  secWorn.append(wornHead, wornChips, selBox);
  paneAcc.append(secAcc, secCharms, secWorn);

  // ---- Tab 4: Curated Presets (with live rendered thumbnails!)
  const panePreset = el('div', 'as-pane');
  const secPreset = el('div', 'as-section');
  secPreset.append(el('div', 'as-sub', '一键套用精选主题搭配'));
  const presetGrid = el('div', 'as-grid as-preset-cards');
  for (const p of FEIFEI_WARDROBE_PRESETS) {
    const card = el('button', 'as-opt as-preset-card');
    card.type = 'button';
    card.title = p.tip;
    const cv = el('canvas');
    cv.width = 160;
    cv.height = 208;
    cv.style.width = '112px';
    cv.style.height = '146px';
    const cctx = cv.getContext('2d')!;
    cctx.scale(160 / 240, 208 / 312);
    compositor.renderToContext(cctx, p.config, { expr: 'idle' });
    card.append(cv, el('span', 'as-wardrobe-name', `${p.emoji} ${p.label}`));
    card.addEventListener('click', () => {
      state = cloneWardrobeConfig(p.config);
      selectedUid = null;
      commit();
      showToast(`已换上「${p.label}」`);
    });
    presetGrid.appendChild(card);
  }
  secPreset.appendChild(presetGrid);
  panePreset.appendChild(secPreset);

  tabContent.append(paneOutfit, paneHair, paneAcc, panePreset);

  const syncTabs = () => {
    for (const t of tabBtns) t.b.classList.toggle('active', t.id === activeTab);
    paneOutfit.style.display = activeTab === 'outfit' ? 'block' : 'none';
    paneHair.style.display = activeTab === 'hair' ? 'block' : 'none';
    paneAcc.style.display = activeTab === 'accessory' ? 'block' : 'none';
    panePreset.style.display = activeTab === 'preset' ? 'block' : 'none';
  };

  syncers.push(() => {
    const oMeta = getOutfitMeta(state.outfitId);
    const hMeta = getHairMeta(state.hairId);
    const accNames =
      state.accessories.length > 0
        ? state.accessories.map((a) => getAccessoryMeta(a.id).label).join(' + ')
        : '无发饰';
    lookSummary.textContent = `${oMeta.emoji} ${oMeta.label} · ${hMeta.emoji} ${hMeta.label} · 🎀 ${accNames}`;

    outfitCards.forEach(({ id, card }) => card.classList.toggle('active', state.outfitId === id));
    hairCards.forEach(({ id, card }) => card.classList.toggle('active', state.hairId === id));
    const curHairColor = state.hairColor?.toLowerCase() ?? null;
    swatchBtns.forEach(({ sw, b }) => b.classList.toggle('active', (sw.color?.toLowerCase() ?? null) === curHairColor));
    if (curHairColor && document.activeElement !== picker) picker.value = curHairColor;

    const wornIds = new Set(state.accessories.map((a) => a.id));
    accCards.forEach(({ id, card }) => card.classList.toggle('active', wornIds.has(id)));

    wornChips.innerHTML = '';
    if (state.accessories.length === 0) {
      wornChips.append(el('span', 'as-sub', '当前未佩戴发饰，点击上方发饰卡片即可添加'));
    } else {
      for (const acc of state.accessories) {
        const meta = getAccessoryMeta(acc.id);
        const chip = button(
          `${meta.emoji} ${meta.label}`,
          () => {
            selectedUid = acc.uid;
            commit();
          },
          acc.uid === selectedUid ? 'as-tab active' : 'as-tab',
        );
        wornChips.appendChild(chip);
      }
    }
    selBox.style.opacity = selectedUid ? '1' : '0.42';
    selBox.style.pointerEvents = selectedUid ? 'auto' : 'none';
  });

  window.addEventListener('storage', (e) => {
    if (e.key === FEIFEI_WARDROBE_STORAGE_KEY) {
      state = loadStoredWardrobeConfig();
      for (const s of syncers) s();
    }
  });

  syncTabs();
  commit();

  // Debug / automation hook
  (window as unknown as Record<string, unknown>).__feifeiWardrobe = {
    getState: () => cloneWardrobeConfig(state),
    setState: (patch: Partial<FeiFeiWardrobeConfig>) => {
      state = sanitizeWardrobeConfig({ ...state, ...patch });
      commit();
    },
    renderToDataUrl: (cfg: Partial<FeiFeiWardrobeConfig> = {}, w = 480) => {
      const merged = sanitizeWardrobeConfig({ ...state, ...cfg });
      const c = document.createElement('canvas');
      c.width = w;
      c.height = Math.round((w * 312) / 240);
      const x = c.getContext('2d')!;
      x.scale(w / 240, w / 240);
      compositor.renderToContext(x, merged, { expr: 'idle' });
      return c.toDataURL('image/png');
    },
  };
}

void boot();
