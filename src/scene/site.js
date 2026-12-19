import * as THREE from 'three';
import * as T from './textures.js';
import { BOUNDS } from './layout.js';
import { makeBlock } from './builders.js';

const PI = Math.PI;

/* ------------------------------------------------------------------ */
/*  Water definition                                                   */
/* ------------------------------------------------------------------ */

/**
 * 水系轮廓按官方平面图描摹后换算为世界坐标（世界坐标 = 地图原生坐标 + 103, +4）。
 * 汇源湖与鸿源湖按图上相连的湖链合为一个水面；东侧另有一处图上未命名的双叶小水塘。
 */
const LAKE_POINTS = {
  // 汇源湖（东环路西侧）：北起行政楼西侧，经同力桥向南收窄
  huanyuan: [
    [146, -92], [168, -99], [184, -88], [188, -70], [184, -52], [190, -38],
    [204, -28], [220, -20], [234, -10], [242, 4], [240, 20], [232, 34],
    [222, 44], [216, 54], [218, 68], [224, 80], [232, 92], [240, 106],
    [246, 122], [250, 138], [244, 128], [236, 114], [228, 100], [220, 86],
    [212, 72], [204, 60], [196, 48], [188, 36], [180, 22], [174, 10],
    [168, 0], [160, -14], [154, -28], [150, -44], [152, -60], [150, -74],
    [142, -84],
  ],
  // 鸿源湖（东环路东侧、体育场西侧）
  hongyuan: [
    [272, 96], [286, 82], [304, 78], [322, 88], [336, 104], [344, 122],
    [346, 144], [344, 164], [336, 180], [322, 192], [302, 197], [284, 194],
    [270, 186], [264, 172], [268, 156], [276, 140], [278, 124], [274, 110],
  ],
  // 天源湖：西起香山东侧，东至桃花岭北侧，中部两座步行桥跨越
  tianyuan: [
    [-278, -166], [-266, -186], [-238, -195], [-204, -195], [-170, -188], [-140, -180],
    [-112, -188], [-84, -190], [-60, -189], [-36, -184], [-8, -183], [20, -181],
    [48, -176], [74, -166], [96, -152], [116, -136], [136, -120], [143, -112],
    [132, -116], [112, -128], [92, -144], [72, -158], [48, -164], [24, -166],
    [-4, -168], [-30, -170], [-56, -174], [-82, -176], [-106, -174], [-126, -162],
    [-148, -150], [-176, -142], [-208, -144], [-238, -150], [-262, -154],
  ],
  // 广源湖：体育场南侧、东环路以东，西南与凤翔河相接；北岸避开体育场看台
  guangyuan: [
    [268, 274], [288, 266], [308, 250], [326, 234], [346, 222], [368, 218],
    [390, 220], [408, 228], [420, 240], [426, 256], [422, 272], [410, 288],
    [396, 300], [376, 308], [354, 312], [330, 306], [304, 298], [282, 288],
  ],
  // 凤翔湖：国际交流中心与凤凰坪公园南侧，西北接凤翔河上游
  fengxiang: [
    [-388, 210], [-372, 198], [-350, 197], [-332, 206], [-316, 222], [-306, 242],
    [-300, 260], [-306, 278], [-322, 288], [-344, 291], [-364, 284], [-380, 270],
    [-390, 252], [-392, 232],
  ],
  // 东环路东侧的双叶小水塘（图上未命名）
  eastPond: [
    [322, -76], [342, -82], [366, -78], [386, -64], [382, -48], [364, -42],
    [344, -46], [330, -56], [320, -66],
  ],
};

/** 凤翔河：图上有两条主要河段——西北上游与南侧下游；分别生成带状水面 */
const RIVER_CENTERLINES = [
  {
    name: 'fengxianghe-west',
    halfWidth: 6.0,
    points: [[-478, 130], [-462, 144], [-444, 158], [-424, 174], [-406, 190], [-390, 204]],
  },
  {
    name: 'fengxianghe-east',
    halfWidth: 5.4,
    points: [
      [-302, 282], [-262, 284], [-222, 281], [-182, 282], [-142, 281], [-97, 280],
      [-50, 278], [-5, 277], [40, 276], [85, 273], [130, 272], [175, 271],
      [215, 270], [250, 269], [268, 272],
    ],
  },
];

function makeRibbon(centerline, halfWidth, samples = 90) {
  const curve = new THREE.CatmullRomCurve3(
    centerline.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.35,
  );
  const pts = curve.getPoints(samples);
  const up = [];
  const down = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    up.push([p.x + nx * halfWidth, p.z + nz * halfWidth]);
    down.push([p.x - nx * halfWidth, p.z - nz * halfWidth]);
  }
  return [...up, ...down.reverse()];
}

const RIVER_POLYS = RIVER_CENTERLINES.map((r) => ({
  name: r.name,
  points: makeRibbon(r.points, r.halfWidth),
}));

/* ------------------------------------------------------------------ */
/*  Water shader                                                       */
/* ------------------------------------------------------------------ */

function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x17464b) },
      uShallow: { value: new THREE.Color(0x3e8882) },
      uSky: { value: new THREE.Color(0x9ec8c8) },
      uSunColor: { value: new THREE.Color(0xffd9a3) },
      uSunDir: { value: new THREE.Vector3(0.3, 0.5, 0.4) },
      uNight: { value: 0 },
      uHaze: { value: new THREE.Color(0xd8d0b8) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSky;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uHaze;
      varying vec3 vWorld;

      void main() {
        vec2 p = vWorld.xz;
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 3.0);

        float w1 = sin(p.x * 0.28 + uTime * 0.55) * sin(p.y * 0.36 - uTime * 0.4);
        float w2 = sin(p.x * 0.10 - uTime * 0.26 + p.y * 0.17);
        float w3 = sin((p.x - p.y) * 0.70 + uTime * 1.10);
        float ripple = 0.5 + 0.28 * w1 + 0.16 * w2 + 0.06 * w3;

        vec3 col = mix(uDeep, uShallow, clamp(ripple, 0.0, 1.0));
        col = mix(col, uSky, fres * 0.58);

        float ripple2 = sin(p.x * 0.9 + uTime * 1.4) * sin(p.y * 0.8 - uTime * 1.2);
        vec3 n = normalize(vec3(ripple2 * 0.18, 1.0, w1 * 0.15));
        vec3 refl = reflect(-normalize(uSunDir), n);
        float spec = pow(max(dot(refl, viewDir), 0.0), 80.0);
        col += uSunColor * spec * (0.85 - uNight * 0.55);

        float spark = pow(max(0.0, sin(p.x * 2.2 + uTime * 1.2) * sin(p.y * 1.9 - uTime * 0.9)), 18.0);
        col += uSunColor * spark * 0.15 * (1.0 - uNight * 0.6);

        float d = length(cameraPosition - vWorld);
        float fogF = smoothstep(800.0, 3400.0, d) * 0.55;
        col = mix(col, uHaze, fogF);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    fog: false,
  });
}

