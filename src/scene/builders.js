import * as THREE from 'three';
import { mulberry32, createTextTexture, createRoofMaterial } from './textures.js';

/* ------------------------------------------------------------------ */
/*  Shared materials                                                   */
/* ------------------------------------------------------------------ */

export function createSharedMaterials() {
  const std = (color, roughness = 0.85, metalness = 0.02, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  return {
    stone: std(0xd8d0c2, 0.92),
    stoneWarm: std(0xcdbfa9, 0.92),
    stoneLight: std(0xe6dfd2, 0.9),
    concrete: std(0xb9b3a6, 0.95),
    cream: std(0xefe8da, 0.88),
    white: std(0xf3efe5, 0.8),
    darkMetal: std(0x2f3838, 0.42, 0.65),
    midMetal: std(0x77807d, 0.5, 0.5),
    lightMetal: std(0xd5d3cb, 0.35, 0.55),
    roofTile: std(0x9e5b42, 0.8, 0.05),
    copper: std(0xb47c4f, 0.4, 0.7),
    gold: std(0xc9a35d, 0.34, 0.78),
    red: std(0xb64a3b, 0.72, 0.05),
    redDark: std(0x8d3a2f, 0.8, 0.04),
    wood: std(0x8a6a4a, 0.86, 0.02),
    warmStone: std(0xd8c3a2, 0.9),
    solar: std(0x1f3d52, 0.24, 0.55),
    glassDark: new THREE.MeshStandardMaterial({
      color: 0x24434a, roughness: 0.12, metalness: 0.55,
    }),
    glassLobby: new THREE.MeshPhysicalMaterial({
      color: 0x3d7b85, roughness: 0.08, metalness: 0.25, transparent: true,
      opacity: 0.84, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.4,
    }),
    glassDome: new THREE.MeshPhysicalMaterial({
      color: 0x4f8e97, roughness: 0.06, metalness: 0.3, transparent: true,
      opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6,
      side: THREE.DoubleSide,
    }),
    waterFountain: new THREE.MeshPhysicalMaterial({
      color: 0x3e8c93, roughness: 0.04, metalness: 0.2, transparent: true,
      opacity: 0.82, clearcoat: 1, envMapIntensity: 1.5,
    }),
  };
}

export function registerCustomGlow(ctx, material, max = 0.7) {
  ctx.customGlows.push({ mat: material, max });
  return material;
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

export function smoothClosed(points, samples = 160) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.45,
  );
  return curve.getPoints(samples).map((p) => [p.x, p.z]);
}

