import * as THREE from 'three';
import {
  addPortico, addSignPlane, makeBlock, addCable, addGlassCurtain, addVerticalFins,
} from './builders.js';
import { DORMENS } from './layout.js';
import { createTextTexture, mulberry32 } from './textures.js';

const PI = Math.PI;

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */

function landmarkGroup(ctx, id) {
  const g = new THREE.Group();
  g.name = `landmark:${id}`;
  g.userData.landmarkId = id;
  ctx.groups.buildings.add(g);
  ctx.interactive.push(g);
  ctx.landmarkGroups[id] = g;
  return g;
}

function addHitPlane(ctx, parent, w, d, x = 0, z = 0, y = 0.25, rotationY = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ctx.hitMaterial);
  mesh.rotation.x = -PI / 2;
  mesh.rotation.z = rotationY;
  mesh.position.set(x, y, z);
  mesh.renderOrder = -1;
  parent.add(mesh);
  return mesh;
}

function addBox(parent, mat, w, h, d, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  if (opts.rotation) m.rotation.set(...opts.rotation);
  parent.add(m);
  return m;
}

function addBeamBetween(parent, a, b, thickness, material, depth = null) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = new THREE.BoxGeometry(depth ?? thickness, len, thickness);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  泰山图书馆                                                         */
/* ------------------------------------------------------------------ */

function buildLibrary(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'library');
  // 按 Apple Maps 卫星影像与实际校园方向校正：
  // 图书馆主体为南北向展开，正门与 100m 宽的大屋盖朝东，正对文源广场、东方大道与东门。
  // 旋转 +90° 后，原模型的“南立面”变为东立面（世界 +X），轴线从门前向东经过文源广场与同力桥。
  g.position.set(-130, 0, 0);
  g.rotation.y = Math.PI / 2;

  const main = makeBlock(ctx, {
    w: 92, d: 44, h: 25, style: 'libraryBase', tint: 0xfffaf1, floors: 6,
    roofColor: 0xd9d2c4, roofDressing: true, seed: 11,
  });
  g.add(main);

  // 南立面玻璃幕墙
  addGlassCurtain(ctx, g, {
    width: 80, height: 19.4, x: 0, y: 14.25, z: 22.16,
    cols: 18, rows: 5, mat: M.glassLobby, frameMat: M.stoneLight,
    frameSize: 0.2, depth: 0.3, rotationY: 0,
  });

  // 中央玻璃圆厅 + 穹顶
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(8.6, 8.6, 25.4, 40, 1, true),
    M.glassLobby,
  );
  drum.position.set(0, 12.7, 19.5);
  drum.castShadow = false;
  g.add(drum);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 25.4, 0.26), M.stoneLight);
    rib.position.set(Math.cos(a) * 8.62, 12.7, 19.5 + Math.sin(a) * 8.62);
    rib.rotation.y = -a;
    g.add(rib);
  }
  for (const y of [4.4, 9.0, 13.6, 18.2, 22.8]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.65, 0.15, 6, 44), M.stoneLight);
    ring.rotation.x = PI / 2;
    ring.position.set(0, y, 19.5);
    g.add(ring);
  }
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(8.6, 36, 14, 0, PI * 2, 0, PI / 2),
    M.glassDome,
  );
  dome.position.set(0, 25.4, 19.5);
  g.add(dome);
  const domeRibs = new THREE.Mesh(
    new THREE.SphereGeometry(8.67, 24, 8, 0, PI * 2, 0, PI / 2),
    ctx.materials.domeRibMat,
  );
  domeRibs.position.set(0, 25.4, 19.5);
  g.add(domeRibs);
  // 穹顶尖饰
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), M.gold);
  finial.position.set(0, 34.25, 19.5);
  g.add(finial);

  // 西侧弧形玻璃厅
  const westDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(8.7, 8.7, 17.6, 36, 1, false),
    M.glassLobby,
  );
  westDrum.position.set(-36, 8.8, 22.8);
  g.add(westDrum);
  for (const y of [4.4, 8.8, 13.2, 17.4]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.74, 0.16, 6, 40), M.stoneLight);
    ring.rotation.x = PI / 2;
    ring.position.set(-36, y, 22.8);
    g.add(ring);
  }
  const westCap = new THREE.Mesh(new THREE.CylinderGeometry(9.1, 9.1, 0.5, 36), M.stoneLight);
  westCap.position.set(-36, 17.85, 22.8);
  g.add(westCap);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 17.6, 0.22), M.stoneLight);
    rib.position.set(-36 + Math.cos(a) * 8.72, 8.8, 22.8 + Math.sin(a) * 8.72);
    rib.rotation.y = -a;
    g.add(rib);
  }

  // 东侧红色体块
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb64a3b, roughness: 0.72, metalness: 0.04 });
  addBox(g, redMat, 17.5, 20.2, 21, 38.2, 10.1, 24.6);
  addBox(g, M.stoneLight, 18.1, 0.5, 21.6, 38.2, 20.45, 24.6);
  addBox(g, M.stoneWarm, 18.1, 0.6, 21.6, 38.2, 0.3, 24.6);
  for (const x of [33.2, 38.2, 43.2]) {
    addBox(g, M.glassDark, 0.7, 15.5, 0.16, x, 10.5, 35.14, { castShadow: false });
  }
  addBox(g, M.gold, 0.18, 16, 0.22, 29.4, 10.3, 35.16, { castShadow: false });

  // 大屋盖
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xe9e4d8, roughness: 0.4, metalness: 0.35,
  });
  const canopy = addBox(g, canopyMat, 100, 1.15, 30, 0, 21.05, 37);
  canopy.castShadow = true;
  // 木质吊顶
  const soffit = addBox(g, new THREE.MeshStandardMaterial({ color: 0xbfa27c, roughness: 0.8 }), 94, 0.1, 26, 0, 20.42, 37);
  soffit.castShadow = false;
  // 屋盖前缘金属收边
  addBox(g, M.gold, 100.2, 0.18, 0.22, 0, 21.56, 52.06, { castShadow: false });
  addBox(g, canopyMat, 100.2, 0.7, 0.5, 0, 20.7, 52.0, { castShadow: false });
  // 屋盖下暖色灯带
  for (const z of [29, 36, 43]) {
    const strip = addBox(g, ctx.sharedWarmStrip, 84, 0.08, 0.3, 0, 20.32, z, { castShadow: false, receiveShadow: false });
    strip.renderOrder = 2;
  }

  // 前廊立柱
  for (let i = 0; i < 9; i++) {
    const cx = -44 + i * 11;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 20.4, 16), M.stoneLight);
    col.position.set(cx, 10.2, 47.4);
    col.castShadow = true;
    g.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 0.45, 16), M.stoneWarm);
    base.position.set(cx, 0.225, 47.4);
    g.add(base);
  }
  // 柱间挂落 / 细金属拉杆
  for (let i = 0; i < 8; i++) {
    const x = -38.5 + i * 11;
    addBox(g, M.gold, 0.12, 0.12, 1.6, x, 20.2, 47.4, { castShadow: false });
  }

  // 图书馆门牌
  addSignPlane(g, {
    text: '泰山图书馆',
    sub: 'TAISHAN LIBRARY',
    x: 0, y: 20.1, z: 52.36,
    width: 25, height: 3.4,
    color: '#183b3a', subColor: '#7f6a44',
  });

  // 入口小广场（透明拾取面，位于朝东的大屋盖下）
  addHitPlane(ctx, g, 108, 31, 0, 38, 0.25);

  // 入口雨棚下暖光（用于夜景补光）
  const entryGlow = new THREE.PointLight(0xffc27b, 0, 55, 2);
  entryGlow.position.set(0, 12, 34);
  g.add(entryGlow);
  ctx.nightLights.push({ light: entryGlow, max: 90 });
}

