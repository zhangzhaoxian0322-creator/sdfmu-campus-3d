import './style.css';
import content from './data/campus-content.json';
import { createOperationsPanel } from './operations.js';
import { CampusScene } from './scene/CampusScene.js';
import {
  VIEWS, EXTRA_VIEW, TOUR_ORDER, WATER_LABELS, ROAD_LABELS,
} from './scene/layout.js';

/* ==================================================================== */
/*  Small helpers                                                       */
/* ==================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function svgIcon(name, className = 'icon') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.appendChild(use);
  return svg;
}

/* ==================================================================== */
/*  Data preparation                                                    */
/* ==================================================================== */

const CATEGORY_META = {
  图书文化: { slug: 'culture', icon: 'book' },
  教学科研: { slug: 'academic', icon: 'grad' },
  运动生活: { slug: 'sport', icon: 'sport' },
  景观水系: { slug: 'landscape', icon: 'water' },
  门户空间: { slug: 'gate', icon: 'gate' },
  生活服务: { slug: 'life', icon: 'building' },
};
const CATEGORY_ORDER = ['图书文化', '教学科研', '运动生活', '景观水系', '门户空间', '生活服务'];
const HERO_ICON_OVERRIDE = {
  canteens: 'food',
  'university-hospital': 'hospital',
  'dorm-zone': 'home',
  'student-center': 'sport',
  'medical-imaging-museum': 'book',
  'history-museum': 'book',
  'east-gate': 'gate',
  'north-gate': 'gate',
  dengpan: 'sport',
};
const CONFIDENCE_LABEL = {
  high: '资料已核验',
  medium: '部分为示意',
  illustrative: '示意信息',
};

const EXTRA_LANDMARKS = [
  {
    id: 'dengpan',
    name: '登攀',
    short: '登攀',
    en: 'Dengpan · Climbing Spirit',
    category: '运动生活',
    subtitle: '体育场旁的向上之姿',
    summary: '体育场西北侧绿地上的红色“登攀”雕塑，是校园的精神坐标。',
    description:
      '“登攀”是校园的标识性景观，位于体育场旁，被绿地环绕。鲜红色的环绕造型寓意勇攀高峰、战胜困难，2017年迎新攻略将其视作校园的精神支柱。这里的体量与造型为三维示意，并非测绘级还原。',
    tags: ['校园雕塑', '精神地标', '体育场旁'],
    stats: [],
    sourceIds: ['sohu-guide'],
    confidence: 'medium',
    locationNote: '体育场西北侧绿地（据2017年迎新攻略），此处为示意点位。',
    tour: '体育场西北侧的绿地中，红色的“登攀”盘旋向上。它像一条不断攀升的轨迹，寓意勇攀高峰、不惧困难。路过时不妨停一停，抬头看看这道属于校园的精神坐标。',
  },
];

const ORDER = [
  'library', 'wenyuan-plaza', 'tongli-bridge', 'admin-office', 'teaching-north', 'teaching-south',
  'taishan-square', 'stadium', 'physics-lab', 'chemistry-lab', 'radiology-building',
  'international-center', 'xiangshan-park', 'medicinal-garden', 'east-gate', 'north-gate',
  'dorm-zone', 'canteens', 'medical-imaging-museum', 'history-museum', 'student-center',
  'university-hospital', 'dengpan',
];

const sourceById = new Map(content.sources.map((s) => [s.id, s]));
const allLandmarks = [...content.landmarks, ...EXTRA_LANDMARKS]
  .map((lm) => ({
    ...lm,
    view: VIEWS[lm.id] || EXTRA_VIEW[lm.id],
    cat: (CATEGORY_META[lm.category] || CATEGORY_META['生活服务']).slug,
  }))
  .filter((lm) => lm.view)
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
allLandmarks.forEach((lm, i) => { lm.rank = i + 1; });
const landmarkMap = new Map(allLandmarks.map((lm) => [lm.id, lm]));
const tourStops = TOUR_ORDER.map((id) => landmarkMap.get(id)).filter(Boolean);

/* ==================================================================== */
/*  DOM references                                                      */
/* ==================================================================== */

const app = $('#app');
const labelsRoot = $('#labels-root');
const explorer = $('#explorer');
const explorerFab = $('#explorer-fab');
const poiList = $('#poi-list');
const poiCount = $('#poi-count');
const poiSearch = $('#poi-search');
const categoryChips = $('#category-chips');
const layerToggles = $('#layer-toggles');
const detailEl = $('#detail');
const briefCard = $('#brief-card');
const tooltip = $('#tooltip');
const dock = $('#dock');
const timeSlider = $('#time-slider');
const timeReadout = $('#time-readout');
const timeIcon = $('#time-icon');
const tourUI = $('#tour-ui');
const atlasModal = $('#atlas-modal');
const aboutModal = $('#about-modal');
const loader = $('#loader');
const loaderStatus = $('#loader-status');
const loaderBar = $('#loader-bar');
const compassRose = $('#compass-rose');
const btnOrbit = $('#btn-orbit');

/* ==================================================================== */
/*  State                                                               */
/* ==================================================================== */

let scene = null;
let selectedId = null;
let activeCategory = '全部';
let searchQuery = '';
let atlasBuilt = false;
let aboutBuilt = false;
let opsPanel = null;
let autoRotate = false;
let layerState = {
  buildings: true, lakes: true, green: true, roads: true, labels: true, overlay: false, map: false,
};
let bootStart = performance.now();
let loaderDone = false;
let hintDismissed = false;

const tourState = {
  active: false,
  index: 0,
  playing: true,
  duration: 9800,
  elapsed: 0,
  segmentStart: 0,
  timer: null,
  raf: null,
};

/* ==================================================================== */
/*  Scene bootstrap                                                     */
/* ==================================================================== */

