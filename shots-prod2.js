const puppeteer = require('puppeteer-core');
const fs = require('node:fs');

const URL = 'https://stranger-chat-production-abe4f6e2.up.railway.app/';
const OUT = '/downloads/shots-batch2-live';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process', '--no-zygote',
  '--font-render-hinting=none', '--force-color-profile=srgb'];

async function shot(page, name) {
  await sleep(320);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('shot', name);
}

async function launch(viewport) {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ARGS, headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.setViewport(viewport);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await sleep(800);
  return { browser, page };
}

const openSheet = (page) => page.evaluate(() => {
  const sheet = document.getElementById('game-bar');
  if (sheet.classList.contains('open')) return true;
  const btn = document.getElementById('games-btn-wide').offsetParent
    ? document.getElementById('games-btn-wide')
    : document.getElementById('games-btn');
  btn.click();
  return true;
});

const clickCard = (page, game) => page.evaluate((g) => {
  const c = document.querySelector(`.game-card[data-game="${g}"]`);
  if (!c) return false;
  c.click();
  return true;
}, game);

const accept = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('.row-actions .btn')].find((x) => x.textContent.trim() === 'Accept');
  if (!b) return false;
  b.click();
  return true;
});

const clickFirst = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el) return false;
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  return true;
}, selector);

async function play(desk, phone, game, moves, sel) {
  await openSheet(desk);
  await sleep(250);
  await clickCard(desk, game);
  await sleep(700);
  for (let i = 0; i < 6; i++) {
    if (await accept(phone)) break;
    await sleep(300);
  }
  await sleep(700);
  for (let m = 0; m < moves; m++) {
    const a = await clickFirst(desk, sel);
    await sleep(450);
    const b = await clickFirst(phone, sel);
    await sleep(450);
    if (!a && !b) break;
  }
  await sleep(500);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const A = await launch({ width: 1440, height: 900 });
  const desk = A.page;
  const B = await launch({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const phone = B.page;

  await desk.click('#start');
  await sleep(400);
  await phone.click('#start');
  await desk.waitForFunction(() => !document.getElementById('view-chat').hidden, { timeout: 10000 });
  await phone.waitForFunction(() => !document.getElementById('view-chat').hidden, { timeout: 10000 });
  await sleep(900);

  await desk.type('#input', 'board games now');
  await desk.keyboard.press('Enter');
  await sleep(300);
  await phone.type('#input', 'let us play');
  await phone.keyboard.press('Enter');
  await sleep(500);

  await openSheet(desk);
  await shot(desk, '01-sheet-1440');
  await openSheet(phone);
  await shot(phone, '02-sheet-390');

  await play(desk, phone, 'dots', 4, 'svg.dots-board line.dots-line.pick');
  await shot(desk, '03-dots-1440');
  await shot(phone, '04-dots-390');

  await play(desk, phone, 'battle', 3, '.battle-grid button.battle-cell:not([disabled])');
  await shot(desk, '05-battle-1440');
  await shot(phone, '06-battle-390');

  await play(desk, phone, 'pairs', 3, '.pair-card:not(.up):not([disabled])');
  await shot(desk, '07-pairs-1440');
  await shot(phone, '08-pairs-390');

  await play(desk, phone, 'hunt', 3, '.hunt-cell:not(.open):not([disabled])');
  await shot(phone, '09-hunt-390');
  await shot(desk, '10-hunt-1440');

  await A.browser.close();
  await B.browser.close();
  console.log('done');
  process.exit(0);
})().catch((e) => {
  console.error('FAILED', e.message);
  process.exit(1);
});
