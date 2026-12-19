import './operations.css';

/* ============================================================================
 * 山一大 · 长城路校区数字孪生 —— 运行态势侧边抽屉（Operation Twin）
 * ----------------------------------------------------------------------------
 * 纯 DOM + SVG + CSS 实现，无第三方依赖、无网络请求、无外部字体 / 图片。
 *
 * 用法：
 *   import { createOperationsPanel } from './operations.js';
 *   const panel = createOperationsPanel({
 *     onClose: () => { ... },              // 点击关闭按钮 / 面板内按 Esc
 *     onFocus: (landmarkId) => { ... },    // 点击事件或分区的“定位”
 *     onOverlayChange: (enabled) => { ... } // “三维场景数据叠加”开关，默认 true
 *   });
 *   document.body.appendChild(panel);
 *   // 关闭：panel.remove()（MutationObserver 会自动回收全部定时器 / 观察器）
 *   // 也可显式：panel.__destroy()（回收并移除节点）
 *
 * 数据说明：全部指标由本地确定性种子（按日期）推导，属于前端模拟推演，
 * 不代表学校真实运行数据；面板内已多处标注“演示数据 / 非实时接入”。
 * ========================================================================== */

let panelSeq = 0;

const pad2 = (n) => String(n).padStart(2, '0');
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const RM_QUERY = '(prefers-reduced-motion: reduce)';
const HOVER_QUERY = '(hover: hover)';

function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(RM_QUERY).matches;
  } catch (_) {
    return false;
  }
}