/* ------------------------------------------------------------------ */
/*  Small mesh helpers                                                 */
/* ------------------------------------------------------------------ */

function flatPlane(w, d, mat, x, y, z, rotZ = 0) {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (rotZ) mesh.rotation.y = rotZ;
  mesh.receiveShadow = true;
  return mesh;
}

function pavingMaterial(ctx, rx = 1, ry = 1, tint = 0xffffff) {
  const tex = T.createPavingTexture(ctx.anisotropy);
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.9, metalness: 0.02 });
}

function addFlatRoad(ctx, {
  x, z, length, width, axis = 'x', kind = 'two', y = 0.14, shoulder = true,
  parent = null, roadLen = 16, shoulderColor = 0xbfb59f,
}) {
  const { material, texture } = T.createRoadMaterial(width, kind, ctx.anisotropy);
  texture.repeat.set(length / roadLen, 1);
  const geo = new THREE.PlaneGeometry(length, width);
  geo.rotateX(-PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  if (axis === 'z') mesh.rotation.y = PI / 2;
  mesh.receiveShadow = true;
  (parent || ctx.groups.roads).add(mesh);

  if (shoulder) {
    const sMat = ctx.sidewalkMat || (ctx.sidewalkMat = new THREE.MeshStandardMaterial({
      color: shoulderColor, roughness: 0.95, metalness: 0,
    }));
    const sGeo = new THREE.PlaneGeometry(length + 2.2, width + 2.8);
    sGeo.rotateX(-PI / 2);
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.position.set(x, y - 0.026, z);
    if (axis === 'z') sMesh.rotation.y = PI / 2;
    sMesh.receiveShadow = true;
    (parent || ctx.groups.roads).add(sMesh);
  }
  return mesh;
}

function scaledPoly(points, factor) {
  let cx = 0;
  let cz = 0;
  for (const [x, z] of points) {
    cx += x;
    cz += z;
  }
  cx /= points.length;
  cz /= points.length;
  return points.map(([x, z]) => [cx + (x - cx) * factor, cz + (z - cz) * factor]);
}

/* ------------------------------------------------------------------ */
/*  Site: terrain, water, roads, plazas                                */
/* ------------------------------------------------------------------ */

export function buildSite(ctx) {
  const { groups } = ctx;
  const M = ctx.materials;

  // ---- outer terrain ----
  const outerTex = T.createGrassTexture(ctx.anisotropy);
  outerTex.repeat.set(80, 80);
  outerTex.needsUpdate = true;
  const outerMat = new THREE.MeshStandardMaterial({ map: outerTex, color: 0x949d80, roughness: 1, metalness: 0 });
  const outer = flatPlane(5200, 5200, outerMat, 0, -0.2, 0);
  outer.receiveShadow = false;
  groups.base.add(outer);

  // ---- campus lawn base ----
  // 校园范围按官方地图约为 x[-565,703]、z[-332,313]（世界坐标），中心约 (69,-9)
  const lawnTex = T.createGrassTexture(ctx.anisotropy);
  lawnTex.repeat.set(36, 19);
  lawnTex.needsUpdate = true;
  const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, color: 0xe9eecf, roughness: 0.97, metalness: 0 });
  const base = flatPlane(1300, 672, lawnMat, 68, 0.02, -9);
  base.receiveShadow = true;
  groups.base.add(base);
  // soft border underlay for a subtle "site model" edge
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x5e6b4f, roughness: 1 });
  const edge = flatPlane(1332, 704, edgeMat, 68, 0.0, -9);
  edge.receiveShadow = false;
  groups.base.add(edge);
  // the lawn-base must sit above the edge underlay
  base.renderOrder = 1;

  // ---- lakes ----
  const waterMat = createWaterMaterial();
  ctx.waterMats.push(waterMat);
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x59634e, roughness: 1, metalness: 0 });
  const waterPolys = {};
  const lakeEntries = [
    ['huanyuan', LAKE_POINTS.huanyuan, 1.055],
    ['hongyuan', LAKE_POINTS.hongyuan, 1.06],
    ['tianyuan', LAKE_POINTS.tianyuan, 1.06],
    ['guangyuan', LAKE_POINTS.guangyuan, 1.07],
    ['fengxiang', LAKE_POINTS.fengxiang, 1.08],
    ['eastPond', LAKE_POINTS.eastPond, 1.07],
  ];
  for (const [name, pts, scale] of lakeEntries) {
    const bankShape = new THREE.Shape();
    const bankPts = scaledPoly(pts, scale);
    const smoothBank = smoothClosedSafe(bankPts, 150);
    smoothBank.forEach(([x, z], i) => (i === 0 ? bankShape.moveTo(x, -z) : bankShape.lineTo(x, -z)));
    bankShape.closePath();
    const bankGeo2 = new THREE.ShapeGeometry(bankShape, 24);
    bankGeo2.rotateX(-PI / 2);
    const bank = new THREE.Mesh(bankGeo2, bankMat);
    bank.position.y = 0.055;
    bank.receiveShadow = true;
    groups.lakes.add(bank);

    const waterShape = new THREE.Shape();
    const smoothWater = smoothClosedSafe(pts, 170);
    smoothWater.forEach(([x, z], i) => (i === 0 ? waterShape.moveTo(x, -z) : waterShape.lineTo(x, -z)));
    waterShape.closePath();
    const waterGeo = new THREE.ShapeGeometry(waterShape, 24);
    waterGeo.rotateX(-PI / 2);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.125;
    water.renderOrder = 1;
    groups.lakes.add(water);
    waterPolys[name] = smoothWater;
  }
  // 凤翔河（西北上游 + 南侧下游两段带状水面）
  for (const river of RIVER_POLYS) {
    const bankShape = new THREE.Shape();
    river.points.forEach(([x, z], i) => (i === 0 ? bankShape.moveTo(x, -z) : bankShape.lineTo(x, -z)));
    bankShape.closePath();
    const bankGeo = new THREE.ShapeGeometry(bankShape, 8);
    bankGeo.rotateX(-PI / 2);
    const bank = new THREE.Mesh(bankGeo, bankMat);
    bank.position.y = 0.055;
    groups.lakes.add(bank);

    const waterShape = new THREE.Shape();
    river.points.forEach(([x, z], i) => (i === 0 ? waterShape.moveTo(x, -z) : waterShape.lineTo(x, -z)));
    waterShape.closePath();
    const waterGeo = new THREE.ShapeGeometry(waterShape, 8);
    waterGeo.rotateX(-PI / 2);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.125;
    groups.lakes.add(water);
    waterPolys[river.name] = river.points;
  }
  ctx.waterPolys = waterPolys;

  // 同心岛（凤翔湖中，位置按官方图调整到湖心偏东）
  {
    const shape = new THREE.Shape();
    const islandPts = smoothClosedSafe([
      [-360, 258], [-352, 254], [-342, 256], [-337, 263], [-342, 270],
      [-352, 272], [-360, 268], [-364, 263],
    ], 48);
    islandPts.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 8);
    geo.rotateX(-PI / 2);
    const island = new THREE.Mesh(geo, lawnMat);
    island.position.y = 0.14;
    island.receiveShadow = true;
    groups.lakes.add(island);
  }

  // ---- plazas & paving ----
  // 文源广场（官方图约 148m × 106m，中心与主轴线重合）
  {
    const tex = T.createPavingCanvasTexture(T.drawWenyuanPlaza, 1024, 768, ctx.anisotropy);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    const mesh = flatPlane(148, 106, mat, 0, 0.15, 1);
    mesh.receiveShadow = true;
    groups.roads.add(mesh);
  }
  // 泰山广场（官方图约 150m × 86m，位于教学楼南楼正南）
  {
    const tex = T.createPavingCanvasTexture(T.drawTaishanPlaza, 1024, 512, ctx.anisotropy);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    const mesh = flatPlane(150, 86, mat, 2, 0.15, 213);
    mesh.receiveShadow = true;
    groups.roads.add(mesh);
  }

  // 图书馆东入口前庭（朝东的大屋盖下，连接文源广场西缘）
  {
    const mat = pavingMaterial(ctx, 4, 14, 0xf0e8d8);
    groups.roads.add(flatPlane(34, 102, mat, -92, 0.155, 0));
  }
  // 东门广场（官方图东门入口为半圆形集散广场）
  {
    const mat = pavingMaterial(ctx, 9, 6, 0xe9e0ce);
    groups.roads.add(flatPlane(56, 42, mat, 662, 0.15, 0));
  }
  // 中轴步道：西入口—图书馆大屋盖—文源广场—同力桥—东门
  {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e4f4d, roughness: 0.78, metalness: 0.08 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc8a460, roughness: 0.55, metalness: 0.4 });

    const pieces = [
      { x: -357, len: 406 }, // 西入口 → 图书馆西侧（星祥路）
      { x: -92, len: 32 }, // 图书馆东入口大屋盖下 → 文源广场西缘
      { x: 0, len: 152 }, // 文源广场
      { x: 116, len: 88 }, // 广场东侧 → 同力桥西端
      { x: 470, len: 408 }, // 同力桥东端 → 东门
    ];
    for (const p of pieces) {
      const mat = pavingMaterial(ctx, Math.max(2, p.len / 6), 2, 0xece3d2);
      groups.roads.add(flatPlane(p.len, 12, mat, p.x, 0.165, 0));
      const band = flatPlane(p.len, 1.25, bandMat, p.x, 0.19, 0);
      band.receiveShadow = false;
      groups.roads.add(band);
      for (const off of [-0.82, 0.82]) {
        const g = flatPlane(p.len, 0.16, goldMat, p.x, 0.195, off);
        g.receiveShadow = false;
        groups.roads.add(g);
      }
    }
  }
  // 天源湖两座步行桥的南侧连接路径
  {
    const mat = pavingMaterial(ctx, 1, 12, 0xe9e1cf);
    groups.roads.add(flatPlane(4.2, 66, mat, -158, 0.155, -117));
    groups.roads.add(flatPlane(4.0, 66, mat, -18, 0.155, -117));
  }
  // 体育场前区（体育场北侧）
  {
    const mat = pavingMaterial(ctx, 6, 4, 0xe4dcc9);
    groups.roads.add(flatPlane(38, 22, mat, 408, 0.15, 56));
  }
  // 北门内小广场
  {
    const mat = pavingMaterial(ctx, 3, 3, 0xe6decd);
    groups.roads.add(flatPlane(18, 16, mat, -75, 0.15, -316));
  }

  // ---- roads ----
  // 星祥路（西门—西环路，车行）
  addFlatRoad(ctx, { x: -464, z: 0, length: 208, width: 10, axis: 'x', kind: 'two' });
  // 市内连接：东门至长城路
  const contextParent = groups.context;
  addFlatRoad(ctx, { x: 709, z: 0, length: 56, width: 12, axis: 'x', kind: 'two', parent: contextParent, shoulder: false });
  // 长城路（城市主干道，紧邻东门东侧）
  addFlatRoad(ctx, {
    x: 735, z: 0, length: 1500, width: 24, axis: 'z', kind: 'city', y: 0.14,
    parent: contextParent, shoulder: true, shoulderColor: 0xa79e8a, roadLen: 20,
  });
  // 北环路
  addFlatRoad(ctx, { x: -48, z: -208, length: 616, width: 8.5, axis: 'x', kind: 'two' });
  // 南环路
  addFlatRoad(ctx, { x: -48, z: 260, length: 616, width: 8.5, axis: 'x', kind: 'two' });
  // 西环路
  addFlatRoad(ctx, { x: -357, z: 26, length: 468, width: 8.5, axis: 'z', kind: 'two' });
  // 东环路
  addFlatRoad(ctx, { x: 260, z: 26, length: 468, width: 8.5, axis: 'z', kind: 'two' });
  // 广场北路 / 南路
  addFlatRoad(ctx, { x: -48, z: -64, length: 616, width: 6.4, axis: 'x', kind: 'small', shoulder: false });
  addFlatRoad(ctx, { x: -48, z: 72, length: 616, width: 6.4, axis: 'x', kind: 'small', shoulder: false });
  // 求知路
  addFlatRoad(ctx, { x: -48, z: 169, length: 616, width: 6.4, axis: 'x', kind: 'small', shoulder: false });
  // 书山路（实验楼与图书馆之间）
  addFlatRoad(ctx, { x: -197, z: 20, length: 258, width: 6.5, axis: 'z', kind: 'small', shoulder: false });
  // 泰安街
  addFlatRoad(ctx, { x: 170, z: -262, length: 620, width: 7, axis: 'x', kind: 'small', shoulder: true });
  // 杏园西路 / 杏园东路
  addFlatRoad(ctx, { x: 68, z: -300, length: 64, width: 5.4, axis: 'z', kind: 'small', shoulder: false });
  addFlatRoad(ctx, { x: 132, z: -286, length: 92, width: 5.4, axis: 'z', kind: 'small', shoulder: false });
  // 紫薇园南路
  addFlatRoad(ctx, { x: 380, z: -104, length: 250, width: 6.0, axis: 'x', kind: 'small', shoulder: false });
  // 北门路
  addFlatRoad(ctx, { x: -75, z: -272, length: 128, width: 7, axis: 'z', kind: 'small', shoulder: true });
  // 连接北环路与泰安街的通道（东环路北段）
  addFlatRoad(ctx, { x: 260, z: -235, length: 54, width: 6.5, axis: 'z', kind: 'small', shoulder: false });

  // 南环路跨凤翔湖桥段（官方图南环路在西南角跨过湖面；补一座低桥避免道路直接压水）
  {
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xcfc5b2, roughness: 0.92 });
    groups.roads.add(flatPlane(66, 11.8, deckMat, -326, 0.26, 260));
    for (const sz of [254.2, 265.8]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(66, 0.32, 0.34), M.lightMetal);
      rail.position.set(-326, 0.92, sz);
      rail.castShadow = true;
      groups.roads.add(rail);
    }
    for (const x of [-352, -332, -312, -296]) {
      for (const sz of [255.4, 264.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), M.concrete);
        pier.position.set(x, 0.42, sz);
        groups.roads.add(pier);
      }
    }
  }
}

