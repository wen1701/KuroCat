import './panel.css';
import type {
  CompanionWardrobeCatalog,
  CompanionWardrobeCommand,
  CompanionWardrobeItem,
  CompanionWardrobeSnapshot,
} from '../../../src/companionPlugin';

export interface WardrobePanelOptions {
  container: HTMLElement;
  resolvePreviewUrl: (previewPath: string) => string;
  onCommand: (cmd: CompanionWardrobeCommand) => void;
}

export interface WardrobePanelHandle {
  update(catalog: CompanionWardrobeCatalog, state: CompanionWardrobeSnapshot): void;
  clear(): void;
}

type PanelTab = 'outfits' | 'hairs' | 'accessories';

/**
 * Plug-and-play Wardrobe Plugin Panel.
 * Renders any companion plugin's `CompanionWardrobeCatalog` and dispatches typed
 * `CompanionWardrobeCommand` actions — usable in desktop `menu.html` or web pages.
 */
export function mountWardrobePluginPanel(options: WardrobePanelOptions): WardrobePanelHandle {
  const { container, resolvePreviewUrl, onCommand } = options;
  let activeTab: PanelTab = 'outfits';
  let lastCatalogSig = '';
  let currentCatalog: CompanionWardrobeCatalog | null = null;
  let currentState: CompanionWardrobeSnapshot | null = null;

  const root = document.createElement('div');
  root.className = 'kwp-root';

  const presetRow = document.createElement('div');
  presetRow.className = 'kwp-presets';

  const tabsBar = document.createElement('div');
  tabsBar.className = 'kwp-tabs';

  const body = document.createElement('div');
  body.className = 'kwp-body';

  const foot = document.createElement('div');
  foot.className = 'kwp-foot';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'kwp-reset-btn';
  resetBtn.textContent = '↺ 还原经典穿搭';
  resetBtn.addEventListener('click', () => onCommand({ type: 'reset' }));
  foot.appendChild(resetBtn);

  root.append(presetRow, tabsBar, body, foot);
  container.innerHTML = '';
  container.appendChild(root);

  const makeItemCard = (
    item: CompanionWardrobeItem,
    onClick: () => void,
    dataAttr: string,
  ): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kwp-card';
    btn.dataset[dataAttr] = item.id;
    if (item.tip) btn.title = item.tip;
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = resolvePreviewUrl(item.previewPath);
    img.alt = item.label;
    const fit = item.previewFit ?? 'accessory';
    img.className = `kwp-thumb kwp-thumb-${fit}`;
    const lbl = document.createElement('span');
    lbl.className = 'kwp-label';
    lbl.textContent = item.emoji ? `${item.emoji} ${item.label}` : item.label;
    btn.append(img, lbl);
    btn.addEventListener('click', onClick);
    return btn;
  };

  const renderBody = () => {
    if (!currentCatalog || !currentState) return;
    body.innerHTML = '';

    if (activeTab === 'outfits') {
      const grid = document.createElement('div');
      grid.className = 'kwp-grid';
      for (const o of currentCatalog.outfits) {
        const card = makeItemCard(o, () => onCommand({ type: 'setOutfit', id: o.id }), 'kwpOutfit');
        card.classList.toggle('active', currentState.outfitId === o.id);
        grid.appendChild(card);
      }
      body.appendChild(grid);
      return;
    }

    if (activeTab === 'hairs') {
      if (currentCatalog.hairSwatches && currentCatalog.hairSwatches.length > 0) {
        const swLbl = document.createElement('div');
        swLbl.className = 'kwp-subhead';
        swLbl.textContent = '发色（保留水彩发丝明暗）';
        const swRow = document.createElement('div');
        swRow.className = 'kwp-swatches';
        for (const sw of currentCatalog.hairSwatches) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'kwp-swatch';
          dot.style.background = sw.preview;
          dot.title = sw.label;
          dot.dataset.kwpHairColor = sw.color ?? 'orig';
          dot.classList.toggle('active', (currentState.hairColor ?? 'orig') === (sw.color ?? 'orig'));
          dot.addEventListener('click', () => onCommand({ type: 'setHairColor', color: sw.color }));
          swRow.appendChild(dot);
        }
        body.append(swLbl, swRow);
      }
      const grid = document.createElement('div');
      grid.className = 'kwp-grid';
      for (const h of currentCatalog.hairs) {
        const card = makeItemCard(h, () => onCommand({ type: 'setHair', id: h.id }), 'kwpHair');
        card.classList.toggle('active', currentState.hairId === h.id);
        grid.appendChild(card);
      }
      body.appendChild(grid);
      return;
    }

    // Accessories & Floating Charms
    const worn = new Set(currentState.accessoryIds);
    const hairAccs = currentCatalog.accessories.filter((a) => a.group !== 'charm');
    const charms = currentCatalog.accessories.filter((a) => a.group === 'charm');

    if (hairAccs.length > 0) {
      const lbl = document.createElement('div');
      lbl.className = 'kwp-subhead';
      lbl.textContent = `🎀 发饰 (${hairAccs.length} · 点击穿戴/取下，支持叠戴)`;
      const grid = document.createElement('div');
      grid.className = 'kwp-grid';
      for (const a of hairAccs) {
        const card = makeItemCard(a, () => onCommand({ type: 'toggleAccessory', id: a.id }), 'kwpAcc');
        card.classList.toggle('active', worn.has(a.id));
        grid.appendChild(card);
      }
      body.append(lbl, grid);
    }

    if (charms.length > 0) {
      const lbl = document.createElement('div');
      lbl.className = 'kwp-subhead';
      lbl.textContent = `✨ 独立悬浮挂件 (${charms.length} · 可与任意套装叠戴)`;
      const grid = document.createElement('div');
      grid.className = 'kwp-grid';
      for (const c of charms) {
        const card = makeItemCard(c, () => onCommand({ type: 'toggleAccessory', id: c.id }), 'kwpAcc');
        card.classList.toggle('active', worn.has(c.id));
        grid.appendChild(card);
      }
      body.append(lbl, grid);
    }
  };

  const syncSelection = () => {
    if (!currentState) return;
    body.querySelectorAll<HTMLButtonElement>('[data-kwp-outfit]').forEach((b) => {
      b.classList.toggle('active', b.dataset.kwpOutfit === currentState!.outfitId);
    });
    body.querySelectorAll<HTMLButtonElement>('[data-kwp-hair]').forEach((b) => {
      b.classList.toggle('active', b.dataset.kwpHair === currentState!.hairId);
    });
    const curColor = currentState.hairColor ?? 'orig';
    body.querySelectorAll<HTMLButtonElement>('[data-kwp-hair-color]').forEach((b) => {
      b.classList.toggle('active', b.dataset.kwpHairColor === curColor);
    });
    const worn = new Set(currentState.accessoryIds);
    body.querySelectorAll<HTMLButtonElement>('[data-kwp-acc]').forEach((b) => {
      b.classList.toggle('active', Boolean(b.dataset.kwpAcc && worn.has(b.dataset.kwpAcc)));
    });
  };

  const renderChrome = () => {
    if (!currentCatalog) return;
    presetRow.innerHTML = '';
    if (currentCatalog.presets && currentCatalog.presets.length > 0) {
      presetRow.style.display = 'flex';
      for (const p of currentCatalog.presets) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kwp-preset-btn';
        btn.textContent = p.emoji ? `${p.emoji} ${p.label}` : p.label;
        if (p.tip) btn.title = p.tip;
        btn.addEventListener('click', () => onCommand({ type: 'applyPreset', presetId: p.id }));
        presetRow.appendChild(btn);
      }
    } else {
      presetRow.style.display = 'none';
    }

    tabsBar.innerHTML = '';
    const tabs: ReadonlyArray<{ id: PanelTab; label: string }> = [
      { id: 'outfits', label: `👗 衣服(${currentCatalog.outfits.length})` },
      { id: 'hairs', label: `💇 发型(${currentCatalog.hairs.length})` },
      { id: 'accessories', label: `🎀 饰品(${currentCatalog.accessories.length})` },
    ];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = t.id === activeTab ? 'kwp-tab active' : 'kwp-tab';
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        activeTab = t.id;
        tabsBar.querySelectorAll<HTMLButtonElement>('.kwp-tab').forEach((el, idx) => {
          el.classList.toggle('active', tabs[idx].id === activeTab);
        });
        renderBody();
      });
      tabsBar.appendChild(btn);
    }
  };

  return {
    update(catalog: CompanionWardrobeCatalog, state: CompanionWardrobeSnapshot) {
      const sig = JSON.stringify({
        o: catalog.outfits.map((x) => x.id),
        h: catalog.hairs.map((x) => x.id),
        a: catalog.accessories.map((x) => x.id),
        p: catalog.presets?.map((x) => x.id) ?? [],
      });
      currentCatalog = catalog;
      currentState = state;
      if (sig !== lastCatalogSig) {
        lastCatalogSig = sig;
        renderChrome();
        renderBody();
      } else {
        syncSelection();
      }
    },
    clear() {
      lastCatalogSig = '';
      currentCatalog = null;
      currentState = null;
      presetRow.innerHTML = '';
      tabsBar.innerHTML = '';
      body.innerHTML = '';
    },
  };
}
