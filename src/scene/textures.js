import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Utilities                                                          */
/* ------------------------------------------------------------------ */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeat = null, srgb = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/*  Ground / grass                                                     */
/* ------------------------------------------------------------------ */

export function createGrassTexture(anisotropy = 8) {
  const { canvas, ctx } = createCanvas(512, 512);
  const rng = mulberry32(20261216);
  ctx.fillStyle = '#7f8c58';
  ctx.fillRect(0, 0, 512, 512);

  // broad tonal patches
  for (let i = 0; i < 90; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 20 + rng() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rng() > 0.55;
    g.addColorStop(0, warm ? 'rgba(155,150,86,0.20)' : 'rgba(86,112,70,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fine grass speckles
  for (let i = 0; i < 4200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? 'rgba(190,184,118,0.20)' : 'rgba(54,80,46,0.22)';
    ctx.fillRect(x, y, 1 + rng() * 2.5, 1 + rng() * 2.5);
  }
  return toTexture(canvas, { repeat: [26, 14], anisotropy });
}

export function createPavingTexture(anisotropy = 8) {
  const { canvas, ctx } = createCanvas(256, 256);
  const rng = mulberry32(9871);
  ctx.fillStyle = '#cfc5b1';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(90,82,68,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(80,70,55,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return toTexture(canvas, { repeat: [1, 1], anisotropy });
}

/* ------------------------------------------------------------------ */
/*  Facades                                                            */
/* ------------------------------------------------------------------ */

const FACADE_STYLES = {
  academic: {
    wall: '#e8e0d2', wallShade: '#d8cebb', trim: '#f2ebdd', accent: '#b6825b',
    glassTop: '#4c7780', glassBottom: '#1d3b42', frame: '#e9e2d4', frameDark: '#8c7d65',
    window: { x: 22, w: 84, y: 28, h: 68, bays: 'double' }, spandrel: 10,
  },
  admin: {
    wall: '#eee5d2', wallShade: '#dcd0b8', trim: '#f7f0e0', accent: '#c7a66c',
    glassTop: '#45636c', glassBottom: '#1b333b', frame: '#f1e8d5', frameDark: '#9b8a6c',
    window: { x: 32, w: 64, y: 20, h: 80, bays: 'tall' }, spandrel: 14,
  },
  lab: {
    wall: '#e2e3dd', wallShade: '#d0d2cb', trim: '#f1f1ec', accent: '#8e9c9a',
    glassTop: '#547783', glassBottom: '#203b43', frame: '#e7e8e2', frameDark: '#8b8b82',
    window: { x: 10, w: 108, y: 34, h: 60, bays: 'strip' }, spandrel: 8,
  },
  dorm: {
    wall: '#eadfc9', wallShade: '#d9cbb2', trim: '#f6efe0', accent: '#c0845f',
    glassTop: '#55757b', glassBottom: '#28434a', frame: '#f0e8d7', frameDark: '#98896f',
    window: { x: 24, w: 80, y: 22, h: 58, bays: 'dorm' }, spandrel: 10,
  },
  clinic: {
    wall: '#f0ece2', wallShade: '#dcd7c9', trim: '#fbf8f0', accent: '#c48f78',
    glassTop: '#52747b', glassBottom: '#233e45', frame: '#f4efe4', frameDark: '#9a8b75',
    window: { x: 28, w: 72, y: 32, h: 56, bays: 'double' }, spandrel: 8,
  },
  libraryBase: {
    wall: '#eae2d3', wallShade: '#d9cfbd', trim: '#f4eee1', accent: '#b78a5e',
    glassTop: '#4b7781', glassBottom: '#1c3942', frame: '#e9e1d2', frameDark: '#8f8068',
    window: { x: 18, w: 92, y: 26, h: 70, bays: 'double' }, spandrel: 10,
  },
};

function drawWindow(ctx, x, y, w, h, style, rng, lit) {
  const p = FACADE_STYLES[style];
  ctx.save();
  // recess shadow
  ctx.fillStyle = 'rgba(40,36,28,0.25)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 5);

  if (lit) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 256, 256);
  }

  // glass
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  if (lit) {
    g.addColorStop(0, '#ffd99d');
    g.addColorStop(0.55, '#ffc37c');
    g.addColorStop(1, '#e79c56');
  } else {
    g.addColorStop(0, p.glassTop);
    g.addColorStop(0.55, p.glassBottom);
    g.addColorStop(1, '#152b31');
  }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  if (!lit) {
    // reflective diagonal streaks
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.38, y);
    ctx.lineTo(x + w * 0.14, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.55, y);
    ctx.lineTo(x + w * 0.7, y);
    ctx.lineTo(x + w * 0.48, y + h);
    ctx.lineTo(x + w * 0.34, y + h);
    ctx.closePath();
    ctx.fill();
  } else {
    // soft interior glow / curtain hints
    const rg = ctx.createLinearGradient(x, y, x + w, y);
    rg.addColorStop(0, 'rgba(255,244,214,0.5)');
    rg.addColorStop(0.45, 'rgba(255,214,160,0.05)');
    rg.addColorStop(1, 'rgba(120,65,30,0.3)');
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, w, h);
    if (rng() > 0.5) {
      ctx.fillStyle = 'rgba(70,40,20,0.25)';
      ctx.fillRect(x + w * (0.12 + rng() * 0.45), y, w * 0.08, h);
    }
  }

  // mullions
  ctx.strokeStyle = lit ? 'rgba(80,50,25,0.85)' : p.frame;
  ctx.lineWidth = lit ? 2 : 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  ctx.beginPath();
  if (p.window.bays === 'tall' || p.window.bays === 'double') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
  } else if (p.window.bays === 'strip') {
    ctx.moveTo(x + w / 3, y);
    ctx.lineTo(x + w / 3, y + h);
    ctx.moveTo(x + (w * 2) / 3, y);
    ctx.lineTo(x + (w * 2) / 3, y + h);
  } else if (p.window.bays === 'dorm') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h * 0.7);
  }
  ctx.stroke();

  // horizontal transom
  if (p.window.bays !== 'strip') {
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.34);
    ctx.lineTo(x + w, y + h * 0.34);
    ctx.stroke();
  }

  // sill
  if (!lit) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - 3, y + h, w + 6, 3);
    ctx.fillStyle = 'rgba(60,50,35,0.25)';
    ctx.fillRect(x - 2, y + h + 3, w + 4, 3);
  }
  ctx.restore();
}