/* ------------------------------------------------------------------ */
/*  文源广场                                                           */
/* ------------------------------------------------------------------ */

function buildWenyuanPlaza(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'wenyuan-plaza');
  addHitPlane(ctx, g, 148, 106, 0, 1, 0.23);

  // 中央水景（广场中心与主轴线重合）
  const fx = 0;
  const fz = 1;
  const basinOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 11.2, 0.85, 56),
    M.stoneLight,
  );
  basinOuter.position.set(fx, 0.62, fz);
  basinOuter.receiveShadow = true;
  g.add(basinOuter);
  const basinInner = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 9.5, 0.75, 56),
    M.stoneWarm,
  );
  basinInner.position.set(fx, 0.74, fz);
  g.add(basinInner);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(9.35, 56),
    M.waterFountain,
  );
  water.rotation.x = -PI / 2;
  water.position.set(fx, 1.12, fz);
  g.add(water);

  // 中央雕塑：源 · 环
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.8, 1.7, 24), M.stoneWarm);
  pedestal.position.set(fx, 1.65, fz);
  pedestal.castShadow = true;
  g.add(pedestal);
  const ringSculpt = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.36, 16, 64), M.copper);
  ringSculpt.position.set(fx, 5.3, fz);
  ringSculpt.rotation.y = 0.25;
  ringSculpt.castShadow = true;
  g.add(ringSculpt);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 18), M.gold);
  orb.position.set(fx, 6.8, fz);
  orb.castShadow = true;
  g.add(orb);

  // 环形喷泉水柱
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0xdaf4f2, transparent: true, opacity: 0.55, depthWrite: false,
  });
  const jets = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2;
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.6, 6, 1, true), jetMat);
    jet.position.set(fx + Math.cos(a) * 6.2, 2.4, fz + Math.sin(a) * 6.2);
    jet.userData.phase = i * 0.6;
    g.add(jet);
    jets.push(jet);
  }
  ctx.animated.push((t) => {
    for (const j of jets) {
      const k = 0.72 + 0.28 * Math.sin(t * 2.4 + j.userData.phase);
      j.scale.y = k;
      j.position.y = 1.1 + 1.3 * k;
    }
  });

  // 四角花池
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const planter = addBox(g, M.stoneWarm, 15, 0.7, 9, sx * 54, 0.4, 1 + sz * 40, { castShadow: true });
    planter.receiveShadow = true;
    addBox(g, ctx.materials.hedgeMat, 13.4, 0.75, 7.4, sx * 54, 1.0, 1 + sz * 40, { castShadow: true });
  }
}

/* ------------------------------------------------------------------ */
/*  泰山广场                                                           */
/* ------------------------------------------------------------------ */

function buildTaishanSquare(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'taishan-square');
  addHitPlane(ctx, g, 150, 86, 2, 213, 0.24);

  // 中央泰山石
  const base1 = addBox(g, M.stoneWarm, 17, 0.45, 10, 2, 0.38, 214);
  const base2 = addBox(g, M.stoneLight, 13.5, 0.45, 7.4, 2, 0.83, 214);
  base1.receiveShadow = true;
  base2.receiveShadow = true;
  const steleMat = new THREE.MeshStandardMaterial({ color: 0x4d4d47, roughness: 0.58, metalness: 0.06 });
  const stele = addBox(g, steleMat, 5.2, 6.8, 1.15, 2, 4.45, 214);
  stele.castShadow = true;
  addBox(g, M.gold, 5.6, 0.28, 1.35, 2, 7.95, 214);
  // 石面刻字
  addSignPlane(g, {
    text: '泰山',
    x: 2, y: 5.15, z: 214.66,
    width: 3.8, height: 3.8,
    color: '#e0bd77',
    font: '"STKaiti", "KaiTi", "STZhongsong", serif',
    weight: 700,
    letterSpacing: 8,
  });
  addBox(g, new THREE.MeshStandardMaterial({ color: 0xa33a2d, roughness: 0.6 }), 0.52, 0.52, 0.08, 2, 3.1, 214.64, { castShadow: false });
  // 两侧矮石柱
  for (const sx of [-1, 1]) {
    addBox(g, M.stoneLight, 1.4, 3.4, 1.4, 2 + sx * 9.5, 1.9, 214);
    addBox(g, M.stoneWarm, 2.0, 0.45, 2.0, 2 + sx * 9.5, 3.85, 214);
    addBox(g, M.stoneWarm, 2.2, 0.4, 2.2, 2 + sx * 9.5, 0.2, 214);
  }
  // 低矮花池
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, M.stoneWarm, 9, 0.55, 2.4, 2 + sx * 52, 0.33, 213 + sz * 24);
      addBox(g, ctx.materials.hedgeMat, 8.2, 0.65, 1.7, 2 + sx * 52, 0.92, 213 + sz * 24);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  教学楼（北楼 / 南楼）                                              */
/* ------------------------------------------------------------------ */

