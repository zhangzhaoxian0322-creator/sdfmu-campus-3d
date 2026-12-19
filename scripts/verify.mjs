/**
 * 自动化冒烟验证：
 *   1) npm run build && npm run preview   （或任意静态服务器）
 *   2) npm run verify
 * 可用环境变量 URL 指定地址，CHROME_PATH 指定本机 Chrome。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.URL || 'http://127.0.0.1:4173/';
const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chromePath = process.env.CHROME_PATH || DEFAULT_CHROME;
const launchOptions = {
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
};
if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;
else launchOptions.channel = 'chrome';

const results = [];
const errors = [];
const failedRequests = [];
let failed = 0;

function check(name, cond, extra = '') {
  if (cond) {
    results.push(`  PASS  ${name}`);
  } else {
    failed++;
    results.push(`  FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

async function launchBrowser() {
  try {
    return await chromium.launch(launchOptions);
  } catch (err) {
    // 本机没有 Chrome 时，回退到 Playwright 自带 Chromium（先执行 npx playwright install chromium）
    console.warn('Chrome 启动失败，尝试回退到 Playwright Chromium：', String(err.message).split('\n')[0]);
    const fallback = { ...launchOptions };
    delete fallback.executablePath;
    delete fallback.channel;
    return await chromium.launch(fallback);
  }
}

const browser = await launchBrowser();

async function open(viewport, mobile = false) {
  const ctx = await browser.newContext({
    viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
  });
  const page = await ctx.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`); });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} (${req.failure()?.errorText || 'failed'})`));
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body.is-ready', { timeout: 70000 });
  await page.waitForTimeout(1700);
  return { page, ctx };
}
async function waitTween(page, ms = 20000) {
  await page.waitForFunction(() => window.__campusTwin && window.__campusTwin.scene.tween === null, null, { timeout: ms }).catch(() => {});
  await page.waitForTimeout(320);
}

/* ============================== Desktop ============================== */
{
  const { page, ctx } = await open({ width: 1600, height: 1000 });
  const title = await page.title();
  check('页面标题包含校园与数字孪生', title.includes('数字孪生') && title.includes('山东第一医科大学'));
  check('加载遮罩在就绪后移除', (await page.locator('#loader').count()) === 0);
  check('探索列表包含 23 处地标', (await page.locator('.poi-item').count()) === 23);
  check('地图标注已生成', (await page.locator('.map-label').count()) > 30);

  // detail
  await page.locator('.poi-item[data-id="library"]').click();
  await waitTween(page);
  check('点击列表打开图书馆详情', (await page.locator('.detail__title').innerText()) === '泰山图书馆');
  check('详情含官方外景与来源链接', (await page.locator('.detail__photo').count()) === 1 && (await page.locator('.detail__sources .source-link').count()) >= 2);
  await page.locator('.detail__close').click();
  await page.waitForTimeout(350);
  check('详情关闭后隐藏', (await page.locator('#detail').getAttribute('hidden')) !== null);

  // 3D hover + click on the library roof (camera is already at the library view)
  {
    const pt = await page.evaluate(() => {
      const s = window.__campusTwin.scene;
      const v = s.camera.position.clone().set(-128, 27, 0).project(s.camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
    });
    await page.mouse.move(pt.x, pt.y);
    await page.waitForTimeout(500);
    check('悬停三维建筑显示提示', await page.locator('#tooltip').isVisible());
    await page.mouse.click(pt.x, pt.y);
    await waitTween(page);
    check('点击三维建筑打开详情', (await page.locator('.detail__title').innerText()) === '泰山图书馆');
    await page.locator('.detail__close').click();
    await page.waitForTimeout(350);
  }

  // labels / markers / search / chips
  await page.locator('.poi-item[data-id="tongli-bridge"]').click();
  await waitTween(page);
  check('同力桥详情可打开', (await page.locator('.detail__title').innerText()) === '同力桥');
  await page.locator('.detail__close').click();
  await page.waitForTimeout(300);

  await page.locator('#poi-search').fill('食堂');
  await page.waitForTimeout(300);
  check('搜索“食堂”命中 1 条', (await page.locator('.poi-item').count()) === 1 && (await page.locator('.poi-item__name').innerText()) === '校园食堂');
  await page.locator('#poi-search').fill('');
  await page.locator('.chip[data-category="景观水系"]').click();
  await page.waitForTimeout(250);
  check('“景观水系”分类筛选为 3 条', (await page.locator('.poi-item').count()) === 3);
  await page.locator('.chip[data-category="全部"]').click();
  await page.waitForTimeout(200);

  // layers
  await page.locator('.layer-toggle[data-layer="buildings"]').click();
  check('建筑图层可关闭', (await page.locator('.layer-toggle[data-layer="buildings"]').getAttribute('aria-pressed')) === 'false');
  await page.locator('.layer-toggle[data-layer="buildings"]').click();
  await page.locator('.layer-toggle[data-layer="labels"]').click();
  check('标注图层可关闭', await page.locator('#labels-root').evaluate((el) => el.classList.contains('is-hidden')));
  await page.locator('.layer-toggle[data-layer="labels"]').click();
  await page.locator('.layer-toggle[data-layer="map"]').click();
  await page.waitForTimeout(400);
  check('官方底图叠合图层可开启', await page.evaluate(() => window.__campusTwin.scene.mapOverlay?.visible === true));
  check('地图叠合纹理已载入', await page.evaluate(() => !!window.__campusTwin.scene.mapOverlay?.material.map?.image));
  await page.locator('.layer-toggle[data-layer="map"]').click();
  check('官方底图叠合图层可关闭', await page.evaluate(() => window.__campusTwin.scene.mapOverlay?.visible === false));

  // time
  await page.locator('#time-presets button[data-hour="20.0"]').click();
  await page.waitForTimeout(500);
  check('夜间预设切换到 20:00', (await page.locator('#time-readout').innerText()) === '20:00');
  await page.locator('#time-presets button[data-hour="16.8"]').click();
  await page.waitForTimeout(400);

  // tour
  await page.locator('.topnav__item[data-nav="tour"]').click();
  await page.waitForTimeout(500);
  await waitTween(page);
  check('导览首站为东门', (await page.locator('#tour-title').innerText()) === '东门');
  await page.locator('#tour-toggle').click();
  await page.waitForTimeout(250);
  check('导览可暂停', (await page.locator('#tour-toggle').getAttribute('aria-label')) === '继续导览');
  await page.locator('#tour-toggle').click();
  await page.waitForTimeout(250);
  await page.locator('#tour-next').click();
  await page.waitForTimeout(350);
  await waitTween(page);
  check('导览可切换至同力桥', (await page.locator('#tour-title').innerText()) === '同力桥');
  await page.locator('#tour-exit').click();
  await page.waitForTimeout(500);
  await waitTween(page);
  check('退出导览后回到总览', (await page.locator('#tour-ui').getAttribute('hidden')) !== null);

  // ops
  await page.locator('.topnav__item[data-nav="ops"]').click();
  await page.waitForTimeout(2200);
  check('运行态势面板打开', (await page.locator('.ops-panel').count()) === 1);
  check('KPI 卡数量为 4', (await page.locator('.ops-panel .ops-kpi').count()) === 4);
  check('人流叠加随面板默认开启', await page.evaluate(() => window.__campusTwin.scene.ctx.groups.overlay.visible === true));
  await page.locator('.ops-close').click();
  await page.waitForTimeout(700);
  check('运行态势关闭并清理面板', (await page.locator('.ops-panel').count()) === 0);
  check('关闭后人流叠加关闭', await page.evaluate(() => window.__campusTwin.scene.ctx.groups.overlay.visible === false));

  // atlas
  await page.locator('.topnav__item[data-nav="atlas"]').click();
  await page.waitForTimeout(900);
  check('校园地图弹窗打开', (await page.locator('#atlas-modal').getAttribute('hidden')) === null);
  check('地图热点为 23 个', (await page.locator('.atlas__spot').count()) === 23);
  await page.locator('.atlas__spot[data-id="library"]').click();
  await page.waitForTimeout(450);
  await waitTween(page);
  check('点击地图热点定位图书馆并关闭弹窗', (await page.locator('.detail__title').innerText()) === '泰山图书馆' && (await page.locator('#atlas-modal').getAttribute('hidden')) !== null);
  await page.locator('.detail__close').click();
  await page.waitForTimeout(300);

  // about
  await page.locator('.topnav__item[data-nav="about"]').click();
  await page.waitForTimeout(650);
  check('数据说明弹窗打开', (await page.locator('#about-modal').getAttribute('hidden')) === null);
  check('来源列表有 27 条（含官方底图与两项卫星影像）', (await page.locator('.source-item').count()) === 27);
  await page.locator('[data-close-about]').first().click();
  await page.waitForTimeout(300);
  check('数据说明弹窗可关闭', (await page.locator('#about-modal').getAttribute('hidden')) !== null);

  // static docs link
  const docsResp = await page.request.get(new URL('/docs/research-notes.md', BASE_URL).href);
  check('站内研究简报可访问', docsResp.ok());

  await ctx.close();
}

/* ============================== Mobile ============================== */
{
  const { page, ctx } = await open({ width: 390, height: 844 }, true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('移动端无横向溢出', overflow === 0, `overflow=${overflow}`);
  const brand = await page.evaluate(() => {
    const el = document.querySelector('.brand__title');
    const r = el.getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  check('移动端品牌标题单行显示', brand.h < 30, `h=${brand.h}`);
  check('移动端探索按钮可见', await page.locator('#explorer-fab').isVisible());
  await page.locator('#explorer-fab').click();
  await page.waitForTimeout(500);
  check('移动端探索面板打开', await page.locator('#explorer').evaluate((el) => el.classList.contains('is-open')));
  await page.locator('.poi-item[data-id="library"]').click();
  await waitTween(page);
  check('移动端详情底部卡片打开', (await page.locator('.detail__title').innerText()) === '泰山图书馆');
  await page.locator('.detail__close').click();
  await page.waitForTimeout(350);
  await page.locator('.topnav__item[data-nav="atlas"]').click();
  await page.waitForTimeout(800);
  check('移动端校园地图打开', (await page.locator('#atlas-modal').getAttribute('hidden')) === null);
  const mOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('移动端地图无横向溢出', mOverflow === 0, `overflow=${mOverflow}`);
  await ctx.close();
}

await browser.close();

console.log('\n=== 山一大 · 长城路校区数字孪生 · 冒烟验证 ===');
console.log(`URL: ${BASE_URL}`);
console.log(results.join('\n'));
const realErrors = errors.filter((e) => !/GL Driver Message|GPU stall due to ReadPixels/.test(e));
check('浏览器 console / pageerror 无错误', realErrors.length === 0, realErrors.join(' | '));
check('关键资源请求无失败', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
console.log(`\n结果: ${failed === 0 ? '全部通过' : `${failed} 项失败`}  (${results.filter((r) => r.includes('PASS')).length} 项通过)`);
if (realErrors.length) console.log('errors:', realErrors.join('\n'));
process.exit(failed === 0 ? 0 : 1);