function drawFacade(style, seed, lit) {
  const { canvas, ctx } = createCanvas(256, 256);
  const p = FACADE_STYLES[style] || FACADE_STYLES.academic;
  const rng = mulberry32(seed * 7919 + 17);

  if (!lit) {
    ctx.fillStyle = p.wall;
    ctx.fillRect(0, 0, 256, 256);

    // subtle wall texture
    for (let i = 0; i < 900; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(80,70,55,0.055)';
      ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 2);
    }

    // 2 floors × 2 bays, each 128 px
    for (let f = 0; f < 2; f++) {
      const fy = f * 128;
      // floor slab band + shadow
      if (style === 'academic' || style === 'dorm') {
        ctx.fillStyle = p.accent;
        ctx.globalAlpha = style === 'dorm' ? 0.85 : 0.55;
        ctx.fillRect(0, fy + 128 - p.spandrel - 4, 256, p.spandrel);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.wallShade;
        ctx.fillRect(0, fy + 128 - p.spandrel - 4, 256, p.spandrel);
      }
      ctx.fillStyle = 'rgba(50,42,30,0.16)';
      ctx.fillRect(0, fy + 128 - 4, 256, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, fy, 256, 2);

      for (let b = 0; b < 2; b++) {
        const bx = b * 128;
        const w = p.window;
        // pilasters for admin / bays for others
        if (style === 'admin') {
          ctx.fillStyle = p.trim;
          ctx.fillRect(bx + 4, fy, 10, 128);
          ctx.fillStyle = 'rgba(60,45,25,0.10)';
          ctx.fillRect(bx + 14, fy, 2, 128);
        } else if (style === 'academic') {
          ctx.fillStyle = p.wallShade;
          ctx.fillRect(bx, fy, 3, 128);
          ctx.fillStyle = 'rgba(255,255,255,0.20)';
          ctx.fillRect(bx + 3, fy, 1, 128);
        }

        if (style === 'dorm') {
          // balcony recess and railing
          ctx.fillStyle = 'rgba(74,57,40,0.28)';
          ctx.fillRect(bx + 12, fy + 82, 104, 24);
          ctx.fillStyle = p.trim;
          ctx.fillRect(bx + 8, fy + 104, 112, 6);
          ctx.fillStyle = 'rgba(60,44,28,0.55)';
          for (let k = 0; k < 10; k++) {
            ctx.fillRect(bx + 18 + k * 10, fy + 86, 2, 20);
          }
          ctx.fillStyle = p.accent;
          ctx.fillRect(bx + 6, fy + 110, 116, 3);
        }

        drawWindow(ctx, bx + w.x, fy + w.y, w.w, w.h, style, rng, false);
      }
    }
  } else {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 256, 256);
    const p2 = FACADE_STYLES[style] || FACADE_STYLES.academic;
    const w = p2.window;
    for (let f = 0; f < 2; f++) {
      for (let b = 0; b < 2; b++) {
        const r = rng();
        const chance = style === 'dorm' ? 0.62 : style === 'admin' ? 0.46 : style === 'lab' ? 0.4 : 0.52;
        if (r < chance) {
          const bx = b * 128;
          const fy = f * 128;
          drawWindow(ctx, bx + w.x, fy + w.y, w.w, w.h, style, rng, true);
        }
      }
    }
  }
  return canvas;
}

