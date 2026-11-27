const puppeteer = require('/root/node_modules/puppeteer');
const fs = require('fs');
const path = require('path');

const HTML = 'file:///root/diffusion-anim/anim.html';
const FRAMES = '/root/diffusion-anim/frames';
const FPS = 30;
const DUR = 12; // seconds
const TOTAL = FPS * DUR; // 360
const DT = 1000 / FPS;
const W = 1920, H = 1080;

(async () => {
  if (fs.existsSync(FRAMES)) fs.rmSync(FRAMES, { recursive: true });
  fs.mkdirSync(FRAMES, { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage',
           '--force-color-profile=srgb', `--window-size=${W},${H}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });

  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setDefaultBackgroundColorOverride',
    { color: { r: 0, g: 0, b: 0, a: 0 } });

  await page.goto(HTML, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise(r => setTimeout(r, 500)); // let images decode

  // sanity: __setTime exists
  const ok = await page.evaluate(() => typeof window.__setTime === 'function');
  if (!ok) { console.error('NO __setTime'); process.exit(1); }

  const t0 = Date.now();
  for (let i = 0; i < TOTAL; i++) {
    await page.evaluate((ms) => window.__setTime(ms), i * DT);
    const fp = path.join(FRAMES, `frame_${String(i).padStart(5,'0')}.png`);
    await page.screenshot({ path: fp, type: 'png', omitBackground: true });
    if (i % 30 === 0) {
      const kb = (fs.statSync(fp).size/1024).toFixed(0);
      console.log(`frame ${i}/${TOTAL}  ${kb}KB  ${((Date.now()-t0)/1000).toFixed(1)}s`);
    }
  }
  console.log('DONE frames in', ((Date.now()-t0)/1000).toFixed(1), 's');
  await browser.close();
})();