function buildTeaching(ctx, { id, x, z, side }) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, id);
  g.position.set(x, 0, z);
  const north = side === 'north';

  const wingOffsets = [-74, -40, 40, 74];
  const wingZ = north ? -8 : 2;
  const spineZ = north ? 10 : -16;
  const centralZ = north ? 4 : 8;
  const centralDepth = north ? 30 : 28;
  const centralFloors = north ? 7 : 6;
  const centralH = centralFloors * 4;
  const tint = north ? 0xf5efe4 : 0xf7f1e7;

  // 连廊主体
  g.add(makeBlock(ctx, {
    w: 176, d: 18, h: 24, style: 'academic', tint, floors: 6,
    roofColor: 0xd7d0c2, x: 0, z: spineZ, seed: north ? 21 : 26, roofDressing: true, solar: true,
  }));

  wingOffsets.forEach((wx, i) => {
    g.add(makeBlock(ctx, {
      w: 22, d: 38, h: 24, style: 'academic', tint,
      floors: 6, roofColor: 0xd7d0c2, x: wx, z: wingZ,
      seed: (north ? 31 : 36) + i * 7, roofDressing: true, solar: false,
    }));
  });

  // 中央门厅体量
  g.add(makeBlock(ctx, {
    w: 33, d: centralDepth, h: centralH, style: 'academic', tint: 0xfaf4e9,
    floors: centralFloors, roofColor: 0xd2cabb, x: 0, z: centralZ,
    seed: north ? 45 : 46, roofDressing: true, sky: true,
  }));

  const zFront = north ? 19 : 22;
  addGlassCurtain(ctx, g, {
    width: 10.5, height: centralH - 6.2, x: 0, y: (centralH + 5.5) / 2, z: zFront + 0.16,
    cols: 4, rows: Math.max(2, Math.floor(centralH / 6)), mat: M.glassLobby, frameMat: M.stoneLight,
    frameSize: 0.24, depth: 0.28,
  });
  addVerticalFins(g, {
    x: 0, y: centralH / 2 + 1.4, z: zFront + 0.32, width: 27, height: centralH - 5,
    count: 6, mat: M.stoneLight, finW: 0.3, finD: 0.42,
  });

  addPortico(ctx, g, {
    x: 0, zFront, width: 30, depth: 8, height: 5.4, columns: 4,
    steps: 2, columnRadius: 0.46,
    signText: north ? '教学楼（北楼）' : '教学楼（南楼）',
    signSub: north ? 'TEACHING BUILDING · NORTH' : 'TEACHING BUILDING · SOUTH',
    signWidth: 21,
  });

  // 端部竖向格栅
  for (const wx of [-86, 86]) {
    addVerticalFins(g, {
      x: wx, y: 12, z: spineZ + (north ? 9.25 : 9.25), width: 15, height: 21,
      count: 5, mat: M.stoneWarm, finW: 0.28, finD: 0.38,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  行政办公楼                                                         */
/* ------------------------------------------------------------------ */

function buildAdmin(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'admin-office');
  // 官方图：行政办公楼在汇源湖北侧、东环路西侧，南向面向东方大道。
  // 略微收窄东西向体量，避免东翼压到东环路；与平面图约 70m 宽的建筑基底一致。
  g.position.set(220, 0, -84);
  g.scale.x = 0.84;

  g.add(makeBlock(ctx, {
    w: 74, d: 28, h: 28, style: 'admin', tint: 0xfcf6e9, floors: 7,
    roofColor: 0xcfc7b8, x: 0, z: -5, seed: 51, roofDressing: true,
  }));
  for (const [wx, seed] of [[-36, 52], [36, 53]]) {
    g.add(makeBlock(ctx, {
      w: 18, d: 30, h: 23, style: 'admin', tint: 0xf7f0e1, floors: 6,
      roofColor: 0xcfc7b8, x: wx, z: 2, seed, roofDressing: true,
    }));
  }

  // 入口台基
  addBox(g, M.stoneLight, 47, 1.05, 13, 0, 0.52, 14.5);
  addBox(g, M.stoneLight, 49, 0.35, 1.5, 0, 0.17, 21.5);
  addBox(g, M.stoneWarm, 51, 0.35, 1.5, 0, 0.17, 23.0);

  // 柱廊
  for (let i = 0; i < 6; i++) {
    const cx = -20 + i * 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 12.4, 18), M.stoneLight);
    col.position.set(cx, 1.05 + 6.2, 17.2);
    col.castShadow = true;
    g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 1.7), M.stoneLight);
    cap.position.set(cx, 13.55, 17.2);
    g.add(cap);
  }
  // 檐部
  addBox(g, M.stoneLight, 47, 1.5, 9.6, 0, 14.45, 16.4);
  addBox(g, M.gold, 47.2, 0.16, 0.28, 0, 15.25, 21.22, { castShadow: false });
  addBox(g, M.stoneWarm, 47.6, 0.5, 10.4, 0, 13.7, 16.4);

  // 山花
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-23, 0);
  pedShape.lineTo(23, 0);
  pedShape.lineTo(0, 4.6);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 8.6, bevelEnabled: false });
  pedGeo.translate(0, 0, -4.3);
  const pediment = new THREE.Mesh(pedGeo, M.stoneLight);
  pediment.position.set(0, 15.2, 18.1);
  pediment.castShadow = true;
  g.add(pediment);
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(1.5, 36), M.gold);
  emblem.position.set(0, 17.9, 22.75);
  emblem.castShadow = true;
  g.add(emblem);
  const emblemInner = new THREE.Mesh(new THREE.CircleGeometry(1.05, 36), M.copper);
  emblemInner.position.set(0, 17.9, 22.78);
  g.add(emblemInner);
  addSignPlane(g, {
    text: '行政办公楼',
    sub: 'ADMINISTRATION',
    x: 0, y: 14.45, z: 21.47, width: 19, height: 2.6,
    color: '#f2e5c8', subColor: '#d9c08a',
  });

  // 台阶
  for (let i = 0; i < 3; i++) {
    addBox(g, M.stoneWarm, 46 - i * 2.0, 0.22, 1.5, 0, 0.12 + i * 0.03, 23.8 + i * 1.45);
  }
  // 屋顶旗杆
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 11, 8), M.lightMetal);
  pole.position.set(-27, 33.5, -5);
  g.add(pole);
  const flag = addBox(g, new THREE.MeshStandardMaterial({ color: 0xb33c30, roughness: 0.8, side: THREE.DoubleSide }), 3.2, 2.0, 0.06, -25.4, 37.0, -5, { castShadow: false });
  flag.rotation.z = 0.04;
}

/* ------------------------------------------------------------------ */
/*  实验楼（物理 / 化学）                                              */
/* ------------------------------------------------------------------ */