/**
 * Returns a set of facade materials for a building. Each style has several
 * deterministic variants so lit-window patterns do not visibly repeat.
 */
export function createFacadeMaterials({
  style = 'academic',
  width = 40,
  depth = 20,
  floors = 5,
  tint = 0xffffff,
  anisotropy = 8,
  emissiveMats = null,
  variantSeed = 1,
  floorHeight = 4,
}) {
  const variant = Math.abs(Math.floor(variantSeed)) % 3;
  const seed = 100 + variant * 37 + style.length * 11;
  const mapCanvas = drawFacade(style, seed, false);
  const emissiveCanvas = drawFacade(style, seed, true);

  const make = (repeatX, repeatY) => {
    const map = toTexture(mapCanvas, { repeat: [repeatX, repeatY], anisotropy });
    const emissiveMap = toTexture(emissiveCanvas, { repeat: [repeatX, repeatY], anisotropy });
    const mat = new THREE.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new THREE.Color(0xffc27b),
      emissiveIntensity: 0,
      color: tint,
      roughness: 0.84,
      metalness: 0.02,
    });
    if (emissiveMats) emissiveMats.push(mat);
    return mat;
  };

  // tile covers 2 bays (≈8m) × 2 floors
  const longMat = make(Math.max(1, width / 8), Math.max(1, (floors * floorHeight) / 8));
  const endMat = make(Math.max(1, depth / 8), Math.max(1, (floors * floorHeight) / 8));

  return { longMat, endMat };
}

