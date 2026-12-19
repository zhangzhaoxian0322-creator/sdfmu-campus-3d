import * as THREE from 'three';
import * as T from './textures.js';
import { pointInPolygon } from './builders.js';
import { DORMENS } from './layout.js';

const PI = Math.PI;

/* ------------------------------------------------------------------ */
/*  Shared little helpers                                              */
/* ------------------------------------------------------------------ */

const PALETTES = {
  gold: [0xc4a245, 0xd1b253, 0xb8913a, 0xc9a948, 0xd8bc62, 0xb99c43],
  green: [0x5a7442, 0x6a8248, 0x7a8b4a, 0x899452, 0x536c3e, 0x738749],
  red: [0xa84a31, 0xb85838, 0xc16a3c, 0x9b4430, 0xc2833f, 0xaa5634],
  pine: [0x2f5641, 0x3a6249, 0x446b4d, 0x2b4d3c, 0x3f6a4a, 0x355b43],
  poplar: [0xc2a548, 0xceb157, 0xb3963f, 0xc9ad55, 0xd4b862],
  willow: [0x9da45c, 0xacaa60, 0x8e9954, 0xa7a158],
  light: [0xb6ac62, 0xa9a45a, 0xc2b66a, 0x9fa25a],
};

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function flatDisc(radius, mat, x, y, z, segments = 48) {
  const geo = new THREE.CircleGeometry(radius, segments);
  geo.rotateX(-PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

function flatRect(w, d, mat, x, y, z, rotY = 0) {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rotY) m.rotation.y = rotY;
  m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------------------------ */
/*  Mounds                                                             */
/* ------------------------------------------------------------------ */

const MOUNDS = [
  { id: 'xiangshan', x: -533, z: -226, r: 58, h: 11.5 },
  { id: 'taohualing', x: -152, z: -86, r: 27, h: 4.6 },
];

function groundHeight(x, z) {
  let y = 0;
  for (const m of MOUNDS) {
    const d = Math.hypot(x - m.x, z - m.z) / m.r;
    if (d < 1) y += m.h * Math.pow(1 - d * d, 2);
  }
  return y;
}

function addMound(ctx, m) {
  const seg = 54;
  const rings = 11;
  const positions = [];
  const indices = [];
  for (let r = 0; r <= rings; r++) {
    const rr = (r / rings) * m.r;
    const t = r / rings;
    const y = m.h * Math.pow(1 - t * t, 2);
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * PI * 2;
      positions.push(m.x + Math.cos(a) * rr, y, m.z + Math.sin(a) * rr);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < seg; s++) {
      const a = r * (seg + 1) + s;
      const b = a + 1;
      const c = a + seg + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x85945c, roughness: 1, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.035;
  mesh.receiveShadow = true;
  ctx.groups.green.add(mesh);
}

function addPavilion(ctx, parent, x, y, z, { scale = 1, roofColor = 0x9c5a41 } = {}) {
  const M = ctx.materials;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const step = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.2, 0.26, 6), M.stoneWarm);
  step.position.y = 0.13;
  step.receiveShadow = true;
  g.add(step);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.3, 0.5, 6), M.stoneLight);
  base.position.y = 0.5;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.1, 10), M.redDark);
    col.position.set(Math.cos(a) * 3.2, 2.8, Math.sin(a) * 3.2);
    col.castShadow = true;
    g.add(col);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.13, 6, 6), M.redDark);
  ring.rotation.x = PI / 2;
  ring.position.y = 4.55;
  g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.1, 6, 6), M.redDark);
  ring2.rotation.x = PI / 2;
  ring2.position.y = 4.15;
  g.add(ring2);

  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8, metalness: 0.05, flatShading: true });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.3, 2.6, 6, 1, false), roofMat);
  roof.position.y = 5.9;
  roof.castShadow = true;
  g.add(roof);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x7f4a36, roughness: 0.8, flatShading: true }));
  roof2.position.y = 7.35;
  g.add(roof2);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), M.gold);
  finial.position.y = 8.15;
  g.add(finial);
  // 檐下暖光
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), ctx.sharedLampHead);
  glow.position.y = 4.85;
  g.add(glow);
  return g;
}

/* ------------------------------------------------------------------ */
/*  Greenery: trees, gardens, pavilions                                */
/* ------------------------------------------------------------------ */