function setLoaderStatus(text) {
  if (loaderStatus) loaderStatus.textContent = text;
}

function finishLoader() {
  if (loaderDone) return;
  loaderDone = true;
  setLoaderStatus('场景就绪');
  loader.classList.add('is-loaded');
  if (loaderBar) {
    loaderBar.style.animation = 'none';
    loaderBar.style.width = '100%';
  }
  const wait = Math.max(0, 1050 - (performance.now() - bootStart));
  window.setTimeout(() => {
    loader.classList.add('is-done');
    document.body.classList.add('is-ready');
    window.setTimeout(() => {
      loader.hidden = true;
      loader.remove();
    }, 1100);
  }, wait);
}

function showLoaderError(err) {
  console.error(err);
  setLoaderStatus('三维场景初始化失败：请使用支持 WebGL 2 的现代浏览器（Chrome / Edge / Firefox）并刷新重试。');
  loader.classList.add('is-error');
}

function initScene() {
  try {
    scene = new CampusScene({
      container: $('#scene-container'),
      labelsRoot,
      onSelect: (id) => selectLandmark(id),
      onHover: handleSceneHover,
      onCameraChange: ({ azimuth }) => {
        if (compassRose) compassRose.style.transform = `rotate(${azimuth.toFixed(1)}deg)`;
      },
      onReady: () => finishLoader(),
    });
  } catch (err) {
    showLoaderError(err);
    return false;
  }
  return true;
}

/* ==================================================================== */
/*  Labels                                                              */
/* ==================================================================== */

function buildLabels() {
  if (!scene) return;
  const labels = [];
  for (const lm of allLandmarks) {
    const v = lm.view;
    const major = v.priority >= 2 && !v.hideAtOverview;
    labels.push({
      id: lm.id,
      text: lm.short || lm.name,
      kind: v.kind,
      cat: lm.cat,
      x: v.anchor[0],
      y: v.labelY,
      z: v.anchor[2],
      clickable: true,
      maxDist: major ? 5000 : 560,
      tier: major ? 1 : 2,
      farDistance: 640,
    });
  }
  for (const sl of scene.ctx.sceneLabels || []) {
    labels.push({
      text: sl.text,
      kind: sl.kind,
      x: sl.x,
      y: sl.y,
      z: sl.z,
      clickable: false,
      maxDist: sl.kind === 'mountain' ? 1e9 : sl.priority <= 1 ? 1e9 : sl.priority === 2 ? 480 : 350,
      tier: 0,
    });
  }
  for (const w of WATER_LABELS) {
    labels.push({ text: w.text, kind: 'water', x: w.x, y: 5.4, z: w.z, clickable: false, maxDist: 840, tier: 0 });
  }
  for (const r of ROAD_LABELS) {
    labels.push({
      text: r.text,
      kind: 'road',
      x: r.x,
      y: 2.5,
      z: r.z,
      clickable: false,
      maxDist: r.priority === 0 ? 1700 : r.priority === 1 ? 980 : 640,
      tier: 0,
    });
  }
  scene.setLabels(labels);
  // 山体题签：固定在画面上方，作为“泰山脚下”的空间注脚（随标注图层一起显隐）
  const mountainCaption = el('div', 'mountain-caption');
  mountainCaption.setAttribute('aria-hidden', 'true');
  const lineL = el('span', 'mountain-caption__line');
  const lineR = el('span', 'mountain-caption__line');
  const cn = el('span', 'mountain-caption__cn', '泰山');
  const sub = el('span', 'mountain-caption__sub');
  sub.append(el('i', '', '五岳独尊'), el('i', '', '泰山脚下'));
  mountainCaption.append(lineL, cn, sub, lineR);
  labelsRoot.append(mountainCaption);
}

/* ==================================================================== */
/*  Explorer: category chips & list                                     */
/* ==================================================================== */

