/**
 * 生成 Blender 交接文件：
 *   1) blender/sdfmu-campus-architecture.glb   —— 干净的建筑+校园底图（不含树木/城市/远山）
 *   2) blender/sdfmu-campus-with-trees.glb     —— 含约 1355 棵实例化树木的校园
 *   3) blender/tree-positions.csv              —— 树木实例位置/朝向/缩放/颜色（供 Blender 重新散布）
 *   4) blender/landmark-anchors.csv            —— 23 个地标的世界坐标/平面图百分比
 *   5) blender/export-info.json                —— 导出参数与统计
 *
 * 先启动开发服务器（或 set URL 指向已构建的 preview）：
 *   npm run dev
 *   node scripts/export-blender.mjs
 * 环境变量：URL（默认 http://127.0.0.1:5173/）、CHROME_PATH
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIEWS, EXTRA_VIEW } from '../src/scene/layout.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'blender');
fs.mkdirSync(OUT, { recursive: true });

const URL = process.env.URL || 'http://127.0.0.1:5173/';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const launchOptions = {
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
};
if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;
else launchOptions.channel = 'chrome';

async function launchBrowser() {
  try {
    return await chromium.launch(launchOptions);
  } catch (err) {
    console.warn('Chrome 启动失败，回退到 Playwright Chromium：', String(err.message).split('\n')[0]);
    const fallback = { ...launchOptions };
    delete fallback.executablePath;
    delete fallback.channel;
    return await chromium.launch(fallback);
  }
}

const browser = await launchBrowser();
const ctx = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 1,
  acceptDownloads: true,
});
const page = await ctx.newPage();
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`); });
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

console.log('open', URL);
await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('body.is-ready', { timeout: 90000 });
await page.waitForTimeout(1500);

const info = {
  generatedAt: new Date().toISOString(),
  source: URL,
  units: '1 unit = 1 meter (glTF is Y-up; Blender import converts to Z-up)',
  files: {},
};

async function exportOne(key, filename, options) {
  console.log(`export ${key} ...`);
  const t0 = Date.now();
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 600000 }),
    page.evaluate(async (opts) => {
      window.__lastExport = null;
      window.__lastExport = await window.__campusTwin.exportGlb(opts);
    }, { ...options, filename, download: true }),
  ]);
  const target = path.join(OUT, filename);
  await download.saveAs(target);
  const meta = await page.evaluate(() => window.__lastExport);
  info.files[key] = {
    filename,
    bytes: fs.statSync(target).size,
    stats: meta?.stats || null,
    ms: Date.now() - t0,
  };
  console.log(`  saved ${filename} (${(fs.statSync(target).size / 1024 / 1024).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`, meta?.stats || '');
}

try {
  // 1) 干净建筑/场地：不含树、城市背景、远山与 5km 外围地形
  await exportOne('architecture', 'sdfmu-campus-architecture.glb', {
    trees: false, context: false, mountains: false, outerTerrain: false,
  });
  // 2) 含树木的校园（不含城市/远山/外围地形），供 Blender 继续做景观
  await exportOne('withTrees', 'sdfmu-campus-with-trees.glb', {
    trees: true, context: false, mountains: false, outerTerrain: false,
  });

  // 3) 树木位置 CSV
  console.log('export tree CSV ...');
  const treeCsv = await page.evaluate(async () => window.__campusTwin.exportTreeCsv());
  const treePath = path.join(OUT, 'tree-positions.csv');
  fs.writeFileSync(treePath, '\ufeff' + treeCsv, 'utf8'); // UTF-8 BOM，Excel 直接打开中文/颜色列不乱码
  const treeLines = treeCsv.trim().split('\n').length - 1;
  info.files.treeCsv = { filename: 'tree-positions.csv', bytes: fs.statSync(treePath).size, instances: treeLines };
  console.log(`  saved tree-positions.csv (${treeLines} instances)`);

  // 4) 地标锚点 CSV（23 个：内容 22 + 登攀）
  const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/campus-content.json'), 'utf8'));
  const anchorRows = ['id,name,category,anchor_x,anchor_y,anchor_z,label_y,atlas_x,atlas_y,kind,notes'];
  const usedViews = new Set();
  for (const lm of content.landmarks) {
    const v = VIEWS[lm.id] || EXTRA_VIEW[lm.id];
    if (!v) continue;
    usedViews.add(lm.id);
    anchorRows.push([
      lm.id, lm.name, lm.category,
      v.anchor[0], v.anchor[1], v.anchor[2], v.labelY,
      v.atlas?.x ?? '', v.atlas?.y ?? '', v.kind,
      (v.atlasNote || lm.locationNote || '').replaceAll('"', '""').replaceAll('\n', ' '),
    ].map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','));
  }
  for (const [id, v] of Object.entries(EXTRA_VIEW)) {
    if (usedViews.has(id)) continue;
    anchorRows.push([id, '登攀', '运动生活', v.anchor[0], v.anchor[1], v.anchor[2], v.labelY, '', '', v.kind, ''].map((x) => `"${String(x)}"`).join(','));
  }
  const anchorPath = path.join(OUT, 'landmark-anchors.csv');
  fs.writeFileSync(anchorPath, '\ufeff' + anchorRows.join('\n') + '\n', 'utf8');
  info.files.landmarkAnchors = { filename: 'landmark-anchors.csv', rows: anchorRows.length - 1 };
  console.log(`  saved landmark-anchors.csv (${anchorRows.length - 1} rows)`);

  info.treeInstances = treeLines;
  info.sceneStats = await page.evaluate(() => ({
    treeCount: window.__campusTwin.scene.ctx.treeCount,
    source: 'procedural Three.js campus twin',
  }));
  info.errors = errors;
  fs.writeFileSync(path.join(OUT, 'export-info.json'), JSON.stringify(info, null, 2), 'utf8');
  console.log('\nDONE. info written to blender/export-info.json');
  console.log('console errors:', errors.length ? errors : 'none');
} catch (err) {
  console.error('EXPORT FAILED:', err);
  info.errors = errors;
  fs.writeFileSync(path.join(OUT, 'export-info.json'), JSON.stringify(info, null, 2), 'utf8');
  process.exitCode = 1;
} finally {
  await browser.close();
}