function smoothClosedSafe(points, samples = 140) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.45,
  );
  return curve.getPoints(samples).map((p) => [p.x, p.z]);
}

/* ------------------------------------------------------------------ */
/*  Sports facilities                                                  */
/* ------------------------------------------------------------------ */

function makeFieldTexture(ctx, w, h, opts) {
  const tex = T.createPavingCanvasTexture((c, W, H) => T.drawTrackField(c, W, H, opts), w, h, ctx.anisotropy);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.02 });
}

function addFloodlight(parent, ctx, x, y, z, height = 28, scale = 1, glowMat = null) {
  const M = ctx.materials;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, height, 8), M.darkMetal);
  pole.position.set(x, y + height / 2, z);
  pole.castShadow = true;
  parent.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(7.2 * scale, 3.0, 1.0), M.darkMetal);
  head.position.set(x, y + height + 0.2, z);
  parent.add(head);
  // face the field: bright panel toward centre
  const faceZ = z > 0 ? -0.55 : 0.55;
  for (const dx of [-2.2, 0, 2.2]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 2.2, 0.12), ctx.sharedLampHead);
    lamp.position.set(x + dx * scale, y + height + 0.2, z + faceZ);
    parent.add(lamp);
  }
  if (glowMat) {
    const sp = new THREE.Sprite(glowMat);
    sp.position.set(x, y + height + 0.4, z + faceZ * 1.2);
    sp.scale.setScalar(16 * scale);
    sp.material.rotation = 0;
    parent.add(sp);
  }
}