export function createRoofMaterial(color = 0xd9d3c7, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

/* ------------------------------------------------------------------ */
/*  Roads                                                              */
/* ------------------------------------------------------------------ */

/**
 * Draws a road tile that is 16 m long and `width` metres wide.
 * Tile is mapped with U along the road length.
 */
export function createRoadMaterial(width = 9, kind = 'two', anisotropy = 8) {
  const W = 512;
  const H = 256;
  const { canvas, ctx } = createCanvas(W, H);
  const rng = mulberry32(Math.round(width * 100) + kind.length * 13);

  // asphalt
  ctx.fillStyle = '#3d4241';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) {
    const c = rng() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.10)';
    ctx.fillStyle = c;
    ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 2.5, 1 + rng() * 2.5);
  }
  // subtle longitudinal wear
  for (let i = 0; i < 6; i++) {
    const y = (0.15 + rng() * 0.7) * H;
    const g = ctx.createLinearGradient(0, y - 12, 0, y + 12);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 12, W, 24);
  }

  const mToPx = (m) => (m / width) * H;
  const yOf = (metersFromCenter) => H / 2 + mToPx(metersFromCenter);

  // edge lines
  ctx.fillStyle = 'rgba(238,234,216,0.8)';
  const edge = 0.45;
  ctx.fillRect(0, yOf(width / 2 - 0.7), W, Math.max(2, mToPx(edge)));
  ctx.fillRect(0, yOf(-width / 2 + 0.7), W, Math.max(2, mToPx(edge)));

  function dashedLine(y, color = 'rgba(240,236,218,0.85)', dash = 56, gap = 42, thick = 0.16) {
    ctx.fillStyle = color;
    const pxThick = Math.max(2.5, mToPx(thick));
    for (let x = 12; x < W; x += dash + gap) {
      ctx.fillRect(x, y - pxThick / 2, dash, pxThick);
    }
  }
  function solidDouble(y, color = '#e3bf6d', gapMeters = 0.22, thick = 0.16) {
    ctx.fillStyle = color;
    const t = Math.max(2, mToPx(thick));
    ctx.fillRect(0, y - mToPx(gapMeters) - t, W, t);
    ctx.fillRect(0, y + mToPx(gapMeters), W, t);
  }

  if (kind === 'main') {
    solidDouble(yOf(0), '#e6c16d', 0.22, 0.18);
    dashedLine(yOf(width * 0.26), 'rgba(240,236,218,0.85)');
    dashedLine(yOf(-width * 0.26), 'rgba(240,236,218,0.85)');
  } else if (kind === 'city') {
    // median island
    ctx.fillStyle = '#7e8a56';
    ctx.fillRect(0, yOf(-0.5), W, mToPx(1.0));
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, yOf(-0.55), W, 2);
    ctx.fillRect(0, yOf(0.55) - 2, W, 2);
    dashedLine(yOf(width * 0.17), 'rgba(240,236,218,0.85)');
    dashedLine(yOf(-width * 0.17), 'rgba(240,236,218,0.85)');
    dashedLine(yOf(width * 0.33), 'rgba(240,236,218,0.85)');
    dashedLine(yOf(-width * 0.33), 'rgba(240,236,218,0.85)');
  } else if (kind === 'two') {
    // center line: dashed yellow
    ctx.fillStyle = '#dcb866';
    const pxThick = Math.max(2.5, mToPx(0.16));
    for (let x = 6; x < W; x += 74 + 44) {
      ctx.fillRect(x, H / 2 - pxThick / 2, 74, pxThick);
    }
  } else if (kind === 'small') {
    ctx.fillStyle = 'rgba(240,236,218,0.35)';
    ctx.fillRect(0, H / 2 - 1, W, 2);
  }

  // upgrade texture settings
  const tex = toTexture(canvas, { repeat: [1, 1], anisotropy });
  const material = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.96,
    metalness: 0.0,
  });
  return { material, texture: tex };
}

/* ------------------------------------------------------------------ */
/*  Plazas                                                             */
/* ------------------------------------------------------------------ */

export function createPavingCanvasTexture(drawFn, w, h, anisotropy = 8) {
  const { canvas, ctx } = createCanvas(w, h);
  drawFn(ctx, w, h);
  return toTexture(canvas, { repeat: [1, 1], anisotropy });
}