function buildLab(ctx, { id, x, z, sign, sub, seed, tint = 0xf2f1eb }) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, id);
  g.position.set(x, 0, z);

  g.add(makeBlock(ctx, {
    w: 74, d: 46, h: 22, style: 'lab', tint, floors: 5,
    roofColor: 0xd3d1c8, x: 0, z: 0, seed, roofDressing: true, sky: true,
  }));

  // 南侧玻璃楼梯厅
  g.add(makeBlock(ctx, {
    w: 18, d: 7, h: 23.6, style: 'lab', tint: 0xf6f4ec, floors: 5,
    roofColor: 0xd3d1c8, x: 0, z: 24.4, seed: seed + 3, roofDressing: true, plinth: false,
  }));
  addGlassCurtain(ctx, g, {
    width: 12.5, height: 19.4, x: 0, y: 12.2, z: 28.06, cols: 4, rows: 4,
    mat: M.glassLobby, frameMat: M.stoneLight, frameSize: 0.24, depth: 0.28,
  });
  addVerticalFins(g, {
    x: 0, y: 13.2, z: 28.22, width: 16, height: 18, count: 4,
    mat: M.stoneWarm, finW: 0.3, finD: 0.42,
  });

  addPortico(ctx, g, {
    x: 0, zFront: 28, width: 23, depth: 6, height: 5.3, columns: 4,
    steps: 2, columnRadius: 0.42, signText: sign, signSub: sub, signWidth: 17,
  });

  // 侧面竖向遮阳百叶
  for (const sx of [-38.2, 38.2]) {
    for (const sz of [-10, 10]) {
      addVerticalFins(g, {
        x: sx, y: 11.5, z: sz, width: 16, height: 17, count: 5,
        mat: M.stoneWarm, finW: 0.28, finD: 0.38, rotationY: PI / 2,
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/*  放射楼                                                             */
/* ------------------------------------------------------------------ */

function buildRadiology(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'radiology-building');
  g.position.set(606, 0, -60);

  g.add(makeBlock(ctx, {
    w: 64, d: 38, h: 17.2, style: 'lab', tint: 0xf4f0e6, floors: 4,
    roofColor: 0xcfc7b8, x: 0, z: 0, seed: 61, roofDressing: true, solar: true,
  }));
  // 南侧门厅
  g.add(makeBlock(ctx, {
    w: 24, d: 7, h: 18.6, style: 'lab', tint: 0xf8f4eb, floors: 4,
    roofColor: 0xcfc7b8, x: 0, z: 20.5, seed: 62, roofDressing: false, plinth: false,
  }));
  addGlassCurtain(ctx, g, {
    width: 19, height: 15.2, x: 0, y: 9.3, z: 24.06, cols: 5, rows: 4,
    mat: M.glassLobby, frameMat: M.copper, frameSize: 0.26, depth: 0.32,
  });

  // 入口上方铜色圆环 —— 放射影像意象
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.42, 18, 64), M.copper);
  ring.position.set(0, 12.4, 24.48);
  ring.castShadow = true;
  g.add(ring);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(3.25, 48), M.glassDome);
  lens.position.set(0, 12.4, 24.42);
  g.add(lens);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    const tick = addBox(g, M.gold, 0.16, 0.8, 0.2, Math.cos(a) * 3.7, 12.4 + Math.sin(a) * 3.7, 24.54, { castShadow: false });
    tick.rotation.z = a;
  }

  // 屋顶铜色小穹顶
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7.6, 32, 14, 0, PI * 2, 0, PI / 2),
    M.copper,
  );
  dome.scale.y = 0.52;
  dome.position.set(0, 17.2, 1.5);
  dome.castShadow = true;
  g.add(dome);
  const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.9, 0.6, 32), M.stoneWarm);
  domeBase.position.set(0, 17.35, 1.5);
  g.add(domeBase);

  addPortico(ctx, g, {
    x: 0, zFront: 24, width: 21, depth: 5.2, height: 4.6, columns: 4,
    steps: 2, columnRadius: 0.38, signText: '放射楼', signSub: 'RADIOLOGY BUILDING', signWidth: 15,
  });
}

/* ------------------------------------------------------------------ */
/*  国际交流中心                                                       */
/* ------------------------------------------------------------------ */

function buildInternationalCenter(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'international-center');
  g.position.set(-489, 0, 240);

  g.add(makeBlock(ctx, {
    w: 86, d: 34, h: 24, style: 'admin', tint: 0xf7ecdc, floors: 6,
    roofColor: 0xcbbca6, x: 0, z: -4, seed: 71, roofDressing: true,
  }));
  for (const [wx, seed] of [[-39, 72], [39, 73]]) {
    g.add(makeBlock(ctx, {
      w: 16, d: 25, h: 20.5, style: 'admin', tint: 0xf9f0e1, floors: 5,
      roofColor: 0xcbbca6, x: wx, z: 7, seed, roofDressing: true,
    }));
  }
  // 中央玻璃圆厅
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 20, 32, 1, false), M.glassLobby);
  drum.position.set(0, 10, 17);
  g.add(drum);
  for (const y of [5, 10, 15, 19.8]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(7.46, 0.14, 6, 36), M.stoneLight);
    r.rotation.x = PI / 2;
    r.position.set(0, y, 17);
    g.add(r);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 7.9, 0.6, 32), M.stoneLight);
  cap.position.set(0, 20.3, 17);
  g.add(cap);

  addPortico(ctx, g, {
    x: 0, zFront: 23, width: 30, depth: 9, height: 6.2, columns: 4,
    steps: 2, columnRadius: 0.5, signText: '国际交流中心', signSub: 'INTERNATIONAL EXCHANGE CENTER', signWidth: 25,
  });
  // 入口前景观水池
  const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 36), M.waterFountain);
  pool.rotation.x = -PI / 2;
  pool.position.set(0, 0.22, 37.5);
  g.add(pool);
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(8.1, 0.4, 8, 40), M.stoneLight);
  poolRim.rotation.x = PI / 2;
  poolRim.position.set(0, 0.28, 37.5);
  g.add(poolRim);
}

/* ------------------------------------------------------------------ */
/*  校医院                                                             */
/* ------------------------------------------------------------------ */