export function buildSports(ctx) {
  const { groups } = ctx;
  const M = ctx.materials;

  // stadium glow sprites (night)
  const glowTex = T.createGlowTexture('rgba(255,224,170,0.95)', 'rgba(255,196,110,0)');
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xffdca6, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  ctx.animated.push((t, dt, env) => { glowMat.opacity = env.night * 0.65; });

  // ---- 主体育场 ----
  const g = new THREE.Group();
  // 官方平面图体育场约 125m × 130m，中心位于东环路以东、广源湖东北
  g.position.set(408, 0, 139);
  g.scale.set(0.82, 0.85, 0.82);
  g.userData.landmarkId = 'stadium';
  g.name = 'landmark:stadium';
  groups.buildings.add(g);
  ctx.interactive.push(g);
  ctx.landmarkGroups['stadium'] = g;

  const apronMat = new THREE.MeshStandardMaterial({ color: 0xc4bba8, roughness: 0.96 });
  const apron = flatPlane(132, 188, apronMat, 0, 0.1, 0);
  g.add(apron);
  const fieldMat = makeFieldTexture(ctx, 768, 1024, { lanes: 8 });
  const field = flatPlane(122, 178, fieldMat, 0, 0.15, 0);
  g.add(field);

  // 看台（西侧主看台 + 东侧副看台）
  const standMat = new THREE.MeshStandardMaterial({ color: 0xc7c0b2, roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x9f5443, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xece7dc, roughness: 0.42, metalness: 0.32 });
  for (let i = 0; i < 6; i++) {
    const h = 1.7 * (i + 1);
    const tier = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 94), standMat);
    tier.position.set(-66 - i * 2.55, h / 2, 0);
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);
    const seats = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 88), seatMat);
    seats.position.set(-66 - i * 2.55, h + 0.13, 0);
    g.add(seats);
  }
  // 主看台屋盖
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 102), roofMat);
  roof.position.set(-73, 17.4, 0);
  roof.castShadow = true;
  g.add(roof);
  for (let i = 0; i < 7; i++) {
    const z = -45 + i * 15;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 16.4, 10), M.lightMetal);
    col.position.set(-65.4, 8.2, z);
    col.castShadow = true;
    g.add(col);
  }
  // 看台标识
  {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 22), new THREE.MeshStandardMaterial({ color: 0x174a4b, roughness: 0.5, metalness: 0.2 }));
    beam.position.set(-64.1, 17.5, 0);
    g.add(beam);
    const tex = T.createTextTexture({
      lines: [{ text: '体育场', size: 84, weight: 700, color: '#f1e6ce' }, { text: 'STADIUM', size: 26, weight: 500, color: '#d9bf88' }],
      width: 640, height: 160, background: null,
    });
    const signMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), signMat);
    sign.position.set(-63.8, 17.5, 0);
    sign.rotation.y = PI / 2;
    g.add(sign);
  }
  // 东侧副看台
  for (let i = 0; i < 4; i++) {
    const h = 1.4 * (i + 1);
    const tier = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 80), standMat);
    tier.position.set(65.5 + i * 2.4, h / 2, 0);
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);
    const seats = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 74), seatMat);
    seats.position.set(65.5 + i * 2.4, h + 0.12, 0);
    g.add(seats);
  }

  // 球门
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.5, metalness: 0.25 });
  for (const dir of [-1, 1]) {
    const zGoal = dir * 51;
    for (const sx of [-3.6, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 8), goalMat);
      post.position.set(sx, 1.25, zGoal);
      post.castShadow = true;
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.2, 8), goalMat);
    bar.rotation.z = PI / 2;
    bar.position.set(0, 2.5, zGoal);
    g.add(bar);
  }

  // 四角灯杆
  for (const fx of [-74, 74]) {
    for (const fz of [-84, 84]) {
      addFloodlight(g, ctx, fx, 0.2, fz, 29, 1, glowMat);
    }
  }

  // 拾取面
  const hitGeo = new THREE.PlaneGeometry(130, 186);
  hitGeo.rotateX(-PI / 2);
  const hit = new THREE.Mesh(hitGeo, ctx.hitMaterial);
  hit.position.set(0, 0.35, 0);
  g.add(hit);

  // ---- 北操场（官方平面图为南北向椭圆，位于北环路以北、研究生公寓以东） ----
  {
    const nf = new THREE.Group();
    nf.position.set(-2, 0, -276);
    nf.rotation.y = PI / 2;
    nf.scale.set(0.78, 1, 0.78);
    groups.buildings.add(nf);
    nf.add(flatPlane(152, 96, apronMat, 0, 0.09, 0));
    const tex = makeFieldTexture(ctx, 768, 512, { lanes: 6 });
    nf.add(flatPlane(144, 90, tex, 0, 0.14, 0));
    // 简易看台
    for (let i = 0; i < 3; i++) {
      const h = 1.1 * (i + 1);
      const tier = new THREE.Mesh(new THREE.BoxGeometry(42, h, 2.4), standMat);
      tier.position.set(0, h / 2, -50 - i * 2.2);
      tier.castShadow = true;
      nf.add(tier);
    }
    for (const fx of [-68, 68]) {
      for (const fz of [-42, 42]) {
        addFloodlight(nf, ctx, fx, 0.15, fz, 19, 0.72, glowMat);
      }
    }
    // 低矮围网柱
    for (let x = -72; x <= 72; x += 12) {
      for (const z of [-47, 47]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 6), M.lightMetal);
        pole.position.set(x, 1.2, z);
        nf.add(pole);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  City context & vehicles                                            */
/* ------------------------------------------------------------------ */

function makeVehicle(ctx, { color = 0xdedbd2, bus = false } = {}) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1f343b, roughness: 0.18, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1c1c, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8b6ad, roughness: 0.4, metalness: 0.7 });

  if (bus) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.2, 2.6, 2.5), bodyMat);
    body.position.y = 1.85;
    body.castShadow = true;
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.24, 0.42, 2.54), new THREE.MeshStandardMaterial({ color: 0x1f5b5a, roughness: 0.5, metalness: 0.3 }));
    stripe.position.y = 1.35;
    g.add(stripe);
    const band = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.85, 2.54), glassMat);
    band.position.y = 2.45;
    g.add(band);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.22, 2.35), new THREE.MeshStandardMaterial({ color: 0xf1ede3, roughness: 0.5 }));
    roof.position.y = 3.22;
    g.add(roof);
    // 前挡风
    const ws = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 2.2), glassMat);
    ws.position.set(5.12, 2.25, 0);
    g.add(ws);
    const wheels = [
      [3.2, 0.55, 1.28], [3.2, 0.55, -1.28], [-3.1, 0.55, 1.28], [-3.1, 0.55, -1.28],
    ];
    for (const [x, y, z] of wheels) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 14), tireMat);
      w.rotation.x = PI / 2;
      w.position.set(x, y, z);
      g.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.345, 12), rimMat);
      rim.rotation.x = PI / 2;
      rim.position.set(x, y, z);
      g.add(rim);
    }
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8, toneMapped: false });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xe4553a, toneMapped: false });
    for (const z of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.46), headMat);
      hl.position.set(5.14, 0.9, z);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.42), tailMat);
      tl.position.set(-5.12, 0.95, z);
      g.add(tl);
    }
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.78, 1.9), bodyMat);
    body.position.y = 0.85;
    body.castShadow = true;
    g.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.74, 1.72), glassMat);
    cabin.position.set(-0.18, 1.56, 0);
    cabin.castShadow = true;
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.62), bodyMat);
    roof.position.set(-0.18, 1.97, 0);
    g.add(roof);
    const wheels = [
      [1.45, 0.38, 0.94], [1.45, 0.38, -0.94], [-1.45, 0.38, 0.94], [-1.45, 0.38, -0.94],
    ];
    for (const [x, y, z] of wheels) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), tireMat);
      w.rotation.x = PI / 2;
      w.position.set(x, y, z);
      g.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10), rimMat);
      rim.rotation.x = PI / 2;
      rim.position.set(x, y, z);
      g.add(rim);
    }
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8, toneMapped: false });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xe4553a, toneMapped: false });
    for (const z of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.36), headMat);
      hl.position.set(2.27, 0.9, z);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.34), tailMat);
      tl.position.set(-2.27, 0.92, z);
      g.add(tl);
    }
  }
  return g;
}

