/**
 * 校园空间布局与镜头脚本（世界坐标：1 单位 = 1 米；+X 向东，+Z 向南，-Z 向北）
 *
 * 本轮布局以学校迎新系统公开的《泰安长城路校区校园地图》为底图逐项校核：
 * 将官方平面图的像素坐标统一换算到世界坐标（MAP_META），主轴线 z=0 与文源广场中心
 * 对齐到原点，再按图上的相对位置重建建筑、水系、道路与园地。它仍然是依据示意图
 * 转译的三维模型，并非测绘成果；图中未标注的建筑保持示意性质。
 */

/** 官方地图底图与坐标换算参数（用于平面图热点与“地图叠合”图层） */
export const MAP_META = {
  width: 2559,
  height: 1477,
  u0: 1343,
  v0: 775,
  metersPerPixel: 0.555,
  /** 世界坐标 = 地图原生坐标 + (shiftX, shiftZ) */
  shiftX: 103,
  shiftZ: 4,
};

export const BOUNDS = { xMin: -585, xMax: 725, zMin: -352, zMax: 342 };

/** 世界坐标 → 官方平面示意图百分比（用于二维地图热点） */
export function toAtlas(x, z) {
  const { width, height, u0, v0, metersPerPixel, shiftX, shiftZ } = MAP_META;
  const u = u0 + (x - shiftX) / metersPerPixel;
  const v = v0 + (z - shiftZ) / metersPerPixel;
  return {
    x: +((u / width) * 100).toFixed(2),
    y: +((v / height) * 100).toFixed(2),
  };
}

const view = (id, x, y, z, dx, dy, dz, opts = {}) => {
  const tx = opts.tx ?? x;
  const ty = opts.ty ?? Math.max(3, y - 5);
  const tz = opts.tz ?? z;
  return {
    id,
    anchor: [x, y, z],
    labelY: opts.labelY ?? y + 12,
    camera: [x + dx, dy, z + dz],
    target: [tx, ty, tz],
    priority: opts.priority ?? 1,
    kind: opts.kind ?? 'landmark',
    atlas: toAtlas(x, z),
    atlasNote: opts.atlasNote,
    hideAtOverview: opts.hideAtOverview ?? false,
  };
};

export const VIEWS = {
  library: view('library', -125, 24, 0, 144, 108, 176, {
    labelY: 50, priority: 3, tx: -122, ty: 10, tz: 0,
  }),
  'wenyuan-plaza': view('wenyuan-plaza', 0, 4, 1, 112, 112, 159, {
    labelY: 15, priority: 3, ty: 3, kind: 'plaza',
  }),
  'tongli-bridge': view('tongli-bridge', 214, 12, 0, 85, 58, 125, {
    labelY: 35, priority: 3, tx: 214, ty: 5, kind: 'bridge',
  }),
  'admin-office': view('admin-office', 220, 19, -84, 98, 92, 132, {
    labelY: 42, priority: 2, ty: 12, hideAtOverview: true,
  }),
  'teaching-north': view('teaching-north', 4, 15, -98, 155, 102, 135, {
    labelY: 40, priority: 2, ty: 9, tz: -96,
  }),
  'teaching-south': view('teaching-south', -14, 15, 126, 150, 98, 138, {
    labelY: 40, priority: 2, ty: 9, tz: 126,
  }),
  'taishan-square': view('taishan-square', 2, 9, 213, 130, 95, 120, {
    labelY: 25, priority: 2, ty: 5, tz: 213, kind: 'plaza',
  }),
  stadium: view('stadium', 408, 10, 139, 150, 150, 190, {
    labelY: 34, priority: 3, ty: 3, tz: 135,
  }),
  'physics-lab': view('physics-lab', -248, 13, -82, 138, 88, 138, {
    labelY: 34, priority: 1, ty: 8, hideAtOverview: true,
  }),
  'chemistry-lab': view('chemistry-lab', -248, 13, 70, 140, 88, 140, {
    labelY: 34, priority: 1, ty: 8, hideAtOverview: true,
  }),
  'radiology-building': view('radiology-building', 606, 12, -56, 60, 78, 115, {
    labelY: 30, priority: 1, ty: 7, hideAtOverview: true,
  }),
  'international-center': view('international-center', -489, 15, 244, 150, 100, 125, {
    labelY: 35, priority: 1, ty: 9, hideAtOverview: true,
  }),
  'xiangshan-park': view('xiangshan-park', -533, 25, -222, 170, 105, 155, {
    labelY: 48, priority: 1, ty: 14, hideAtOverview: true,
  }),
  'medicinal-garden': view('medicinal-garden', 533, 6, 60, 95, 70, 112, {
    labelY: 20, priority: 1, ty: 2, hideAtOverview: true, kind: 'garden',
  }),
  'east-gate': view('east-gate', 681, 9, 0, 130, 55, 112, {
    labelY: 18, priority: 2, tx: 678, ty: 6, tz: 0, kind: 'gate',
  }),
  'north-gate': view('north-gate', -75, 8, -336, 78, 62, 96, {
    labelY: 16, priority: 1, tx: -75, ty: 5, tz: -334, kind: 'gate',
    hideAtOverview: true,
  }),
  'dorm-zone': view('dorm-zone', 330, 12, -240, 140, 152, 165, {
    labelY: 36, priority: 3, ty: 8, tz: -235,
  }),
  canteens: view('canteens', 243, 7, -217, 150, 160, 210, {
    labelY: 26, priority: 1, ty: 4, hideAtOverview: true,
  }),
  'medical-imaging-museum': view('medical-imaging-museum', 505, 9, 175, 82, 64, 96, {
    labelY: 25, priority: 0, tx: 505, ty: 5, tz: 174, hideAtOverview: true, kind: 'landmark',
    atlasNote: '博物馆官网标注为长城路616号、新体育场东侧；平面图未绘制该馆，此处依“新体育场东侧”的方位与道路关系作示意表达，具体入口以现场指引为准。',
  }),
  'history-museum': view('history-museum', -62, 8, -72, 82, 60, 86, {
    labelY: 20, priority: 0, tx: -62, ty: 5, hideAtOverview: true, kind: 'marker',
    atlasNote: '校史展览馆具体楼宇未在公开平面图中标注，此处为文源广场东北侧建筑群的示意点位。',
  }),
  'student-center': view('student-center', 410, 9, -42, 84, 96, 108, {
    labelY: 23, priority: 0, tx: 410, ty: 4, tz: -40, hideAtOverview: true, kind: 'landmark',
    atlasNote: '大学生活动中心位于新体育场北侧、东方大道北侧（据学院迎新攻略与建设资料）；官方平面图该处标注为绿地，此处为示意布局。',
  }),
  'university-hospital': view('university-hospital', -140, 9, -324, 85, 62, 82, {
    labelY: 22, priority: 0, tx: -140, ty: 4, hideAtOverview: true, kind: 'landmark',
    atlasNote: '校医院位于北门附近（据学院迎新攻略），平面图未标注；此处为北门西侧的示意点位。',
  }),
};