function buildHospital(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'university-hospital');
  g.position.set(-140, 0, -324);
  g.add(makeBlock(ctx, {
    w: 28, d: 18, h: 10.5, style: 'clinic', tint: 0xffffff, floors: 3,
    roofColor: 0xd3cec2, x: 0, z: 0, seed: 81, roofDressing: true, solar: false,
  }));
  // 入口雨棚
  addBox(g, M.cream, 10, 0.42, 4.2, 0, 3.8, 10.6);
  for (const sx of [-4.3, 4.3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.6, 10), M.stoneLight);
    col.position.set(sx, 1.8, 11.8);
    col.castShadow = true;
    g.add(col);
  }
  // 红十字标志
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb8372b, roughness: 0.55 });
  addBox(g, redMat, 0.95, 3.0, 0.25, 0, 12.8, 7.6, { castShadow: false });
  addBox(g, redMat, 3.0, 0.95, 0.25, 0, 12.8, 7.6, { castShadow: false });
  addBox(g, M.cream, 4.4, 4.4, 0.22, 0, 12.8, 7.45, { castShadow: false });
  addBox(g, redMat, 0.95, 3.0, 0.18, 0, 12.8, 7.62, { castShadow: false });
  addBox(g, redMat, 3.0, 0.95, 0.18, 0, 12.8, 7.62, { castShadow: false });
  addSignPlane(g, {
    text: '校医院',
    sub: 'CAMPUS CLINIC',
    x: 0, y: 5.25, z: 9.16, width: 11, height: 2.8, color: '#1e3d3b',
  });
  addGlassCurtain(ctx, g, {
    width: 8.4, height: 3.0, x: 0, y: 1.8, z: 9.14, cols: 4, rows: 1,
    mat: M.glassLobby, frameMat: M.stoneLight, frameSize: 0.18, depth: 0.2,
  });
}

/* ------------------------------------------------------------------ */
/*  大学生活动中心                                                     */
/* ------------------------------------------------------------------ */

function buildStudentCenter(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'student-center');
  // 新体育场北侧、东方大道北侧（护理学院2022攻略）；官方平面图该处为绿地，按公开资料做示意落位
  g.position.set(410, 0, -42);

  g.add(makeBlock(ctx, {
    w: 28, d: 19, h: 10.8, style: 'lab', tint: 0xf7f1e6, floors: 3,
    roofColor: 0xcfc8ba, x: 0, z: 0, seed: 85, roofDressing: true, sky: true,
  }));
  addGlassCurtain(ctx, g, {
    width: 22, height: 7.4, x: 0, y: 5.2, z: 9.56, cols: 6, rows: 2,
    mat: M.glassLobby, frameMat: M.wood, frameSize: 0.26, depth: 0.3,
  });
  addBox(g, M.wood, 24, 0.35, 4.6, 0, 4.4, 11.6);
  addBox(g, M.gold, 24.2, 0.12, 0.2, 0, 4.6, 13.95, { castShadow: false });
  addSignPlane(g, {
    text: '大学生活动中心',
    sub: 'STUDENT ACTIVITY CENTER',
    x: 0, y: 8.4, z: 9.6, width: 22, height: 3.4,
    color: '#f4ecda', subColor: '#e5d3a6',
  });
  // 入口雨棚
  addBox(g, M.cream, 18, 0.35, 5, 0, 4.1, 12.3);
  for (const sx of [-7.6, 7.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 3.9, 10), M.stoneLight);
    col.position.set(sx, 1.95, 14.4);
    col.castShadow = true;
    g.add(col);
  }
}

/* ------------------------------------------------------------------ */
/*  学生宿舍与生活区                                                   */
/* ------------------------------------------------------------------ */

function addDorm(ctx, parent, { name, x, z, w, d, tint, seed, solar = false, withSign = true, floors = 6 }) {
  const M = ctx.materials;
  const bg = new THREE.Group();
  bg.position.set(x, 0, z);
  parent.add(bg);
  const h = floors * 3.2 + 0.6;
  bg.add(makeBlock(ctx, {
    w, d, h, style: 'dorm', tint, floors, roofColor: 0xcfc3ad, x: 0, z: 0,
    seed, roofDressing: true, solar, plinth: true,
  }));
  // 南立面阳台板与栏板
  for (let f = 1; f < floors; f++) {
    const y = f * 3.2;
    addBox(bg, M.stoneLight, w * 0.84, 0.16, 1.05, 0, y + 0.1, d / 2 + 0.52, { castShadow: false });
    addBox(bg, M.warmStone, w * 0.84, 0.62, 0.12, 0, y + 0.52, d / 2 + 1.03, { castShadow: false });
    addBox(bg, M.midMetal, w * 0.84, 0.07, 0.13, 0, y + 0.86, d / 2 + 1.03, { castShadow: false });
  }
  // 入口小雨棚
  addBox(bg, M.cream, 7.5, 0.32, 2.0, 0, 3.15, d / 2 + 1.0);
  if (withSign) {
    addSignPlane(bg, {
      text: name,
      sub: name === '研究生公寓' ? 'GRADUATE RESIDENCE' : 'RESIDENCE HALL',
      x: 0, y: 3.95, z: d / 2 + 1.98, width: 8.4, height: 2.1,
      color: '#f4ecdb', subColor: '#dcc79a', weight: 700,
    });
  }
}

function buildDormZone(ctx) {
  const g = landmarkGroup(ctx, 'dorm-zone');
  const tints = [0xf2e9d7, 0xecd9c2, 0xf5eedf, 0xe9d7bf];

  // 北排与东侧：栗园、桂园、松竹园、桃园、榴园、紫薇园、玉兰园（按官方平面图落位）
  DORMENS.rowA.forEach((dorm, i) => {
    addDorm(ctx, g, {
      name: dorm.name, x: dorm.x, z: dorm.z, w: 44, d: 15,
      tint: tints[i % tints.length], seed: 100 + i, solar: i % 2 === 0,
    });
  });
  // 南排：杏园
  DORMENS.rowB.forEach((dorm, i) => {
    addDorm(ctx, g, {
      name: dorm.name, x: dorm.x, z: dorm.z, w: dorm.w || 40, d: 15,
      tint: tints[(i + 2) % tints.length], seed: 130 + i, solar: false,
      withSign: dorm.name !== '学生公寓',
    });
  });
  // 研究生公寓（北操场西侧 3 栋，与官方图一致）
  for (let i = 0; i < 3; i++) {
    addDorm(ctx, g, {
      name: '研究生公寓', x: -102, z: -300 + i * 28, w: 30, d: 14,
      tint: i % 2 ? 0xeedcc3 : 0xf1e6d2, seed: 150 + i, withSign: i === 0,
    });
  }
  // 教师公寓（西环路西侧，北、南两组；官方图有明确楼群，按示意体量补建）
  const teacherBlocks = [
    [-424, -64], [-384, -64], [-424, -38], [-384, -38],
    [-424, 34], [-384, 34], [-424, 60], [-384, 60], [-424, 86], [-384, 86],
  ];
  teacherBlocks.forEach(([x, z], i) => {
    addDorm(ctx, g, {
      name: '教师公寓', x, z, w: 32, d: 13, floors: 4,
      tint: tints[(i + 1) % tints.length], seed: 170 + i, withSign: false,
    });
  });
  // 留学生公寓（国际交流中心北侧）
  addDorm(ctx, g, {
    name: '留学生公寓', x: -500, z: 188, w: 30, d: 14, floors: 5,
    tint: 0xf1e7d5, seed: 184, withSign: true,
  });
  // 后勤服务楼（平安广场北侧）
  addDorm(ctx, g, {
    name: '后勤服务楼', x: 228, z: -300, w: 58, d: 16, floors: 5,
    tint: 0xf0e7d8, seed: 188, withSign: false, solar: true,
  });
  // 楼间绿地小节点
  addBox(g, ctx.materials.stoneWarm, 24, 0.18, 12, 398, 0.1, -252, { castShadow: false });
}