function addMovingVehicle(ctx, group, opts) {
  const { axis, lane, start, dir, speed, min, max, rotY } = opts;
  if (axis === 'x') group.position.set(start, 0, lane);
  else group.position.set(lane, 0, start);
  group.rotation.y = rotY;
  group.traverse((c) => { if (c.isMesh) c.castShadow = false; });
  ctx.groups.context.add(group);
  ctx.cars.push({
    group,
    update(dt) {
      if (axis === 'x') {
        group.position.x += dir * speed * dt;
        if (dir > 0 && group.position.x > max) group.position.x = min;
        if (dir < 0 && group.position.x < min) group.position.x = max;
      } else {
        group.position.z += dir * speed * dt;
        if (dir > 0 && group.position.z > max) group.position.z = min;
        if (dir < 0 && group.position.z < min) group.position.z = max;
      }
    },
  });
}

export function buildCity(ctx) {
  const { groups } = ctx;
  const M = ctx.materials;
  const rng = T.mulberry32(8821);

  // 城市地面
  const cityGroundMat = new THREE.MeshStandardMaterial({ color: 0xa79f8d, roughness: 1 });
  const eastGround = flatPlane(700, 1600, cityGroundMat, 1120, -0.08, 0);
  eastGround.receiveShadow = false;
  groups.context.add(eastGround);
  const southGround = flatPlane(2100, 560, cityGroundMat, 0, -0.08, 660);
  southGround.receiveShadow = false;
  groups.context.add(southGround);

  // 城市建筑
  const palette = [
    { style: 'lab', tint: 0xe4dfd4, roofColor: 0xc9c1b2 },
    { style: 'academic', tint: 0xe9e0d0, roofColor: 0xcfc4b2 },
    { style: 'admin', tint: 0xe6dcc8, roofColor: 0xbdb2a0 },
    { style: 'lab', tint: 0xdcd8ce, roofColor: 0xbfb9ab },
  ];
  const eastBlocks = [
    [835, -310, 78, 62, 34], [843, -190, 64, 48, 22], [830, -70, 82, 66, 44],
    [851, 60, 82, 68, 27], [835, 176, 76, 66, 36], [841, 300, 82, 74, 30],
    [950, -330, 94, 78, 52], [959, -190, 76, 82, 36], [955, -50, 86, 86, 40],
    [971, 92, 90, 92, 50], [957, 246, 84, 88, 34], [965, 380, 86, 72, 28],
    [1085, -210, 100, 76, 48], [1095, -60, 88, 72, 30], [1083, 96, 96, 84, 56],
    [1091, 260, 102, 78, 40],
  ];
  eastBlocks.forEach(([x, z, w, d, h], i) => {
    const p = palette[i % palette.length];
    const floors = Math.max(3, Math.round(h / 3.8));
    const block = makeBlock(ctx, {
      w, d, h, style: p.style, tint: p.tint, floors, roofColor: p.roofColor,
      x, z, seed: 400 + i, roofDressing: true, solar: i % 3 === 0,
    });
    groups.context.add(block);
  });
  // 南侧不布置近景城市体块，让前景林带与山景保持通透；城市肌理集中在东侧长城路沿线。
  const southBlocks = [];
  southBlocks.forEach(([x, z, w, d, h], i) => {
    const p = palette[(i + 1) % palette.length];
    const floors = Math.max(3, Math.round(h / 3.8));
    const block = makeBlock(ctx, {
      w, d, h, style: p.style, tint: p.tint, floors, roofColor: p.roofColor,
      x, z, seed: 500 + i, roofDressing: true, solar: i % 3 === 0,
    });
    groups.context.add(block);
  });

  // 车辆：长城路
  const carColors = [0xe9e7e1, 0xc8c7c3, 0x5d676b, 0x213b3e, 0xb6b0a4, 0x8b3f35, 0x3d4a4c];
  const lanesSouth = [726.4, 730.0, 733.6];
  const lanesNorth = [736.4, 740.0, 743.6];
  for (let i = 0; i < 11; i++) {
    const south = i % 2 === 0;
    const lane = south ? lanesSouth[i % 3] : lanesNorth[i % 3];
    const dir = south ? 1 : -1;
    const car = makeVehicle(ctx, { color: carColors[i % carColors.length], bus: i === 4 });
    addMovingVehicle(ctx, car, {
      axis: 'z', lane, dir, start: -700 + rng() * 1400, speed: 9 + rng() * 7,
      min: -750, max: 750, rotY: dir > 0 ? -PI / 2 : PI / 2,
    });
  }

  // 校园服务车辆（北环路、南环路）
  {
    const bus = makeVehicle(ctx, { color: 0xf0ede4, bus: true });
    addMovingVehicle(ctx, bus, {
      axis: 'x', lane: -205.4, dir: 1, start: -330, speed: 6.4, min: -350, max: 250, rotY: 0,
    });
    const car1 = makeVehicle(ctx, { color: 0x2d5d5c });
    addMovingVehicle(ctx, car1, {
      axis: 'x', lane: -210.6, dir: -1, start: 190, speed: 7.6, min: -350, max: 250, rotY: PI,
    });
    const car2 = makeVehicle(ctx, { color: 0xd9d4c8 });
    addMovingVehicle(ctx, car2, {
      axis: 'x', lane: 256.6, dir: 1, start: -250, speed: 8.2, min: -350, max: 250, rotY: 0,
    });
    const car3 = makeVehicle(ctx, { color: 0x4a5558 });
    addMovingVehicle(ctx, car3, {
      axis: 'x', lane: 263.5, dir: -1, start: 200, speed: 7.2, min: -350, max: 250, rotY: PI,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Street furniture: lamps, flow overlay                              */
/* ------------------------------------------------------------------ */

export function buildLampsAndFlow(ctx) {
  const { groups } = ctx;
  const M = ctx.materials;

  const glowTex = T.createGlowTexture('rgba(255,222,166,0.95)', 'rgba(255,197,112,0)');
  ctx.lampGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xffd9a2, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });

  const lampPositions = [];
  const addLampAt = (x, z, { h = 6.4, plaza = false } = {}) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, h, 7), M.darkMetal);
    pole.position.set(x, h / 2, z);
    groups.buildings.add(pole);
    if (plaza) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.45, 10), M.stoneLight);
      base.position.set(x, 0.225, z);
      groups.buildings.add(base);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), ctx.sharedLampHead);
      globe.position.set(x, h + 0.28, z);
      groups.buildings.add(globe);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.35, 10), M.darkMetal);
      cap.position.set(x, h + 0.66, z);
      groups.buildings.add(cap);
      lampPositions.push([x, h + 0.32, z, 5.0]);
    } else {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.07), M.darkMetal);
      arm.position.set(x, h - 0.12, z);
      groups.buildings.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.32), ctx.sharedLampHead);
      head.position.set(x, h - 0.24, z);
      groups.buildings.add(head);
      lampPositions.push([x, h - 0.25, z, 5.4]);
    }
  };

  // 中轴步道（西门 — 图书馆 — 同力桥 — 东门）
  for (const x of [-535, -505, -475, -445, -415, -385, -355, -325, -295, -265, -235]) {
    addLampAt(x, -6.9, { plaza: false });
  }
  let side = 1;
  for (let x = 290; x <= 665; x += 28) {
    if (Math.abs(x - 533) < 20) continue;
    addLampAt(x, side * 6.9, { plaza: false });
    side *= -1;
  }
  // 文源广场环路
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + PI / 8;
    const x = Math.cos(a) * 40;
    const z = 1 + Math.sin(a) * 34;
    if (Math.abs(z - 1) < 12) continue; // keep the main axis clear
    addLampAt(x, z, { plaza: true, h: 4.4 });
  }
  // 泰山广场
  for (const x of [-48, 52]) {
    for (const z of [177, 248]) addLampAt(x, z, { plaza: true, h: 4.4 });
  }
  // 图书馆东入口前庭（大屋盖下，避开中轴步道）
  for (const [x, z] of [[-94, -38], [-94, 38]]) addLampAt(x, z, { plaza: true, h: 4.2 });
  // 环路
  for (let x = -330; x <= 250; x += 63) {
    if (Math.abs(x + 158) < 14 || Math.abs(x + 18) < 12) continue; // 天源湖两桥桥头留空
    addLampAt(x, -203.4, { h: 6.2 });
  }
  for (let x = -330; x <= 250; x += 65) {
    addLampAt(x, 255.4, { h: 6.2 });
  }
  for (const z of [-180, -125, -70, 50, 100, 155, 200]) {
    addLampAt(-352.4, z, { h: 6.2 });
    addLampAt(265.4, z, { h: 6.2 });
  }
  // 泰安街
  for (let x = 8; x <= 480; x += 58) addLampAt(x, -257.4, { h: 5.8 });
  // 求知路
  for (let x = -330; x <= 250; x += 64) {
    if (Math.abs(x - 2) < 18) continue;
    addLampAt(x, 165.6, { h: 5.6 });
  }
  // 宿舍区内部步道
  for (const x of [90, 150, 220, 300, 360, 450]) addLampAt(x, -251.5, { h: 5.4, plaza: true });
  // 药用植物园（地图标为“草本植物”）与东门
  for (const x of [660, 690]) {
    addLampAt(x, 19, { h: 5.8 });
    addLampAt(x, -19, { h: 5.8 });
  }
  for (const [x, z] of [[512, 38], [556, 40], [510, 78], [556, 78]]) {
    addLampAt(x, z, { h: 4.2, plaza: true });
  }
  // 环湖步道小灯
  for (const [x, z] of [[170, -112], [232, -16], [252, 20], [250, 140], [300, 200], [370, 312], [420, 250], [-385, 285], [-320, 210]]) {
    addLampAt(x, z, { h: 4.2, plaza: true });
  }
  // 同力桥桥头灯
  for (const x of [166, 262]) {
    for (const z of [-4.9, 4.9]) lampPositions.push([x, 7.7, z, 5.0]);
  }
  // 天源湖两座步行桥、凤翔桥的桥头灯
  for (const [bx, bz, bl] of [[-158, -166, 54], [-18, -166, 52], [-290, 278, 50]]) {
    for (const sx of [-2.4, 2.4]) {
      for (const sz of [-1, 1]) {
        lampPositions.push([bx + sx, 5.45, bz + sz * (bl / 2 - 2.4), 4.0]);
      }
    }
  }

  for (const [x, y, z, scale] of lampPositions) {
    const sp = new THREE.Sprite(ctx.lampGlowMat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale * 1.55);
    groups.buildings.add(sp);
  }

  // ---- 人流/热力叠加层 ----
  const overlay = groups.overlay;

  const heatMat = new THREE.MeshBasicMaterial({
    map: T.createHeatTexture(), transparent: true, opacity: 0.46, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const hotspots = [
    [0, 1, 150, 112], [-135, -30, 120, 100], [214, 0, 110, 96], [408, 139, 150, 200],
    [320, -250, 260, 130], [665, 0, 92, 80], [4, -100, 180, 90], [2, 213, 150, 90],
    [-489, 248, 100, 80],
  ];
  for (const [x, z, w, d] of hotspots) {
    const plane = flatPlane(w, d, heatMat, x, 0.32, z);
    plane.receiveShadow = false;
    plane.renderOrder = 2;
    overlay.add(plane);
  }
  // 热点脉冲光环：让“数据叠加”在远景下也清晰可辨
  const pulseRings = [];
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd18a, transparent: true, opacity: 0.5, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  });
  const ringSpecs = [
    [0, 1, 46], [-135, -30, 40], [214, 0, 42], [408, 139, 64], [320, -250, 48],
    [665, 0, 28], [4, -100, 38], [-489, 248, 32],
  ];
  ringSpecs.forEach(([x, z, r], i) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 56), ringMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.42, z);
    ring.userData.phase = i * 0.8;
    ring.renderOrder = 3;
    overlay.add(ring);
    pulseRings.push(ring);
  });
  ctx.animated.push((t, dt, env) => {
    if (!overlay.visible) return;
    heatMat.opacity = 0.38 + 0.08 * Math.sin(t * 1.2);
    for (const ring of pulseRings) {
      const k = 1 + 0.09 * Math.sin(t * 1.3 + ring.userData.phase);
      ring.scale.set(k, k, 1);
      ring.material.opacity = 0.32 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.5 + ring.userData.phase));
    }
  });

  // 流动光点
  const routes = [
    {
      y: 4.25,
      pts: [[681, 0], [620, 0], [560, 0], [500, 0], [440, 0], [380, 0], [320, 0], [266, 0], [214, 0], [160, 0], [116, 0], [74, 0], [30, 0], [-10, 0], [-80, 0], [-135, 0], [-190, 0], [-260, 0], [-330, 0], [-400, 0], [-470, 0], [-540, 0], [-565, 0]],
    },
    {
      y: 1.9,
      pts: [[0, 1], [0, -20], [0, -42], [-20, -56], [-60, -62], [-96, -68]],
    },
    {
      y: 1.9,
      pts: [[0, 1], [0, 30], [0, 55], [0, 72], [0, 92]],
    },
    {
      y: 1.9,
      pts: [[-340, -208], [-240, -208], [-140, -208], [-40, -208], [60, -208], [160, -208], [250, -208], [260, -235], [260, -250]],
    },
    {
      y: 1.9,
      pts: [[-130, -262], [-40, -262], [60, -262], [160, -262], [260, -262], [360, -262], [460, -262], [500, -250]],
    },
    {
      y: 1.9,
      pts: [[260, 0], [280, 30], [310, 55], [340, 80], [370, 105], [408, 130], [408, 160]],
    },
    {
      y: 2.0,
      pts: [[190, -100], [170, -80], [165, -40], [175, 5], [190, 50], [215, 95], [250, 110], [290, 105], [320, 125], [330, 160], [300, 175]],
    },
    {
      y: 2.0,
      pts: [[-158, -103], [-140, -110], [-105, -108], [-60, -112], [-18, -103]],
    },
  ];
  const routeMeta = routes.map((r) => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i];
      const [x2, z2] = r.pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      segs.push({ x1, z1, x2, z2, len, start: total });
      total += len;
    }
    return { ...r, segs, total };
  });

  const AGENTS = 170;
  const agentGeo = new THREE.SphereGeometry(1.15, 8, 6);
  const agentMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const agents = new THREE.InstancedMesh(agentGeo, agentMat, AGENTS);
  agents.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  agents.frustumCulled = false;
  const agentColors = [new THREE.Color(0xffd489), new THREE.Color(0xffc173), new THREE.Color(0x9fe6cf), new THREE.Color(0xfff0c2)];
  const rng = T.mulberry32(424242);
  const agentData = [];
  for (let i = 0; i < AGENTS; i++) {
    const r = routeMeta[Math.floor(rng() * routeMeta.length)];
    const color = agentColors[Math.floor(rng() * agentColors.length)];
    agents.setColorAt(i, color);
    agentData.push({
      r,
      dist: rng() * r.total,
      speed: 4.5 + rng() * 8,
      dir: rng() > 0.32 ? 1 : -1,
      offset: (rng() - 0.5) * 3.0,
      phase: rng() * PI * 2,
    });
  }
  agents.instanceColor.needsUpdate = true;
  overlay.add(agents);
  const dummy = new THREE.Object3D();

  ctx.flowUpdater = (elapsed, dt) => {
    if (!overlay.visible) return;
    for (let i = 0; i < AGENTS; i++) {
      const a = agentData[i];
      a.dist += a.dir * a.speed * dt;
      if (a.dist > a.r.total) a.dist -= a.r.total;
      if (a.dist < 0) a.dist += a.r.total;
      let seg = a.r.segs[a.r.segs.length - 1];
      for (const s of a.r.segs) {
        if (a.dist <= s.start + s.len) {
          seg = s;
          break;
        }
      }
      const t = seg.len > 0 ? (a.dist - seg.start) / seg.len : 0;
      const x = seg.x1 + (seg.x2 - seg.x1) * t;
      const z = seg.z1 + (seg.z2 - seg.z1) * t;
      const dx = (seg.x2 - seg.x1) / (seg.len || 1);
      const dz = (seg.z2 - seg.z1) / (seg.len || 1);
      dummy.position.set(
        x - dz * a.offset,
        a.r.y + 0.25 + Math.sin(elapsed * 2.0 + a.phase) * 0.35,
        z + dx * a.offset,
      );
      const s = 0.8 + 0.35 * Math.sin(elapsed * 1.7 + a.phase);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      agents.setMatrixAt(i, dummy.matrix);
    }
    agents.instanceMatrix.needsUpdate = true;
  };
}