function formatInt(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatNumber(value, decimals = 0) {
  return decimals > 0 ? Number(value).toFixed(decimals) : formatInt(value);
}

function formatDateKey(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateLabel(d) {
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${WEEKDAYS[d.getDay()]}`;
}

function formatTime(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function formatHM(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function isoLocal(d) {
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${formatTime(d)}${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

/* ------------------------------ 确定性随机 ------------------------------ */

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return h >>> 0;
}

function unit(str) {
  return hashString(str) / 4294967296;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rng) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ------------------------------ 图标（内联 SVG） ------------------------------ */

const ICONS = {
  people: '<path d="M16 20v-1.7a3.3 3.3 0 0 0-3.3-3.3H7.3A3.3 3.3 0 0 0 4 18.3V20"/><circle cx="10" cy="7.6" r="3.2"/><path d="M20 20v-1.5a3.3 3.3 0 0 0-2.5-3.2"/><path d="M15 4.6a3.2 3.2 0 0 1 0 6"/>',
  bolt: '<path d="M13 2.5 4.5 13.6h6.1L10 21.5l8.8-11.4h-6.2z"/>',
  classroom: '<rect x="3" y="4.5" width="18" height="11.5" rx="1.4"/><path d="M8 20h8M12 16v4"/><path d="m7.5 12.6 2.6-2.6 2.4 2 3.4-3.6"/>',
  shield: '<path d="M12 2.8 19.3 5.7v5.5c0 4.5-3 8.1-7.3 9.4-4.3-1.3-7.3-4.9-7.3-9.4V5.7z"/><path d="m9 11.9 2.1 2.1 4.1-4.3"/>',
  flow: '<path d="M3.5 17.5 9 12l4 3.8 7.5-8"/><path d="M15.5 7.8h5v5"/>',
  leaf: '<path d="M4.5 19.5c0-8.4 5.3-13.6 14.8-14.6.4 9.6-4.7 15-14.8 14.6z"/><path d="M4.8 19.2c3-5 7.2-8.2 11.4-9.4"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="1.6"/><path d="M9.5 3.2v3.8M14.5 3.2v3.8M9.5 17v3.8M14.5 17v3.8M3.2 9.5H7M3.2 14.5H7M17 9.5h3.8M17 14.5h3.8"/><rect x="10.2" y="10.2" width="3.6" height="3.6" rx=".5"/>',
  alert: '<path d="M12 3.8 21 19.6H3z"/><path d="M12 9.8v4.2"/><circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none"/>',
  locate: '<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><path d="M12 2.5v3.6M12 17.9v3.6M2.5 12h3.6M17.9 12h3.6"/>',
  droplet: '<path d="M12 3.2c3.4 4.2 5.7 7 5.7 10.3a5.7 5.7 0 0 1-11.4 0C6.3 10.2 8.6 7.4 12 3.2z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/>',
  plug: '<path d="M9 3v4.5M15 3v4.5"/><path d="M6.2 7.5h11.6v4.1a5.8 5.8 0 0 1-11.6 0z"/><path d="M12 17.4V21"/>',
  close: '<path d="M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7"/>',
};

function icon(name) {
  return `<svg class="ops-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

const EMBLEM_SVG = `
<svg class="ops-emblem" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
  <circle class="ops-emblem__ring" cx="22" cy="22" r="20.6"/>
  <circle class="ops-emblem__ring ops-emblem__ring--inner" cx="22" cy="22" r="17.2"/>
  <circle class="ops-emblem__sun" cx="30.6" cy="11.6" r="2.3"/>
  <path class="ops-emblem__mount" d="M10.6 29.4 17.4 18l3.9 5.8 3.1-4.5 7.9 10.1z"/>
  <path class="ops-emblem__ridge" d="m14.3 29.4 3.2-4.9 2.5 3.6"/>
  <path class="ops-emblem__base" d="M10.5 32.4h23"/>
</svg>`;

const TOPO_SVG = `
<svg class="ops-panel__topo" viewBox="0 0 720 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <g class="ops-panel__topo-gold">
    <path d="M404 32C474 2 612 8 722 64"/>
    <path d="M420 64C490 32 606 40 722 102"/>
    <path d="M440 100C506 68 602 76 722 146"/>
    <path d="M468 142C526 110 598 116 722 194"/>
    <path d="M504 190C554 160 606 164 722 246"/>
    <path d="M550 242C590 218 630 220 722 298"/>
    <path d="M300 900C250 862 200 842 120 838C64 836 28 848 0 868"/>
    <path d="M340 900C286 850 220 812 128 802C66 795 26 810 0 830"/>
    <path d="M382 900C320 836 240 776 136 762C70 753 28 774 0 792"/>
    <path d="M430 900C360 820 258 738 146 722C84 713 38 730 0 750"/>
    <path d="M486 900C404 802 280 698 158 680C92 671 44 686 0 706"/>
  </g>
  <g class="ops-panel__topo-jade">
    <path d="M0 560C70 540 130 552 196 596"/>
    <path d="M0 600C62 582 116 592 172 630"/>
    <path d="M596 842C640 818 684 822 720 852"/>
  </g>
</svg>`;

/* ------------------------------ 模拟数据模型 ------------------------------ */

/**
 * 六个分区的容量与逐时拥挤度（0–1），按当前时刻线性插值。
 * 所有数值均为演示用模拟值，不对应真实客流。
 */
const ZONE_DEFS = [
  {
    id: 'library',
    name: '图书馆',
    en: 'LIBRARY',
    capacity: 3600,
    occ: [0.02, 0.01, 0.01, 0.01, 0.01, 0.02, 0.05, 0.14, 0.32, 0.48, 0.56, 0.6, 0.8, 0.74, 0.62, 0.58, 0.6, 0.66, 0.72, 0.84, 0.86, 0.78, 0.5, 0.2],
  },
  {
    id: 'teaching-north',
    name: '教学楼北楼',
    en: 'TEACHING N',
    capacity: 4800,
    occ: [0.02, 0.01, 0.01, 0.01, 0.01, 0.01, 0.04, 0.16, 0.55, 0.76, 0.8, 0.78, 0.5, 0.6, 0.78, 0.8, 0.76, 0.62, 0.36, 0.28, 0.28, 0.22, 0.1, 0.04],
  },
  {
    id: 'teaching-south',
    name: '教学楼南楼',
    en: 'TEACHING S',
    capacity: 4200,
    occ: [0.02, 0.01, 0.01, 0.01, 0.01, 0.01, 0.03, 0.12, 0.48, 0.7, 0.74, 0.72, 0.44, 0.55, 0.72, 0.74, 0.7, 0.56, 0.32, 0.24, 0.24, 0.18, 0.08, 0.03],
  },
  {
    id: 'stadium',
    name: '体育场',
    en: 'STADIUM',
    capacity: 3500,
    occ: [0.01, 0.01, 0.01, 0.01, 0.01, 0.03, 0.1, 0.12, 0.05, 0.03, 0.02, 0.02, 0.04, 0.04, 0.03, 0.04, 0.12, 0.22, 0.26, 0.22, 0.16, 0.1, 0.04, 0.01],
  },
  {
    id: 'dorm-zone',
    name: '生活区',
    en: 'LIVING ZONE',
    capacity: 6000,
    occ: [0.5, 0.5, 0.5, 0.5, 0.49, 0.46, 0.4, 0.28, 0.2, 0.16, 0.16, 0.2, 0.34, 0.3, 0.22, 0.2, 0.22, 0.28, 0.4, 0.42, 0.44, 0.46, 0.48, 0.5],
  },
  {
    id: 'admin-office',
    name: '行政办公楼',
    en: 'ADMIN OFFICE',
    capacity: 700,
    occ: [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.03, 0.08, 0.32, 0.5, 0.52, 0.5, 0.38, 0.44, 0.52, 0.54, 0.5, 0.38, 0.18, 0.1, 0.08, 0.06, 0.04, 0.02],
  },
];

const ZONE_NAME = Object.fromEntries(ZONE_DEFS.map((z) => [z.id, z.name]));

/** 事件可能定位到的其他校园地标（由主应用确认支持的 id） */
const EXTRA_LANDMARKS = {
  'tongli-bridge': '同力桥 · 汇源湖',
  'wenyuan-plaza': '文源广场',
  'east-gate': '东门',
  'xiangshan-park': '香山公园',
  'medicinal-garden': '药用植物园',
};

const LANDMARK_NAME = { ...ZONE_NAME, ...EXTRA_LANDMARKS };

const ZONE_STATUS = {
  calm: { label: '舒适' },
  mid: { label: '适中' },
  busy: { label: '繁忙' },
};

/** 教室使用率逐时曲线（0–1，对应 214 间教室） */
const CLASSROOM_CURVE = [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.04, 0.16, 0.48, 0.7, 0.76, 0.74, 0.46, 0.58, 0.74, 0.78, 0.72, 0.58, 0.34, 0.26, 0.24, 0.16, 0.08, 0.03, 0.02];
/** 今日用电累计占比（0–24 时） */
const ELEC_CURVE = [0, 0.012, 0.025, 0.036, 0.046, 0.055, 0.068, 0.095, 0.13, 0.175, 0.22, 0.265, 0.305, 0.345, 0.385, 0.425, 0.465, 0.51, 0.56, 0.62, 0.69, 0.76, 0.82, 0.87, 1];
/** 今日用水累计占比（0–24 时） */
const WATER_CURVE = [0, 0.008, 0.014, 0.018, 0.022, 0.03, 0.045, 0.07, 0.105, 0.15, 0.195, 0.24, 0.29, 0.33, 0.37, 0.41, 0.45, 0.5, 0.55, 0.61, 0.67, 0.73, 0.79, 0.845, 1];
/** 充电桩占用率逐时曲线（0–1，共 24 枪） */
const CHARGE_CURVE = [0.18, 0.16, 0.15, 0.15, 0.17, 0.2, 0.26, 0.34, 0.42, 0.52, 0.58, 0.6, 0.56, 0.52, 0.48, 0.46, 0.5, 0.58, 0.68, 0.74, 0.7, 0.6, 0.48, 0.34, 0.18];

function interpCurve(curve, hour) {
  const h = clampNum(hour, 0, 24);
  const i = Math.min(curve.length - 2, Math.floor(h));
  const f = h - i;
  return curve[i] * (1 - f) + curve[i + 1] * f;
}

function occAt(zone, hour) {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.floor(h);
  const j = (i + 1) % 24;
  const f = h - i;
  return zone.occ[i] * (1 - f) + zone.occ[j] * f;
}

function zoneJitter(dateKey, zoneId, hour) {
  const h = ((hour % 24) + 24) % 24;
  return 1 + (unit(`${dateKey}|zone|${zoneId}|${h}`) - 0.5) * 0.1;
}

/** 某分区在整点 h 的模拟人数（h 取 0–24；24 时与 0 时相同） */
function zonePeopleAtHour(zone, hour, dateKey) {
  const h = ((hour % 24) + 24) % 24;
  return Math.round(zone.capacity * zone.occ[h] * zoneJitter(dateKey, zone.id, h));
}

/** 某分区在任意时刻的模拟人数（相邻整点之间线性插值） */
function zonePeopleAt(zone, hour, dateKey) {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.floor(h);
  const j = (i + 1) % 24;
  const f = h - i;
  const raw = zone.capacity * (
    zone.occ[i] * zoneJitter(dateKey, zone.id, i) * (1 - f) +
    zone.occ[j] * zoneJitter(dateKey, zone.id, j) * f
  );
  return Math.round(raw);
}

function inCampusAt(hour, dateKey) {
  return ZONE_DEFS.reduce((sum, zone) => sum + zonePeopleAt(zone, hour, dateKey), 0);
}

function inCampusAtHour(hour, dateKey) {
  return ZONE_DEFS.reduce((sum, zone) => sum + zonePeopleAtHour(zone, hour, dateKey), 0);
}

/* ------------------------------ 模拟事件流 ------------------------------ */

const TYPE_META = {
  flow: { label: '客流', icon: 'flow' },
  energy: { label: '能耗', icon: 'bolt' },
  env: { label: '环境', icon: 'leaf' },
  facility: { label: '设备', icon: 'cpu' },
  security: { label: '安防', icon: 'shield' },
  alert: { label: '告警', icon: 'alert' },
};

/**
 * 事件模板。when 取时段键：dawn 5–8 / morning 8–11 / noon 11–14 /
 * afternoon 14–17 / dusk 17–19 / evening 19–22 / night 22–5 / any 全天。
 * featured 模板会在对应时段优先出现在初始事件流中；所有内容均为模拟情景。
 */
const EVENT_TEMPLATES = [
  // 图书馆
  { type: 'flow', target: 'library', text: '图书馆入馆客流达到午间峰值', when: ['noon'], featured: true },
  { type: 'flow', target: 'library', text: '图书馆晚间自习区入座率超过 80%', when: ['evening'] },
  { type: 'flow', target: 'library', text: '图书馆早间入馆客流开始回升', when: ['dawn', 'morning'] },
  { type: 'facility', target: 'library', text: '图书馆东门闸机通行恢复正常', when: ['any'] },
  { type: 'env', target: 'library', text: '图书馆阅览区空气质量保持“优”', when: ['any'] },
  { type: 'alert', target: 'library', text: '图书馆二层自助借还机离线待复核', when: ['any'] },
  { type: 'energy', target: 'library', text: '图书馆空调系统切换至晚间节能模式', when: ['evening', 'night'] },
  { type: 'security', target: 'library', text: '图书馆消防通道巡检正常', when: ['any'] },
  // 教学楼北楼
  { type: 'flow', target: 'teaching-north', text: '教学楼北楼课间换场人流短时集中', when: ['morning', 'afternoon'] },
  { type: 'flow', target: 'teaching-north', text: '教学楼北楼午间下课人流开始疏散', when: ['noon'], featured: true },
  { type: 'energy', target: 'teaching-north', text: '教学楼北楼照明回路按课表分区断电', when: ['morning', 'noon', 'afternoon', 'evening'] },
  { type: 'facility', target: 'teaching-north', text: '教学楼北楼空调群控切换至节能模式', when: ['any'] },
  { type: 'env', target: 'teaching-north', text: '教学楼北楼直饮水水质抽检合格', when: ['any'] },
  { type: 'alert', target: 'teaching-north', text: '教学楼北楼 3 层烟感点位待现场复核', when: ['any'] },
  // 教学楼南楼
  { type: 'flow', target: 'teaching-south', text: '教学楼南楼午间下课人流开始疏散', when: ['noon'] },
  { type: 'energy', target: 'teaching-south', text: '教学楼南楼照明回路按课表分区断电', when: ['morning', 'noon', 'afternoon', 'evening'] },
  { type: 'facility', target: 'teaching-south', text: '教学楼南楼 2 号电梯完成例行维保', when: ['any'] },
  { type: 'facility', target: 'teaching-south', text: '教学楼南楼多媒体教室设备在线率 99%', when: ['morning', 'afternoon'], featured: true },
  { type: 'security', target: 'teaching-south', text: '教学楼南楼东门闸机通行恢复正常', when: ['any'] },
  { type: 'env', target: 'teaching-south', text: '教学楼南楼室内 CO₂ 浓度处于舒适区间', when: ['morning', 'afternoon'] },
  // 体育场
  { type: 'facility', target: 'stadium', text: '体育场照明按日落时间开启', when: ['dusk', 'evening'], featured: true },
  { type: 'flow', target: 'stadium', text: '体育场看台散场客流逐步回落', when: ['evening'] },
  { type: 'facility', target: 'stadium', text: '体育场草坪喷灌完成本轮作业', when: ['dawn', 'morning'] },
  { type: 'flow', target: 'stadium', text: '体育场晨练人流开始聚集', when: ['dawn'] },
  { type: 'facility', target: 'stadium', text: '体育场夜间照明分区减半运行', when: ['night'] },
  { type: 'env', target: 'stadium', text: '体育场周边噪声监测值处于正常范围', when: ['any'] },
  // 生活区
  { type: 'facility', target: 'dorm-zone', text: '生活区二次供水泵房压力平稳', when: ['any'] },
  { type: 'energy', target: 'dorm-zone', text: '生活区 3 号配电房负载率处于正常区间', when: ['any'] },
  { type: 'flow', target: 'dorm-zone', text: '生活区食堂进入午餐高峰时段', when: ['noon'] },
  { type: 'flow', target: 'dorm-zone', text: '生活区晚间归寝人流开始上升', when: ['evening', 'night'] },
  { type: 'security', target: 'dorm-zone', text: '生活区门禁系统完成晚高峰通行核验', when: ['evening'] },
  { type: 'env', target: 'dorm-zone', text: '生活区垃圾清运与消杀作业完成', when: ['morning', 'noon'] },
  // 行政办公楼
  { type: 'flow', target: 'admin-office', text: '行政办公楼早高峰通行核验完成', when: ['morning'] },
  { type: 'security', target: 'admin-office', text: '行政办公楼消防通道巡检正常', when: ['any'] },
  { type: 'facility', target: 'admin-office', text: '行政办公楼会议室预约系统同步完成', when: ['morning', 'afternoon'] },
  { type: 'energy', target: 'admin-office', text: '行政办公楼照明进入午间节能时段', when: ['noon'] },
  { type: 'env', target: 'admin-office', text: '行政办公楼室内 PM2.5 浓度保持优良', when: ['any'] },
  { type: 'flow', target: 'admin-office', text: '行政办公楼下班时段人流陆续离楼', when: ['dusk', 'evening'] },
  // 同力桥 · 汇源湖（定位 id：tongli-bridge）
  { type: 'env', target: 'tongli-bridge', text: '汇源湖水位监测正常', when: ['any'], featured: true },
  { type: 'security', target: 'tongli-bridge', text: '同力桥桥面照明与护栏巡检正常', when: ['any'] },
  { type: 'flow', target: 'tongli-bridge', text: '同力桥午后通行人流平稳', when: ['afternoon', 'dusk'] },
  { type: 'env', target: 'tongli-bridge', text: '汇源湖补水阀切换至自动模式', when: ['dawn', 'morning'] },
  { type: 'flow', target: 'east-gate', text: '东门早高峰入校车流总体平稳', when: ['morning', 'dawn'] },
  { type: 'security', target: 'east-gate', text: '东门访客预约核验通道运行正常', when: ['any'] },
  { type: 'facility', target: 'wenyuan-plaza', text: '文源广场夜间照明按时开启', when: ['dusk', 'evening', 'night'] },
  { type: 'env', target: 'xiangshan-park', text: '香山公园林区火险巡查正常', when: ['any'] },
  { type: 'facility', target: 'medicinal-garden', text: '药用植物园滴灌系统自动运行', when: ['dawn', 'morning', 'afternoon'] },
];

function getPeriod(hour) {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19) return 'dusk';
  if (hour >= 19 && hour < 22) return 'evening';
  return 'night';
}

function templateMatches(tpl, period) {
  return tpl.when.includes('any') || tpl.when.includes(period);
}

/* ------------------------------ SVG 工具 ------------------------------ */

function fixed(n) {
  return Number(n).toFixed(2);
}

/** Catmull-Rom → 三次贝塞尔，得到平滑但不过冲的折线路径 */
function smoothPath(points) {
  if (!points || !points.length) return '';
  if (points.length === 1) return `M ${fixed(points[0].x)} ${fixed(points[0].y)}`;
  let d = `M ${fixed(points[0].x)} ${fixed(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = clampNum(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x);
    const c2x = clampNum(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x);
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${fixed(c1x)} ${fixed(c1y)} ${fixed(c2x)} ${fixed(c2y)} ${fixed(p2.x)} ${fixed(p2.y)}`;
  }
  return d;
}

const Y_STEPS = [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000];

function niceYScale(maxValue) {
  const padded = Math.max(maxValue * 1.06, 100);
  const rough = padded / 4;
  let step = Y_STEPS[Y_STEPS.length - 1];
  for (const candidate of Y_STEPS) {
    if (candidate >= rough) {
      step = candidate;
      break;
    }
  }
  let yMax = Math.ceil(padded / step) * step;
  if (yMax / step < 3) yMax = step * 3;
  return { step, yMax };
}

function axisLabel(value) {
  if (value === 0) return '0';
  if (value >= 1000) {
    const k = value / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(value);
}

function deltaHtml(value, unit, toneClass = '') {
  const up = value >= 0;
  const sign = up ? '+' : '−';
  return `<span class="ops-delta ops-delta--${up ? 'up' : 'down'} ${toneClass}"><i class="ops-delta__arrow" aria-hidden="true"></i>${sign}${Math.abs(value).toFixed(1)}${unit}</span>`;
}

/* ============================================================================
 * 工厂函数
 * ========================================================================== */

export function createOperationsPanel(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const onClose = typeof opts.onClose === 'function' ? opts.onClose : null;
  const onFocus = typeof opts.onFocus === 'function' ? opts.onFocus : null;
  const onOverlayChange = typeof opts.onOverlayChange === 'function' ? opts.onOverlayChange : null;

  function safeCall(fn, ...args) {
    if (typeof fn !== 'function') return;
    try {
      fn(...args);
    } catch (err) {
      // 回调异常不应中断面板自身计时 / 清理逻辑
      if (typeof console !== 'undefined' && console.error) {
        console.error('[operations-panel] 回调执行出错：', err);
      }
    }
  }

  const uid = `ops${(panelSeq += 1)}`;
  const now = new Date();
  const dateKey = formatDateKey(now);
  const hourNow = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const daySeed = hashString(`${dateKey}|SDFMU-CHANGCHENG-ROAD|operation-twin|v1`);
  const dayRng = mulberry32(daySeed);
  const initialEventRng = mulberry32(daySeed ^ 0x9e3779b9);
  const streamRng = mulberry32(daySeed ^ 0x51ed270b);

  /* ------------------------------ 数据计算 ------------------------------ */

  // 分区人数、拥挤度与状态
  const zones = ZONE_DEFS.map((zone, index) => {
    const people = zonePeopleAt(zone, hourNow, dateKey);
    const rawPercent = clampNum((people / zone.capacity) * 100, 0, 100);
    const percent = Math.round(rawPercent);
    const status = percent >= 70 ? 'busy' : percent >= 45 ? 'mid' : 'calm';
    return { ...zone, index, people, rawPercent, percent, status };
  });
  const inCampus = zones.reduce((sum, z) => sum + z.people, 0);

  // 24h 人流序列（整点 0–24）
  const trendSeries = [];
  for (let h = 0; h <= 24; h += 1) trendSeries.push(inCampusAtHour(h, dateKey));
  let peakHour = 0;
  let peakValue = trendSeries[0];
  for (let h = 1; h < 24; h += 1) {
    if (trendSeries[h] > peakValue) {
      peakValue = trendSeries[h];
      peakHour = h;
    }
  }

  // KPI 环比 / 状态（确定性随机）
  const inCampusDelta = round1(1.2 + dayRng() * 3.4);
  const energyDelta = round1(-3.6 + dayRng() * 5.0);
  const classroomDelta = round1(-1.8 + dayRng() * 5.2);

  const roomsTotal = 214;
  const roomFactor = 1 + (unit(`${dateKey}|classroom|rate`) - 0.5) * 0.05;
  const roomsInUse = clampNum(Math.round(roomsTotal * interpCurve(CLASSROOM_CURVE, hourNow) * roomFactor), 0, roomsTotal);
  const classroomRate = round1((roomsInUse / roomsTotal) * 100);

  const cameraTotal = 1302;
  const offlineCameras = 4 + Math.floor(dayRng() * 5);
  const onlineCameras = cameraTotal - offlineCameras;
  const securityRate = round1((onlineCameras / cameraTotal) * 100);

  // 能耗与设备
  const elecPlan = 26000;
  const waterPlan = 620;
  const elecRaw = elecPlan * interpCurve(ELEC_CURVE, hourNow) * (1 + (unit(`${dateKey}|energy|elec`) - 0.5) * 0.03);
  const waterRaw = waterPlan * interpCurve(WATER_CURVE, hourNow) * (1 + (unit(`${dateKey}|energy|water`) - 0.5) * 0.04);
  const elecKwh = Math.round(elecRaw);
  const waterM3 = Math.round(waterRaw * 10) / 10;
  const elecPct = clampNum(Math.round((elecRaw / elecPlan) * 100), 0, 100);
  const waterPct = clampNum(Math.round((waterRaw / waterPlan) * 100), 0, 100);
  // 综合能耗 = 用电 + 采暖 / 燃气折算（演示系数 0.14）
  const energyKpi = Math.round(elecRaw * 1.14);

  // 光伏：按当日昼长估算日照窗口，冬季目标低、夏季目标高
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((now - startOfYear) / 86400000) + 1;
  const dayLength = 12 + 2.45 * Math.cos((2 * Math.PI * (dayOfYear - 172)) / 365.25);
  const sunrise = 12 - dayLength / 2;
  const solarProgress = clampNum((hourNow - sunrise) / dayLength, 0, 1);
  const solarCum = (1 - Math.cos(Math.PI * solarProgress)) / 2;
  const solarTarget = Math.round(1400 + 500 * clampNum((dayLength - 9.55) / 4.9, 0, 1));
  const solarRaw = solarTarget * solarCum * (1 + (unit(`${dateKey}|energy|solar`) - 0.5) * 0.05);
  const solarKwh = clampNum(Math.round(solarRaw), 0, solarTarget);
  const solarPct = clampNum(Math.round((solarRaw / solarTarget) * 100), 0, 100);
  const carbonT = (solarKwh * 0.55) / 1000;

  // 充电桩
  const chargingTotal = 24;
  const fastTotal = 8;
  const slowTotal = 16;
  const chargingInUse = clampNum(Math.round(chargingTotal * interpCurve(CHARGE_CURVE, hourNow)), 0, chargingTotal);
  const chargingPct = Math.round((chargingInUse / chargingTotal) * 100);
  const fastInUse = clampNum(Math.round(chargingInUse * 0.45), 0, fastTotal);
  const slowInUse = clampNum(chargingInUse - fastInUse, 0, slowTotal);

  // 环境小条
  const aqi = 30 + Math.floor(dayRng() * 19);
  const aqiLabel = aqi <= 50 ? '优' : '良';
  const lakeLevel = (2.78 + dayRng() * 0.14).toFixed(2);

  // KPI 动画目标
  const kpiTargets = {
    inCampus: { target: inCampus, decimals: 0, delay: 0 },
    energy: { target: energyKpi, decimals: 0, delay: 90 },
    classroom: { target: classroomRate, decimals: 1, delay: 180 },
    security: { target: securityRate, decimals: 1, delay: 270 },
  };

  /* ------------------------------ 构建 DOM ------------------------------ */

  const panel = document.createElement('aside');
  panel.className = 'ops-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', `${uid}-title`);
  panel.setAttribute('aria-describedby', `${uid}-notice`);
  panel.setAttribute('tabindex', '-1');
  panel.setAttribute('data-ops-panel', '');
  panel.dataset.overlay = 'on';

  const zoneRowsHtml = zones.map((zone) => {
    const tag = ZONE_STATUS[zone.status].label;
    const aria = `${zone.name}拥挤度 ${zone.percent}%，${tag}，当前 ${formatInt(zone.people)} 人`;
    return `
      <li class="ops-zone" data-zone="${zone.id}" data-status="${zone.status}" style="--ops-i:${zone.index}">
        <div class="ops-zone__row">
          <span class="ops-zone__name">${zone.name}</span>
          <span class="ops-zone__metrics"><b>${formatInt(zone.people)}</b> 人<i class="ops-zone__sep" aria-hidden="true">·</i><span class="ops-zone__pct">${zone.percent}%</span></span>
          <span class="ops-zone__tag">${tag}</span>
          <button type="button" class="ops-zone__locate" data-focus-id="${zone.id}" aria-label="定位到${zone.name}" title="在地图中定位${zone.name}">${icon('locate')}</button>
        </div>
        <div class="ops-zone__bar" role="progressbar" aria-label="${aria}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${zone.percent}">
          <div class="ops-zone__track"><span class="ops-zone__fill" style="--ops-w:${zone.rawPercent.toFixed(1)}%"></span></div>
          <i class="ops-zone__mark" style="left:70%" aria-hidden="true"></i>
        </div>
      </li>`;
  }).join('');

  const ringLen = 113.1;
  function meterHtml(m) {
    const off = (ringLen * (1 - clampNum(m.pct, 0, 100) / 100)).toFixed(1);
    return `
      <div class="ops-meter" data-tone="${m.tone}">
        <div class="ops-meter__ring">
          <svg viewBox="0 0 44 44" role="img" aria-label="${escapeHtml(m.aria)}">
            <circle class="ops-meter__track" cx="22" cy="22" r="18"/>
            <circle class="ops-meter__arc" cx="22" cy="22" r="18" style="--ops-ring-len:${ringLen};--ops-ring-off:${off};--ops-delay:${m.delay}"/>
            <text class="ops-meter__pct" x="22" y="22" dy="0.36em" text-anchor="middle">${m.pct}%</text>
          </svg>
        </div>
        <div class="ops-meter__main">
          <div class="ops-meter__label"><span class="ops-meter__ico" aria-hidden="true">${icon(m.icon)}</span>${m.label}</div>
          <div class="ops-meter__value">
            <span class="ops-meter__num">${m.value}</span><small>${m.unit}</small>
            <span class="ops-meter__sub">${m.sub}</span>
          </div>
        </div>
      </div>`;
  }

  const metersHtml = [
    {
      tone: 'jade', icon: 'droplet', label: '今日用水', value: waterM3.toFixed(1), unit: 'm³',
      sub: `日计划 ${formatInt(waterPlan)} m³`, pct: waterPct, delay: 0,
      aria: `今日用水：日计划进度 ${waterPct}%，已用 ${waterM3.toFixed(1)} 立方米，日计划 ${waterPlan} 立方米`,
    },
    {
      tone: 'gold', icon: 'bolt', label: '今日用电', value: formatInt(elecKwh), unit: 'kWh',
      sub: `日计划 ${formatInt(elecPlan)} kWh`, pct: elecPct, delay: 1,
      aria: `今日用电：日计划进度 ${elecPct}%，已用 ${elecKwh} 千瓦时，日计划 ${elecPlan} 千瓦时`,
    },
    {
      tone: 'amber', icon: 'sun', label: '光伏发电', value: formatInt(solarKwh), unit: 'kWh',
      sub: `日目标 ${formatInt(solarTarget)} kWh`, pct: solarPct, delay: 2,
      aria: `光伏发电：日目标进度 ${solarPct}%，已发 ${solarKwh} 千瓦时，日目标 ${solarTarget} 千瓦时`,
    },
    {
      tone: 'aqua', icon: 'plug', label: '充电桩', value: `${chargingInUse} / ${chargingTotal}`, unit: '枪',
      sub: `快充 ${fastInUse}/${fastTotal} · 慢充 ${slowInUse}/${slowTotal}`, pct: chargingPct, delay: 3,
      aria: `充电桩：使用率 ${chargingPct}%，在充 ${chargingInUse} 枪，共 ${chargingTotal} 枪`,
    },
  ].map(meterHtml).join('');

  panel.innerHTML = `
    ${TOPO_SVG}
    <header class="ops-head">
      <div class="ops-brand">
        <span class="ops-brand__mark" aria-hidden="true">${EMBLEM_SVG}</span>
        <div class="ops-brand__text">
          <p class="ops-eyebrow">OPERATION TWIN <span class="ops-eyebrow__slash">/</span> 运行态势</p>
          <h2 class="ops-title" id="${uid}-title">校园运行体征</h2>
        </div>
      </div>
      <div class="ops-head__meta">
        <div class="ops-clock">
          <div class="ops-clock__top">
            <span class="ops-clock__label">模拟时间</span>
            <span class="ops-clock__date" data-ops="clock-date"></span>
          </div>
          <time class="ops-clock__time" data-ops="clock-time" datetime="${isoLocal(now)}">${formatTime(now)}</time>
        </div>
        <span class="ops-badge" title="演示数据，非实时接入"><i class="ops-badge__dot" aria-hidden="true"></i>演示数据</span>
      </div>
      <button type="button" class="ops-close" data-ops-action="close" aria-label="关闭运行体征面板" title="关闭（Esc）">${icon('close')}</button>
    </header>

    <div class="ops-notice" id="${uid}-notice" role="note">
      <span class="ops-notice__badge"><i aria-hidden="true"></i>演示数据 · 非实时接入 / 模拟推演</span>
      <span class="ops-notice__brand">SDFMU · 长城路校区</span>
    </div>

    <div class="ops-scroll" role="region" aria-label="运行体征指标内容（可滚动）" tabindex="0" data-ops="scroll">
      <section class="ops-kpis ops-reveal" style="--ops-i:0" aria-label="关键运行指标（模拟数据）">
        <div class="ops-kpi">
          <div class="ops-kpi__top">
            <span class="ops-kpi__icon" aria-hidden="true">${icon('people')}</span>
            <span class="ops-kpi__label">在园人数</span>
            <span class="ops-kpi__idx" aria-hidden="true">01</span>
          </div>
          <div class="ops-kpi__value"><span class="ops-kpi__num" data-ops-kpi="inCampus">${formatNumber(inCampus, 0)}</span><small class="ops-kpi__unit">人</small></div>
          <div class="ops-kpi__foot">
            ${deltaHtml(inCampusDelta, '%')}
            <span class="ops-kpi__hint">较昨日同期</span>
          </div>
        </div>
        <div class="ops-kpi">
          <div class="ops-kpi__top">
            <span class="ops-kpi__icon" aria-hidden="true">${icon('bolt')}</span>
            <span class="ops-kpi__label">今日综合能耗</span>
            <span class="ops-kpi__idx" aria-hidden="true">02</span>
          </div>
          <div class="ops-kpi__value"><span class="ops-kpi__num" data-ops-kpi="energy">${formatNumber(energyKpi, 0)}</span><small class="ops-kpi__unit">kWh</small></div>
          <div class="ops-kpi__foot">
            ${deltaHtml(energyDelta, '%', energyDelta <= 0 ? 'ops-delta--good' : 'ops-delta--bad')}
            <span class="ops-kpi__hint">较昨日同期</span>
          </div>
        </div>
        <div class="ops-kpi">
          <div class="ops-kpi__top">
            <span class="ops-kpi__icon" aria-hidden="true">${icon('classroom')}</span>
            <span class="ops-kpi__label">教室使用率</span>
            <span class="ops-kpi__idx" aria-hidden="true">03</span>
          </div>
          <div class="ops-kpi__value"><span class="ops-kpi__num" data-ops-kpi="classroom">${formatNumber(classroomRate, 1)}</span><small class="ops-kpi__unit">%</small></div>
          <div class="ops-kpi__foot">
            ${deltaHtml(classroomDelta, ' pt')}
            <span class="ops-kpi__hint">${roomsInUse} / ${roomsTotal} 间在用</span>
          </div>
        </div>
        <div class="ops-kpi">
          <div class="ops-kpi__top">
            <span class="ops-kpi__icon" aria-hidden="true">${icon('shield')}</span>
            <span class="ops-kpi__label">安防设备在线率</span>
            <span class="ops-kpi__idx" aria-hidden="true">04</span>
          </div>
          <div class="ops-kpi__value"><span class="ops-kpi__num" data-ops-kpi="security">${formatNumber(securityRate, 1)}</span><small class="ops-kpi__unit">%</small></div>
          <div class="ops-kpi__foot">
            <span class="ops-kpi__status"><i aria-hidden="true"></i>${offlineCameras} 路待巡检</span>
            <span class="ops-kpi__hint">在线 ${formatInt(onlineCameras)} 路</span>
          </div>
        </div>
      </section>

      <section class="ops-trend ops-reveal" style="--ops-i:1" aria-labelledby="${uid}-trend-title">
        <div class="ops-sec-head">
          <h3 class="ops-sec-title" id="${uid}-trend-title"><i class="ops-sec-title__mark" aria-hidden="true"></i>校园人流 24h 趋势</h3>
          <div class="ops-trend__meta">
            <span class="ops-trend__reading">当前 <b>${formatInt(inCampus)}</b> 人</span>
            <span class="ops-legend"><i class="ops-legend__swatch" aria-hidden="true"></i>已发生</span>
            <span class="ops-legend"><i class="ops-legend__swatch ops-legend__swatch--dash" aria-hidden="true"></i>推演</span>
          </div>
        </div>
        <div class="ops-trend__chart" data-ops="chart"></div>
        <div class="ops-trend__foot">
          <span>口径：六大分区模拟人数合计 · 单位：人</span>
          <span>模拟峰值 <b>${formatInt(peakValue)}</b> 人 · <b>${pad2(peakHour)}:00</b></span>
        </div>
      </section>

      <div class="ops-duo ops-reveal" style="--ops-i:2">
        <section class="ops-card ops-heat" aria-labelledby="${uid}-heat-title">
          <div class="ops-card__head">
            <h3 class="ops-sec-title ops-sec-title--sm" id="${uid}-heat-title"><i class="ops-sec-title__mark" aria-hidden="true"></i>空间热度</h3>
            <span class="ops-sec-en">SPATIAL HEAT</span>
            <span class="ops-card__note">人流密度 · 模拟</span>
          </div>
          <ul class="ops-heat__list">${zoneRowsHtml}</ul>
          <div class="ops-heat__legend" aria-label="拥挤度分级说明">
            <span class="ops-heat__legend-item"><i class="ops-heat__dot" style="--ops-dot:#7ad4bd" aria-hidden="true"></i>舒适 &lt;45%</span>
            <span class="ops-heat__legend-item"><i class="ops-heat__dot" style="--ops-dot:#e8c98b" aria-hidden="true"></i>适中 45–70%</span>
            <span class="ops-heat__legend-item"><i class="ops-heat__dot" style="--ops-dot:#e7a56a" aria-hidden="true"></i>繁忙 ≥70%</span>
            <span class="ops-heat__legend-note">竖线为繁忙阈值</span>
          </div>
        </section>

        <section class="ops-card ops-energy" aria-labelledby="${uid}-energy-title">
          <div class="ops-card__head">
            <h3 class="ops-sec-title ops-sec-title--sm" id="${uid}-energy-title"><i class="ops-sec-title__mark" aria-hidden="true"></i>能耗与设备</h3>
            <span class="ops-sec-en">ENERGY &amp; DEVICES</span>
            <span class="ops-card__note">运行快照 · 模拟</span>
          </div>
          <div class="ops-energy__list">${metersHtml}</div>
          <div class="ops-env" aria-label="环境与低碳指标（模拟数据）">
            <span class="ops-env__item"><i class="ops-env__dot" aria-hidden="true"></i>空气质量 <b>${aqiLabel}</b> · AQI ${aqi}</span>
            <span class="ops-env__item"><i class="ops-env__dot ops-env__dot--gold" aria-hidden="true"></i>汇源湖水位 <b>${lakeLevel} m</b> · 正常</span>
            <span class="ops-env__item"><i class="ops-env__dot ops-env__dot--gold" aria-hidden="true"></i>今日碳减排 <b>${carbonT.toFixed(2)} t</b></span>
          </div>
        </section>
      </div>

      <section class="ops-events ops-reveal" style="--ops-i:3" aria-labelledby="${uid}-events-title">
        <div class="ops-sec-head">
          <h3 class="ops-sec-title" id="${uid}-events-title"><i class="ops-sec-title__mark" aria-hidden="true"></i>实时事件<span class="ops-chip">模拟事件流</span></h3>
          <span class="ops-events__note"><i class="ops-live-dot" aria-hidden="true"></i>每 6–8 秒推演<span class="ops-hover-only"> · 悬停暂停</span></span>
        </div>
        <ul class="ops-events__list" data-ops="events" aria-label="实时事件列表（模拟推演数据）"></ul>
      </section>

      <footer class="ops-footnote ops-reveal" style="--ops-i:4">
        <div class="ops-footnote__head">
          <span class="ops-footnote__tag">数据说明</span>
          <span class="ops-footnote__en">DEMO DATA · NOT LIVE</span>
        </div>
        <p class="ops-footnote__text">本面板为数字孪生演示界面，指标由前端模拟生成，用于展示运行监测与联动能力，不代表学校真实运行数据。</p>
        <p class="ops-footnote__sub">山一大 · 长城路校区数字孪生 / OPERATION TWIN · 定位按钮仅用于界面联动演示</p>
      </footer>
    </div>

    <div class="ops-dock">
      <button type="button" class="ops-overlay" role="switch" aria-checked="true" data-ops-action="overlay" aria-label="三维场景数据叠加">
        <span class="ops-switch" aria-hidden="true"><span class="ops-switch__thumb"></span></span>
        <span class="ops-overlay__text"><b>三维场景数据叠加</b><small>热力 / 色彩联动主场景</small></span>
      </button>
      <div class="ops-dock__state" data-ops="overlay-state-wrap" aria-live="polite">
        <i aria-hidden="true"></i><span data-ops="overlay-state">叠加已开启</span>
      </div>
      <span class="ops-dock__hint"><kbd>Esc</kbd> 关闭</span>
    </div>
  `;

  // 关键节点引用
  const $ = (sel) => panel.querySelector(sel);
  const clockTimeEl = $('[data-ops="clock-time"]');
  const clockDateEl = $('[data-ops="clock-date"]');
  const chartHost = $('[data-ops="chart"]');
  const eventsList = $('[data-ops="events"]');
  const overlayBtn = $('[data-ops-action="overlay"]');
  const overlayStateWrap = $('[data-ops="overlay-state-wrap"]');
  const overlayStateEl = $('[data-ops="overlay-state"]');

  /* ------------------------------ 事件流渲染 ------------------------------ */

  function eventHtml(ev, isNew) {
    const meta = TYPE_META[ev.type] || TYPE_META.flow;
    const zoneName = LANDMARK_NAME[ev.target] || '校园';
    return `<li class="ops-event${isNew ? ' is-new' : ''}" data-type="${ev.type}">
      <span class="ops-event__icon" aria-hidden="true">${icon(meta.icon)}</span>
      <div class="ops-event__main">
        <div class="ops-event__meta">
          <time class="ops-event__time" datetime="${isoLocal(ev.time)}">${formatHM(ev.time)}</time>
          <span class="ops-event__type">${meta.label}</span>
        </div>
        <p class="ops-event__text">${escapeHtml(ev.text)}</p>
      </div>
      <button type="button" class="ops-event__locate" data-focus-id="${ev.target}" aria-label="定位到${escapeHtml(zoneName)}：${escapeHtml(ev.text)}" title="在地图中定位${escapeHtml(zoneName)}">${icon('locate')}<span>定位</span></button>
    </li>`;
  }

  function buildInitialEvents() {
    const period = getPeriod(now.getHours() + now.getMinutes() / 60);
    const candidates = EVENT_TEMPLATES.filter((t) => templateMatches(t, period));
    const byTarget = new Map();
    for (const tpl of candidates) {
      if (!byTarget.has(tpl.target)) byTarget.set(tpl.target, []);
      byTarget.get(tpl.target).push(tpl);
    }
    const featuredZones = [];
    const otherZones = [];
    for (const [target, list] of byTarget.entries()) {
      if (list.some((tpl) => tpl.featured)) featuredZones.push(target);
      else otherZones.push(target);
    }
    // 初始事件优先覆盖六个核心分区，其余地标（同力桥、东门等）作为补充
    const coreTargets = new Set(ZONE_DEFS.map((z) => z.id));
    const coreOthers = shuffle(otherZones.filter((t) => coreTargets.has(t)), initialEventRng);
    const extraOthers = shuffle(otherZones.filter((t) => !coreTargets.has(t)), initialEventRng);
    const orderedZones = shuffle(featuredZones, initialEventRng).concat(coreOthers, extraOthers);
    const picked = [];
    for (const target of orderedZones) {
      const list = byTarget.get(target) || [];
      // candidates 已按时段过滤，featured 模板（含全天型）优先进入初始事件流
      const featured = list.filter((tpl) => tpl.featured);
      const specific = shuffle(list.filter((tpl) => !tpl.featured && tpl.when.includes(period)), initialEventRng);
      const any = shuffle(list.filter((tpl) => tpl.when.includes('any')), initialEventRng);
      const choice = (featured[0] || specific[0] || any[0]);
      if (choice) picked.push(choice);
      if (picked.length >= 5) break;
    }
    if (picked.length < 5) {
      const rest = shuffle(candidates.filter((tpl) => !picked.includes(tpl)), initialEventRng);
      while (picked.length < 5 && rest.length) picked.push(rest.shift());
    }
    const offsets = [1, 5, 10, 16, 24];
    return picked.map((tpl, i) => ({ ...tpl, time: new Date(now.getTime() - offsets[i] * 60000) }));
  }

  const initialEvents = buildInitialEvents();
  let recentTexts = initialEvents.map((ev) => ev.text);
  let lastEventTarget = initialEvents.length ? initialEvents[0].target : null;
  eventsList.innerHTML = initialEvents.map((ev) => eventHtml(ev, false)).join('');

  function pickNextEvent(time) {
    const period = getPeriod(time.getHours() + time.getMinutes() / 60);
    let pool = EVENT_TEMPLATES.filter((tpl) => templateMatches(tpl, period) && !recentTexts.includes(tpl.text));
    if (!pool.length) {
      recentTexts = [];
      pool = EVENT_TEMPLATES.filter((tpl) => templateMatches(tpl, period));
    }
    if (!pool.length) pool = EVENT_TEMPLATES.slice();
    const freshTarget = pool.filter((tpl) => tpl.target !== lastEventTarget);
    if (freshTarget.length) pool = freshTarget;
    const specific = pool.filter((tpl) => !tpl.when.includes('any'));
    const any = pool.filter((tpl) => tpl.when.includes('any'));
    let chosenPool;
    if (specific.length && any.length) chosenPool = streamRng() < 0.65 ? specific : any;
    else chosenPool = specific.length ? specific : any;
    const tpl = chosenPool[Math.floor(streamRng() * chosenPool.length)];
    return { ...tpl, time };
  }

  function appendSimulatedEvent() {
    const eventTime = new Date();
    const ev = pickNextEvent(eventTime);
    if (!ev) return;
    recentTexts.push(ev.text);
    if (recentTexts.length > 12) recentTexts.shift();
    lastEventTarget = ev.target;
    const oldNew = eventsList.querySelectorAll('.ops-event.is-new');
    for (const el of oldNew) el.classList.remove('is-new');
    eventsList.insertAdjacentHTML('afterbegin', eventHtml(ev, true));
    while (eventsList.children.length > 5) eventsList.removeChild(eventsList.lastElementChild);
  }

  function eventFeedPaused() {
    if (document.hidden) return true;
    if (eventsList.contains(document.activeElement)) return true;
    try {
      if (typeof window.matchMedia === 'function' && window.matchMedia(HOVER_QUERY).matches && eventsList.matches(':hover')) {
        return true;
      }
    } catch (_) { /* 忽略 :hover 匹配异常 */ }
    return false;
  }

  /* ------------------------------ 趋势图 ------------------------------ */

  let chartWidth = 640;

  function buildChartSvg(width, animate) {
    const w = Math.max(280, Math.round(width));
    const compact = w < 470;
    const H = compact ? 184 : 206;
    const left = compact ? 30 : 36;
    const right = compact ? 10 : 16;
    const top = 22;
    const bottom = 26;
    const plotW = w - left - right;
    const plotH = H - top - bottom;
    const yBottom = top + plotH;

    const current = new Date();
    const nowHour = current.getHours() + current.getMinutes() / 60 + current.getSeconds() / 3600;
    const currentValue = inCampusAt(nowHour, dateKey);

    const maxValue = Math.max(...trendSeries, currentValue);
    const { step, yMax } = niceYScale(maxValue);
    const xOf = (hour) => left + (hour / 24) * plotW;
    const yOf = (value) => top + (1 - clampNum(value / yMax, 0, 1)) * plotH;

    const hourly = trendSeries.map((value, h) => ({ x: xOf(h), y: yOf(value), value }));
    const nowPoint = { x: xOf(nowHour), y: yOf(currentValue) };
    const floorH = Math.floor(nowHour);
    const actualPts = [];
    for (let h = 0; h <= floorH; h += 1) actualPts.push({ x: hourly[h].x, y: hourly[h].y });
    actualPts.push({ x: nowPoint.x, y: nowPoint.y });
    const futurePts = [{ x: nowPoint.x, y: nowPoint.y }];
    for (let h = floorH + 1; h <= 24; h += 1) futurePts.push({ x: hourly[h].x, y: hourly[h].y });
    const fullPts = hourly.map((p) => ({ x: p.x, y: p.y }));

    const actualLine = smoothPath(actualPts);
    const futureLine = smoothPath(futurePts);
    const fullArea = `${smoothPath(fullPts)} L ${fixed(left + plotW)} ${fixed(yBottom)} L ${fixed(left)} ${fixed(yBottom)} Z`;
    const actualArea = actualPts.length > 1
      ? `${smoothPath(actualPts)} L ${fixed(nowPoint.x)} ${fixed(yBottom)} L ${fixed(left)} ${fixed(yBottom)} Z`
      : '';
    const futureArea = `${smoothPath(futurePts)} L ${fixed(left + plotW)} ${fixed(yBottom)} L ${fixed(nowPoint.x)} ${fixed(yBottom)} Z`;

    // 网格与刻度
    const yTicks = [];
    for (let v = 0; v <= yMax + 0.001; v += step) {
      const y = yOf(v);
      yTicks.push(`<line class="ops-trend__grid" x1="${fixed(left)}" y1="${fixed(y)}" x2="${fixed(left + plotW)}" y2="${fixed(y)}"${v === 0 ? ' data-axis="1"' : ''}/>`);
      yTicks.push(`<text class="ops-trend__ylabel" x="${fixed(left - 7)}" y="${fixed(y + 3)}" text-anchor="end">${axisLabel(v)}</text>`);
    }
    const xStep = compact ? 6 : 3;
    const xTicks = [];
    for (let h = 0; h <= 24; h += xStep) {
      const x = xOf(h);
      xTicks.push(`<line class="ops-trend__vgrid" x1="${fixed(x)}" y1="${fixed(top)}" x2="${fixed(x)}" y2="${fixed(yBottom)}"/>`);
      const anchor = h === 0 ? 'start' : h === 24 ? 'end' : 'middle';
      xTicks.push(`<text class="ops-trend__xlabel" x="${fixed(x)}" y="${fixed(H - 9)}" text-anchor="${anchor}">${pad2(h)}:00</text>`);
    }

    // 当前时间指示
    const pillText = `现在 ${formatHM(current)}`;
    const pillW = 72;
    const pillH = 20;
    const pillX = clampNum(nowPoint.x - pillW / 2, left + 2, left + plotW - pillW - 2);
    let pillY = nowPoint.y - pillH - 12;
    if (pillY < 2) pillY = Math.min(nowPoint.y + 12, yBottom - pillH - 2);
    const pillCenter = pillX + pillW / 2;

    const aria = `校园人流 24 小时趋势（模拟数据）：当前约 ${formatInt(currentValue)} 人，模拟峰值 ${formatInt(peakValue)} 人，出现在 ${pad2(peakHour)}:00 前后；实线为已发生时段，虚线为后续推演。`;

    return `<svg class="ops-trend__svg${animate ? ' is-animated' : ''}" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${escapeHtml(aria)}" preserveAspectRatio="xMidYMid meet">
      <title>校园人流 24 小时趋势（模拟数据）</title>
      <defs>
        <linearGradient id="${uid}-area-full" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#79d2bd" stop-opacity="0.07"/>
          <stop offset="1" stop-color="#4da892" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${uid}-area-actual" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7dd4bf" stop-opacity="0.32"/>
          <stop offset="0.62" stop-color="#5fbfa9" stop-opacity="0.11"/>
          <stop offset="1" stop-color="#4da892" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${uid}-area-future" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e8c98b" stop-opacity="0.10"/>
          <stop offset="1" stop-color="#e8c98b" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${uid}-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#7fd6c1"/>
          <stop offset="0.38" stop-color="#c9d6b4"/>
          <stop offset="0.78" stop-color="#efd29a"/>
          <stop offset="1" stop-color="#f6dfb1"/>
        </linearGradient>
      </defs>
      <g aria-hidden="true">
        ${xTicks.join('')}
        ${yTicks.join('')}
        <path class="ops-trend__area ops-trend__area--full" d="${fullArea}" fill="url(#${uid}-area-full)"/>
        <path class="ops-trend__area ops-trend__area--future" d="${futureArea}" fill="url(#${uid}-area-future)"/>
        ${actualArea ? `<path class="ops-trend__area ops-trend__area--actual" d="${actualArea}" fill="url(#${uid}-area-actual)"/>` : ''}
        <line class="ops-trend__nowline" x1="${fixed(nowPoint.x)}" y1="${fixed(top)}" x2="${fixed(nowPoint.x)}" y2="${fixed(yBottom)}"/>
        ${futurePts.length > 1 ? `<path class="ops-trend__line ops-trend__line--future" d="${futureLine}"/>` : ''}
        ${actualPts.length > 1 ? `<path class="ops-trend__line ops-trend__line--actual" d="${actualLine}" pathLength="1" stroke="url(#${uid}-line)"/>` : ''}
        <g class="ops-trend__dot-group">
          <circle class="ops-trend__halo" cx="${fixed(nowPoint.x)}" cy="${fixed(nowPoint.y)}" r="6"/>
          <circle class="ops-trend__dot-ring" cx="${fixed(nowPoint.x)}" cy="${fixed(nowPoint.y)}" r="6.4"/>
          <circle class="ops-trend__dot-core" cx="${fixed(nowPoint.x)}" cy="${fixed(nowPoint.y)}" r="2.7"/>
        </g>
        <g class="ops-trend__pill">
          <rect x="${fixed(pillX)}" y="${fixed(pillY)}" width="${pillW}" height="${pillH}" rx="10"/>
          <text x="${fixed(pillCenter)}" y="${fixed(pillY + 13.6)}" text-anchor="middle">${pillText}</text>
        </g>
      </g>
    </svg>`;
  }

  function renderChart(width, animate) {
    if (!chartHost) return;
    chartHost.innerHTML = buildChartSvg(width, animate);
    chartWidth = Math.max(280, Math.round(width));
  }

  // 先以 640 的兜底宽度渲染一份静态图（未挂载时也可被检查），挂载后再按实际宽度重绘
  renderChart(640, false);

  /* ------------------------------ 时钟 / 定时器 / 生命周期 ------------------------------ */

  let destroyed = false;
  let active = false;
  let overlayEnabled = true;
  let overlayNotified = false;
  let clockTimer = null;
  let eventTimer = null;
  let mountFrame = 0;
  let countFrame = 0;
  let lastMinuteKey = '';
  let rootObserver = null;
  let bodyObserver = null;
  let parentObserver = null;
  let resizeObserver = null;
  let observedParent = null;

  function paintClock(d) {
    if (clockTimeEl) {
      clockTimeEl.textContent = formatTime(d);
      clockTimeEl.setAttribute('datetime', isoLocal(d));
    }
    if (clockDateEl) clockDateEl.textContent = formatDateLabel(d);
  }

  function clockTick() {
    if (destroyed || !active) return;
    if (!panel.isConnected) {
      teardown();
      return;
    }
    const d = new Date();
    paintClock(d);
    const key = `${d.getHours()}:${d.getMinutes()}`;
    if (key !== lastMinuteKey) {
      lastMinuteKey = key;
      // 时间指示线随分钟推进；按当前实际宽度重绘，不重播入场动画
      const w = (chartHost && chartHost.clientWidth) || chartWidth || 640;
      renderChart(w, false);
    }
  }

  function scheduleEventUpdate(delay) {
    if (destroyed || !active) return;
    if (eventTimer !== null) clearTimeout(eventTimer);
    eventTimer = setTimeout(runEventUpdate, delay);
  }

  function runEventUpdate() {
    eventTimer = null;
    if (destroyed || !active) return;
    if (!panel.isConnected) {
      teardown();
      return;
    }
    if (eventFeedPaused()) {
      scheduleEventUpdate(1500 + Math.round(streamRng() * 500));
      return;
    }
    appendSimulatedEvent();
    scheduleEventUpdate(6200 + Math.round(streamRng() * 1800));
  }

  function startCountUps() {
    cancelCountUps();
    const els = Array.from(panel.querySelectorAll('[data-ops-kpi]'));
    const items = els.map((el) => {
      const cfg = kpiTargets[el.getAttribute('data-ops-kpi')];
      if (!cfg) return null;
      return { el, target: cfg.target, decimals: cfg.decimals, delay: cfg.delay };
    }).filter(Boolean);
    if (!items.length) return;
    if (prefersReducedMotion()) {
      for (const it of items) it.el.textContent = formatNumber(it.target, it.decimals);
      return;
    }
    const startAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const duration = 1150;
    for (const it of items) it.el.textContent = formatNumber(0, it.decimals);
    const frame = (ts) => {
      if (destroyed) {
        countFrame = 0;
        return;
      }
      let done = true;
      for (const it of items) {
        const local = (ts - startAt - it.delay) / duration;
        if (local <= 0) {
          done = false;
          it.el.textContent = formatNumber(0, it.decimals);
        } else if (local < 1) {
          done = false;
          const eased = 1 - Math.pow(1 - local, 3);
          it.el.textContent = formatNumber(it.target * eased, it.decimals);
        } else {
          it.el.textContent = formatNumber(it.target, it.decimals);
        }
      }
      if (done) {
        countFrame = 0;
      } else {
        countFrame = requestAnimationFrame(frame);
      }
    };
    countFrame = requestAnimationFrame(frame);
  }

  function cancelCountUps() {
    if (countFrame) {
      cancelAnimationFrame(countFrame);
      countFrame = 0;
    }
  }

  function updateOverlayUi() {
    if (!overlayBtn) return;
    overlayBtn.setAttribute('aria-checked', overlayEnabled ? 'true' : 'false');
    panel.dataset.overlay = overlayEnabled ? 'on' : 'off';
    if (overlayStateEl) overlayStateEl.textContent = overlayEnabled ? '叠加已开启' : '叠加已关闭';
    if (overlayStateWrap) overlayStateWrap.classList.toggle('is-off', !overlayEnabled);
  }

  function notifyOverlayOnce() {
    if (overlayNotified) return;
    overlayNotified = true;
    safeCall(onOverlayChange, overlayEnabled);
  }

  function toggleOverlay() {
    overlayEnabled = !overlayEnabled;
    updateOverlayUi();
    safeCall(onOverlayChange, overlayEnabled);
  }

  function handleClose() {
    safeCall(onClose);
  }

  function onClick(event) {
    const target = event.target && event.target.nodeType === 1 ? event.target : null;
    if (!target) return;
    const actionEl = target.closest('[data-ops-action]');
    if (actionEl && panel.contains(actionEl)) {
      const action = actionEl.getAttribute('data-ops-action');
      if (action === 'close') {
        handleClose();
        return;
      }
      if (action === 'overlay') {
        toggleOverlay();
        return;
      }
    }
    const focusEl = target.closest('[data-focus-id]');
    if (focusEl && panel.contains(focusEl)) {
      const id = focusEl.getAttribute('data-focus-id');
      if (id) safeCall(onFocus, id);
    }
  }

  function onKeyDown(event) {
    if (event.key === 'Escape' || event.key === 'Esc') {
      event.stopPropagation();
      handleClose();
    }
  }

  function onVisibilityChange() {
    if (destroyed || !active) return;
    if (!document.hidden) clockTick();
  }

  /** 对齐主应用顶栏：读取 :root 的 --topbar-h 之外，再按 .topbar 实测高度兜底（如主应用调高顶栏） */
  function syncTopOffset() {
    try {
      const bar = document.querySelector('.topbar');
      if (bar) {
        const rect = bar.getBoundingClientRect();
        if (rect.height > 0 && rect.height < 200) {
          panel.style.setProperty('--ops-top', `${Math.round(Math.max(0, rect.bottom))}px`);
          return;
        }
      }
    } catch (_) { /* 忽略，回退到 CSS 变量 / 76px */ }
    panel.style.removeProperty('--ops-top');
  }

  function onWindowResize() {
    if (destroyed || !active) return;
    syncTopOffset();
    if (!chartHost) return;
    const w = chartHost.clientWidth || 0;
    if (w && Math.abs(w - chartWidth) >= 2) renderChart(w, false);
  }

  // 移除监听（MutationObserver + tick 兜底 + 显式 __destroy）
  function handleDomMutation() {
    if (destroyed) return;
    if (!panel.isConnected) {
      teardown();
      return;
    }
    if (!active) {
      connect();
      return;
    }
    watchParent();
  }

  function watchParent() {
    if (destroyed || !active) return;
    const parent = panel.parentNode;
    if (!parent || parent === observedParent) return;
    if (parentObserver) {
      parentObserver.disconnect();
      parentObserver = null;
    }
    observedParent = parent;
    if (parent === document.body || parent === document.documentElement) return;
    try {
      parentObserver = new MutationObserver(handleDomMutation);
      parentObserver.observe(parent, { childList: true });
    } catch (_) {
      parentObserver = null;
    }
  }

  function attachRemovalWatchers() {
    try {
      if (!bodyObserver) bodyObserver = new MutationObserver(handleDomMutation);
      bodyObserver.observe(document.body || document.documentElement, { childList: true });
    } catch (_) { /* 忽略 */ }
    observedParent = null;
    watchParent();
  }

  function attachResizeObserver() {
    if (destroyed) return;
    if (typeof ResizeObserver === 'function' && chartHost) {
      if (resizeObserver) resizeObserver.disconnect();
      try {
        resizeObserver = new ResizeObserver((entries) => {
          if (destroyed || !active) return;
          const entry = entries && entries[0];
          const w = entry ? Math.round(entry.contentRect.width) : 0;
          if (w && Math.abs(w - chartWidth) >= 2) renderChart(w, false);
        });
        resizeObserver.observe(chartHost);
      } catch (_) {
        resizeObserver = null;
      }
    }
  }

  function mountVisuals() {
    mountFrame = 0;
    if (destroyed || !active || !panel.isConnected) return;
    const w = (chartHost && chartHost.clientWidth) || 640;
    renderChart(w, !prefersReducedMotion());
    attachResizeObserver();
  }

  function connect() {
    if (destroyed || active || !panel.isConnected) return;
    active = true;
    if (rootObserver) {
      rootObserver.disconnect();
      rootObserver = null;
    }
    attachRemovalWatchers();
    syncTopOffset();

    const d = new Date();
    paintClock(d);
    lastMinuteKey = `${d.getHours()}:${d.getMinutes()}`;
    if (clockTimer !== null) clearInterval(clockTimer);
    clockTimer = setInterval(clockTick, 1000);

    // 模拟事件流：首次更新在 6.2–8.0 秒后，之后持续 6.2–8.0 秒间隔
    scheduleEventUpdate(6200 + Math.round(streamRng() * 1800));

    // 默认开启三维叠加：挂载后尽快回调一次 true
    notifyOverlayOnce();

    // 把焦点移入面板（非模态抽屉不做焦点陷阱）
    try {
      if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    } catch (_) {
      try { panel.focus(); } catch (__) { /* 忽略 */ }
    }

    startCountUps();
    if (mountFrame) cancelAnimationFrame(mountFrame);
    mountFrame = requestAnimationFrame(mountVisuals);
  }

  function teardown() {
    if (destroyed) return;
    destroyed = true;
    active = false;
    if (clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (eventTimer !== null) {
      clearTimeout(eventTimer);
      eventTimer = null;
    }
    if (mountFrame) {
      cancelAnimationFrame(mountFrame);
      mountFrame = 0;
    }
    cancelCountUps();
    if (rootObserver) {
      rootObserver.disconnect();
      rootObserver = null;
    }
    if (bodyObserver) {
      bodyObserver.disconnect();
      bodyObserver = null;
    }
    if (parentObserver) {
      parentObserver.disconnect();
      parentObserver = null;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', onWindowResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    panel.removeEventListener('click', onClick);
    panel.removeEventListener('keydown', onKeyDown);
  }

  // 主应用常把面板直接挂到 body；根观察器负责“挂载即连接”，连接后立刻断开
  try {
    rootObserver = new MutationObserver(() => {
      if (panel.isConnected) connect();
    });
    rootObserver.observe(document.documentElement, { childList: true, subtree: true });
  } catch (_) {
    rootObserver = null;
  }

  // 先注册交互监听，再等待挂载
  panel.addEventListener('click', onClick);
  panel.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onWindowResize);
  document.addEventListener('visibilitychange', onVisibilityChange);

  // 微任务兜底：若面板在创建后同步挂载（通常如此），立刻连接并回调 onOverlayChange(true)；
  // 若稍后才挂载，根观察器会在挂载时触发 connect，onOverlayChange 仍只调用一次。
  const kickoff = () => {
    if (destroyed) return;
    if (panel.isConnected) connect();
  };
  if (typeof queueMicrotask === 'function') queueMicrotask(kickoff);
  else Promise.resolve().then(kickoff);

  /**
   * 显式销毁：停止全部定时器 / rAF / 观察器，并把面板从 DOM 中移除。
   * 主应用若已用 panel.remove() 关闭，则无需再调用；重复调用安全。
   */
  panel.__destroy = function destroyOperationsPanel() {
    teardown();
    if (panel.parentNode) panel.parentNode.removeChild(panel);
  };

  return panel;
}

export default createOperationsPanel;