/* ------------------------------------------------------------------ */
/*  餐厅                                                               */
/* ------------------------------------------------------------------ */

function buildCanteens(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'canteens');

  // 官方平面图明确标注位置的两座餐厅：泰山厅（杏园东侧）、龙山厅（松竹园南侧）
  const configs = [
    { name: '泰山厅', sub: 'TAISHAN DINING HALL', x: 148, z: -245, seed: 161, w: 38 },
    { name: '龙山厅', sub: 'LONGSHAN DINING HALL', x: 338, z: -181, seed: 162, w: 40 },
  ];
  for (const c of configs) {
    const bg = new THREE.Group();
    bg.position.set(c.x, 0, c.z);
    g.add(bg);
    bg.add(makeBlock(ctx, {
      w: c.w, d: 22, h: 11, style: 'academic', tint: 0xf5e2c6, floors: 3,
      roofColor: 0xa9694d, x: 0, z: 0, seed: c.seed, roofDressing: true, solar: true,
    }));
    addGlassCurtain(ctx, bg, {
      width: c.w * 0.72, height: 6.2, x: 0, y: 4.1, z: 11.06, cols: 8, rows: 2,
      mat: M.glassLobby, frameMat: M.wood, frameSize: 0.24, depth: 0.28,
    });
    addPortico(ctx, bg, {
      x: 0, zFront: 11, width: c.w * 0.86, depth: 5.4, height: 4.35, columns: 4,
      steps: 2, columnRadius: 0.36, signText: c.name, signSub: c.sub,
      signWidth: 20, glow: true,
    });
    addBox(bg, M.roofTile, c.w + 1.2, 0.5, 23.2, 0, 11.15, 0);
    addBox(bg, M.cream, c.w * 0.5, 0.5, 3.2, 0, 11.6, 0);
    // 侧边室外平台栏杆
    addBox(bg, M.wood, 12, 0.25, 3.6, c.w / 2 + 4.5, 0.25, 16.5);
  }

  // 平安广场：以官方图粉色矩形（约52m×25m）为准，位于后勤服务楼与泰安街之间
  addBox(g, M.stoneLight, 48, 0.16, 24, 232, 0.08, -278, { castShadow: false });
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.85, 20), M.stoneWarm);
  planter.position.set(232, 0.42, -278);
  planter.receiveShadow = true;
  g.add(planter);
}

/* ------------------------------------------------------------------ */
/*  东门 / 北门 / 西门                                                 */
/* ------------------------------------------------------------------ */

function buildEastGate(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'east-gate');
  g.position.set(681, 0, 0);

  const tealMat = new THREE.MeshStandardMaterial({ color: 0x16484a, roughness: 0.45, metalness: 0.25 });
  // 两座门柱
  for (const sz of [-14.6, 14.6]) {
    addBox(g, M.stoneLight, 5.0, 12.2, 5.2, 0, 6.1, sz);
    addBox(g, M.stoneWarm, 5.8, 0.8, 6.0, 0, 0.4, sz);
    addBox(g, M.gold, 5.3, 0.28, 5.5, 0, 12.4, sz);
    addBox(g, M.stoneLight, 5.8, 0.45, 6.0, 0, 12.7, sz);
    // 竖向刻线
    for (const sx of [-1.4, 0, 1.4]) {
      addBox(g, M.stoneWarm, 0.16, 9.0, 0.08, sx, 6.2, sz + 2.62, { castShadow: false });
    }
  }
  // 横梁
  addBox(g, tealMat, 5.0, 3.5, 34.6, 0, 13.7, 0);
  addBox(g, M.gold, 5.25, 0.18, 34.9, 0, 15.51, 0);
  addBox(g, M.gold, 5.25, 0.14, 34.9, 0, 11.93, 0);
  addSignPlane(g, {
    text: '山东第一医科大学',
    sub: 'SHANDONG FIRST MEDICAL UNIVERSITY · TAI\'AN CHANGCHENG ROAD CAMPUS',
    x: 2.56, y: 13.72, z: 0, width: 31, height: 3.2,
    rotationY: PI / 2, color: '#f4ecdb', subColor: '#e1c88f',
    letterSpacing: 3,
  });
  addSignPlane(g, {
    text: '山东第一医科大学',
    sub: '泰安长城路校区',
    x: -2.56, y: 13.72, z: 0, width: 27, height: 3.2,
    rotationY: -PI / 2, color: '#f4ecdb', subColor: '#e1c88f',
    letterSpacing: 3,
  });
  // 侧翼景墙
  for (const sz of [-1, 1]) {
    addBox(g, M.stoneLight, 1.2, 2.8, 9.0, 4.2, 1.4, sz * 22.5);
    addBox(g, M.stoneWarm, 1.6, 0.35, 9.4, 4.2, 2.95, sz * 22.5);
  }
  // 入口地面拾取盒
  const hit = new THREE.Mesh(new THREE.BoxGeometry(7, 12, 40), ctx.hitMaterial);
  hit.position.set(0, 6, 0);
  g.add(hit);
}