export function drawWenyuanPlaza(ctx, W, H) {
  const cx = W / 2;
  const cy = H / 2;
  // base paving
  ctx.fillStyle = '#d3c7b0';
  ctx.fillRect(0, 0, W, H);
  // subtle stone joints
  ctx.strokeStyle = 'rgba(105,92,72,0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // outer green parterres (four curved beds)
  function parterre(angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-W * 0.16, -H * 0.4);
    ctx.bezierCurveTo(-W * 0.33, -H * 0.34, -W * 0.34, -H * 0.12, -W * 0.2, -H * 0.02);
    ctx.bezierCurveTo(-W * 0.32, H * 0.08, -W * 0.3, H * 0.28, -W * 0.16, H * 0.38);
    ctx.lineTo(-W * 0.07, H * 0.3);
    ctx.bezierCurveTo(-W * 0.17, H * 0.18, -W * 0.19, H * 0.06, -W * 0.14, 0);
    ctx.bezierCurveTo(-W * 0.19, -H * 0.08, -W * 0.16, -H * 0.22, -W * 0.06, -H * 0.3);
    ctx.closePath();
    const g = ctx.createLinearGradient(-W * 0.3, 0, 0, 0);
    g.addColorStop(0, '#6f8150');
    g.addColorStop(1, '#8d9a63');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#b9a98d';
    ctx.lineWidth = 8;
    ctx.stroke();
    // floral dots
    const rng = mulberry32(80 + Math.round(angle * 10));
    for (let i = 0; i < 130; i++) {
      const px = -W * 0.08 - rng() * W * 0.19;
      const py = -H * 0.3 + rng() * H * 0.6;
      const d = Math.hypot(px + W * 0.13, py);
      ctx.fillStyle = rng() > 0.56 ? 'rgba(190,113,111,0.8)' : rng() > 0.4 ? 'rgba(203,172,187,0.85)' : 'rgba(224,193,120,0.8)';
      ctx.beginPath();
      ctx.arc(px, py, 2 + rng() * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  parterre(0);
  parterre(Math.PI);

  // four diagonal walkways from corners to the circle
  ctx.strokeStyle = '#e2d8c4';
  ctx.lineWidth = 34;
  for (const [x1, y1] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(cx + (x1 - cx) * 0.35, cy + (y1 - cy) * 0.35);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,130,100,0.22)';
  ctx.lineWidth = 2;
  for (const [x1, y1] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(cx + (x1 - cx) * 0.35, cy + (y1 - cy) * 0.35);
    ctx.stroke();
  }

  // radial sunburst around center
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 60; i++) {
    ctx.rotate((Math.PI * 2) / 60);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226,216,198,0.85)' : 'rgba(183,165,136,0.48)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, H * 0.34, -0.026, 0.026);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // concentric paving rings
  const rings = [
    [H * 0.35, '#c8bba2', '#b4a58a'],
    [H * 0.31, '#e3d8c2', '#c7b99d'],
    [H * 0.24, '#c9bca4', '#b1a084'],
    [H * 0.205, '#e7dcc6', '#c9b99c'],
  ];
  for (const [r, fill, stroke] of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  // petal markings in the ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(128,110,82,0.34)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.ellipse(0, -H * 0.255, H * 0.025, H * 0.052, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // center medallion
  ctx.beginPath();
  ctx.arc(cx, cy, H * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#d9c9ac';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#8f7a58';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, H * 0.11, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(92,74,48,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // tiny inlaid marks
  ctx.fillStyle = 'rgba(70,55,36,0.55)';
  const chars = ['文', '源', '广', '场'];
  ctx.font = '600 34px "STZhongsong", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pos = [[-H * 0.165, 0], [H * 0.165, 0], [0, -H * 0.165], [0, H * 0.165]];
  chars.forEach((ch, i) => {
    ctx.fillStyle = 'rgba(94,76,50,0.72)';
    ctx.fillText(ch, cx + pos[i][0], cy + pos[i][1]);
  });

  // edge planting strips
  ctx.fillStyle = 'rgba(104,124,78,0.95)';
  ctx.fillRect(0, 0, W, 16);
  ctx.fillRect(0, H - 16, W, 16);
  ctx.fillRect(0, 0, 16, H);
  ctx.fillRect(W - 16, 0, 16, H);
}

export function drawTaishanPlaza(ctx, W, H) {
  // base
  ctx.fillStyle = '#d2c7b4';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(105,92,72,0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // central processional band
  const cx = W / 2;
  const g = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
  g.addColorStop(0, 'rgba(232,221,202,0)');
  g.addColorStop(0.2, '#e8dcc4');
  g.addColorStop(0.8, '#e8dcc4');
  g.addColorStop(1, 'rgba(232,221,202,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - 80, 0, 160, H);
  ctx.fillStyle = 'rgba(141,118,82,0.45)';
  ctx.fillRect(cx - 78, 0, 3, H);
  ctx.fillRect(cx + 75, 0, 3, H);

  // flanking concentric arcs
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + dir * 300, H / 2);
    ctx.scale(dir, 1);
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 52 + i * 26, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = i % 2 ? 'rgba(121,93,80,0.5)' : 'rgba(198,172,138,0.9)';
      ctx.lineWidth = i % 2 ? 3 : 9;
      ctx.stroke();
    }
    // rose-ish garden fan
    ctx.beginPath();
    ctx.arc(0, 0, 48, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = '#b9827f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 36, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = '#cc9d9a';
    ctx.fill();
    ctx.restore();
  }

  // stepping-stone accents (quote from motto)
  ctx.fillStyle = 'rgba(91,73,48,0.55)';
  ctx.font = '600 30px "STZhongsong", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['跬', '步', '千', '里', '止', '于', '至', '善'].forEach((ch, i) => {
    const y = 42 + i * 42;
    ctx.fillText(ch, cx, y);
  });

  // border hedges
  ctx.fillStyle = 'rgba(104,124,78,0.95)';
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);
}

