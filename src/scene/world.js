import * as THREE from 'three';
import * as T from './textures.js';
import { createSharedMaterials, makeBlock } from './builders.js';
import { buildStructures } from './structures.js';
import {
  buildSite, buildSports, buildGreens, buildAtmosphere, buildCity, buildLampsAndFlow,
} from './landscape.js';

export function createWorld(scene, renderer) {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const ctx = {
    scene,
    renderer,
    anisotropy,
    groups: {
      base: new THREE.Group(),
      lakes: new THREE.Group(),
      roads: new THREE.Group(),
      buildings: new THREE.Group(),
      green: new THREE.Group(),
      context: new THREE.Group(),
      overlay: new THREE.Group(),
      sky: new THREE.Group(),
    },
    interactive: [],
    landmarkGroups: {},
    emissiveMats: [],
    customGlows: [],
    nightLights: [],
    waterMats: [],
    animated: [],
    cars: [],
    mountainLabels: [],
    sceneLabels: [],
    hitMaterial: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    materials: createSharedMaterials(),
    extraWaterUniforms: {},
    carAnimators: [],
    flowUpdater: null,
    lampGlowMat: null,
    stadiumGlowSprites: [],
  };

  // ---- shared materials registered for night glow ----
  const M = ctx.materials;
  M.glassLobby.emissive = new THREE.Color(0xffbd77);
  M.glassLobby.emissiveIntensity = 0;
  ctx.customGlows.push({ mat: M.glassLobby, max: 0.68 });
  M.glassDome.emissive = new THREE.Color(0xffc788);
  M.glassDome.emissiveIntensity = 0;
  ctx.customGlows.push({ mat: M.glassDome, max: 0.55 });

  ctx.sharedWarmStrip = new THREE.MeshStandardMaterial({
    color: 0xfff1d9, emissive: new THREE.Color(0xffc27b), emissiveIntensity: 0,
    roughness: 0.5, metalness: 0.1, toneMapped: true,
  });
  ctx.customGlows.push({ mat: ctx.sharedWarmStrip, max: 2.4 });

  ctx.sharedLampHead = new THREE.MeshStandardMaterial({
    color: 0xfff2d8, emissive: new THREE.Color(0xffcb8a), emissiveIntensity: 0,
    roughness: 0.35, metalness: 0.1, toneMapped: true,
  });
  ctx.customGlows.push({ mat: ctx.sharedLampHead, max: 2.6 });

  M.domeRibMat = new THREE.MeshBasicMaterial({
    color: 0xe8e0cf, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false,
  });
  M.hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3f5b3a, roughness: 1, metalness: 0 });

  ctx.roofMats = new Map();
  ctx.roofMaterial = (color = 0xd7d1c4) => {
    if (!ctx.roofMats.has(color)) {
      ctx.roofMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04 }));
    }
    return ctx.roofMats.get(color);
  };
  ctx.facadeMaterials = (opts) => T.createFacadeMaterials({
    ...opts,
    anisotropy,
    emissiveMats: ctx.emissiveMats,
  });

  // ---- groups ----
  const root = new THREE.Group();
  root.name = 'campus-twin-world';
  const groupNames = {
    base: 'Site_Base', lakes: 'Water', roads: 'Roads', buildings: 'Buildings',
    green: 'Green', context: 'City_Context', overlay: 'Flow_Overlay', sky: 'Sky',
  };
  Object.entries(ctx.groups).forEach(([key, g]) => {
    g.name = groupNames[key] || key;
    root.add(g);
  });
  scene.add(root);

  // ---- build world ----
  buildAtmosphere(ctx);
  buildSite(ctx);
  buildStructures(ctx);
  buildSports(ctx);
  buildGreens(ctx);
  buildCity(ctx);
  buildLampsAndFlow(ctx);

  // apply layer defaults
  ctx.groups.green.visible = true;
  ctx.groups.overlay.visible = false;

  // ---- per-frame update ----
  function update(elapsed, dt, env) {
    // sky
    if (ctx.skyMat) {
      const u = ctx.skyMat.uniforms;
      u.uTime.value = elapsed;
      u.uTop.value.copy(env.skyTop);
      u.uHorizon.value.copy(env.skyHorizon);
      u.uSunColor.value.copy(env.sunColor);
      u.uSunDir.value.copy(env.sunDir);
      u.uNight.value = env.night;
      u.uCloud.value = env.cloud;
    }
    // water
    for (const w of ctx.waterMats) {
      const u = w.uniforms;
      u.uTime.value = elapsed;
      u.uDeep.value.copy(env.waterDeep);
      u.uShallow.value.copy(env.waterShallow);
      u.uSky.value.copy(env.waterSky);
      u.uSunColor.value.copy(env.sunColor);
      u.uSunDir.value.copy(env.sunDir);
      u.uNight.value = env.night;
      u.uHaze.value.copy(env.fogColor);
    }
    // facade window glow
    for (const m of ctx.emissiveMats) m.emissiveIntensity = env.night * 1.55;
    // custom glows
    for (const g of ctx.customGlows) g.mat.emissiveIntensity = g.max * env.night;
    for (const nl of ctx.nightLights) nl.light.intensity = nl.max * env.night;
    if (ctx.lampGlowMat) ctx.lampGlowMat.opacity = env.lamp * 1.0;
    // animated details
    for (const fn of ctx.animated) fn(elapsed, dt, env);
    // vehicles
    for (const c of ctx.cars) c.update(dt, elapsed);
    // flow overlay
    if (ctx.flowUpdater) ctx.flowUpdater(elapsed, dt, env);
  }

  return { ctx, update, root };
}