function getFiltered() {
  const q = searchQuery.trim().toLowerCase();
  return allLandmarks.filter((lm) => {
    if (activeCategory !== '全部' && lm.category !== activeCategory) return false;
    if (!q) return true;
    const hay = [
      lm.name, lm.short, lm.en, lm.subtitle, lm.summary, lm.description,
      lm.category, (lm.tags || []).join(' '),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

function buildChips() {
  categoryChips.replaceChildren();
  const entries = [['全部', allLandmarks.length], ...CATEGORY_ORDER.map((c) => [c, allLandmarks.filter((lm) => lm.category === c).length])];
  for (const [cat, count] of entries) {
    const b = el('button', 'chip');
    b.type = 'button';
    b.dataset.cat = cat === '全部' ? 'all' : (CATEGORY_META[cat]?.slug || 'life');
    b.setAttribute('aria-pressed', String(activeCategory === cat));
    if (activeCategory === cat) b.classList.add('is-active');
    b.append(el('span', 'chip__label', cat), el('span', 'chip__count', String(count)));
    if (cat === '全部') b.dataset.category = '全部';
    else b.dataset.category = cat;
    b.addEventListener('click', () => {
      activeCategory = cat;
      $$('.chip', categoryChips).forEach((c) => {
        const on = c.dataset.category === cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      renderList();
    });
    categoryChips.append(b);
  }
}

function renderList() {
  const items = getFiltered();
  poiList.replaceChildren();
  poiCount.textContent = items.length === allLandmarks.length
    ? `${allLandmarks.length} 处地标`
    : `${items.length} / ${allLandmarks.length} 处`;

  if (!items.length) {
    const empty = el('div', 'poi-empty');
    empty.append(svgIcon('search', 'icon poi-empty__icon'));
    empty.append(el('strong', '', '没有找到匹配的地标'));
    empty.append(el('span', '', '试试“图书馆”“食堂”“湖”等关键词，或切换分类。'));
    poiList.append(empty);
    return;
  }

  for (const lm of items) {
    const meta = CATEGORY_META[lm.category] || CATEGORY_META['生活服务'];
    const btn = el('button', 'poi-item');
    btn.type = 'button';
    btn.dataset.id = lm.id;
    btn.setAttribute('role', 'listitem');
    const num = el('span', 'poi-item__num', pad2(lm.rank));
    const dot = el('span', 'poi-item__dot');
    dot.dataset.cat = lm.cat;
    const main = el('span', 'poi-item__main');
    main.append(el('span', 'poi-item__name', lm.name));
    const metaLine = el('span', 'poi-item__meta');
    metaLine.append(el('span', 'poi-item__cat', lm.category));
    const hint = lm.tags?.[0] || lm.subtitle || '';
    if (hint) metaLine.append(el('i', '', '·'), el('span', 'poi-item__hint', hint));
    main.append(metaLine);
    const arrow = svgIcon('chevron', 'icon poi-item__arrow');
    btn.append(dot, main, num, arrow);
    btn.addEventListener('click', () => selectLandmark(lm.id));
    poiList.append(btn);
  }
  updateListSelection();
}

function updateListSelection({ scroll = false } = {}) {
  for (const btn of $$('.poi-item', poiList)) {
    const on = btn.dataset.id === selectedId;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-current', on ? 'true' : 'false');
    if (on && scroll) btn.scrollIntoView({ block: 'nearest' });
  }
}

poiSearch.addEventListener('input', () => {
  searchQuery = poiSearch.value;
  renderList();
});
poiSearch.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const first = getFiltered()[0];
    if (first) selectLandmark(first.id);
  } else if (e.key === 'Escape') {
    if (poiSearch.value) {
      poiSearch.value = '';
      searchQuery = '';
      renderList();
    } else {
      poiSearch.blur();
    }
    e.stopPropagation();
  }
});

/* ==================================================================== */
/*  Layers                                                              */
/* ==================================================================== */

function syncLayerUi() {
  for (const btn of $$('.layer-toggle', layerToggles)) {
    const name = btn.dataset.layer;
    const on = !!layerState[name];
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  }
}

function setLayer(name, enabled, { silent = false } = {}) {
  if (!(name in layerState)) return;
  layerState[name] = !!enabled;
  if (scene) {
    if (name === 'labels') {
      labelsRoot.classList.toggle('is-hidden', !enabled);
    } else if (name === 'buildings') {
      scene.setLayer('buildings', enabled);
      scene.setBuildingsPickable(enabled);
    } else if (name === 'overlay') {
      scene.setOverlay(enabled);
    } else {
      scene.setLayer(name, enabled);
    }
  }
  syncLayerUi();
  if (!silent) hideHint();
}

layerToggles.addEventListener('click', (e) => {
  const btn = e.target.closest('.layer-toggle');
  if (!btn) return;
  const name = btn.dataset.layer;
  setLayer(name, !layerState[name]);
});

/* ==================================================================== */
/*  Detail panel                                                        */
/* ==================================================================== */

function confidenceLabel(c) {
  return CONFIDENCE_LABEL[c] || '资料整理';
}

function renderDetail(lm) {
  const meta = CATEGORY_META[lm.category] || CATEGORY_META['生活服务'];
  const view = lm.view;
  detailEl.replaceChildren();
  detailEl.setAttribute('aria-label', `${lm.name}详情`);

  const scroll = el('div', 'detail__scroll');
  const head = el('header', 'detail__head');

  const closeBtn = el('button', 'icon-btn detail__close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '关闭地标详情');
  closeBtn.append(svgIcon('close'));
  closeBtn.addEventListener('click', closeDetail);
  head.append(closeBtn);

  const eyebrow = el('div', 'detail__eyebrow');
  const catTag = el('span', 'cat-tag', lm.category);
  catTag.dataset.cat = lm.cat;
  eyebrow.append(catTag, el('span', `confidence confidence--${lm.confidence || 'medium'}`, confidenceLabel(lm.confidence)));
  head.append(eyebrow);

  const titleRow = el('div', 'detail__title-row');
  const titleBox = el('div');
  titleBox.append(el('h2', 'detail__title', lm.name));
  titleBox.append(el('p', 'detail__en', lm.en || ''));
  titleRow.append(titleBox, el('span', 'detail__rank', pad2(lm.rank)));
  head.append(titleRow);
  if (lm.subtitle) head.append(el('p', 'detail__subtitle', lm.subtitle));

  // hero
  const hero = el('div', 'detail__hero');
  hero.dataset.cat = lm.cat;
  if (lm.id === 'library') {
    const img = new Image();
    img.src = '/assets/library.jpg';
    img.alt = '泰山图书馆官方外景';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className = 'detail__photo';
    hero.append(img);
    const cap = el('div', 'detail__hero-cap');
    cap.append(el('span', '', '官方外景'), el('span', '', '来源 · 山东第一医科大学图书馆'));
    hero.append(cap);
  } else {
    const art = el('div', 'hero-art');
    art.innerHTML = `
      <svg class="hero-art__contours" viewBox="0 0 420 160" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-20 118 C 60 88, 110 128, 178 98 S 300 70, 450 104"/>
        <path d="M-20 136 C 80 102, 138 144, 214 114 S 332 92, 450 120"/>
        <path d="M-20 154 C 96 120, 156 160, 244 132 S 356 112, 450 138"/>
        <path d="M-20 84 C 70 56, 128 92, 206 68 S 336 44, 450 72"/>
      </svg>`;
    const ic = svgIcon(HERO_ICON_OVERRIDE[lm.id] || meta.icon, 'hero-art__icon');
    art.append(ic);
    art.append(el('span', 'hero-art__rank', pad2(lm.rank)));
    art.append(el('span', 'hero-art__caption', `${meta.slug.toUpperCase()} / ${lm.category}`));
    hero.append(art);
    const cap = el('div', 'detail__hero-cap');
    cap.append(el('span', '', 'SDFMU · CAMPUS TWIN'), el('span', '', lm.en || ''));
    hero.append(cap);
  }
  scroll.append(head, hero);

  const body = el('div', 'detail__body');
  body.append(el('p', 'detail__summary', lm.summary));
  if (lm.description) body.append(el('p', 'detail__desc', lm.description));

  if (lm.tags?.length) {
    const tags = el('div', 'detail__tags');
    for (const t of lm.tags) tags.append(el('span', 'tag', `# ${t}`));
    body.append(tags);
  }

  if (lm.stats?.length) {
    const stats = el('div', 'stat-grid');
    for (const s of lm.stats) {
      const item = el('div', 'stat');
      const val = el('strong', '', s.value || '—');
      if (s.unit) val.append(el('em', '', s.unit));
      item.append(val, el('span', '', s.label));
      stats.append(item);
    }
    body.append(stats);
  }

  const noteText = [lm.locationNote, view?.atlasNote && !lm.locationNote?.includes(view.atlasNote) ? view.atlasNote : '']
    .filter(Boolean).join(' ');
  if (noteText) {
    const note = el('div', 'detail__note');
    note.append(svgIcon('pin', 'icon'));
    const box = el('div');
    box.append(el('span', 'detail__note-label', '区位示意'), el('p', '', noteText));
    note.append(box);
    body.append(note);
  }

  const actions = el('div', 'detail__actions');
  const flyBtn = el('button', 'btn btn--primary');
  flyBtn.type = 'button';
  flyBtn.append(svgIcon('compass'), el('span', '', '镜头定位'));
  flyBtn.addEventListener('click', () => {
    focusOnLandmark(lm.id);
  });
  const atlasBtn = el('button', 'btn');
  atlasBtn.type = 'button';
  atlasBtn.append(svgIcon('map'), el('span', '', '平面图定位'));
  atlasBtn.addEventListener('click', () => openAtlas(lm.id));
  actions.append(flyBtn, atlasBtn);
  body.append(actions);

  const sourceIds = lm.sourceIds || [];
  if (sourceIds.length) {
    const srcWrap = el('div', 'detail__sources');
    srcWrap.append(el('span', 'detail__sources-title', '资料来源'));
    const list = el('div', 'source-links');
    for (const sid of sourceIds) {
      const s = sourceById.get(sid);
      if (!s) continue;
      const a = el('a', 'source-link', s.title);
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.title = `${s.publisher}${s.date ? ` · ${s.date}` : ''}`;
      list.append(a);
    }
    srcWrap.append(list);
    body.append(srcWrap);
  }

  body.append(el('p', 'detail__foot', '资料整理截至 2026-12-16 · 内容来自公开渠道，仅供校园认知与展示'));

  scroll.append(body);
  detailEl.append(scroll);
  scroll.scrollTop = 0;
}

function focusOnLandmark(id) {
  if (!scene) return;
  setAutoRotate(false);
  scene.flyToView(id, { duration: 1800 });
}

function selectLandmark(id, { fly = true, focusDetail = true } = {}) {
  const lm = landmarkMap.get(id);
  if (!lm || !scene) return;
  hideTooltip();
  if (tourState.active) exitTour({ silent: true });
  if (opsPanel) closeOps({ restoreNav: false });
  closeAtlas({ restoreNav: false });
  closeAbout({ restoreNav: false });
  selectedId = id;
  scene.setSelected(id);
  renderDetail(lm);
  detailEl.hidden = false;
  document.body.classList.add('has-detail');
  updateListSelection({ scroll: true });
  updateAtlasFocus(id);
  setNavActive('overview');
  hideHint();
  setAutoRotate(false);
  if (fly) scene.flyToView(id, { duration: 1850 });
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
  if (focusDetail && !isMobile()) {
    const closeBtn = $('.detail__close', detailEl);
    closeBtn?.focus({ preventScroll: true });
  }
}

function closeDetail() {
  if (detailEl.hidden) return;
  detailEl.hidden = true;
  detailEl.replaceChildren();
  selectedId = null;
  if (scene) scene.setSelected(null);
  document.body.classList.remove('has-detail');
  updateListSelection();
  updateAtlasFocus(null);
}

/* ==================================================================== */
/*  Hover tooltip                                                       */
/* ==================================================================== */

function hideTooltip() {
  if (tooltip) tooltip.hidden = true;
}

function handleSceneHover(id, clientX, clientY) {
  if (!id) {
    tooltip.hidden = true;
    return;
  }
  const lm = landmarkMap.get(id);
  if (!lm) {
    tooltip.hidden = true;
    return;
  }
  tooltip.replaceChildren();
  tooltip.append(el('span', 'tooltip__dot'));
  tooltip.append(el('strong', '', lm.name));
  tooltip.append(el('span', 'tooltip__meta', `${lm.category} · 点击查看详情`));
  tooltip.hidden = false;
  const w = tooltip.offsetWidth || 200;
  const h = tooltip.offsetHeight || 44;
  const x = clamp(clientX + 18, 12, window.innerWidth - w - 12);
  const y = clamp(clientY + 18, 12, window.innerHeight - h - 12);
  tooltip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}

/* ==================================================================== */
/*  Time & lighting                                                     */
/* ==================================================================== */

function fmtHour(h) {
  const hh = Math.floor(h);
  let mm = Math.round((h - hh) * 60);
  if (mm >= 60) mm = 59;
  return `${pad2(hh)}:${pad2(mm)}`;
}

function updateTimeUi(hour) {
  const h = clamp(parseFloat(hour), 6, 22);
  timeReadout.textContent = fmtHour(h);
  timeSlider.value = String(h);
  timeSlider.style.setProperty('--fill', `${((h - 6) / 16) * 100}%`);
  const night = h >= 18.15 || h <= 6.25;
  timeIcon.replaceChildren(svgIcon(night ? 'moon' : 'sun'));
  timeIcon.classList.toggle('is-night', night);
  document.body.classList.toggle('scene-night', h >= 18.8 || h <= 6.4);
  for (const b of $$('#time-presets button')) {
    const target = parseFloat(b.dataset.hour);
    b.classList.toggle('is-active', Math.abs(target - h) < 0.3);
  }
}

function setSceneHour(hour) {
  if (!scene) return;
  scene.setTime(hour);
  updateTimeUi(hour);
}

timeSlider.addEventListener('input', () => {
  setSceneHour(parseFloat(timeSlider.value));
  hideHint();
});
$('#time-presets').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-hour]');
  if (!btn) return;
  setSceneHour(parseFloat(btn.dataset.hour));
  hideHint();
});

/* ==================================================================== */
/*  Clock                                                              */
/* ==================================================================== */

const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function updateClock() {
  const now = new Date();
  let parts;
  try {
    parts = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
      weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(now);
  } catch (e) {
    parts = null;
  }
  if (parts) {
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    const weekday = WEEKDAY_CN[new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Shanghai' })).getDay()];
    const dateText = `${get('year')}.${get('month')}.${get('day')} ${weekday}`;
    $('#clock-date').textContent = dateText;
    const hh = get('hour') === '24' ? '00' : get('hour');
    $('#clock-time').textContent = `${hh}:${get('minute')}:${get('second')}`;
  } else {
    $('#clock-date').textContent = `${now.getFullYear()}.${pad2(now.getMonth() + 1)}.${pad2(now.getDate())} ${WEEKDAY_CN[now.getDay()]}`;
    $('#clock-time').textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  }
}

/* ==================================================================== */
/*  Navigation & overlays                                               */
/* ==================================================================== */

function setNavActive(name) {
  for (const b of $$('.topnav__item')) {
    const on = b.dataset.nav === name;
    b.classList.toggle('is-active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

function hideHint() {
  if (hintDismissed) return;
  hintDismissed = true;
  const hint = $('#stage-hint');
  if (hint) hint.classList.add('is-hidden');
}

function setAutoRotate(enabled) {
  autoRotate = !!enabled;
  if (scene) scene.setAutoRotate(autoRotate);
  btnOrbit.classList.toggle('is-active', autoRotate);
  btnOrbit.setAttribute('aria-pressed', String(autoRotate));
  if (autoRotate) scene?.cancelTween();
}

function resetCameraOnly() {
  if (!scene) return;
  setAutoRotate(false);
  scene.resetView({ duration: 1600 });
  hideHint();
}

function goOverview() {
  hideTooltip();
  if (tourState.active) exitTour({ silent: true });
  closeAtlas({ restoreNav: false });
  closeAbout({ restoreNav: false });
  closeOps({ restoreNav: false });
  closeDetail();
  setAutoRotate(false);
  setNavActive('overview');
  scene?.resetView({ duration: 1600 });
  hideHint();
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
}

/* ==================================================================== */
/*  Operations panel                                                    */
/* ==================================================================== */

function openOps() {
  if (opsPanel) return;
  hideTooltip();
  if (tourState.active) exitTour({ silent: true });
  closeDetail();
  closeAtlas({ restoreNav: false });
  closeAbout({ restoreNav: false });
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
  setAutoRotate(false);
  document.body.classList.add('ops-open');
  setNavActive('ops');
  hideHint();
  opsPanel = createOperationsPanel({
    onClose: () => closeOps(),
    onFocus: (id) => {
      closeOps({ restoreNav: false });
      selectLandmark(id);
    },
    onOverlayChange: (enabled) => {
      setLayer('overlay', enabled, { silent: true });
    },
  });
  document.body.appendChild(opsPanel);
}

function closeOps({ restoreNav = true } = {}) {
  if (!opsPanel) return;
  const panel = opsPanel;
  opsPanel = null;
  try {
    if (typeof panel.__destroy === 'function') panel.__destroy();
    else panel.remove();
  } catch (e) {
    panel.remove();
  }
  document.body.classList.remove('ops-open');
  setLayer('overlay', false, { silent: true });
  if (restoreNav) setNavActive('overview');
}

/* ==================================================================== */
/*  Tour                                                                */
/* ==================================================================== */

function buildTourDots() {
  const wrap = $('#tour-dots');
  wrap.replaceChildren();
  tourStops.forEach((lm, i) => {
    const b = el('button', 'tour-dot');
    b.type = 'button';
    b.dataset.index = String(i);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `第 ${i + 1} 站：${lm.name}`);
    b.title = `${pad2(i + 1)} · ${lm.name}`;
    b.append(el('span', '', pad2(i + 1)));
    b.addEventListener('click', () => {
      if (!tourState.active) return;
      tourGo(i);
    });
    wrap.append(b);
  });
}

function updateTourToggle() {
  const btn = $('#tour-toggle');
  btn.replaceChildren(svgIcon(tourState.playing ? 'pause' : 'play'));
  btn.setAttribute('aria-label', tourState.playing ? '暂停导览' : '继续导览');
  tourUI.classList.toggle('is-paused', !tourState.playing);
}

function updateTourCard() {
  const lm = tourStops[tourState.index];
  if (!lm) return;
  $('#tour-index').textContent = pad2(tourState.index + 1);
  const count = tourStops.length;
  $('.tour-ui__step span', tourUI).textContent = `/ ${pad2(count)}`;
  $('#tour-cat').textContent = lm.category;
  $('#tour-cat').dataset.cat = lm.cat;
  $('#tour-title').textContent = lm.name;
  $('#tour-desc').textContent = lm.tour || lm.summary || '';
  for (const dot of $$('.tour-dot', tourUI)) {
    const on = Number(dot.dataset.index) === tourState.index;
    dot.classList.toggle('is-active', on);
    dot.setAttribute('aria-selected', String(on));
  }
  updateTourToggle();
  updateTourProgress();
}

function updateTourProgress() {
  const count = tourStops.length;
  let p = 0;
  if (tourState.active) {
    if (tourState.playing) p = clamp(tourState.elapsed / tourState.duration, 0, 1);
    else {
      p = clamp((tourState.pausedElapsed ?? tourState.elapsed) / tourState.duration, 0, 1);
    }
  }
  const bar = $('#tour-progress');
  if (bar) bar.style.width = `${((tourState.active ? tourState.index : 0) + p) / count * 100}%`;
}

function clearTourTimers() {
  if (tourState.timer) {
    clearTimeout(tourState.timer);
    tourState.timer = null;
  }
  if (tourState.raf) {
    cancelAnimationFrame(tourState.raf);
    tourState.raf = null;
  }
}

function tourTick(now) {
  if (!tourState.active || !tourState.playing) return;
  tourState.elapsed = clamp((now - tourState.segmentStart) / 1000, 0, 99);
  updateTourProgress();
  tourState.raf = requestAnimationFrame(tourTick);
}

function beginTourTimer() {
  clearTourTimers();
  if (!tourState.active || !tourState.playing) return;
  tourState.segmentStart = performance.now() - (tourState.elapsed || 0) * 1000;
  tourState.raf = requestAnimationFrame(tourTick);
  const remain = Math.max(120, (tourState.duration - tourState.elapsed * 1000));
  const fire = () => {
    tourState.timer = null;
    if (!tourState.active || !tourState.playing) return;
    // 低帧率设备上等待镜头到位再推进，避免讲解与镜头脱节
    if (scene?.tween) {
      tourState.timer = window.setTimeout(fire, 420);
      return;
    }
    if (tourState.index < tourStops.length - 1) tourGo(tourState.index + 1);
    else exitTour({ reset: true });
  };
  tourState.timer = window.setTimeout(fire, remain);
}

function goToTourStop(i, { fly = true } = {}) {
  const lm = tourStops[i];
  if (!lm) return;
  tourState.index = i;
  tourState.elapsed = 0;
  tourState.pausedElapsed = 0;
  scene?.setSelected(lm.id);
  updateTourCard();
  if (fly) scene?.flyToView(lm.id, { duration: 2500 });
  window.setTimeout(() => {
    if (tourState.active) beginTourTimer();
  }, 80);
}

function tourGo(i) {
  if (!tourState.active) return;
  tourState.playing = true;
  goToTourStop(clamp(i, 0, tourStops.length - 1));
}

function pauseTour() {
  if (!tourState.active) return;
  tourState.playing = false;
  tourState.pausedElapsed = tourState.elapsed;
  clearTourTimers();
  updateTourToggle();
  updateTourProgress();
}

function resumeTour() {
  if (!tourState.active) return;
  tourState.playing = true;
  tourState.segmentStart = performance.now() - (tourState.pausedElapsed ?? tourState.elapsed) * 1000;
  tourState.elapsed = tourState.pausedElapsed ?? tourState.elapsed;
  updateTourToggle();
  beginTourTimer();
}

function startTour() {
  if (!scene || !tourStops.length) return;
  hideTooltip();
  if (tourState.active) {
    tourGo(0);
    return;
  }
  closeDetail();
  closeAtlas({ restoreNav: false });
  closeAbout({ restoreNav: false });
  closeOps({ restoreNav: false });
  setAutoRotate(false);
  tourState.active = true;
  tourState.playing = true;
  tourState.index = 0;
  tourState.elapsed = 0;
  tourState.pausedElapsed = 0;
  document.body.classList.add('is-touring');
  tourUI.hidden = false;
  setNavActive('tour');
  hideHint();
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
  buildTourDots();
  goToTourStop(0);
  tourUI.classList.remove('is-entering');
  void tourUI.offsetWidth;
  tourUI.classList.add('is-entering');
}

function exitTour({ reset = false, silent = false } = {}) {
  if (!tourState.active && tourUI.hidden) return;
  clearTourTimers();
  tourState.active = false;
  tourState.playing = true;
  tourState.elapsed = 0;
  document.body.classList.remove('is-touring');
  tourUI.hidden = true;
  tourUI.classList.remove('is-entering');
  scene?.setSelected(selectedId || null);
  if (reset && scene) {
    setAutoRotate(false);
    scene.resetView({ duration: 1500 });
  }
  if (!silent) {
    setNavActive('overview');
    updateTourProgress();
  }
}

$('#tour-toggle').addEventListener('click', () => {
  if (!tourState.active) return;
  if (tourState.playing) pauseTour();
  else resumeTour();
});
$('#tour-prev').addEventListener('click', () => {
  if (!tourState.active) return;
  if (tourState.index > 0) {
    tourState.playing = true;
    goToTourStop(tourState.index - 1);
  }
});
$('#tour-next').addEventListener('click', () => {
  if (!tourState.active) return;
  if (tourState.index < tourStops.length - 1) {
    tourState.playing = true;
    goToTourStop(tourState.index + 1);
  } else {
    exitTour({ reset: true });
  }
});
$('#tour-exit').addEventListener('click', () => exitTour({ reset: true }));

/* ==================================================================== */
/*  Atlas modal                                                         */
/* ==================================================================== */

function categorySlug(cat) {
  return (CATEGORY_META[cat] || CATEGORY_META['生活服务']).slug;
}

function buildAtlas() {
  if (atlasBuilt) return;
  atlasBuilt = true;
  const spots = $('#atlas-spots');
  const list = $('#atlas-list');
  spots.replaceChildren();
  list.replaceChildren();

  for (const lm of allLandmarks) {
    const v = lm.view;
    if (!v?.atlas) continue;
    const spot = el('button', 'atlas__spot');
    spot.type = 'button';
    spot.dataset.id = lm.id;
    spot.dataset.cat = lm.cat;
    spot.style.left = `${v.atlas.x}%`;
    spot.style.top = `${v.atlas.y}%`;
    spot.setAttribute('aria-label', `${lm.name}，点击在三维场景中定位`);
    const dot = el('span', 'atlas__spot-dot', pad2(lm.rank));
    const tip = el('span', 'atlas__spot-tip', lm.name);
    spot.append(dot, tip);
    spots.append(spot);

    const item = el('button', 'atlas__item');
    item.type = 'button';
    item.dataset.id = lm.id;
    item.append(el('span', 'atlas__item-num', pad2(lm.rank)));
    const main = el('span', 'atlas__item-main');
    main.append(el('span', 'atlas__item-name', lm.name));
    main.append(el('span', 'atlas__item-meta', lm.category));
    item.append(main);
    item.append(svgIcon('chevron', 'icon atlas__item-arrow'));
    list.append(item);
  }

  const activate = (e) => {
    const target = e.target.closest('[data-id]');
    if (!target) return;
    selectLandmark(target.dataset.id);
  };
  spots.addEventListener('click', activate);
  list.addEventListener('click', activate);
}

function updateAtlasFocus(id) {
  if (!atlasBuilt) return;
  const active = id || null;
  for (const node of $$('.atlas__spot, .atlas__item')) {
    const on = node.dataset.id === active;
    node.classList.toggle('is-active', on);
    if (on) {
      node.setAttribute('aria-current', 'true');
      if (node.classList.contains('atlas__item')) node.scrollIntoView({ block: 'nearest' });
    } else {
      node.removeAttribute('aria-current');
    }
  }
}

function openAtlas(focusId = selectedId) {
  buildAtlas();
  hideTooltip();
  if (tourState.active) exitTour({ silent: true });
  closeOps({ restoreNav: false });
  closeAbout({ restoreNav: false });
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
  atlasModal.hidden = false;
  document.body.classList.add('modal-open');
  setNavActive('atlas');
  updateAtlasFocus(focusId);
  hideHint();
  requestAnimationFrame(() => {
    $('[data-close-atlas]', atlasModal)?.focus({ preventScroll: true });
  });
}

function closeAtlas({ restoreNav = true } = {}) {
  if (atlasModal.hidden) return;
  atlasModal.hidden = true;
  if (aboutModal.hidden) document.body.classList.remove('modal-open');
  if (restoreNav) setNavActive('overview');
}

$('[data-close-atlas]', atlasModal).addEventListener('click', () => closeAtlas());
$('#atlas-full-link').addEventListener('click', () => {
  window.open('https://www.sdfmu.edu.cn/yingxin/images/campus_map2.jpg', '_blank', 'noopener,noreferrer');
});

/* ==================================================================== */
/*  About modal                                                         */
/* ==================================================================== */

function buildAbout() {
  if (aboutBuilt) return;
  aboutBuilt = true;
  $('#about-disclaimer').textContent = content.meta?.disclaimer || '';
  $('#about-source-count').textContent = `${content.sources.length} SOURCES`;
  const list = $('#about-sources');
  list.replaceChildren();
  content.sources.forEach((s, i) => {
    const li = el('li', 'source-item');
    li.append(el('span', 'source-item__num', pad2(i + 1)));
    const main = el('div', 'source-item__main');
    const a = el('a', 'source-item__title', s.title);
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    main.append(a);
    const meta = [s.publisher, s.date, s.accessed ? `访问 ${s.accessed}` : ''].filter(Boolean).join(' · ');
    main.append(el('span', 'source-item__meta', meta));
    li.append(main);
    list.append(li);
  });
}

function openAbout() {
  buildAbout();
  hideTooltip();
  if (tourState.active) exitTour({ silent: true });
  closeOps({ restoreNav: false });
  closeAtlas({ restoreNav: false });
  if (isMobile()) {
    explorer.classList.remove('is-open');
    syncExplorerFab();
  }
  aboutModal.hidden = false;
  document.body.classList.add('modal-open');
  setNavActive('about');
  hideHint();
  requestAnimationFrame(() => {
    $('[data-close-about]', aboutModal)?.focus({ preventScroll: true });
  });
}

function closeAbout({ restoreNav = true } = {}) {
  if (aboutModal.hidden) return;
  aboutModal.hidden = true;
  if (atlasModal.hidden) document.body.classList.remove('modal-open');
  if (restoreNav) setNavActive('overview');
}

$('[data-close-about]', aboutModal).addEventListener('click', () => closeAbout());

atlasModal.addEventListener('click', (e) => {
  if (e.target === atlasModal) closeAtlas();
});
aboutModal.addEventListener('click', (e) => {
  if (e.target === aboutModal) closeAbout();
});

/* ==================================================================== */
/*  Explorer open / collapse                                            */
/* ==================================================================== */

function isMobile() {
  return window.matchMedia('(max-width: 720px)').matches;
}

function syncExplorerFab() {
  if (!explorerFab) return;
  const mobile = isMobile();
  const collapsed = document.body.classList.contains('explorer-collapsed');
  const mobileOpen = explorer.classList.contains('is-open');
  const show = mobile ? !mobileOpen : collapsed;
  explorerFab.style.display = show ? 'flex' : 'none';
  explorerFab.setAttribute('aria-expanded', String(show));
}

function setExplorerOpen(open) {
  if (open) {
    explorer.classList.add('is-open');
    document.body.classList.remove('explorer-collapsed');
  } else {
    explorer.classList.remove('is-open');
    if (!isMobile()) document.body.classList.add('explorer-collapsed');
  }
  syncExplorerFab();
}

$('#explorer-collapse').addEventListener('click', () => setExplorerOpen(false));
explorerFab.addEventListener('click', () => {
  setExplorerOpen(true);
  window.setTimeout(() => poiSearch.focus({ preventScroll: true }), 80);
});

/* ==================================================================== */
/*  Top navigation                                                      */
/* ==================================================================== */

$('.topnav').addEventListener('click', (e) => {
  const btn = e.target.closest('.topnav__item');
  if (!btn) return;
  const nav = btn.dataset.nav;
  if (nav === 'overview') goOverview();
  else if (nav === 'tour') startTour();
  else if (nav === 'ops') {
    if (opsPanel) closeOps();
    else openOps();
  } else if (nav === 'atlas') {
    if (!atlasModal.hidden) closeAtlas();
    else openAtlas();
  } else if (nav === 'about') {
    if (!aboutModal.hidden) closeAbout();
    else openAbout();
  }
});

$('#brand-home').addEventListener('click', (e) => {
  e.preventDefault();
  goOverview();
});

/* ==================================================================== */
/*  View controls                                                       */
/* ==================================================================== */

$('#btn-zoom-in').addEventListener('click', () => { scene?.zoomBy(0.8); hideHint(); });
$('#btn-zoom-out').addEventListener('click', () => { scene?.zoomBy(1.25); hideHint(); });
$('#btn-reset').addEventListener('click', resetCameraOnly);
$('#btn-overview').addEventListener('click', goOverview);
$('#compass-btn').addEventListener('click', () => {
  if (!scene) return;
  setAutoRotate(false);
  const id = selectedId;
  scene.flyNorth({ duration: 1500 });
  if (id) scene.setSelected(id);
  hideHint();
});
$('#btn-orbit').addEventListener('click', () => {
  if (autoRotate) setAutoRotate(false);
  else {
    setAutoRotate(true);
    hideHint();
  }
});
$('#btn-fullscreen').addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch (e) {
    /* fullscreen is optional */
  }
});
document.addEventListener('fullscreenchange', () => {
  const btn = $('#btn-fullscreen');
  const on = !!document.fullscreenElement;
  btn.setAttribute('aria-label', on ? '退出全屏' : '全屏');
  btn.title = on ? '退出全屏' : '全屏';
});

$('#brief-live').addEventListener('click', () => {
  openOps();
});

/* ==================================================================== */
/*  Shortcuts                                                           */
/* ==================================================================== */

window.addEventListener('keydown', (e) => {
  const target = e.target;
  const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

  if (e.key === 'Escape') {
    if (!atlasModal.hidden) { closeAtlas(); return; }
    if (!aboutModal.hidden) { closeAbout(); return; }
    if (opsPanel) { closeOps(); return; }
    if (tourState.active) { exitTour({ reset: true }); return; }
    if (!detailEl.hidden) { closeDetail(); return; }
    if (isMobile() && explorer.classList.contains('is-open')) { setExplorerOpen(false); return; }
    if (typing && target === poiSearch && poiSearch.value) {
      poiSearch.value = '';
      searchQuery = '';
      renderList();
      return;
    }
    return;
  }

  if (typing) return;

  if (e.key === '/') {
    e.preventDefault();
    if (isMobile()) setExplorerOpen(true);
    else if (document.body.classList.contains('explorer-collapsed')) setExplorerOpen(true);
    poiSearch.focus();
    poiSearch.select?.();
    return;
  }

  if (!atlasModal.hidden || !aboutModal.hidden || opsPanel) {
    return;
  }

  if (tourState.active) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (tourState.index < tourStops.length - 1) goToTourStop(tourState.index + 1);
      else exitTour({ reset: true });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (tourState.index > 0) goToTourStop(tourState.index - 1);
    } else if (e.key === ' ') {
      e.preventDefault();
      if (tourState.playing) pauseTour();
      else resumeTour();
    }
    return;
  }

  if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    resetCameraOnly();
  }
});