export function shapeFromXZ(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

export function lakeGeometry(points, smooth = true) {
  const pts = smooth ? smoothClosed(points, 150) : points;
  const geo = new THREE.ShapeGeometry(shapeFromXZ(pts), 24);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const hit = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

/* ------------------------------------------------------------------ */
/*  Cable helper                                                       */
/* ------------------------------------------------------------------ */

export function addCable(parent, a, b, radius, material) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 1, false);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  Sign plane                                                         */
/* ------------------------------------------------------------------ */

export function addSignPlane(parent, {
  text,
  sub = '',
  x = 0, y = 0, z = 0,
  width = 12,
  height = 2,
  rotationY = 0,
  color = '#173c3b',
  subColor = '#5b4b33',
  font = '"STZhongsong", "SimSun", serif',
  weight = 700,
  letterSpacing = 2,
  opacity = 1,
}) {
  const canvasW = 1024;
  const canvasH = Math.max(96, Math.round((canvasW * height) / width));
  const lines = [];
  if (sub) {
    lines.push({
      text, size: canvasH * 0.5, weight, color, font, gap: 0.86,
    });
    lines.push({
      text: sub, size: canvasH * 0.175, weight: 500, color: subColor,
      font: '"Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif',
      opacity: 0.82,
    });
  } else {
    lines.push({ text, size: canvasH * 0.62, weight, color, font });
  }
  const tex = createTextTexture({
    lines,
    width: canvasW,
    height: canvasH,
    color,
    font,
    letterSpacing,
    background: null,
    anisotropy: 8,
  });
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
    toneMapped: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  mesh.renderOrder = 3;
  parent.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  Building block                                                     */
/* ------------------------------------------------------------------ */

function dressRoof(ctx, group, { w, d, h, seed = 1, roofColor = 0xd7d1c4, solar = false, sky = false }) {
  const rng = mulberry32(seed * 9173 + 13);
  const roofMat = ctx.roofMaterial(roofColor);
  const trim = ctx.materials.cream;

  // cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.4, d + 0.9), trim);
  cornice.position.y = h - 0.2;
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  group.add(cornice);

  // parapet
  const pH = 0.95;
  const pT = 0.44;
  const pieces = [
    [w + 0.8, pH, pT, 0, h + pH / 2, d / 2 + 0.1],
    [w + 0.8, pH, pT, 0, h + pH / 2, -d / 2 - 0.1],
    [pT, pH, d + 0.8, w / 2 + 0.1, h + pH / 2, 0],
    [pT, pH, d + 0.8, -w / 2 - 0.1, h + pH / 2, 0],
  ];
  for (const [bw, bh, bd, bx, by, bz] of pieces) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), roofMat);
    m.position.set(bx, by, bz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // rooftop equipment
  const n = w > 28 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const bw = 2.8 + rng() * 3.6;
    const bd = 2.2 + rng() * 2.4;
    const bh = 1.1 + rng() * 1.5;
    if (w < 20) break;
    const bx = (rng() - 0.5) * Math.max(1, w - bw - 8);
    const bz = (rng() - 0.5) * Math.max(1, d - bd - 8);
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ctx.materials.midMetal);
    m.position.set(bx, h + 0.45 + bh / 2, bz);
    m.castShadow = true;
    group.add(m);
  }

  // solar panels
  if (solar && w > 24) {
    const rows = Math.min(2, Math.floor((d - 5) / 4));
    for (let r = 0; r < rows; r++) {
      const count = Math.min(3, Math.floor((w - 8) / 7));
      for (let c = 0; c < count; c++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.2), ctx.materials.solar);
        p.position.set(-((count - 1) * 7) / 2 + c * 7, h + 1.15, -((rows - 1) * 4) / 2 + r * 4);
        p.rotation.x = 0.24;
        p.castShadow = true;
        group.add(p);
      }
    }
  }

  // rooftop skylight for lab / teaching blocks
  if (sky && w > 30) {
    for (let i = -1; i <= 1; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, 0.35, d * 0.24), ctx.materials.solar);
      s.position.set(i * Math.min(12, w * 0.24), h + 0.88, 0);
      s.castShadow = false;
      group.add(s);
    }
  }
}

/**
 * Create a rectangular building block with procedural facade textures.
 * Returns a group positioned at local (x, y, z), to be parented to a landmark group.
 */
export function makeBlock(ctx, {
  w = 30, d = 18, h = 20, style = 'academic', tint = 0xffffff,
  roofColor = 0xd7d1c4, x = 0, z = 0, y = 0,
  floors = null, seed = 1, roofDressing = true, solar = false, sky = false,
  plinth = true, variantSeed = null,
}) {
  const g = new THREE.Group();
  const nFloors = floors || Math.max(1, Math.round(h / 4));
  const floorHeight = h / nFloors;
  const { longMat, endMat } = ctx.facadeMaterials({
    style, width: w, depth: d, floors: nFloors, tint, floorHeight,
    variantSeed: variantSeed ?? seed,
  });
  const roofMat = ctx.roofMaterial(roofColor);
  const underMat = ctx.materials.concrete;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [endMat, endMat, roofMat, underMat, longMat, longMat],
  );
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  if (plinth) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.75, d + 1.8), ctx.materials.stoneWarm);
    p.position.y = 0.375;
    p.receiveShadow = true;
    p.castShadow = true;
    g.add(p);
  }

  if (roofDressing) {
    dressRoof(ctx, g, { w, d, h, seed, roofColor, solar, sky });
  }

  g.position.set(x, y, z);
  return g;
}

/* ------------------------------------------------------------------ */
/*  Portico / entrance canopy                                          */
/* ------------------------------------------------------------------ */