function buildNorthGate(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'north-gate');
  g.position.set(-75, 0, -336);
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1b4a4a, roughness: 0.45, metalness: 0.25 });
  for (const sx of [-6.2, 6.2]) {
    addBox(g, M.stoneLight, 2.4, 8.4, 2.8, sx, 4.2, 0);
    addBox(g, M.stoneWarm, 3.0, 0.55, 3.4, sx, 0.28, 0);
    addBox(g, M.gold, 2.6, 0.18, 3.0, sx, 8.5, 0);
  }
  addBox(g, tealMat, 15.2, 2.4, 2.6, 0, 9.3, 0);
  addBox(g, M.gold, 15.5, 0.14, 2.8, 0, 10.55, 0);
  addSignPlane(g, {
    text: '山东第一医科大学',
    sub: 'NORTH GATE · 北门',
    x: 0, y: 9.34, z: 1.36, width: 13.2, height: 2.3,
    color: '#f4ecdb', subColor: '#e1c88f', letterSpacing: 1.5,
  });
  addSignPlane(g, {
    text: '山东第一医科大学',
    sub: 'NORTH GATE · 北门',
    x: 0, y: 9.34, z: -1.36, width: 13.2, height: 2.3,
    rotationY: PI, color: '#f4ecdb', subColor: '#e1c88f', letterSpacing: 1.5,
  });
}

function buildWestGate(ctx) {
  const M = ctx.materials;
  const g = new THREE.Group();
  g.position.set(-568, 0, 0);
  ctx.groups.buildings.add(g);
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1b4a4a, roughness: 0.45, metalness: 0.25 });
  for (const sz of [-11.5, 11.5]) {
    addBox(g, M.stoneLight, 3.0, 9.2, 3.2, 0, 4.6, sz);
    addBox(g, M.gold, 3.2, 0.2, 3.4, 0, 9.2, sz);
  }
  addBox(g, tealMat, 3.2, 2.2, 25.2, 0, 10.1, 0);
  addBox(g, M.gold, 3.5, 0.14, 25.6, 0, 11.28, 0);
  addSignPlane(g, {
    text: '星祥路',
    sub: 'XINGXIANG ROAD',
    x: -1.66, y: 10.12, z: 0, width: 14, height: 2.2,
    rotationY: -PI / 2, color: '#f4ecdb', subColor: '#e1c88f',
  });
  addSignPlane(g, {
    text: '星祥路',
    sub: 'XINGXIANG ROAD',
    x: 1.66, y: 10.12, z: 0, width: 14, height: 2.2,
    rotationY: PI / 2, color: '#f4ecdb', subColor: '#e1c88f',
  });
}

/* ------------------------------------------------------------------ */
/*  同力桥                                                             */
/* ------------------------------------------------------------------ */

function buildTongliBridge(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'tongli-bridge');
  g.position.set(214, 0, 0);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe2dbcc, roughness: 0.78, metalness: 0.08 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.34, metalness: 0.45 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xd8c28e, roughness: 0.35, metalness: 0.6 });

  // 桥面
  const deck = addBox(g, deckMat, 104, 0.85, 11.4, 0, 2.45, 0);
  deck.castShadow = true;
  // 铺装面
  const topMat = new THREE.MeshStandardMaterial({ color: 0xcdbfa6, roughness: 0.9 });
  addBox(g, topMat, 103, 0.12, 7.6, 0, 2.94, 0, { castShadow: false });
  // 侧向人行带
  for (const sz of [-4.9, 4.9]) {
    addBox(g, M.stoneLight, 103, 0.22, 1.9, 0, 3.02, sz, { castShadow: false });
    // 栏杆
    addBox(g, M.lightMetal, 104, 0.12, 0.14, 0, 4.35, sz + (sz > 0 ? 0.86 : -0.86));
    for (let x = -50; x <= 50; x += 4) {
      addBox(g, M.lightMetal, 0.12, 1.3, 0.12, x, 3.7, sz + (sz > 0 ? 0.86 : -0.86), { castShadow: false });
    }
  }

  // 桥墩
  for (const bx of [-28, 28]) {
    for (const sz of [-3.6, 3.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.6, 2.4), M.concrete);
      pier.position.set(bx, 1.2, sz);
      pier.castShadow = true;
      g.add(pier);
    }
    addBox(g, M.concrete, 4.0, 0.9, 10.6, bx, 2.0, 0);
  }

  // 中央桥塔（A 形）
  const towerX = 0;
  for (const sz of [-3.1, 3.1]) {
    addBeamBetween(g, [towerX, 3.2, sz], [towerX, 33.2, sz * 0.22], 0.8, steelMat, 1.1);
  }
  addBox(g, steelMat, 1.3, 0.6, 3.9, towerX, 20.6, 0);
  addBox(g, steelMat, 1.1, 0.55, 2.2, towerX, 30.3, 0);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 8), M.gold);
  finial.position.set(towerX, 34.5, 0);
  g.add(finial);

  // 斜拉索
  for (const side of [-1, 1]) {
    for (const sz of [-4.95, 4.95]) {
      const zTop = sz * 0.24;
      for (let i = 1; i <= 6; i++) {
        const xDeck = side * (6 + i * 6.4);
        addCable(g, [0, 31.2 - i * 0.6, zTop], [xDeck, 3.45, sz], 0.075, cableMat);
      }
    }
  }

  // 桥头灯柱
  for (const lx of [-48, 48]) {
    for (const sz of [-4.9, 4.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.6, 8), M.darkMetal);
      pole.position.set(lx, 5.2, sz);
      g.add(pole);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), ctx.sharedLampHead);
      head.position.set(lx, 7.55, sz);
      g.add(head);
    }
  }

  addHitPlane(ctx, g, 106, 17, 0, 0, 3.1);

  // 桥头引道
  for (const ex of [-55, 55]) {
    addBox(g, M.stoneWarm, 6, 0.6, 13, ex, 0.3, 0);
  }
}

function buildFootbridge(ctx, { x, z, length, width = 5.2, name = 'bridge' }) {
  const g = new THREE.Group();
  g.name = `footbridge:${name}`;
  g.position.set(x, 0, z);
  ctx.groups.buildings.add(g);
  const M = ctx.materials;
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.82 });
  // 桥面
  const deck = addBox(g, deckMat, width, 0.45, length, 0, 2.15, 0);
  deck.castShadow = true;
  // 缓坡引桥
  for (const dir of [-1, 1]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, 6.2), deckMat);
    ramp.position.set(0, 1.35, dir * (length / 2 + 2.4));
    ramp.rotation.x = dir * 0.24;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    g.add(ramp);
  }
  // 桥墩
  for (const dir of [-1, 1]) {
    for (const sx of [-width / 2 + 0.6, width / 2 - 0.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 0.9), M.concrete);
      pier.position.set(sx, 1.05, dir * (length / 4));
      g.add(pier);
    }
  }
  // 栏杆
  for (const sx of [-width / 2 + 0.15, width / 2 - 0.15]) {
    addBox(g, M.stoneLight, 0.16, 0.1, length, sx, 3.65, 0);
    for (let zz = -length / 2 + 0.8; zz <= length / 2 - 0.8; zz += 2.4) {
      addBox(g, M.stoneLight, 0.13, 1.05, 0.13, sx, 3.15, zz, { castShadow: false });
    }
  }
  // 桥头灯
  for (const dir of [-1, 1]) {
    for (const sx of [-width / 2 + 0.25, width / 2 - 0.25]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 6), M.darkMetal);
      pole.position.set(sx, 3.8, dir * (length / 2 - 0.8));
      g.add(pole);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), ctx.sharedLampHead);
      head.position.set(sx, 5.35, dir * (length / 2 - 0.8));
      g.add(head);
    }
  }
  return g;
}