/** 额外补充的校园文化地标（用于导览；非官方列表） */
export const EXTRA_VIEW = {
  dengpan: view('dengpan', 488, 8, 105, 66, 52, 82, {
    labelY: 20, priority: 0, tx: 488, ty: 5, hideAtOverview: true, kind: 'artwork',
  }),
};

export const TOUR_ORDER = [
  'east-gate',
  'tongli-bridge',
  'wenyuan-plaza',
  'library',
  'taishan-square',
  'stadium',
  'medical-imaging-museum',
  'student-center',
];

export const WATER_LABELS = [
  { text: '天源湖', x: -170, z: -158, size: 'sm' },
  { text: '汇源湖', x: 174, z: -76, size: 'sm' },
  { text: '鸿源湖', x: 300, z: 140, size: 'sm' },
  { text: '广源湖', x: 350, z: 236, size: 'sm' },
  { text: '凤翔湖', x: -345, z: 246, size: 'sm' },
  { text: '凤翔河', x: 60, z: 284, size: 'xs' },
];

export const ROAD_LABELS = [
  { text: '东方大道', x: 560, z: 0, size: 'md', priority: 1 },
  { text: '星祥路', x: -475, z: 0, size: 'md', priority: 1 },
  { text: '长城路', x: 735, z: 255, size: 'lg', priority: 0 },
  { text: '北环路', x: -150, z: -208, size: 'sm', priority: 1 },
  { text: '南环路', x: -120, z: 260, size: 'sm', priority: 1 },
  { text: '泰安街', x: 388, z: -262, size: 'sm', priority: 2 },
  { text: '求知路', x: -120, z: 169, size: 'xs', priority: 2 },
];

/** 宿舍与生活区（三维建筑布置数据，位置按官方地图校核） */
export const DORMENS = {
  rowA: [
    { name: '栗园', x: 96, z: -293 },
    { name: '桂园', x: 302, z: -306 },
    { name: '桂园', x: 344, z: -306 },
    { name: '松竹园', x: 458, z: -270 },
    { name: '桃园', x: 468, z: -244 },
    { name: '榴园', x: 468, z: -194 },
    { name: '紫薇园', x: 298, z: -138 },
    { name: '玉兰园', x: 478, z: -122 },
  ],
  rowB: [
    { name: '杏园', x: 84, z: -272, w: 58 },
  ],
};

export const OVERVIEW = {
  position: [650, 470, 1010],
  target: [60, 20, -28],
};

export const TOUR_STOPS = TOUR_ORDER;