/* ==================================================================== */
/*  Misc events                                                         */
/* ==================================================================== */

window.addEventListener('resize', () => {
  syncExplorerFab();
});

document.addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('.scene-canvas') || e.target.closest?.('.labels-root')) {
    hideHint();
    if (e.target.closest?.('.scene-canvas')) hideTooltip();
  }
}, { passive: true });

window.addEventListener('wheel', (e) => {
  if (e.target.closest?.('.scene-container')) {
    hideHint();
    hideTooltip();
  }
}, { passive: true });

/* ==================================================================== */
/*  Boot                                                                */
/* ==================================================================== */

setLoaderStatus('正在构建三维校园场景…');
buildAbout();
buildChips();
renderList();
buildTourDots();
syncLayerUi();
updateTimeUi(16.35);
updateClock();
window.setInterval(updateClock, 1000);
syncExplorerFab();

if (initScene()) {
  buildLabels();
  scene.setTime(16.35);
  scene.setOverlay(false);
  scene.setBuildingsPickable(true);
  scene.setSelected(null);
  updateClock();
  // 便捷调试 / 自动化验证入口（不影响常规交互）
  window.__campusTwin = {
    scene,
    selectLandmark,
    openOps,
    closeOps,
    openAtlas,
    closeAtlas,
    startTour,
    exitTour,
    goOverview,
    showDetail: (id) => selectLandmark(id),
    // Blender 交接导出（按需懒加载，不影响页面首屏体积）
    exportGlb: async (options = {}) => {
      const mod = await import('./scene/exportGlb.js');
      return mod.exportCampusGlb(scene, options);
    },
    exportTreeCsv: async () => {
      const mod = await import('./scene/exportGlb.js');
      return mod.exportTreeCsv(scene);
    },
  };
  // progress copy
  window.setTimeout(() => setLoaderStatus('正在加载地标与导览数据…'), 420);
  window.setTimeout(() => setLoaderStatus('正在点亮校园晨昏与灯火…'), 1050);
} else {
  // keep loader error visible
}