/* ------------------------------------------------------------------ */
/*  医学影像博物馆（示意体量）                                         */
/* ------------------------------------------------------------------ */

function buildMuseum(ctx) {
  const M = ctx.materials;
  const g = landmarkGroup(ctx, 'medical-imaging-museum');
  g.position.set(505, 0, 175);

  g.add(makeBlock(ctx, {
    w: 34, d: 22, h: 10.5, style: 'lab', tint: 0xf7f2e7, floors: 3,
    roofColor: 0xcabfae, x: 0, z: 0, seed: 86, roofDressing: true, solar: true,
  }));
  addGlassCurtain(ctx, g, {
    width: 25, height: 7.2, x: 0, y: 5.0, z: 11.08, cols: 7, rows: 2,
    mat: M.glassLobby, frameMat: M.copper, frameSize: 0.26, depth: 0.3,
  });
  // 入口上方“影像之环”
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.28, 14, 48), M.copper);
  ring.position.set(0, 7.85, 11.5);
  ring.castShadow = true;
  g.add(ring);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(1.85, 36), M.glassDome);
  lens.position.set(0, 7.85, 11.44);
  g.add(lens);
  addPortico(ctx, g, {
    x: 0, zFront: 11, width: 25, depth: 6, height: 4.6, columns: 4,
    steps: 2, columnRadius: 0.38, signText: '医学影像博物馆',
    signSub: 'MEDICAL IMAGING MUSEUM', signWidth: 21,
  });
}

/* ------------------------------------------------------------------ */
/*  登攀雕塑 / 示意点位                                                */
/* ------------------------------------------------------------------ */

function buildDengpan(ctx) {
  const g = landmarkGroup(ctx, 'dengpan');
  g.position.set(488, 0, 105);
  const M = ctx.materials;
  // 基座
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.4, 0.8, 28), M.stoneLight);
  plinth.position.y = 0.4;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.55, 24), M.stoneWarm);
  plinth2.position.y = 1.05;
  g.add(plinth2);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xc44a36, roughness: 0.42, metalness: 0.35 });
  const pts = [];
  const N = 34;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const angle = t * PI * 2.6;
    const r = 3.3 - t * 2.1;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 1.6 + t * 11.2, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.62, 10, false), redMat);
  tube.castShadow = true;
  g.add(tube);
  // 第二道陪伴曲线
  const pts2 = pts.map((p, i) => new THREE.Vector3(p.x * 0.72, p.y, p.z * 0.72 + (i % 2 ? 0.3 : -0.3)));
  const tube2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 60, 0.34, 8, false), M.gold);
  tube2.castShadow = true;
  g.add(tube2);
  // 基座铭牌
  addBox(g, new THREE.MeshStandardMaterial({ color: 0x3e403b, roughness: 0.6 }), 3.4, 1.5, 0.35, 0, 1.8, 4.2);
  addSignPlane(g, {
    text: '登攀', x: 0, y: 1.86, z: 4.39, width: 2.6, height: 1.25,
    color: '#e4c483', font: '"STKaiti", "KaiTi", "STZhongsong", serif', weight: 700, letterSpacing: 4,
  });
}

function buildBeacon(ctx, id, x, z, color = 0xffd08a) {
  const g = landmarkGroup(ctx, id);
  g.position.set(x, 0, z);
  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.11, 8, 48), ringMat);
  ring.rotation.x = PI / 2;
  ring.position.y = 0.35;
  g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.05, 6, 48), ringMat);
  ring2.rotation.x = PI / 2;
  ring2.position.y = 0.3;
  g.add(ring2);
  const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 11, 8, 1, true), beamMat);
  beam.position.y = 6.0;
  g.add(beam);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  diamond.position.y = 12.2;
  g.add(diamond);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 15, 12), ctx.hitMaterial);
  hit.position.y = 7;
  g.add(hit);
  ctx.animated.push((t) => {
    diamond.rotation.y = t * 0.8;
    diamond.position.y = 12.2 + Math.sin(t * 1.6) * 0.35;
    ring.scale.setScalar(1 + 0.08 * Math.sin(t * 1.8));
  });
}

/* ------------------------------------------------------------------ */
/*  Register all structures                                            */
/* ------------------------------------------------------------------ */

export function buildStructures(ctx) {
  buildLibrary(ctx);
  buildWenyuanPlaza(ctx);
  buildTaishanSquare(ctx);
  buildTeaching(ctx, { id: 'teaching-north', x: 4, z: -101, side: 'north' });
  buildTeaching(ctx, { id: 'teaching-south', x: -14, z: 130, side: 'south' });
  buildAdmin(ctx);
  buildLab(ctx, {
    id: 'physics-lab', x: -248, z: -86, sign: '物理实验楼', sub: 'PHYSICS LAB', seed: 55, tint: 0xf2f1eb,
  });
  buildLab(ctx, {
    id: 'chemistry-lab', x: -248, z: 66, sign: '化学实验楼', sub: 'CHEMISTRY LAB', seed: 58, tint: 0xf4f1e9,
  });
  buildRadiology(ctx);
  buildInternationalCenter(ctx);
  buildHospital(ctx);
  buildStudentCenter(ctx);
  buildDormZone(ctx);
  buildCanteens(ctx);
  buildEastGate(ctx);
  buildNorthGate(ctx);
  buildWestGate(ctx);
  buildTongliBridge(ctx);
  buildFootbridge(ctx, { x: -18, z: -166, length: 52, width: 5.2, name: '天源桥' });
  buildFootbridge(ctx, { x: -158, z: -166, length: 54, width: 5.0, name: '文源桥' });
  buildFootbridge(ctx, { x: -290, z: 278, length: 50, width: 5.2, name: '凤翔桥' });
  buildDengpan(ctx);
  buildMuseum(ctx);
  buildBeacon(ctx, 'history-museum', -62, -72);
}
