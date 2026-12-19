import * as THREE from 'three';

/**
 * 场景时间轴：6:00 — 22:00。所有色彩均为艺术化日照模拟，用于呈现校园在不同
 * 时段的光照氛围；并非精确的天文日照计算。
 */
const KEYS = [
  {
    h: 6.0,
    skyTop: 0x0b1a2b, skyHorizon: 0x3c3d50, sunColor: 0x6d7088, sunIntensity: 0.3,
    hemiSky: 0x213447, hemiGround: 0x1a1e1b, hemiIntensity: 0.32,
    fog: 0x2b3542, exposure: 0.93, night: 0.86, lamp: 0.92, cloud: 0.3,
    waterDeep: 0x05161c, waterShallow: 0x0d2a31, waterSky: 0x253748, envIntensity: 0.1,
  },
  {
    h: 6.8,
    skyTop: 0x294666, skyHorizon: 0xe7a273, sunColor: 0xffbf86, sunIntensity: 1.0,
    hemiSky: 0x758ca6, hemiGround: 0x4e4a3f, hemiIntensity: 0.56,
    fog: 0xc9a48e, exposure: 0.96, night: 0.38, lamp: 0.7, cloud: 0.42,
    waterDeep: 0x11333a, waterShallow: 0x376a6c, waterSky: 0xc7a48e, envIntensity: 0.2,
  },
  {
    h: 8.2,
    skyTop: 0x5f8fb6, skyHorizon: 0xf2dfc9, sunColor: 0xffe1b6, sunIntensity: 2.25,
    hemiSky: 0xb9d3e6, hemiGround: 0x6d6b5c, hemiIntensity: 0.95,
    fog: 0xddd3c2, exposure: 1.0, night: 0.02, lamp: 0.05, cloud: 0.62,
    waterDeep: 0x143f46, waterShallow: 0x448a83, waterSky: 0xa9c7c7, envIntensity: 0.34,
  },
  {
    h: 12.5,
    skyTop: 0x4c83b4, skyHorizon: 0xe5ece7, sunColor: 0xfff5e3, sunIntensity: 2.8,
    hemiSky: 0xc9e0f2, hemiGround: 0x79755f, hemiIntensity: 1.05,
    fog: 0xdbe3dd, exposure: 1.0, night: 0, lamp: 0, cloud: 0.7,
    waterDeep: 0x123f47, waterShallow: 0x418881, waterSky: 0xa7c8ca, envIntensity: 0.38,
  },
  {
    h: 15.6,
    skyTop: 0x5d88ad, skyHorizon: 0xeed7bb, sunColor: 0xffe3bb, sunIntensity: 2.6,
    hemiSky: 0xc0d6e8, hemiGround: 0x7b705c, hemiIntensity: 0.95,
    fog: 0xe3d3be, exposure: 1.0, night: 0, lamp: 0, cloud: 0.62,
    waterDeep: 0x143f46, waterShallow: 0x46897f, waterSky: 0xc7c2b6, envIntensity: 0.36,
  },
  {
    h: 16.9,
    skyTop: 0x5c7da0, skyHorizon: 0xf4b879, sunColor: 0xffb25f, sunIntensity: 2.45,
    hemiSky: 0xb0c1d2, hemiGround: 0x7d6c56, hemiIntensity: 0.8,
    fog: 0xe0b692, exposure: 1.02, night: 0.03, lamp: 0.1, cloud: 0.55,
    waterDeep: 0x143a3f, waterShallow: 0x4a8278, waterSky: 0xddb694, envIntensity: 0.3,
  },
  {
    h: 17.65,
    skyTop: 0x3e5579, skyHorizon: 0xf08e5c, sunColor: 0xff8e4c, sunIntensity: 1.6,
    hemiSky: 0x8a91ae, hemiGround: 0x665848, hemiIntensity: 0.58,
    fog: 0xc38d70, exposure: 0.99, night: 0.34, lamp: 0.65, cloud: 0.48,
    waterDeep: 0x0f2d35, waterShallow: 0x3e6c68, waterSky: 0xb38c7f, envIntensity: 0.2,
  },
  {
    h: 18.55,
    skyTop: 0x1b2b48, skyHorizon: 0xa4685c, sunColor: 0xd58c66, sunIntensity: 0.5,
    hemiSky: 0x4b5a78, hemiGround: 0x393632, hemiIntensity: 0.38,
    fog: 0x655f6d, exposure: 0.96, night: 0.78, lamp: 1.0, cloud: 0.32,
    waterDeep: 0x081b22, waterShallow: 0x17383e, waterSky: 0x4b4c5a, envIntensity: 0.13,
  },
  {
    h: 19.8,
    skyTop: 0x071321, skyHorizon: 0x162632, sunColor: 0x8e9aad, sunIntensity: 0.28,
    hemiSky: 0x263a52, hemiGround: 0x1d211f, hemiIntensity: 0.3,
    fog: 0x0d1b25, exposure: 0.96, night: 1.0, lamp: 1.0, cloud: 0.18,
    waterDeep: 0x04141b, waterShallow: 0x0d2a32, waterSky: 0x1c2b39, envIntensity: 0.1,
  },
  {
    h: 22.0,
    skyTop: 0x06101b, skyHorizon: 0x13212c, sunColor: 0x7f8a9c, sunIntensity: 0.22,
    hemiSky: 0x203247, hemiGround: 0x181c1a, hemiIntensity: 0.26,
    fog: 0x0b1720, exposure: 0.95, night: 1.0, lamp: 1.0, cloud: 0.15,
    waterDeep: 0x031118, waterShallow: 0x0a242b, waterSky: 0x172632, envIntensity: 0.08,
  },
];

