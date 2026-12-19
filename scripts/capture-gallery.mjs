/**
 * 生成交付画廊：node scripts/capture-gallery.mjs
 * 需先启动 npm run dev（默认 http://127.0.0.1:5173/）。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = process.env.URL || 'http://127.0.0.1:5173/';
const OUT = 'docs/screenshots';
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) {
  if (/\.(png|jpg)$/i.test(f)) fs.unlinkSync(`${OUT}/${f}`);
}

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
    console.warn('Chrome 启动失败，尝试回退到 Playwright Chromium：', String(err.message).split('\n')[0]);
    const fallback = { ...launchOptions };
    delete fallback.executablePath;
    delete fallback.channel;
    return await chromium.launch(fallback);
  }
}
const browser = await launchBrowser();
const errors = [];

async function open(viewport, { mobile = false } = {}) {
  const ctx = await browser.newContext({
    viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
  });
  const page = await ctx.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`); });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body.is-ready', { timeout: 60000 });
  await page.waitForTimeout(1500);
  return { page, ctx };
}
async function waitTween(page, ms = 20000) {
  await page.waitForFunction(() => window.__campusTwin && window.__campusTwin.scene.tween === null, null, { timeout: ms }).catch(() => {});
  await page.waitForTimeout(380);
}
// 无 GPU 的 headless 渲染下镜头飞行可能超过导览计时器；截图时先暂停、等镜头到位、再恢复后立即截取。
async function pauseTourIfPlaying(page) {
  if ((await page.locator('#tour-ui').getAttribute('hidden')) !== null) return false;
  if ((await page.locator('#tour-toggle').getAttribute('aria-label')) === '暂停导览') {
    await page.locator('#tour-toggle').click();
    await page.waitForTimeout(150);
  }
  return true;
}
async function resumeTourIfPaused(page) {
  if ((await page.locator('#tour-ui').getAttribute('hidden')) !== null) return false;
  if ((await page.locator('#tour-toggle').getAttribute('aria-label')) === '继续导览') {
    await page.locator('#tour-toggle').click();
    await page.waitForTimeout(150);
  }
  return true;
}
async function captureTourStop(page, file) {
  await pauseTourIfPlaying(page);
  await waitTween(page);
  await resumeTourIfPaused(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: file });
  await pauseTourIfPlaying(page);
}

/* ---------------- desktop 1600 × 1000 ---------------- */
{
  const { page, ctx } = await open({ width: 1600, height: 1000 });
  await page.screenshot({ path: `${OUT}/01-overview.png` });

  // 官方平面图叠合对照
  await page.locator('.layer-toggle[data-layer="map"]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/14-map-overlay.png` });
  await page.locator('.layer-toggle[data-layer="map"]').click();
  await page.waitForTimeout(350);

  await page.locator('.poi-item[data-id="library"]').click();
  await waitTween(page);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/02-library-detail.png` });
  await page.locator('.detail__close').click();
  await page.waitForTimeout(500);

  await page.locator('.topnav__item[data-nav="tour"]').click();
  await page.waitForTimeout(150);
  await pauseTourIfPlaying(page);
  await captureTourStop(page, `${OUT}/03-tour-eastgate.png`);
  for (let i = 0; i < 3; i++) {
    await page.locator('#tour-next').click();
    await page.waitForTimeout(120);
    await pauseTourIfPlaying(page);
  }
  await captureTourStop(page, `${OUT}/04-tour-library.png`);
  for (let i = 0; i < 3; i++) {
    await page.locator('#tour-next').click();
    await page.waitForTimeout(120);
    await pauseTourIfPlaying(page);
  }
  await captureTourStop(page, `${OUT}/05-tour-imaging-museum.png`);
  await page.locator('#tour-exit').click();
  await page.waitForTimeout(500);
  await waitTween(page);

  await page.locator('.topnav__item[data-nav="overview"]').click();
  await page.waitForTimeout(500);
  await waitTween(page);
  await page.waitForTimeout(600);
  await page.locator('.topnav__item[data-nav="ops"]').click();
  await page.waitForTimeout(2400);
  await page.screenshot({ path: `${OUT}/06-operation-twin.png` });
  await page.locator('.ops-close').click();
  await page.waitForTimeout(700);

  await page.locator('.topnav__item[data-nav="overview"]').click();
  await page.waitForTimeout(400);
  await waitTween(page);
  await page.locator('.topnav__item[data-nav="atlas"]').click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/07-campus-atlas.png` });
  await page.locator('[data-close-atlas]').first().click();
  await page.waitForTimeout(400);

  await page.locator('.topnav__item[data-nav="about"]').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/08-about-sources.png` });
  await page.locator('[data-close-about]').first().click();
  await page.waitForTimeout(400);

  // 大学生活动中心（已按 Apple Maps 方位移至东方大道北侧）
  await page.locator('.poi-item[data-id="student-center"]').click();
  await waitTween(page);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/15-student-center.png` });
  await page.locator('.detail__close').click();
  await page.waitForTimeout(400);
  await page.locator('.topnav__item[data-nav="overview"]').click();
  await page.waitForTimeout(400);
  await waitTween(page);

  await page.locator('#time-presets button[data-hour="20.0"]').click();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${OUT}/09-night-view.png` });
  await ctx.close();
  console.log('desktop 1600 done');
}

/* ---------------- desktop 1920 × 1080 ---------------- */
{
  const { page, ctx } = await open({ width: 1920, height: 1080 });
  await page.screenshot({ path: `${OUT}/10-overview-1920.png` });
  await ctx.close();
  console.log('desktop 1920 done');
}

/* ---------------- mobile 390 × 844 ---------------- */
{
  const { page, ctx } = await open({ width: 390, height: 844 }, { mobile: true });
  await page.screenshot({ path: `${OUT}/11-mobile-overview.png` });
  await page.locator('#explorer-fab').click();
  await page.waitForTimeout(500);
  await page.locator('.poi-item[data-id="library"]').click();
  await waitTween(page);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/12-mobile-detail.png` });
  await page.locator('.detail__close').click();
  await page.waitForTimeout(400);
  await page.locator('.topnav__item[data-nav="atlas"]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/13-mobile-atlas.png` });
  await ctx.close();
  console.log('mobile done');
}

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'No console/page errors.');
await browser.close();
