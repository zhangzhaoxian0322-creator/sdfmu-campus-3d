/**
 * 把当前程序化场景导出为 GLB（供 Blender / Unity / Unreal 等软件继续完善）。
 *
 * 由页面中的 window.__campusTwin.exportGlb(options) 调用，或由 scripts/export-blender.mjs 调用。
 * 导出说明（详见 blender/README-导入Blender.md）：
 * - 只导出静态三维场景：建筑、地形、道路、水系、绿化、场馆、城市背景等；
 * - 不导出：DOM 标签、天空着色器、人流叠加、拾取用的透明面、发光 Sprite、灯光；
 * - 水面 ShaderMaterial 替换为简化蓝色标准材质，避免 GLTFExporter 跳过；
 * - 建筑立面、树冠等程序化 Canvas 贴图会内嵌进 GLB，因此文件可能较大。
 */
import * as THREE from 'three';

function hide(record, obj) {
  if (!obj) return;
  record.push([obj, obj.visible]);
  obj.visible = false;
}

/**
 * @param {import('./CampusScene.js').CampusScene} scene
 * @param {object} [options]
 * @param {boolean} [options.trees=true]       是否包含实例化树木
 * @param {boolean} [options.context=true]     是否包含东侧城市背景与车流静态快照
 * @param {boolean} [options.mountains=true]   是否包含泰山余脉山脊
 * @param {boolean} [options.outerTerrain=true] 是否包含 5km 外围地形
 * @param {string}  [options.filename='sdfmu-campus.glb']
 * @param {boolean} [options.download=true]    是否触发浏览器下载
 * @param {number}  [options.maxTextureSize=2048]
 * @returns {Promise<{filename:string,byteLength:number,stats:object}>}
 */
export async function exportCampusGlb(scene, options = {}) {
  const {
    trees = true, context = true, mountains = true, outerTerrain = true,
    filename = 'sdfmu-campus.glb', download = true, maxTextureSize = 2048,
  } = options;
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const ctx = scene.ctx;
  const threeScene = scene.scene || scene; // CampusScene 包装对象 → 真正的 THREE.Scene
  const hidden = [];
  const swapped = [];
  const fallbackWater = new THREE.MeshStandardMaterial({
    name: 'Water_Export_Simplified',
    color: 0x2f6c72,
    roughness: 0.24,
    metalness: 0.08,
    transparent: true,
    opacity: 0.9,
  });

  // 无论哪种导出模式，都不包含天空着色器、人流叠加、地图叠合、DOM 标签
  hide(hidden, ctx.groups.sky);
  hide(hidden, ctx.groups.overlay);
  if (scene.mapOverlay) hide(hidden, scene.mapOverlay);
  if (!context) hide(hidden, ctx.groups.context);
  if (!mountains) Object.values(ctx.mountainMeshes || {}).forEach((m) => hide(hidden, m));

  // 拾取面、Sprite 光晕、辅助线、灯光：Blender 中不需要
  threeScene.traverse((o) => {
    if (o.isSprite || o.isLine || o.isPoints || o.isLight) hide(hidden, o);
    if (o.isMesh && o.material === ctx.hitMaterial) hide(hidden, o);
  });

  // 植被：不导出时去掉树木实例（保留花坛、草地、树篱、亭、土丘等景观）
  if (!trees) {
    ctx.groups.green.traverse((o) => {
      if (o.isInstancedMesh) hide(hidden, o);
    });
  }

  // 外围 5km 地形、山脊：建筑群文件默认去掉，避免 Blender 视口过大
  if (!outerTerrain) {
    ctx.groups.base.children.forEach((o) => {
      if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width > 3000) {
        hide(hidden, o);
      }
    });
  }

  // 水面着色器 → 简化标准材质；记录原材质以便恢复
  threeScene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isShaderMaterial) {
      swapped.push([o, o.material]);
      o.material = fallbackWater;
    }
  });

  // 确保矩阵最新
  threeScene.updateMatrixWorld(true);

  const exporter = new GLTFExporter();
  let arrayBuffer;
  try {
    arrayBuffer = await exporter.parseAsync(threeScene, {
      binary: true,
      onlyVisible: true,
      trs: true,
      maxTextureSize,
      includeCustomExtensions: false,
    });
  } finally {
    // 恢复场景原状（无论是导出成功或失败，都不影响页面继续运行）
    for (const [mesh, material] of swapped) mesh.material = material;
    for (const [obj, visible] of hidden.reverse()) obj.visible = visible;
  }

  const stats = {
    byteLength: arrayBuffer.byteLength,
    triangles: 0,
    meshes: 0,
    materials: 0,
    textures: 0,
    trees,
    context,
    mountains,
    outerTerrain,
  };
  // 解析 GLB 的 JSON 头，给出便于写入交付记录的统计
  try {
    const view = new DataView(arrayBuffer);
    const jsonLen = view.getUint32(12, true);
    const jsonBytes = new Uint8Array(arrayBuffer, 20, jsonLen);
    const gltf = JSON.parse(new TextDecoder().decode(jsonBytes));
    stats.meshes = gltf.meshes?.length || 0;
    stats.materials = gltf.materials?.length || 0;
    stats.textures = gltf.textures?.length || 0;
    stats.nodes = gltf.nodes?.length || 0;
    stats.extensionsUsed = gltf.extensionsUsed || [];
    stats.triangles = (gltf.meshes || []).reduce((sum, mesh) => {
      return sum + (mesh.primitives || []).reduce((acc, p) => {
        const accessor = gltf.accessors?.[p.indices ?? p.attributes?.POSITION];
        return acc + (accessor ? Math.round(accessor.count / 3) : 0);
      }, 0);
    }, 0);
  } catch (e) {
    stats.parseWarning = String(e.message || e);
  }

  if (download) {
    const blob = new Blob([arrayBuffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return { filename, byteLength: arrayBuffer.byteLength, stats };
}

/** 导出树木实例的坐标 CSV（Blender 中可据此重新散布/替换树种） */
export function exportTreeCsv(scene) {
  const rows = [
    'object,index,x,y,z,qx,qy,qz,qw,sx,sy,sz,color',
  ];
  const m = new THREE.Matrix4();
  const worldMatrix = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  scene.ctx.groups.green.traverse((o) => {
    if (!o.isInstancedMesh || !(o.name || '').startsWith('Trees_')) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      worldMatrix.multiplyMatrices(o.matrixWorld, m);
      worldMatrix.decompose(p, q, s);
      let color = '';
      if (o.instanceColor) {
        o.getColorAt(i, c);
        color = `#${c.getHexString()}`;
      }
      rows.push([
        o.name, i,
        p.x.toFixed(3), p.y.toFixed(3), p.z.toFixed(3),
        q.x.toFixed(4), q.y.toFixed(4), q.z.toFixed(4), q.w.toFixed(4),
        s.x.toFixed(3), s.y.toFixed(3), s.z.toFixed(3), color,
      ].join(','));
    }
  });
  return rows.join('\n') + '\n';
}