/* ------------------------------------------------------------------ */
/*  Sports fields                                                      */
/* ------------------------------------------------------------------ */

export function drawTrackField(ctx, W, H, options = {}) {
  const { lanes = 8, portrait = false, label = '山东第一医科大学' } = options;
  ctx.fillStyle = '#c6bda9';
  ctx.fillRect(0, 0, W, H);

  // outer apron
  const apron = Math.min(W, H) * 0.035;
  const trackOuterR = Math.min(W, H) * 0.4;
  const trackInnerR = trackOuterR - lanes * (Math.min(W, H) * 0.032);

  // Track shape helper: stadium (rounded rectangle) centered
  function stadiumPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    ctx.closePath();
  }

  // outer track geometry
  const marginX = W * 0.085;
  const marginY = H * 0.075;
  const outerW = W - marginX * 2;
  const outerH = H - marginY * 2;
  const outerRadius = Math.min(outerW, outerH) * 0.42;
  stadiumPath(marginX, marginY, outerW, outerH, outerRadius);
  ctx.fillStyle = '#b9513c';
  ctx.fill();

  // track lanes
  const laneW = (Math.min(outerW, outerH) * 0.82) / (lanes + 2) * 0.17;
  // simpler: lane width from runway thickness
  const thickness = Math.min(outerW, outerH) * 0.2;
  for (let i = 0; i < lanes; i++) {
    const t = (thickness / lanes) * i;
    stadiumPath(marginX + t, marginY + t, outerW - t * 2, outerH - t * 2, Math.max(8, outerRadius - t));
    ctx.strokeStyle = i === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.78)';
    ctx.lineWidth = Math.max(2, W * 0.0022);
    ctx.stroke();
  }
  // outer boundary
  stadiumPath(marginX, marginY, outerW, outerH, outerRadius);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(3, W * 0.0035);
  ctx.stroke();

  // infield
  const infieldT = thickness + Math.min(outerW, outerH) * 0.022;
  const infieldX = marginX + infieldT;
  const infieldY = marginY + infieldT;
  const infieldW = outerW - infieldT * 2;
  const infieldH = outerH - infieldT * 2;
  const infieldR = Math.max(8, outerRadius - infieldT);
  stadiumPath(infieldX, infieldY, infieldW, infieldH, infieldR);
  const fieldGrad = ctx.createLinearGradient(infieldX, infieldY, infieldX + infieldW, infieldY + infieldH);
  fieldGrad.addColorStop(0, '#5e8a4f');
  fieldGrad.addColorStop(1, '#4e7b45');
  ctx.fillStyle = fieldGrad;
  ctx.fill();

  // mowing stripes
  ctx.save();
  stadiumPath(infieldX, infieldY, infieldW, infieldH, infieldR);
  ctx.clip();
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fillRect(infieldX + (i / stripes) * infieldW, infieldY, infieldW / stripes, infieldH);
    }
  }
  ctx.restore();

  // football pitch inside
  const pitchW = Math.min(infieldW * 0.86, (infieldH - 20) * 1.45);
  const pitchH = pitchW / 1.55;
  const px = W / 2 - pitchW / 2;
  const py = H / 2 - pitchH / 2;
  ctx.strokeStyle = 'rgba(248,247,236,0.88)';
  ctx.lineWidth = Math.max(2.5, W * 0.0025);
  ctx.strokeRect(px, py, pitchW, pitchH);
  ctx.beginPath();
  ctx.moveTo(W / 2, py);
  ctx.lineTo(W / 2, py + pitchH);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, pitchW * 0.11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(248,247,236,0.9)';
  ctx.fill();
  // penalty boxes
  const boxW = pitchW * 0.32;
  const boxH = pitchH * 0.52;
  ctx.strokeRect(px, H / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(px + pitchW - boxW, H / 2 - boxH / 2, boxW, boxH);
  const sixW = pitchW * 0.13;
  const sixH = pitchH * 0.26;
  ctx.strokeRect(px, H / 2 - sixH / 2, sixW, sixH);
  ctx.strokeRect(px + pitchW - sixW, H / 2 - sixH / 2, sixW, sixH);
  // goals
  ctx.fillStyle = 'rgba(250,250,244,0.92)';
  ctx.fillRect(px - 7, H / 2 - 26, 7, 52);
  ctx.fillRect(px + pitchW, H / 2 - 26, 7, 52);

  // faint field lettering
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(W * 0.028)}px "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SDFMU', W / 2, H * 0.34);
  ctx.restore();

  // corner flags (tiny)
  ctx.fillStyle = '#f7e37d';
  for (const [x, y] of [[px, py], [px + pitchW, py], [px, py + pitchH], [px + pitchW, py + pitchH]]) {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ */
/*  Signs / icons                                                      */
/* ------------------------------------------------------------------ */

export function createTextTexture({
  lines = [],
  width = 1024,
  height = 256,
  background = null,
  color = '#173c3b',
  font = '"STZhongsong", "SimSun", serif',
  align = 'center',
  padding = 24,
  anisotropy = 8,
  letterSpacing = 0,
}) {
  const { canvas, ctx } = createCanvas(width, height);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const total = lines.reduce((s, l) => s + (l.size || height * 0.4) * (l.weight ? 1.12 : 1), 0);
  let y = height / 2 - total / 2;
  const x = align === 'center' ? width / 2 : padding;
  for (const l of lines) {
    const size = l.size || height * 0.4;
    const weight = l.weight || 600;
    ctx.font = `${weight} ${size}px ${l.font || font}`;
    ctx.fillStyle = l.color || color;
    ctx.globalAlpha = l.opacity ?? 1;
    const tx = align === 'center' ? width / 2 : align === 'right' ? width - padding : padding;
    if (!letterSpacing) {
      ctx.fillText(l.text, tx, y + size * 0.56);
    } else {
      // manual letter spacing
      const chars = [...l.text];
      const widths = chars.map((c) => ctx.measureText(c).width + letterSpacing);
      const tw = widths.reduce((a, b) => a + b, 0) - letterSpacing;
      let cursor = tx - tw / 2;
      ctx.textAlign = 'left';
      chars.forEach((c, i) => {
        ctx.fillText(c, cursor, y + size * 0.56);
        cursor += widths[i];
      });
      ctx.textAlign = 'center';
    }
    ctx.globalAlpha = 1;
    y += size * (l.gap ?? 1.18);
  }
  return toTexture(canvas, { repeat: [1, 1], anisotropy });
}

export function createGlowTexture(inner = 'rgba(255,224,166,0.95)', outer = 'rgba(255,196,110,0)') {
  const { canvas, ctx } = createCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeatTexture() {
  const { canvas, ctx } = createCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,214,140,0.85)');
  g.addColorStop(0.35, 'rgba(246,165,96,0.45)');
  g.addColorStop(0.7, 'rgba(126,196,160,0.13)');
  g.addColorStop(1, 'rgba(126,196,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBlossomTexture() {
  // soft radial foliage sprite for filler vegetation
  const { canvas, ctx } = createCanvas(128, 128);
  const rng = mulberry32(4242);
  for (let i = 0; i < 160; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 46;
    const x = 64 + Math.cos(a) * r;
    const y = 64 + Math.sin(a) * r * 0.8;
    const rad = 5 + rng() * 9;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(24,42,28,0.23)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export { createCanvas, toTexture };
