'use strict';

/**
 * اختبار سريع: بيشغّل السيرفر لوحده على بورت 3100، ويتأكد من
 * المطابقة، والرسايل، والفلتر، والـ Skip، والبلاغ.
 *
 * التشغيل:  npm test
 */

const { spawn } = require('node:child_process');
const assert = require('node:assert');
const path = require('node:path');

const PORT = 3100;
const URL = `ws://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'inherit'],
});

let passed = 0;
function ok(label) {
  passed++;
  console.log(`  ✓ ${label}`);
}

function connect(name) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(URL);
    const client = { name, ws, inbox: [], waiters: [] };
    ws.addEventListener('open', () => resolve(client));
    ws.addEventListener('error', () => reject(new Error(`${name}: socket error`)));
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      const i = client.waiters.findIndex((w) => w.pred(msg));
      if (i !== -1) {
        const w = client.waiters.splice(i, 1)[0];
        clearTimeout(w.timer);
        w.resolve(msg);
      } else {
        client.inbox.push(msg);
      }
    });
    ws.addEventListener('close', () => resolve(client));
  });
}

function waitFor(client, pred, label, ms = 2500) {
  const i = client.inbox.findIndex(pred);
  if (i !== -1) return Promise.resolve(client.inbox.splice(i, 1)[0]);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${client.name} ${label}`)), ms);
    client.waiters.push({ pred, resolve, timer });
  });
}

const send = (client, obj) => client.ws.send(JSON.stringify(obj));
const is = (t) => (m) => m.t === t;

async function run() {
  await sleep(700); // استنى السيرفر يقوم

  const A = await connect('A');
  const B = await connect('B');
  send(A, { t: 'hello', sid: 'aaaaaaaabbbb1111' });
  send(B, { t: 'hello', sid: 'bbbbbbbbcccc2222' });
  const helloA = await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  assert.equal(helloA.sid, 'aaaaaaaabbbb1111');
  ok('الاتصال والمعرّف (sid)');

  send(A, { t: 'start' });
  send(B, { t: 'start' });
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');
  ok('المطابقة بين اتنين');

  send(A, { t: 'msg', text: 'hey, how is your day going?' });
  assert.equal((await waitFor(A, is('msg'), 'echo')).mine, true);
  const relayed = await waitFor(B, is('msg'), 'relay');
  assert.equal(relayed.mine, false);
  assert.equal(relayed.text, 'hey, how is your day going?');
  ok('الرسايل بتوصل للطرف التاني');

  const blocked = async (text, reason, label) => {
    send(A, { t: 'msg', text });
    const res = await waitFor(A, is('blocked'), label);
    assert.equal(res.reason, reason);
    ok(`الفلتر: ${label}`);
  };

  await blocked('whatsapp me on 0101 234 5678', 'contact', 'رقم موبايل');
  await blocked('رقمي ٠١٠١٢٣٤٥٦٧٨', 'contact', 'رقم بأرقام عربي');
  await blocked('mail me at someone@example.com', 'contact', 'إيميل');
  await blocked('look at https://example.com/page', 'link', 'لينك');
  await blocked('my site is cool-site.io', 'link', 'دومين');
  await blocked('you are an asshole', 'profanity', 'شتيمة إنجليزي');
  await blocked('يا خول انت', 'profanity', 'شتيمة عربي');

  send(B, { t: 'msg', text: 'اهلا بيك، عامل ايه النهاردة؟' });
  assert.equal((await waitFor(A, is('msg'), 'arabic')).text, 'اهلا بيك، عامل ايه النهاردة؟');
  ok('الرسالة العربية النضيفة بتعدي');

  const leaked = B.inbox.filter((m) => m.t === 'msg' && m.mine === false);
  assert.equal(leaked.length, 0);
  ok('الرسايل المبلوكة مبتوصلش للطرف التاني');

  send(B, { t: 'skip' });
  assert.equal((await waitFor(A, is('peer_left'), 'skip')).reason, 'skip');
  await waitFor(B, is('waiting'), 'waiting');
  ok('Skip بيقفل الشات وبيرجّع الطابور');

  const C = await connect('C');
  send(C, { t: 'hello', sid: 'ccccccccdddd3333' });
  await waitFor(C, is('hello'), 'hello');
  send(C, { t: 'start' });
  await waitFor(C, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');
  ok('مطابقة جديدة مع شخص تالت');

  send(B, { t: 'report', reason: 'spam' });
  await waitFor(B, is('reported'), 'reported');
  assert.equal((await waitFor(C, is('peer_left'), 'report')).reason, 'report');
  ok('Report بيقفل الشات فورًا');

  send(B, { t: 'start' });
  send(C, { t: 'start' });
  await sleep(400);
  assert.ok(!B.inbox.some(is('matched')) && !C.inbox.some(is('matched')));
  ok('مفيش مطابقة تانية بين نفس الشخصين بعد البلاغ');

  const D = await connect('D');
  send(D, { t: 'hello', sid: 'ddddddddeeee4444' });
  await waitFor(D, is('hello'), 'hello');
  send(D, { t: 'start' });
  await waitFor(D, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');
  ok('شخص تالت لسه يقدر يتطابق مع اللي عمل بلاغ');

  D.ws.close();
  assert.equal((await waitFor(B, is('peer_left'), 'gone')).reason, 'gone');
  ok('لو الطرف التاني قفل، بيوصل إشعار');

  for (const c of [A, B, C]) c.ws.close();
  console.log(`\n  كل الاختبارات نجحت (${passed})\n`);
}

run()
  .then(() => {
    server.kill();
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n  فشل الاختبار:', err.message, '\n');
    server.kill();
    process.exit(1);
  });
