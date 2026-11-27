const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const UI_DIR  = '/root/ds-anim';
const OUT_DIR = '/root/ds-anim-webm';
const TMP_DIR = '/tmp/ds_anim_frames';

// 1920x1080 全宽动画，放视频上方黑区。时长给足看完动画+留白。
const overlays = [
  { file: '01-timeline.html',  w:1920, h:1080, fps:30, duration:5 },
  { file: '02-twotrack.html',  w:1920, h:1080, fps:30, duration:4 },
  { file: '03-price.html',     w:1920, h:1080, fps:30, duration:5 },
  { file: '04-benchmark.html', w:1920, h:1080, fps:30, duration:5 },
  { file: '05-reasoning.html', w:1920, h:1080, fps:30, duration:5 },
  { file: '06-evolution.html', w:1920, h:1080, fps:30, duration:5 },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

async function capture(browser, ov) {
  const { file, w, h, fps, duration } = ov;
  const name = path.basename(file, '.html');
  const framesDir = path.join(TMP_DIR, name);
  const webmOut = path.join(OUT_DIR, `${name}.mov`);
  fs.mkdirSync(framesDir, { recursive: true });
  console.log(`\n▶ ${name} (${w}x${h} ${duration}s@${fps})`);

  const page = await browser.newPage();
  await page.setViewport({ width:w, height:h, deviceScaleFactor:1 });
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setDefaultBackgroundColorOverride',
    { color:{ r:0,g:0,b:0,a:0 } });
  await page.goto(`file://${path.join(UI_DIR, file)}`,
    { waitUntil:'domcontentloaded', timeout:15000 });
  await new Promise(r=>setTimeout(r,300));

  const total = fps*duration, frameMs=1000/fps;
  for (let i=0;i<total;i++){
    await page.screenshot({
      path: path.join(framesDir,`f${String(i).padStart(5,'0')}.png`),
      omitBackground:true, type:'png',
      clip:{ x:0,y:0,width:w,height:h }
    });
    await new Promise(r=>setTimeout(r,frameMs));
  }
  console.log(`  ${total} frames`);

  const ret = spawnSync('ffmpeg',[
    '-y','-framerate',String(fps),
    '-i',path.join(framesDir,'f%05d.png'),
    '-c:v','qtrle','-pix_fmt','argb',
    webmOut
  ],{ stdio:['ignore','pipe','pipe'] });
  if (ret.status!==0) console.error('  FFmpeg err:\n',ret.stderr?.toString().slice(-400));
  else console.log(`  OK ${(fs.statSync(webmOut).size/1024/1024).toFixed(1)}MB`);
  fs.rmSync(framesDir,{recursive:true,force:true});
  await page.close();
}

(async()=>{
  const browser = await puppeteer.launch({
    headless:true,
    executablePath:'/root/.cache/puppeteer/chrome/linux-149.0.7827.22/chrome-linux64/chrome',
    args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage',
      '--disable-gpu','--allow-file-access-from-files','--disable-web-security']
  });
  try { for (const ov of overlays) await capture(browser, ov); }
  finally { await browser.close(); }
  console.log('\nDONE');
})();
