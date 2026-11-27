const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const UI_DIR  = '/root/distill-anim';
const OUT_DIR = '/root/distill-anim/out';
const TMP_DIR = '/tmp/distill_frames';
const DSF = 2;
const overlays = [
  { file: '07-opening.html',  w:1920, h:1080, fps:30, duration:5 },
  { file: '08-cooking.html',  w:1920, h:1080, fps:30, duration:5.5 },
  { file: '09-prereq.html',   w:1920, h:1080, fps:30, duration:5.5 },
  { file: '10-indirect.html', w:1920, h:1080, fps:30, duration:5.5 },
  { file: '11-anthropic.html',w:1920, h:1080, fps:30, duration:5.5 },
  { file: '12-cost.html',     w:1920, h:1080, fps:30, duration:5.5 },
];
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

async function capture(browser, ov) {
  const { file, w, h, fps, duration } = ov;
  const name = path.basename(file, '.html');
  const framesDir = path.join(TMP_DIR, name);
  const movOut = path.join(OUT_DIR, `${name}.mov`);
  fs.rmSync(framesDir,{recursive:true,force:true});
  fs.mkdirSync(framesDir, { recursive: true });
  console.log(`\n> ${name}`);
  const page = await browser.newPage();
  await page.setViewport({ width:w, height:h, deviceScaleFactor:DSF });
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setDefaultBackgroundColorOverride',{ color:{ r:0,g:0,b:0,a:0 } });
  await page.goto(`file://${path.join(UI_DIR, file)}`,{ waitUntil:'domcontentloaded', timeout:15000 });
  await new Promise(r=>setTimeout(r,350));
  const total = Math.round(fps*duration), frameMs=1000/fps;
  for (let i=0;i<total;i++){
    await page.screenshot({ path: path.join(framesDir,`f${String(i).padStart(5,'0')}.png`), omitBackground:true, type:'png' });
    await new Promise(r=>setTimeout(r,frameMs));
  }
  console.log(`  ${total} frames`);
  const ret = spawnSync('ffmpeg',['-y','-framerate',String(fps),'-i',path.join(framesDir,'f%05d.png'),'-c:v','qtrle','-pix_fmt','argb',movOut],{ stdio:['ignore','pipe','pipe'] });
  if (ret.status!==0) console.error('  FFmpeg err:\n',ret.stderr?.toString().slice(-500));
  else console.log(`  OK ${(fs.statSync(movOut).size/1024/1024).toFixed(1)}MB`);
  fs.rmSync(framesDir,{recursive:true,force:true});
  await page.close();
}
(async()=>{
  const browser = await puppeteer.launch({ headless:true,
    executablePath:'/root/.cache/puppeteer/chrome/linux-149.0.7827.22/chrome-linux64/chrome',
    args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--allow-file-access-from-files','--disable-web-security'] });
  try { for (const ov of overlays) await capture(browser, ov); }
  finally { await browser.close(); }
  console.log('\nDONE7-12');
})();
