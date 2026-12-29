const puppeteer = require('puppeteer-core');
const { spawn } = require('node:child_process');
const fs = require('node:fs');

const PORT = 3220;
const URL = 'https://stranger-chat-production-abe4f6e2.up.railway.app/';
const OUT = '/downloads/shots-prod';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process', '--no-zygote',
  '--font-render-hinting=none', '--force-color-profile=srgb'];

const server = spawn(process.execPath, ['/tmp/sc/server.js'], {
  env: { ...process.env, PORT: String(PORT), SC_DEMO_COUNTRY: 'EG,BR' },
  stdio: ['ignore', 'pipe', 'inherit'],
});

async function shot(page, name) {
  await sleep(350);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('shot', name);
}

async function launch(viewport) {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ARGS, headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.setViewport(viewport);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await sleep(700);
  return { browser, page };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await sleep(900);

  const A = await launch({ width: 1440, height: 900 });
  const desk = A.page;
  await shot(desk, '01-landing-desktop');

  const B = await launch({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const phone = B.page;
  await shot(phone, '02-landing-phone');

  await desk.click('#start');
  await sleep(400);
  await shot(desk, '03-search-desktop');

  await phone.click('#start');
  await desk.waitForFunction(() => !document.getElementById('view-chat').hidden, { timeout: 8000 });
  await phone.waitForFunction(() => !document.getElementById('view-chat').hidden, { timeout: 8000 });
  await sleep(700);
  await shot(desk, '04-chat-desktop');
  await shot(phone, '05-chat-phone-openers');

  for (const line of ['hey! Brazil right? your flag gave you away', 'what are you up to tonight?']) {
    await desk.type('#input', line);
    await desk.keyboard.press('Enter');
    await sleep(260);
  }
  await phone.type('#input', 'haha yes 😄 Alexandria here?');
  await phone.keyboard.press('Enter');
  await sleep(400);

  // reaction from the phone on the last incoming message
  const rows = await phone.$$('.msg-row:not(.mine)');
  const last = rows[rows.length - 1];
  await last.click();
  await sleep(200);
  const add = await last.$('.react-add');
  await add.click();
  await sleep(300);
  await shot(phone, '06-react-picker-phone');
  const opts = await phone.$$('.react-pop .react-opt');
  await opts[2].click();
  await sleep(500);
  await shot(phone, '07-chat-phone-reactions');

  // desktop reacts too, so counts show 2
  const dRows = await desk.$$('.msg-row:not(.mine)');
  const dLast = dRows[dRows.length - 1];
  await dLast.click();
  await sleep(200);
  const dAdd = await dLast.$('.react-add');
  await dAdd.click();
  await sleep(300);
  const dOpts = await desk.$$('.react-pop .react-opt');
  await dOpts[0].click();
  await sleep(600);
  await shot(desk, '08-chat-desktop-reactions');

  // a game
  await desk.click('.game-chip[data-game="ttt"]');
  await sleep(600);
  await shot(desk, '09-game-desktop');
  await desk.click('.game-chip[data-game="ttt"]');
  await sleep(300);

  // friends handshake
  await desk.click('#keep');
  await sleep(300);
  await phone.click('#keep');
  await sleep(800);

  // phone leaves -> desktop shows the ended state
  await phone.click('#skip');
  await sleep(1200);
  await shot(desk, '10-chat-ended-desktop');
  await shot(phone, '11-search-phone');

  // history (desktop wrote one on skip? no - phone skipped). desktop clicks Find someone new then skip
  await desk.click('#find-new');
  await sleep(800);
  await desk.click('#tab-history');
  await sleep(400);
  await shot(desk, '12-history-desktop');
  await desk.click('#tab-friends');
  await sleep(400);
  await shot(desk, '13-friends-desktop');

  await phone.click('.nav-item[data-tab="friends"]');
  await sleep(500);
  await shot(phone, '14-friends-phone');
  await phone.click('.nav-item[data-tab="history"]');
  await sleep(500);
  await shot(phone, '15-history-phone');

  await A.browser.close();
  await B.browser.close();
  server.kill();
  console.log('done');
  process.exit(0);
})().catch((e) => {
  console.error('FAILED', e.message);
  server.kill();
  process.exit(1);
});