const COLOR_FIELDS = ['skyTop', 'skyHorizon', 'sunColor', 'hemiSky', 'hemiGround', 'fog', 'waterDeep', 'waterShallow', 'waterSky'];
const SCALAR_FIELDS = ['sunIntensity', 'hemiIntensity', 'exposure', 'night', 'lamp', 'cloud', 'envIntensity'];

const MOON_DIR = new THREE.Vector3(0.32, 0.44, 0.56).normalize();
const _sunColorCache = {};
const colorOf = (hex) => {
  if (!_sunColorCache[hex]) _sunColorCache[hex] = new THREE.Color(hex);
  return _sunColorCache[hex];
};

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function sunDirection(hour) {
  const p = Math.min(1, Math.max(0, (hour - 6.8) / (17.65 - 6.8)));
  const elev = Math.sin(p * Math.PI) * ((51 * Math.PI) / 180);
  const x = Math.cos(p * Math.PI) * Math.cos(elev);
  const y = Math.sin(elev) + 0.015;
  const z = 0.6 * Math.cos(elev);
  return new THREE.Vector3(x, y, z).normalize();
}

/**
 * @param {number} hour 6..22
 * @returns environment description shared by renderer, sky and world materials.
 */
export function createEnvironment(hour) {
  const h = Math.min(22, Math.max(6, hour));
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const raw = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  const t = raw;

  const env = { hour: h };
  for (const f of COLOR_FIELDS) {
    env[f] = colorOf(a[f]).clone().lerp(colorOf(b[f]), t);
  }
  for (const f of SCALAR_FIELDS) env[f] = a[f] + (b[f] - a[f]) * t;

  const sunActive = h > 6.55 && h < 17.95;
  const sd = sunActive ? sunDirection(h) : MOON_DIR.clone();
  env.sunActive = sunActive;
  env.sunDir = sd;
  env.lightDir = sd.clone();
  if (sunActive) {
    env.lightColor = env.sunColor.clone();
    env.lightIntensity = env.sunIntensity;
  } else {
    env.lightColor = new THREE.Color(0x9fb8d9);
    env.lightIntensity = 0.48 + 0.12 * (1 - env.night);
  }
  env.fogColor = env.fog.clone();
  env.fogNear = 560;
  env.fogFar = 3700;
  env.cloud = env.cloud;
  env.skySunColor = env.sunColor.clone();
  env.skySunDir = sd.clone();
  return env;
}