export function addPortico(ctx, parent, {
  x = 0, zFront = 10, width = 26, depth = 7, height = 5.2, columns = 4,
  steps = 2, columnRadius = 0.45, signText = null, signSub = '',
  slabMat = null, columnMat = null, signWidth = null, glow = true,
}) {
  const M = ctx.materials;
  const slabM = slabMat || M.cream;
  const colM = columnMat || M.stoneLight;

  if (steps > 0) {
    for (let i = 0; i < steps; i++) {
      const sw = width * (1.06 - i * 0.055);
      const sd = 1.15;
      const step = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.22 * (i + 1), sd), M.stoneLight);
      step.position.set(x, 0.11 * (i + 1), zFront + (steps - i - 1) * 1.05 + sd / 2);
      step.castShadow = true;
      step.receiveShadow = true;
      parent.add(step);
    }
  }

  // canopy slab
  const slabZ = zFront + depth / 2;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.6, depth), slabM);
  slab.position.set(x, height, slabZ);
  slab.castShadow = true;
  slab.receiveShadow = true;
  parent.add(slab);

  // fascia trim
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.22, 0.25), M.gold);
  fascia.position.set(x, height + 0.22, zFront + depth + 0.05);
  parent.add(fascia);

  // columns
  for (let i = 0; i < columns; i++) {
    const cx = columns === 1 ? x : x - width * 0.38 + (i / (columns - 1)) * width * 0.76;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(columnRadius, columnRadius * 1.12, height, 14),
      colM,
    );
    col.position.set(cx, height / 2, zFront + depth - 1.0);
    col.castShadow = true;
    col.receiveShadow = true;
    parent.add(col);
    const base = new THREE.Mesh(new THREE.BoxGeometry(columnRadius * 2.5, 0.35, columnRadius * 2.5), M.stoneWarm);
    base.position.set(cx, 0.18, zFront + depth - 1.0);
    base.receiveShadow = true;
    parent.add(base);
  }

  // soft downlight strip under the canopy (visible at night)
  if (glow) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.72, 0.07, 0.25),
      ctx.sharedWarmStrip,
    );
    strip.position.set(x, height - 0.36, zFront + depth - 2.0);
    parent.add(strip);
  }

  if (signText) {
    addSignPlane(parent, {
      text: signText,
      sub: signSub,
      width: signWidth || Math.min(width * 0.8, 18),
      height: signSub ? 2.6 : 1.9,
      x,
      y: height + 0.55,
      z: zFront + depth + 0.14,
      color: '#1d3c3b',
      subColor: '#6a5a40',
      weight: 700,
    });
  }
  return { slab, slabZ };
}

/* ------------------------------------------------------------------ */
/*  Small façade details                                               */
/* ------------------------------------------------------------------ */

export function addVerticalFins(parent, {
  x = 0, y = 10, z = 0, width = 20, height = 16, count = 7, spacing = null,
  mat = null, finW = 0.24, finD = 0.35, rotationY = 0,
}) {
  const material = mat || null;
  if (!material) return;
  const step = spacing ?? width / Math.max(1, count - 1);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(finW, height, finD), material);
    m.position.set(-width / 2 + i * step, 0, 0);
    m.castShadow = true;
    group.add(m);
  }
  parent.add(group);
  return group;
}

export function addGlassCurtain(ctx, parent, {
  x = 0, y = 10, z = 0, width = 20, height = 16, cols = 8, rows = 4,
  mat = null, frameMat = null, frameSize = 0.28, depth = 0.28, rotationY = 0,
}) {
  const M = ctx.materials;
  const glass = mat || M.glassLobby;
  const frame = frameMat || M.stoneLight;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotationY;

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
  pane.renderOrder = 1;
  g.add(pane);

  // vertical mullions
  for (let i = 0; i <= cols; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(frameSize, height + 0.3, depth), frame);
    m.position.set(-width / 2 + (i / cols) * width, 0, 0.16);
    m.castShadow = false;
    g.add(m);
  }
  // horizontal transoms
  for (let j = 0; j <= rows; j++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(width + frameSize, frameSize, depth), frame);
    m.position.set(0, -height / 2 + (j / rows) * height, 0.16);
    m.castShadow = false;
    g.add(m);
  }
  parent.add(g);
  return g;
}

export { createRoofMaterial, createTextTexture };