export function buildGreens(ctx) {
  const { groups } = ctx;
  const M = ctx.materials;
  const rng = T.mulberry32(20261216);

  // ---- water/obstacle tests ----
  const waterPolys = Object.values(ctx.waterPolys || {});
  const isWater = (x, z) => waterPolys.some((poly) => pointInPolygon(x, z, poly));

  const rects = [
    // 图书馆为朝东布局：主体与东西向大屋盖覆盖约 x[-158,-72]、z[-56,56]
    [-115, 0, 86, 112], [-92, 0, 38, 104], [0, 1, 152, 110], [2, 213, 154, 90],
    [220, -84, 96, 60], [4, -101, 188, 70], [-14, 130, 188, 70],
    [-248, -86, 84, 62], [-248, 66, 84, 62],
    [606, -60, 80, 52], [-489, 240, 106, 58], [-140, -324, 40, 32], [410, -42, 44, 34],
    [681, 0, 30, 46], [-75, -336, 24, 24], [-568, 0, 24, 32], [408, 139, 122, 172],
    [-2, -276, 92, 146], [-102, -286, 36, 94], [148, -245, 50, 32], [338, -181, 52, 32],
    [232, -278, 56, 28],
    // 教师公寓、留学生公寓、后勤服务楼（示意体量）
    [-424, -64, 36, 18], [-384, -64, 36, 18], [-424, -38, 36, 18], [-384, -38, 36, 18],
    [-424, 34, 36, 18], [-384, 34, 36, 18], [-424, 60, 36, 18], [-384, 60, 36, 18],
    [-424, 86, 36, 18], [-384, 86, 36, 18], [-500, 188, 36, 18], [228, -300, 64, 22],
    [408, 56, 42, 26],
  ];
  for (const d of [...DORMENS.rowA, ...DORMENS.rowB]) {
    rects.push([d.x, d.z, (d.w || 44) + 8, 20]);
  }
  const roadTests = [
    // [axis, center, halfWidth, min, max]
    ['x', 0, 7.6, -585, 700], ['x', -208, 5.9, -365, 270], ['x', 260, 5.9, -365, 270],
    ['z', -357, 5.9, -215, 268], ['z', 260, 5.9, -215, 268], ['x', -64, 4.6, -365, 270],
    ['x', 72, 4.6, -365, 270], ['x', 169, 4.6, -365, 270], ['x', -262, 5.0, -150, 490],
    ['z', 68, 3.4, -336, -262], ['z', 132, 3.4, -336, -262], ['z', -75, 5.0, -340, -208],
    ['z', 735, 14.5, -760, 760], ['x', -104, 4.0, 250, 490], ['z', -197, 4.0, -110, 150],
    ['z', -158, 3.2, -200, -130], ['z', -18, 3.2, -200, -130],
  ];
  function blocked(x, z) {
    for (const [rx, rz, rw, rd] of rects) {
      if (Math.abs(x - rx) <= rw / 2 && Math.abs(z - rz) <= rd / 2) return true;
    }
    for (const [axis, c, hw, min, max] of roadTests) {
      if (axis === 'x') {
        if (x >= min && x <= max && Math.abs(z - c) <= hw) return true;
      } else if (z >= min && z <= max && Math.abs(x - c) <= hw) {
        return true;
      }
    }
    return false;
  }

  // ---- tree collection ----
  const trees = [];
  function addTree(type, x, z, opts = {}) {
    const {
      palette = 'green', scale = 1, color = null, baseY = null,
      allowWater = false, allowOutside = false,
    } = opts;
    if (!allowWater && isWater(x, z)) return false;
    if (!allowOutside && (x < -579 || x > 716 || z < -348 || z > 336)) return false;
    if (!opts.forceBlocked && blocked(x, z)) return false;
    const s = scale * (0.82 + rng() * 0.36);
    let r;
    let h;
    let trunkH;
    let trunkR;
    if (type === 'pine') {
      r = 2.55 * s; h = 9.4 * s; trunkH = 2.9 * s; trunkR = 0.34 * s;
    } else if (type === 'poplar') {
      r = 2.15 * s; h = 13.8 * s; trunkH = 3.8 * s; trunkR = 0.38 * s;
    } else if (type === 'willow') {
      r = 4.0 * s; h = 5.4 * s; trunkH = 3.0 * s; trunkR = 0.38 * s;
    } else {
      r = 3.1 * s; h = 6.7 * s; trunkH = 3.2 * s; trunkR = 0.34 * s;
    }
    const p = PALETTES[palette] || PALETTES.green;
    trees.push({
      type, x, z, baseY: baseY ?? groundHeight(x, z) + 0.035, r, h, trunkH, trunkR,
      color: color ?? pick(rng, p), rot: rng() * PI * 2,
    });
    return true;
  }

  function scatter(cx, cz, radius, count, weights, { minDist = 2.6, avoid = [], paletteOverride = null, allowWater = false, baseY = null } = {}) {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const a = rng() * PI * 2;
      const rr = Math.sqrt(rng()) * radius;
      const x = cx + Math.cos(a) * rr;
      const z = cz + Math.sin(a) * rr;
      if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < minDist)) continue;
      const total = weights.reduce((s, w) => s + w.weight, 0);
      let r = rng() * total;
      let chosen = weights[0];
      for (const w of weights) {
        if (r < w.weight) {
          chosen = w;
          break;
        }
        r -= w.weight;
      }
      const ok = addTree(chosen.type, x, z, {
        palette: paletteOverride || chosen.palette, allowWater, baseY,
      });
      if (ok) placed++;
    }
  }

  function rowTrees(x1, z1, x2, z2, count, type, palette, { scale = 1, skip = null, allowOutside = false, checkBlocked = false } = {}) {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = x1 + (x2 - x1) * t + (rng() - 0.5) * 1.6;
      const z = z1 + (z2 - z1) * t + (rng() - 0.5) * 1.6;
      if (skip && skip(x, z)) continue;
      if (isWater(x, z)) continue;
      addTree(type, x, z, {
        palette, scale: scale * (0.9 + rng() * 0.2), allowOutside, forceBlocked: !checkBlocked,
      });
    }
  }

  /* ---------- campus boundary hedges ---------- */
  {
    const hedgeMat = M.hedgeMat;
    const addHedge = (x, z, w, d, h = 1.5) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hedgeMat);
      m.position.set(x, h / 2 + 0.05, z);
      m.castShadow = true;
      m.receiveShadow = true;
      groups.green.add(m);
    };
    // east edge; skip east gate
    addHedge(703.3, -174, 2.4, 316, 1.6);
    addHedge(703.3, 174, 2.4, 316, 1.6);
    // west edge; skip west gate
    addHedge(-566.3, -177, 2.4, 322, 1.6);
    addHedge(-566.3, 177, 2.4, 322, 1.6);
    // north edge; skip north gate
    addHedge(-324, -333.3, 480, 2.4, 1.6);
    addHedge(322, -333.3, 762, 2.4, 1.6);
    // south edge
    addHedge(-330, 316.3, 470, 2.2, 1.3);
    addHedge(250, 316.3, 900, 2.2, 1.3);
  }

  /* ---------- 香山公园：山丘 + 亭 + 林 ---------- */
  const xiangshanGroup = (() => {
    const g = new THREE.Group();
    g.userData.landmarkId = 'xiangshan-park';
    g.name = 'landmark:xiangshan-park';
    groups.buildings.add(g);
    ctx.interactive.push(g);
    ctx.landmarkGroups['xiangshan-park'] = g;
    // invisible broad hit cylinder for easy picking
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 30, 18), ctx.hitMaterial);
    hit.position.set(-533, 15, -226);
    g.add(hit);
    return g;
  })();
  for (const m of MOUNDS) addMound(ctx, m);

  const xiangTop = groundHeight(-533, -226) + 0.035;
  // 山顶平台
  const topMat = new THREE.MeshStandardMaterial({ color: 0xd4c8b1, roughness: 0.92 });
  const topDisc = flatDisc(10.2, topMat, -533, xiangTop + 0.03, -226, 36);
  xiangshanGroup.add(topDisc);
  addPavilion(ctx, xiangshanGroup, -533, xiangTop + 0.06, -226, { scale: 1.5, roofColor: 0x9d5a41 });
  scatter(-533, -226, 52, 54, [
    { type: 'pine', palette: 'pine', weight: 0.42 },
    { type: 'round', palette: 'gold', weight: 0.22 },
    { type: 'round', palette: 'green', weight: 0.16 },
    { type: 'round', palette: 'red', weight: 0.12 },
    { type: 'poplar', palette: 'poplar', weight: 0.08 },
  ], { minDist: 3.0, avoid: [[-533, -226, 9.5]] });

  // 桃花岭公园（官方图位于图书馆东北、教学楼北楼西侧）
  scatter(-152, -86, 25, 18, [
    { type: 'round', palette: 'red', weight: 0.38 },
    { type: 'round', palette: 'gold', weight: 0.27 },
    { type: 'round', palette: 'green', weight: 0.25 },
    { type: 'pine', palette: 'pine', weight: 0.1 },
  ], { minDist: 2.8, avoid: [[-152, -86, 3.6]] });

  /* ---------- named woodlands ---------- */
  // 红叶林
  scatter(-339, -222, 33, 28, [
    { type: 'round', palette: 'red', weight: 0.68 },
    { type: 'round', palette: 'gold', weight: 0.22 },
    { type: 'round', palette: 'green', weight: 0.1 },
  ], { minDist: 2.5 });
  // 雪峰林
  scatter(-180, -247, 30, 16, [
    { type: 'poplar', palette: 'poplar', weight: 0.82 },
    { type: 'round', palette: 'gold', weight: 0.18 },
  ], { minDist: 2.7 });
  // 栗子林
  scatter(-535, -60, 26, 14, [
    { type: 'round', palette: 'green', weight: 0.55 },
    { type: 'round', palette: 'gold', weight: 0.3 },
    { type: 'pine', palette: 'pine', weight: 0.15 },
  ], { minDist: 2.7 });
  // 风景林
  scatter(-502, 136, 27, 20, [
    { type: 'pine', palette: 'pine', weight: 0.38 },
    { type: 'round', palette: 'gold', weight: 0.24 },
    { type: 'round', palette: 'green', weight: 0.22 },
    { type: 'round', palette: 'red', weight: 0.16 },
  ], { minDist: 2.8 });
  // 红果林
  scatter(-325, 154, 20, 11, [
    { type: 'round', palette: 'red', weight: 0.56 },
    { type: 'round', palette: 'gold', weight: 0.34 },
    { type: 'round', palette: 'green', weight: 0.1 },
  ], { minDist: 2.5 });
  // 槐花林
  scatter(154, -151, 24, 9, [
    { type: 'round', palette: 'light', weight: 0.62 },
    { type: 'round', palette: 'green', weight: 0.38 },
  ], { minDist: 2.4 });
  // 药材林
  scatter(524, -62, 26, 11, [
    { type: 'round', palette: 'green', weight: 0.55 },
    { type: 'round', palette: 'red', weight: 0.25 },
    { type: 'pine', palette: 'pine', weight: 0.2 },
  ], { minDist: 2.5 });

  // 柳林（凤翔河南岸，官方图在河两岸各标一处）
  rowTrees(-330, 295, 520, 295, 58, 'willow', 'willow', { scale: 1.05, checkBlocked: true });
  // 校园南侧外围林带（前景纵深）
  rowTrees(-540, 340, 680, 340, 48, 'round', 'gold', { scale: 1.02, allowOutside: true, checkBlocked: true });
  rowTrees(-560, 374, 690, 374, 34, 'round', 'green', { scale: 1.05, allowOutside: true, checkBlocked: true });
  rowTrees(-580, 408, 700, 408, 26, 'poplar', 'poplar', { scale: 0.88, allowOutside: true, checkBlocked: true });
  // 香山与西侧校区外围
  rowTrees(-563, -326, -563, 318, 28, 'pine', 'pine', { scale: 1.0, skip: (x, z) => Math.abs(z) < 16 });

  // 北边界树带
  rowTrees(-558, -328, -90, -328, 21, 'round', 'green', { scale: 0.9, skip: (x) => Math.abs(x + 75) < 18 });
  rowTrees(-58, -328, 700, -328, 26, 'round', 'green', { scale: 0.9, skip: (x) => Math.abs(x - 75) < 16 });
  // 东边界（长城路两侧）
  rowTrees(718, -330, 718, -20, 14, 'poplar', 'poplar', { scale: 0.82, checkBlocked: true });
  rowTrees(718, 20, 718, 318, 12, 'poplar', 'poplar', { scale: 0.82, checkBlocked: true });
  rowTrees(752, -330, 752, -20, 14, 'poplar', 'poplar', { scale: 0.82, allowOutside: true, checkBlocked: true });
  rowTrees(752, 20, 752, 318, 12, 'poplar', 'poplar', { scale: 0.82, allowOutside: true, checkBlocked: true });

  /* ---------- street trees ---------- */
  // 中轴（星祥路西段 + 东方大道东段），在图书馆大屋盖、同力桥、东环路与东门处留空
  const axisSkip = (x, z) => {
    if (x > -198 && x < -78) return true; // 图书馆大屋盖与入口
    if (Math.abs(x - 214) < 58) return true; // 同力桥
    if (Math.abs(x - 260) < 9) return true; // 东环路
    if (Math.abs(x - 681) < 25) return true; // 东门
    if (Math.abs(x - 533) < 20 && z > 0) return true; // 药用植物园入口
    return false;
  };
  rowTrees(-550, -9.3, -205, -9.3, 18, 'round', 'gold', { scale: 1.02, skip: axisSkip, checkBlocked: true });
  rowTrees(-550, 9.3, -205, 9.3, 18, 'round', 'gold', { scale: 1.02, skip: axisSkip, checkBlocked: true });
  rowTrees(84, -9.3, 158, -9.3, 4, 'round', 'gold', { scale: 1.0, skip: axisSkip, checkBlocked: true });
  rowTrees(84, 9.3, 158, 9.3, 4, 'round', 'gold', { scale: 1.0, skip: axisSkip, checkBlocked: true });
  rowTrees(290, -9.3, 660, -9.3, 18, 'round', 'gold', { scale: 1.02, skip: axisSkip, checkBlocked: true });
  rowTrees(290, 9.3, 660, 9.3, 18, 'round', 'gold', { scale: 1.02, skip: axisSkip, checkBlocked: true });

  // 北环路
  const northSkip = (x) => Math.abs(x + 158) < 10 || Math.abs(x + 18) < 10 || Math.abs(x + 75) < 10;
  rowTrees(-345, -219.5, 250, -219.5, 34, 'round', 'green', { scale: 0.96, checkBlocked: true, skip: northSkip });
  rowTrees(-345, -196.5, 250, -196.5, 34, 'round', 'green', { scale: 0.96, checkBlocked: true, skip: northSkip });
  // 南环路
  rowTrees(-345, 248.5, 250, 248.5, 34, 'round', 'gold', { scale: 0.95, checkBlocked: true });
  rowTrees(-345, 271.5, 250, 271.5, 34, 'round', 'green', { scale: 0.95, checkBlocked: true });
  // 西环路 & 东环路
  rowTrees(-368, -200, -368, 250, 22, 'round', 'gold', { scale: 0.92, checkBlocked: true, skip: (x, z) => Math.abs(z) < 9 });
  rowTrees(-346, -200, -346, 250, 22, 'round', 'green', { scale: 0.92, checkBlocked: true, skip: (x, z) => Math.abs(z) < 9 });
  rowTrees(250, -200, 250, 250, 22, 'round', 'green', { scale: 0.92, checkBlocked: true, skip: (x, z) => Math.abs(z) < 9 });
  rowTrees(270, -200, 270, 250, 22, 'round', 'gold', { scale: 0.92, checkBlocked: true, skip: (x, z) => Math.abs(z) < 9 });
  // 泰安街
  const dormRoadSkip = (x) => Math.abs(x - 68) < 8 || Math.abs(x - 132) < 8 || Math.abs(x - 228) < 18;
  rowTrees(0, -253, 480, -253, 22, 'round', 'green', { scale: 0.88, checkBlocked: true, skip: dormRoadSkip });
  rowTrees(0, -271, 480, -271, 22, 'round', 'gold', { scale: 0.88, checkBlocked: true, skip: dormRoadSkip });
  // 求知路
  rowTrees(-330, 163.0, 250, 163.0, 20, 'round', 'gold', { scale: 0.86, checkBlocked: true, skip: (x) => Math.abs(x - 2) < 20 || Math.abs(x + 197) < 10 });
  // 紫薇园南路
  rowTrees(270, -98, 490, -98, 8, 'round', 'gold', { scale: 0.85, checkBlocked: true });

  /* ---------- gardens / pocket parks ---------- */
  const gardenPathMat = new THREE.MeshStandardMaterial({ color: 0xd4c8b4, roughness: 0.92 });
  const gardenLawnMat = new THREE.MeshStandardMaterial({ color: 0x8b9b62, roughness: 0.98 });
  const bedMats = {
    green: new THREE.MeshStandardMaterial({ color: 0x7d9255, roughness: 0.96 }),
    rose: new THREE.MeshStandardMaterial({ color: 0xb3827c, roughness: 0.95 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xbfa05c, roughness: 0.95 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x7d9a88, roughness: 0.95 }),
  };

  function gardenBase(x, z, r, { cross = true, center = true, bedColors = null, y = 0.16 } = {}) {
    const ring = new THREE.RingGeometry(r * 0.8, r, 56);
    ring.rotateX(-PI / 2);
    const ringMesh = new THREE.Mesh(ring, gardenPathMat);
    ringMesh.position.set(x, y, z);
    ringMesh.receiveShadow = true;
    groups.roads.add(ringMesh);
    groups.green.add(flatDisc(r * 0.8, gardenLawnMat, x, y - 0.005, z, 48));
    if (cross) {
      groups.roads.add(flatRect(2.2, r * 1.55, gardenPathMat, x, y + 0.01, z));
      groups.roads.add(flatRect(r * 1.55, 2.2, gardenPathMat, x, y + 0.012, z));
    }
    if (center) {
      groups.green.add(flatDisc(r * 0.2, bedMats.rose, x, y + 0.02, z, 24));
    }
    if (bedColors) {
      bedColors.forEach((c, i) => {
        const a = (i / bedColors.length) * PI * 2 + PI / 4;
        const cx = x + Math.cos(a) * r * 0.48;
        const cz = z + Math.sin(a) * r * 0.48;
        const m = flatDisc(r * 0.15, bedMats[c] || bedMats.green, cx, y + 0.025, cz, 20);
        groups.green.add(m);
      });
    }
  }

  // 杏坛公园（官方图在求实园北侧、汇源湖西北）
  gardenBase(105, -92, 13, { bedColors: ['green', 'gold', 'rose', 'teal'] });
  scatter(105, -92, 11.8, 8, [
    { type: 'round', palette: 'gold', weight: 0.5 }, { type: 'round', palette: 'green', weight: 0.5 },
  ], { minDist: 3.0, avoid: [[105, -92, 5.8]] });
  // 求实园（图面约 45m 直径，东侧紧邻汇源湖）
  gardenBase(121, -48, 21, { bedColors: ['green', 'rose', 'gold', 'teal'] });
  scatter(121, -48, 19, 10, [
    { type: 'round', palette: 'green', weight: 0.5 }, { type: 'round', palette: 'gold', weight: 0.5 },
  ], { minDist: 3.0, avoid: [[121, -48, 6.0]] });
  // 创业园（文源广场东南）
  gardenBase(121, 48, 21, { center: false, bedColors: ['gold', 'green', 'rose', 'teal'] });
  addPavilion(ctx, groups.green, 121, 0.22, 48, { scale: 0.8, roofColor: 0x9d5a41 });
  scatter(121, 48, 19, 10, [
    { type: 'round', palette: 'gold', weight: 0.55 }, { type: 'round', palette: 'green', weight: 0.45 },
  ], { minDist: 3.0, avoid: [[121, 48, 7.0]] });
  // 百草园（官方图在红果林东侧、泰山广场西侧；求知路以南）
  gardenBase(-152, 190, 24, { center: true, bedColors: ['green', 'teal', 'rose', 'gold'] });
  scatter(-152, 190, 22, 12, [
    { type: 'round', palette: 'green', weight: 0.5 }, { type: 'round', palette: 'light', weight: 0.3 },
    { type: 'round', palette: 'gold', weight: 0.2 },
  ], { minDist: 3.0, avoid: [[-152, 190, 7.4]] });
  // 百花园（官方图在泰山广场东侧；求知路以南）
  gardenBase(128, 204, 24, { center: false, bedColors: ['rose', 'gold', 'green', 'teal'] });
  scatter(128, 204, 22, 12, [
    { type: 'round', palette: 'red', weight: 0.25 }, { type: 'round', palette: 'green', weight: 0.4 },
    { type: 'round', palette: 'gold', weight: 0.2 }, { type: 'round', palette: 'light', weight: 0.15 },
  ], { minDist: 3.0, avoid: [[128, 204, 5.0]] });
  // 樱花园（杏园东侧）
  gardenBase(218, -241, 13, { center: true });
  scatter(218, -241, 11.4, 9, [
    { type: 'round', palette: 'red', weight: 0.35 }, { type: 'round', palette: 'light', weight: 0.35 },
    { type: 'round', palette: 'gold', weight: 0.3 },
  ], { minDist: 2.8, avoid: [[218, -241, 4.0]] });

  // 药用植物园（可交互）
  {
    const g = new THREE.Group();
    g.userData.landmarkId = 'medicinal-garden';
    g.name = 'landmark:medicinal-garden';
    groups.buildings.add(g);
    ctx.interactive.push(g);
    ctx.landmarkGroups['medicinal-garden'] = g;
    // 官方平面图此处标注为“草本植物”，资料中对应的名称是药用植物园
    const hit = flatRect(56, 56, ctx.hitMaterial, 533, 0.35, 59);
    hit.receiveShadow = false;
    g.add(hit);

    gardenBase(533, 59, 26, { center: true, bedColors: ['green', 'gold', 'rose', 'teal'] });
    addPavilion(ctx, groups.green, 533, 0.22, 59, { scale: 0.82, roofColor: 0x8f5e3a });
    // 草药畦
    const bedMatrices = [
      [512, 69, 8, 5, 'green'], [554, 69, 8, 5, 'teal'], [512, 49, 8, 5, 'gold'], [554, 49, 8, 5, 'rose'],
    ];
    for (const [bx, bz, bw, bd, c] of bedMatrices) {
      const bed = flatRect(bw, bd, bedMats[c], bx, 0.2, bz);
      g.add(bed);
    }
    scatter(533, 59, 24, 12, [
      { type: 'round', palette: 'green', weight: 0.55 }, { type: 'round', palette: 'gold', weight: 0.25 },
      { type: 'round', palette: 'red', weight: 0.2 },
    ], { minDist: 3.0, avoid: [[533, 59, 9.0]] });
    // 入口景石标牌（朝向南侧主干道方向）
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.7, 0.35), new THREE.MeshStandardMaterial({ color: 0x4e514a, roughness: 0.65 }));
    slab.position.set(533, 0.9, 88.0);
    slab.castShadow = true;
    g.add(slab);
    const tex = T.createTextTexture({
      lines: [
        { text: '药用植物园', size: 76, weight: 700, color: '#e3c281', font: '"STZhongsong", "SimSun", serif', gap: 0.9 },
        { text: 'MEDICINAL BOTANICAL GARDEN', size: 22, weight: 500, color: '#d5c39a', font: '"Bahnschrift", "Segoe UI", sans-serif' },
      ],
      width: 720, height: 170, background: null,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    sign.position.set(533, 0.95, 88.2);
    g.add(sign);
  }

  // 凤凰坪公园（国际交流中心东侧、凤翔湖东岸）
  gardenBase(-407, 244, 29, { center: false, bedColors: ['rose', 'gold', 'green', 'teal'] });
  addPavilion(ctx, groups.green, -407, 0.22, 244, { scale: 1.1, roofColor: 0x9d5a41 });
  // 凤凰坪以红叶为主
  scatter(-407, 244, 27, 15, [
    { type: 'round', palette: 'red', weight: 0.6 }, { type: 'round', palette: 'gold', weight: 0.25 },
    { type: 'pine', palette: 'pine', weight: 0.15 },
  ], { minDist: 3.2, avoid: [[-407, 244, 8.2]] });

  // 同心岛（凤翔湖湖心）
  addPavilion(ctx, groups.green, -350, 0.25, 262, { scale: 0.92, roofColor: 0x9d5a41 });
  addTree('willow', -358, 264, { palette: 'willow', baseY: 0.18, allowWater: true, allowOutside: true, forceBlocked: true, scale: 0.9 });
  addTree('willow', -342, 261, { palette: 'willow', baseY: 0.18, allowWater: true, allowOutside: true, forceBlocked: true, scale: 0.82 });

  // 实验楼与图书馆之间的草坪
  scatter(-255, -32, 16, 8, [
    { type: 'round', palette: 'gold', weight: 0.45 }, { type: 'round', palette: 'green', weight: 0.4 },
    { type: 'pine', palette: 'pine', weight: 0.15 },
  ], { minDist: 3.2 });
  // 教师公寓西侧（校园西界）
  scatter(-520, 60, 18, 8, [
    { type: 'round', palette: 'gold', weight: 0.4 }, { type: 'pine', palette: 'pine', weight: 0.35 },
    { type: 'round', palette: 'green', weight: 0.25 },
  ], { minDist: 3.4 });
  // 东门广场北侧绿带
  scatter(640, 30, 12, 5, [
    { type: 'round', palette: 'gold', weight: 0.4 }, { type: 'round', palette: 'green', weight: 0.35 },
    { type: 'pine', palette: 'pine', weight: 0.25 },
  ], { minDist: 3.2, avoid: [[533, 59, 28], [681, 0, 22]] });
  // 影像博物馆周边绿带（博物馆为示意体量，位于体育场东侧）
  scatter(535, 192, 14, 5, [
    { type: 'round', palette: 'green', weight: 0.6 }, { type: 'pine', palette: 'pine', weight: 0.4 },
  ], { minDist: 3.0, avoid: [[505, 175, 22]] });
  // 东门两侧
  scatter(650, 25, 7, 4, [{ type: 'round', palette: 'gold', weight: 1 }], { minDist: 3.0, avoid: [[681, 0, 22]] });
  scatter(650, -25, 7, 4, [{ type: 'round', palette: 'green', weight: 1 }], { minDist: 3.0, avoid: [[681, 0, 22]] });
  // 北门西侧
  scatter(-110, -318, 6, 3, [{ type: 'round', palette: 'green', weight: 1 }], { minDist: 2.8, avoid: [[-140, -324, 20]] });
  // 宿舍区楼间
  scatter(400, -300, 18, 5, [{ type: 'round', palette: 'gold', weight: 0.6 }, { type: 'round', palette: 'green', weight: 0.4 }], { minDist: 3.0 });
  scatter(520, -250, 14, 4, [{ type: 'round', palette: 'gold', weight: 0.5 }, { type: 'pine', palette: 'pine', weight: 0.5 }], { minDist: 3.0 });
  // 图书馆东西两侧（朝东大门两侧的景观树）
  addTree('round', -198, -64, { palette: 'gold', scale: 0.9, forceBlocked: true });
  addTree('round', -198, 64, { palette: 'green', scale: 0.88, forceBlocked: true });
  addTree('round', -60, -64, { palette: 'gold', scale: 0.9, forceBlocked: true });
  addTree('round', -60, 64, { palette: 'green', scale: 0.88, forceBlocked: true });

  /* ---------- 按 Apple Maps 卫星影像补充的校园林带与草坪绿化 ---------- */
  // 卫星图上校园核心区、湖岸、东侧至长城路之间及宿舍区周边均有浓密乔木；
  // 这里用“混合林”补植，避免大片空草坪，同时保留金秋主色调作为点缀。
  const mixedWoods = [
    { type: 'round', palette: 'green', weight: 0.42 },
    { type: 'round', palette: 'gold', weight: 0.2 },
    { type: 'round', palette: 'red', weight: 0.08 },
    { type: 'pine', palette: 'pine', weight: 0.2 },
    { type: 'poplar', palette: 'poplar', weight: 0.1 },
  ];
  const woodlandPatches = [
    // 东侧林带：体育场、影像博物馆、药用植物园与东门之间的成片乔木
    [610, 150, 82, 54, [[505, 175, 30], [681, 0, 36], [533, 59, 34], [606, -60, 36], [488, 105, 16]]],
    [620, -70, 72, 34, [[533, 59, 36], [606, -60, 32], [524, -62, 36]]],
    [620, -220, 58, 22, []],
    [590, 260, 48, 16, [[505, 175, 30], [408, 139, 62]]],
    // 北侧：宿舍、食堂与东环路之间的林带
    [400, -175, 55, 18, [[338, -181, 26], [458, -270, 32], [468, -194, 32]]],
    [560, -180, 55, 20, [[478, -116, 30], [468, -194, 30]]],
    [240, -200, 50, 14, [[232, -278, 30], [148, -253, 30]]],
    // 核心区与湖岸
    [120, 118, 42, 11, [[0, 1, 86], [128, 189, 28]]],
    [370, 60, 46, 14, [[408, 139, 64], [410, 58, 27], [346, 144, 46]]],
    [160, -128, 44, 12, [[146, -92, 28], [121, -48, 24], [105, -92, 20]]],
    [500, -160, 40, 12, [[533, 59, 30], [606, -60, 30]]],
    // 西侧、西南与山脚
    [-270, -220, 55, 18, [[-339, -222, 34], [-180, -247, 30], [-152, -86, 28]]],
    [-450, -150, 42, 12, [[-500, 188, 24], [-424, 34, 30], [-384, 34, 30], [-424, 60, 30], [-384, 60, 30], [-424, 86, 30], [-384, 86, 30]]],
    [-300, 120, 36, 10, [[-325, 154, 24], [-152, 173, 30]]],
    [-330, 280, 44, 12, [[-407, 244, 30], [-350, 262, 22], [-290, 278, 22]]],
    [-150, 300, 38, 10, []],
    [40, 300, 36, 9, [[2, 213, 72]]],
  ];
  for (const [cx, cz, r, count, avoid] of woodlandPatches) {
    scatter(cx, cz, r, count, mixedWoods, { minDist: 3.2, avoid });
  }
  // 补植：核心区外围、南侧林带与东门两侧的成组乔木
  const infillGroves = [
    [60, -200, 40, 12], [310, -60, 28, 7], [315, 30, 26, 6], [540, 110, 26, 8],
    [650, 150, 28, 9], [620, 40, 29, 9], [660, 250, 26, 8], [240, 308, 35, 10],
    [400, 300, 35, 10], [-60, 312, 30, 9], [-220, 305, 30, 8], [-450, -250, 30, 8],
    [-400, -80, 26, 7], [-500, 20, 24, 6], [-290, 30, 22, 7], [-500, -160, 26, 7],
    [-120, -200, 30, 9], [100, -120, 28, 8],
  ];
  for (const [cx, cz, r, count] of infillGroves) {
    scatter(cx, cz, r, count, mixedWoods, { minDist: 3.2 });
  }
  // 湖岸垂柳（卫星图中水系周边为成片垂柳与杂木）
  for (const [cx, cz, r, count] of [
    [90, -140, 34, 6], [200, 70, 36, 8], [360, 30, 34, 6],
    [310, 210, 34, 7], [-390, 190, 30, 5], [40, 250, 40, 6], [-270, 250, 28, 5],
  ]) {
    scatter(cx, cz, r, count, [{ type: 'willow', palette: 'willow', weight: 1 }], { minDist: 2.8 });
  }

  /* ---------- 香山、桃花岭的景石小径 ---------- */
  // 在香山南坡设置三处观景小平台，增强层次
  for (const [ox, oz] of [[-40, 30], [32, 26], [-10, 46]]) {
    const x = -533 + ox;
    const z = -226 + oz;
    const y = groundHeight(x, z);
    const disc = flatDisc(4.2, new THREE.MeshStandardMaterial({ color: 0xcdbfa7, roughness: 0.92 }), x, y + 0.08, z, 20);
    xiangshanGroup.add(disc);
  }

  // ---- build instanced trees ----
  const dummy = new THREE.Object3D();
  const typeDefs = {
    round: new THREE.IcosahedronGeometry(1, 1),
    pine: new THREE.ConeGeometry(1, 1, 8, 1),
    poplar: new THREE.IcosahedronGeometry(1, 1),
    willow: new THREE.IcosahedronGeometry(1, 1),
  };
  let totalTrees = 0;
  for (const type of Object.keys(typeDefs)) {
    const list = trees.filter((t) => t.type === type);
    if (!list.length) continue;
    totalTrees += list.length;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.93, metalness: 0.0, flatShading: true,
    });
    const mesh = new THREE.InstancedMesh(typeDefs[type], mat, list.length);
    mesh.name = `Trees_${type}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    list.forEach((t, i) => {
      if (type === 'pine') {
        dummy.position.set(t.x, t.baseY + t.trunkH * 0.82 + t.h / 2, t.z);
        dummy.scale.set(t.r, t.h, t.r);
      } else if (type === 'poplar') {
        dummy.position.set(t.x, t.baseY + t.trunkH + t.h * 0.42, t.z);
        dummy.scale.set(t.r, t.h / 2, t.r);
      } else if (type === 'willow') {
        dummy.position.set(t.x, t.baseY + t.trunkH + t.h * 0.38, t.z);
        dummy.scale.set(t.r, t.h / 2, t.r);
      } else {
        dummy.position.set(t.x, t.baseY + t.trunkH + t.h * 0.42, t.z);
        dummy.scale.set(t.r, t.h / 2, t.r);
      }
      dummy.rotation.set(0, t.rot, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(t.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    groups.green.add(mesh);
  }
  // trunks
  {
    const geo = new THREE.CylinderGeometry(0.28, 0.42, 1, 6);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x5e4e3c, roughness: 1, metalness: 0 });
    const mesh = new THREE.InstancedMesh(geo, mat, trees.length);
    mesh.name = 'Tree_Trunks';
    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.baseY, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.trunkR, t.trunkH, t.trunkR);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    groups.green.add(mesh);
  }
  ctx.treeCount = totalTrees;

  // ---- decorative labels ----
  ctx.sceneLabels.push(
    { text: '桃 花 岭 公 园', x: -152, y: 15, z: -84, kind: 'scenic', priority: 2 },
    { text: '凤 凰 坪 公 园', x: -407, y: 16, z: 244, kind: 'scenic', priority: 2 },
    { text: '百 草 园', x: -152, y: 10, z: 190, kind: 'scenic', priority: 2 },
    { text: '百 花 园', x: 128, y: 10, z: 204, kind: 'scenic', priority: 2 },
    { text: '杏 坛 公 园', x: 105, y: 9, z: -92, kind: 'scenic', priority: 3 },
    { text: '求 实 园', x: 121, y: 8, z: -48, kind: 'scenic', priority: 3 },
    { text: '创 业 园', x: 121, y: 9, z: 48, kind: 'scenic', priority: 3 },
    { text: '樱 花 园', x: 218, y: 9, z: -241, kind: 'scenic', priority: 3 },
    { text: '同 心 岛', x: -350, y: 11, z: 262, kind: 'scenic', priority: 3 },
    { text: '天 源 桥', x: -18, y: 9, z: -166, kind: 'bridge', priority: 3 },
    { text: '文 源 桥', x: -158, y: 9, z: -166, kind: 'bridge', priority: 3 },
    { text: '凤 翔 桥', x: -290, y: 9, z: 278, kind: 'bridge', priority: 3 },
    { text: '红 叶 林', x: -339, y: 16, z: -222, kind: 'scenic', priority: 4 },
    { text: '雪 峰 林', x: -180, y: 16, z: -247, kind: 'scenic', priority: 4 },
    { text: '栗 子 林', x: -535, y: 14, z: -60, kind: 'scenic', priority: 4 },
    { text: '风 景 林', x: -502, y: 14, z: 136, kind: 'scenic', priority: 4 },
    { text: '红 果 林', x: -325, y: 13, z: 154, kind: 'scenic', priority: 4 },
    { text: '药 材 林', x: 524, y: 14, z: -62, kind: 'scenic', priority: 4 },
    { text: '北 操 场', x: -2, y: 13, z: -276, kind: 'scenic', priority: 3 },
    { text: '鸿 源 桥', x: 260, y: 9, z: 108, kind: 'bridge', priority: 4 },
  );
}

/* ------------------------------------------------------------------ */
/*  Sky & mountains                                                    */
/* ------------------------------------------------------------------ */

function hash1(n) {
  const s = Math.sin(n * 127.1) * 43758.5453123;
  return s - Math.floor(s);
}

function createRidge({ z, width, depth, peaks, seed, colorLow, colorHigh, rows = 6, cols = 96 }) {
  const positions = [];
  const colors = [];
  const indices = [];
  const profile = [0, 0.55, 0.86, 1.0, 0.8, 0.38];
  const zOffsets = [depth * 0.56, depth * 0.3, depth * 0.09, -depth * 0.08, -depth * 0.28, -depth * 0.6];
  const low = new THREE.Color(colorLow);
  const high = new THREE.Color(colorHigh);
  const maxPeak = Math.max(...peaks.map((p) => p.h));

  const heightAt = (x) => {
    let h = 0;
    for (const p of peaks) {
      const d = (x - p.x) / p.w;
      h += p.h * Math.exp(-d * d * 1.6);
    }
    const noise = 0.82 + 0.12 * Math.sin(x * 0.006 + seed * 2.1) + 0.06 * Math.sin(x * 0.017 - seed * 1.3);
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (x + width / 2) / width))), 0.42);
    return Math.max(0, h * noise * taper);
  };

  for (let c = 0; c <= cols; c++) {
    const x = -width / 2 + (c / cols) * width;
    const h = heightAt(x);
    for (let r = 0; r < rows; r++) {
      const y = h * profile[r];
      positions.push(x, y, z + zOffsets[r]);
      const t = Math.min(1, y / (maxPeak * 0.95));
      const col = low.clone().lerp(high, t);
      // subtle warm/cool variation
      const v = 0.92 + 0.16 * hash1(c * 3.7 + r * 9.1 + seed);
      col.multiplyScalar(v);
      colors.push(col.r, col.g, col.b);
    }
  }
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows - 1; r++) {
      const a = c * rows + r;
      const b = (c + 1) * rows + r;
      const d = a + 1;
      const e = b + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, metalness: 0, flatShading: true,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildAtmosphere(ctx) {
  const { groups } = ctx;

  // ---- sky dome ----
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(0x4f7fa6) },
      uHorizon: { value: new THREE.Color(0xf1c9a0) },
      uSunColor: { value: new THREE.Color(0xffd49a) },
      uSunDir: { value: new THREE.Vector3(0.3, 0.4, 0.6) },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uCloud: { value: 0.7 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uNight;
      uniform float uCloud;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.60));
        float haze = pow(1.0 - h, 5.0);
        col = mix(col, uHorizon * 1.04, haze * 0.55);

        vec3 sd = normalize(uSunDir);
        float dotSun = max(dot(d, sd), 0.0);
        float disc = smoothstep(0.9992, 0.99975, dotSun);
        float sunGlow = pow(dotSun, 170.0) * 0.55 + pow(dotSun, 14.0) * 0.28;
        float sunUp = smoothstep(-0.03, 0.08, sd.y);
        col += uSunColor * (disc * 2.6 + sunGlow) * sunUp;

        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.22);
          float n = fbm(uv * 0.85 + vec2(uTime * 0.004, 0.0));
          float n2 = fbm(uv * 2.0 - vec2(uTime * 0.006, 0.0));
          float cloud = smoothstep(0.5, 0.86, n * 0.72 + n2 * 0.34);
          cloud *= smoothstep(0.015, 0.22, d.y) * uCloud;
          vec3 ccol = mix(vec3(0.78, 0.83, 0.86), vec3(1.0, 0.93, 0.83), clamp(0.28 + dotSun * 0.85, 0.0, 1.0));
          ccol = mix(ccol, uSunColor, smoothstep(0.68, 0.96, n) * 0.38);
          ccol = mix(ccol, vec3(0.18, 0.24, 0.32), uNight * 0.78);
          col = mix(col, ccol, cloud * 0.7);
        }

        if (uNight > 0.01) {
          vec3 sp = floor(d * 360.0);
          float s = hash21(sp.xy + sp.z * 17.0);
          float star = smoothstep(0.9972, 1.0, s) * (0.55 + 0.45 * sin(uTime * 1.8 + s * 48.0));
          col += vec3(0.84, 0.9, 1.0) * star * uNight * smoothstep(0.04, 0.35, d.y) * 1.5;
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  ctx.skyMat = skyMat;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8500, 48, 24), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  groups.sky.add(sky);

  // ---- mountain ranges (泰山余脉意象) ----
  // 近景丘陵：把校园与远山自然衔接，避免大片空地
  const foothill = createRidge({
    z: -760, width: 4400, depth: 440, seed: 5,
    peaks: [
      { x: -1500, h: 46, w: 620 }, { x: -760, h: 70, w: 560 }, { x: -150, h: 46, w: 480 },
      { x: 520, h: 82, w: 620 }, { x: 1180, h: 58, w: 560 }, { x: 1850, h: 42, w: 520 },
    ],
    colorLow: 0x32483a, colorHigh: 0x4e6455,
  });
  const near = createRidge({
    z: -1120, width: 4900, depth: 620, seed: 3,
    peaks: [
      { x: -1550, h: 190, w: 560 }, { x: -760, h: 250, w: 600 }, { x: -40, h: 300, w: 520 },
      { x: 680, h: 335, w: 640 }, { x: 1480, h: 225, w: 520 }, { x: 2180, h: 170, w: 500 },
    ],
    colorLow: 0x33493f, colorHigh: 0x6a7b6e,
  });
  const mid = createRidge({
    z: -1780, width: 5700, depth: 720, seed: 7,
    peaks: [
      { x: -1750, h: 350, w: 720 }, { x: -820, h: 470, w: 700 }, { x: 80, h: 660, w: 640 },
      { x: 900, h: 520, w: 680 }, { x: 1850, h: 370, w: 720 },
    ],
    colorLow: 0x465c5b, colorHigh: 0x7f9290,
  });
  const far = createRidge({
    z: -2500, width: 7000, depth: 820, seed: 11,
    peaks: [
      { x: -2200, h: 470, w: 900 }, { x: -950, h: 650, w: 820 }, { x: 250, h: 840, w: 760 },
      { x: 1350, h: 610, w: 780 }, { x: 2350, h: 500, w: 900 },
    ],
    colorLow: 0x5d727a, colorHigh: 0x9baaae,
  });
  for (const m of [foothill, far, mid, near]) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    groups.base.add(m);
  }
  ctx.mountainMeshes = { foothill, near, mid, far };

  // 山体标签由主界面以固定题签方式呈现（见 main.js 的 mountain-caption），
  // 避免随视角移动时被顶部栏遮挡。
}
