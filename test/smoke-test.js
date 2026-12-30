'use strict';

/**
 * اختبار سريع: بيشغّل السيرفر لوحده على بورت 3100، ويتأكد من
 * المطابقة الأوتوماتيك، والرسايل، والفلتر، والـ Skip، والبلاغ،
 * والألعاب (إكس-أو، أربعة في صف، حجر ورقة مقص، تفضل إيه)، والستيكرز،
 * وبلد الطرف التاني.
 *
 * التشغيل:  npm test
 */

const { spawn } = require('node:child_process');
const assert = require('node:assert');
const path = require('node:path');

const PORT = 3100;
const URL = `ws://127.0.0.1:${PORT}`;
const DEMO_PORT = 3101;
const DEMO_URL = `ws://127.0.0.1:${DEMO_PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const net = require('node:net');

/** بنستنى البورت يفتح بدل ما نفترض إن السيرفر قام في وقت معين */
function waitPort(port, ms = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const sock = net.connect(port, '127.0.0.1');
      sock.once('connect', () => { sock.destroy(); resolve(); });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - started > ms) reject(new Error(`server did not open port ${port}`));
        else setTimeout(tick, 100);
      });
    };
    tick();
  });
}

function startServer(port, env = {}) {
  return spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

const server = startServer(PORT);
let demoServer = null;

let passed = 0;
function ok(label) {
  passed++;
  console.log(`  ✓ ${label}`);
}

function connect(name, url = URL) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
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

async function both(a, b, label) {
  const [ma, mb] = await Promise.all([waitFor(a, is('game'), label), waitFor(b, is('game'), label)]);
  return { a: ma, b: mb };
}

/** دعوة لعبة: واحد يبعت، التاني يقبل. بترجّع الحالة عند الاتنين. */
async function inviteGame(a, b, name) {
  send(a, { t: 'game', game: name, action: 'invite' });
  const inv = await both(a, b, `${name} invite`);
  assert.equal(inv.a.status, 'invited');
  assert.equal(inv.a.invitedByMe, true);
  assert.equal(inv.b.invitedByMe, false);
  send(b, { t: 'game', game: name, action: 'accept' });
  const live = await both(a, b, `${name} accept`);
  assert.equal(live.a.status, 'playing');
  return live;
}

/* --------------------------------------------------- الاختبارات الأساسية */

async function runCore() {
  await waitPort(PORT);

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
  // الاتصال اللي بيقطع بقى بيدي مهلة، مش إغلاق على طول
  assert.ok((await waitFor(B, is('peer_away'), 'away')).seconds >= 1);
  ok('لو الطرف التاني قطع، التاني بياخد مهلة بدل ما الشات يقفل');

  for (const c of [A, B, C]) c.ws.close();
  await sleep(250);
}


/* ------------------------------------- رسايل بتستنى لصاحبك */

async function runFriendNotes() {
  const me = await connect('N1');
  send(me, { t: 'hello', sid: 'noter1111222233' });
  await waitFor(me, is('hello'), 'hello noter');

  // صاحب مش أونلاين: الرسالة بتتحفظ
  send(me, { t: 'friend_note', sid: 'friend9999000011', text: 'وحشتني، كلمني لما تيجي' });
  const saved = await waitFor(me, is('friend_note_saved'), 'note saved');
  assert.equal(saved.count, 1);
  assert.equal(saved.delivered, false);
  ok('رسالة لصاحب مش أونلاين بتتحفظ');

  // نفس الرسالة بتوصل له أول ما يدخل
  const friend = await connect('N2');
  send(friend, { t: 'hello', sid: 'friend9999000011' });
  await waitFor(friend, is('hello'), 'hello friend');
  const notes = await waitFor(friend, is('friend_notes'), 'notes on hello');
  assert.equal(notes.notes.length, 1);
  assert.equal(notes.notes[0].text, 'وحشتني، كلمني لما تيجي');
  assert.equal(notes.notes[0].from, 'noter1111222233');
  ok('الرسالة المستنية بتوصل أول ما يدخل');

  // لو صاحبه أونلاين بتروح على طول
  send(me, { t: 'friend_note', sid: 'friend9999000011', text: 'انت هنا؟' });
  const pushed = await waitFor(friend, is('friend_note'), 'live note');
  assert.equal(pushed.text, 'انت هنا؟');
  const saved2 = await waitFor(me, is('friend_note_saved'), 'note saved 2');
  assert.equal(saved2.delivered, true);
  ok('لو صاحبه أونلاين الرسالة بتوصل فورًا');

  // نفس فلتر الرسايل بيمشي على المستنية
  send(me, { t: 'friend_note', sid: 'friend9999000011', text: 'كلمني على 0101 234 5678' });
  const blockedNote = await waitFor(me, is('blocked'), 'blocked note');
  assert.equal(blockedNote.reason, 'contact');
  ok('فلتر الأرقام بيمشي على الرسايل المستنية');

  // الطول: الرسالة الطويلة بتترفض
  send(me, { t: 'friend_note', sid: 'friend9999000011', text: 'ا'.repeat(400) });
  const tooLong = await waitFor(me, is('notice'), 'too long note');
  assert.equal(tooLong.code, 'too_long');
  ok('الرسالة الطويلة بتترفض');

  // سقف العدد: ١٠ رسايل مستنية بالكتير
  // بفاصل بين الرسايل عشان حد المعدل (٨ في ٥ ثواني) يفضل زي ما هو
  await sleep(5200);
  for (let i = 0; i < 12; i += 1) {
    await sleep(700);
    send(me, { t: 'friend_note', sid: 'capped0000001111', text: 'رسالة ' + i });
    await waitFor(me, is('friend_note_saved'), 'note ' + i);
  }
  const cap = await connect('N3');
  send(cap, { t: 'hello', sid: 'capped0000001111' });
  await waitFor(cap, is('hello'), 'hello cap');
  const capNotes = await waitFor(cap, is('friend_notes'), 'capped notes');
  assert.equal(capNotes.notes.length, 10);
  assert.equal(capNotes.notes[9].text, 'رسالة 11');
  ok('سقف ١٠ رسايل مستنية لكل شخص');

  me.ws.close(); friend.ws.close(); cap.ws.close();
  await sleep(150);
}

/* ------------------------------------- المطابقة الأوتوماتيك + البلد */

async function runMatching() {
  const E = await connect('E');
  const F = await connect('F');
  send(E, { t: 'hello', sid: 'eeeeeeeemmmm1111' });
  const helloE = await waitFor(E, is('hello'), 'hello');
  assert.ok(Array.isArray(helloE.stickers) && helloE.stickers.length >= 12);
  assert.ok(helloE.stickers.every((s) => s.id && s.emoji));
  ok('الستيكرز بتوصل للعميل مع الـ hello');

  send(F, { t: 'hello', sid: 'ffffffffnnnn2222' });
  await waitFor(F, is('hello'), 'hello');

  // مفيش Start خالص
  const mE = await waitFor(E, is('matched'), 'auto matched');
  const mF = await waitFor(F, is('matched'), 'auto matched');
  ok('مطابقة أوتوماتيك من غير ما حد يدوس Start');

  assert.ok(mE.peer && 'country' in mE.peer);
  assert.equal(mE.peer.country, null, 'loopback من غير demo: البلد مش معروف');
  assert.equal(mF.peer.country, null);
  ok('البلد null لو مش معروف');

  const wire = JSON.stringify([mE, mF, helloE]);
  assert.ok(!wire.includes('127.0.0.1') && !wire.includes('::1') && !/"(ip|remoteAddress)"/.test(wire));
  ok('الـ IP مش بيتبعت للعميل خالص');

  // حد لوحده: بيشوف حالة الانتظار بس
  const lone = await connect('L');
  send(lone, { t: 'hello', sid: 'llllllllqqqq3333' });
  await waitFor(lone, is('hello'), 'hello');
  const wait = await waitFor(lone, is('waiting'), 'waiting');
  assert.equal(typeof wait.online, 'number');
  ok('اللي لوحده بيشوف حالة انتظار');

  return { E, F, lone };
}

/* --------------------------------------------------------------- الألعاب */

/* ------------------------------------------- ألعاب السكور (اكسر رقمه) */

async function runScoreGames(E, F) {
  const pulse = await inviteGame(E, F, 'pulse');
  assert.equal(pulse.a.game, 'pulse');
  assert.equal(pulse.a.state.phase, 'play');
  assert.equal(pulse.a.state.max, 100);
  assert.equal(pulse.a.state.mine, null);
  assert.equal(pulse.a.state.turn, 'me');
  assert.equal(pulse.b.state.turn, 'them');
  ok('نبض: اللعبة بتفتح بمحاولة واحدة لكل واحد، واللي عزم بيبدأ');

  send(F, { t: 'game', game: 'pulse', action: 'score', value: 60 });
  assert.equal((await waitFor(F, is('notice'), 'pulse turn')).code, 'game_turn');
  ok('نبض: مينفعش تسجل سكور في دور مش دورك');

  send(E, { t: 'game', game: 'pulse', action: 'score', value: 150 });
  assert.equal((await waitFor(E, is('notice'), 'pulse range')).code, 'game_score');
  ok('نبض: سكور بره المدى بيترفض');

  send(E, { t: 'game', game: 'pulse', action: 'score', value: 70 });
  const afterFirst = await both(E, F, 'pulse first');
  assert.equal(afterFirst.a.state.mine, 70);
  assert.equal(afterFirst.a.state.theirs, null);
  assert.equal(afterFirst.a.state.turn, 'them');
  assert.equal(afterFirst.b.state.theirs, 70);
  ok('نبض: السكور بيتسجل والدور بيروح للتاني');

  send(F, { t: 'game', game: 'pulse', action: 'score', value: 88 });
  const decided = await both(E, F, 'pulse result');
  assert.equal(decided.a.state.phase, 'result');
  assert.equal(decided.a.state.winner, 'them');
  assert.equal(decided.a.state.mine, 70);
  assert.equal(decided.a.state.theirs, 88);
  assert.equal(decided.a.score.them, 1);
  assert.equal(decided.a.score.me, 0);
  ok('نبض: الأرقام بتتقارن والسيرفر بيدي الجولة للأعلى');

  send(E, { t: 'game', game: 'pulse', action: 'rematch' });
  const again = await both(E, F, 'pulse rematch');
  assert.equal(again.a.state.phase, 'play');
  assert.equal(again.a.state.mine, null);
  assert.equal(again.a.state.theirs, null);
  assert.equal(again.a.round, 2);
  assert.equal(again.a.state.turn, 'them', 'الجولة التانية التاني بيبدأ');
  ok('نبض: ماتش تاني بيصفر الأرقام ويقلب البداية');

  const draw = await inviteGame(E, F, 'halves');
  send(E, { t: 'game', game: 'halves', action: 'score', value: 50 });
  await both(E, F, 'halves first');
  send(F, { t: 'game', game: 'halves', action: 'score', value: 50 });
  const drawn = await both(E, F, 'halves draw');
  assert.equal(drawn.a.state.winner, 'draw');
  assert.equal(drawn.a.score.me + drawn.a.score.them, 0, 'التعادل مش بيدي نقطة لحد');
  ok('النص: رقمين زي بعض = تعادل ومحدش بياخد الجولة');

  const flash = await inviteGame(E, F, 'flash');
  assert.equal(flash.a.state.max, 20);
  send(E, { t: 'game', game: 'flash', action: 'score', value: 21 });
  assert.equal((await waitFor(E, is('notice'), 'flash range')).code, 'game_score');
  send(E, { t: 'game', game: 'flash', action: 'score', value: 20 });
  const flashOk = await both(E, F, 'flash 20');
  assert.equal(flashOk.a.state.mine, 20);
  ok('لمعة متكررة: سقف اللعبة 20 والسيرفر بيحترمه');

  const names = ['pour', 'quick', 'clock', 'dodge', 'bounce'];
  for (const name of names) {
    const st = await inviteGame(E, F, name);
    assert.equal(st.a.game, name);
    assert.equal(st.a.state.phase, 'play');
    ok(`${name}: بيفتح في نفس نظام المحاولة الواحدة`);
    send(E, { t: 'game', game: name, action: 'end' });
    const closed = await both(E, F, `${name} end`);
    assert.equal(closed.a.game, null);
  }
}

/* ------------------------------------------- السعة: مطابقة وإحصائيات */

async function runCapacity() {
  // 1) دفعة واحدة: كلهم بيتطابقوا، ومحدش يفضل معلق في الطابور
  const burst = [];
  for (let i = 0; i < 12; i += 1) {
    const c = await connect('B' + i);
    send(c, { t: 'hello', sid: `burst${String(i).padStart(8, '0')}x` });
    await waitFor(c, is('hello'), 'hello burst');
    burst.push(c);
  }
  burst.forEach((c) => send(c, { t: 'start' }));
  const settled = await Promise.all(burst.map((c) => waitFor(c, is('matched'), 'burst match', 4000)
    .then((m) => m).catch(() => null)));
  const matched = settled.filter(Boolean);
  // ممكن واحد منهم يتطابق مع اللي كان مستني من اختبار قبل ده، فبنسيب واحد
  assert.ok(matched.length >= 11, `اتطابق ${matched.length} من 12`);
  const rooms = new Set(matched.map((m) => m.room));
  assert.equal(rooms.size, Math.ceil(matched.length / 2), 'كل اتنين في غرفة لوحدهم');
  ok('دفعة من ١٢ واحد بيتطابقوا كلهم تقريبًا في أزواج من غير ما حد يعلق');
  burst.forEach((c) => c.ws.close());
  await sleep(300);

  // 2) الأرقام اللي الشاشة بتوريها لسه صح بعد تجميع الإحصائيات
  const S = await connect('ST1');
  send(S, { t: 'hello', sid: 'statssss1111aaaa' });
  await waitFor(S, is('hello'), 'hello stats');
  send(S, { t: 'start' });
  const st = await waitFor(S, (m) => m.t === 'stats' && m.waiting >= 1, 'stats waiting', 3000);
  assert.ok(st.online >= 1);
  assert.ok(st.waiting >= 1);
  ok('الإحصائيات بتبعت الأرقام الصح (online و waiting)');
  send(S, { t: 'cancel' });
  await waitFor(S, is('idle'), 'idle after cancel');
  S.ws.close();
  await sleep(200);

  // 3) صورة ثم رياكشن عليها: الرسالة لسه ليها id بعد ما البيانات اتشالت من الذاكرة
  const P = await connect('IM3');
  const Q = await connect('IM4');
  send(P, { t: 'hello', sid: 'imgimgimg1111aaaa' });
  send(Q, { t: 'hello', sid: 'imgimgimg2222bbbb' });
  await waitFor(P, is('hello'), 'hello img');
  await waitFor(Q, is('hello'), 'hello img');
  await waitFor(P, is('matched'), 'matched img');
  await waitFor(Q, is('matched'), 'matched img');
  send(P, { t: 'image', data: TINY_PNG });
  const img = await waitFor(Q, is('image'), 'image');
  assert.ok(img.data.startsWith('data:image/png;base64,'));
  send(Q, { t: 'react', id: img.id, emoji: '❤️' });
  const back = await waitFor(P, is('react'), 'reaction on image');
  assert.equal(back.id, img.id);
  assert.deepEqual(back.reactions, [{ e: '\u2764\ufe0f', n: 1, mine: false }]);
  ok('الريآكشن على صورة لسه شغال (الـ id محفوظ والبايتات لأ)');
  P.ws.close();
  Q.ws.close();
  await sleep(200);

  // 4) زمن الانتظار (20 ثانية في الأصل): سيرفر بيعدّي بسرعة للاختبار
  const fastPort = DEMO_PORT + 3;
  const fastUrl = `ws://127.0.0.1:${fastPort}`;
  const fast = startServer(fastPort, { PREF_FALLBACK_MS: '700' });
  await waitPort(fastPort);
  let up = false;
  for (let i = 0; i < 20 && !up; i += 1) {
    up = await new Promise((resolve) => {
      const probe = new WebSocket(fastUrl);
      probe.addEventListener('open', () => { probe.close(); resolve(true); });
      probe.addEventListener('error', () => resolve(false));
    });
    if (!up) await sleep(150);
  }
  assert.ok(up, 'سيرفر الاختبار فتح');
  const X = await connect('FB1', fastUrl);
  const Y = await connect('FB2', fastUrl);
  const Z = await connect('FB3', fastUrl);
  send(X, { t: 'hello', sid: 'fallback1111aaaa', prefs: { lang: 'ar' } });
  send(Y, { t: 'hello', sid: 'fallback2222bbbb', prefs: { lang: 'en' } });
  await waitFor(X, is('hello'), 'hello fb');
  await waitFor(Y, is('hello'), 'hello fb');
  await sleep(350);
  assert.ok(!X.inbox.some(is('matched')) && !Y.inbox.some(is('matched')), 'لسه بدري على المطابقة العشوائية');
  // عدّى زمن الانتظار: أي حد جديد بيدخّل بيشغّل المطابقة العشوائية
  await sleep(500);
  send(Z, { t: 'hello', sid: 'fallback3333cccc', prefs: { lang: 'de' } });
  await waitFor(Z, is('hello'), 'hello fb');
  const fallbackMatch = await Promise.race([
    waitFor(X, is('matched'), 'fallback X', 2000),
    waitFor(Y, is('matched'), 'fallback Y', 2000),
    waitFor(Z, is('matched'), 'fallback Z', 2000),
  ]);
  assert.ok(fallbackMatch && fallbackMatch.room);
  ok('بعد زمن الانتظار بيتطابقوا عشوائي زي الأول');
  X.ws.close();
  Y.ws.close();
  Z.ws.close();
  await sleep(200);
  fast.kill();
}

/* ------------------------------------- الرجوع لنفس الشات بعد القطع */

/* ------------------------------------------- البلاغات والحجب الأوتوماتيك */

async function runReports() {
  const port = DEMO_PORT + 6;
  const url = `ws://127.0.0.1:${port}`;
  const srv = startServer(port, { REPORTS_TOKEN: 'testtoken' });
  await waitPort(port);

  const V = await connect('RV', url);
  send(V, { t: 'hello', sid: 'victim00001111', auto: false });
  await waitFor(V, is('hello'), 'hello victim');

  for (let i = 1; i <= 3; i += 1) {
    const R = await connect('RR' + i, url);
    send(R, { t: 'hello', sid: `reporter${i}000000`, auto: false });
    await waitFor(R, is('hello'), 'hello reporter');
    send(V, { t: 'start' });
    send(R, { t: 'start' });
    await waitFor(V, is('matched'), 'victim matched');
    await waitFor(R, is('matched'), 'reporter matched');
    send(R, { t: 'report', reason: 'rude' });
    await waitFor(R, is('reported'), 'reported');
    R.ws.close();
    await sleep(150);
  }

  const banned = await waitFor(V, is('banned'), 'banned after three', 3000);
  assert.ok(banned);
  ok('تلات بلاغات من ناس مختلفة بتحجب الشخص أوتوماتيك');

  send(V, { t: 'start' });
  const again = await waitFor(V, is('banned'), 'banned on start');
  assert.ok(again);
  ok('المحجوب مبيقدرش يتطابق تاني');

  // صفحة البلاغات: من غير توكن مفتوحة لأي حد، وبالتوكن بتوري البلاغات
  const noKey = await fetch(`http://127.0.0.1:${port}/reports`);
  assert.equal(noKey.status, 404);
  const wrong = await fetch(`http://127.0.0.1:${port}/reports?key=nope`);
  assert.equal(wrong.status, 404);
  const right = await fetch(`http://127.0.0.1:${port}/reports?key=testtoken`);
  assert.equal(right.status, 200);
  const html = await right.text();
  assert.ok(html.includes('البلاغات') && html.includes('rude'));
  ok('صفحة البلاغات مفتوحة بس بالتوكن وبتوري البلاغ');

  // لوحة الموقع: نفس التوكن، أرقام مجمّعة وآخر البلاغات
  const oNoKey = await fetch(`http://127.0.0.1:${port}/owner`);
  assert.equal(oNoKey.status, 404);
  const oWrong = await fetch(`http://127.0.0.1:${port}/owner?key=nope`);
  assert.equal(oWrong.status, 404);
  const oRight = await fetch(`http://127.0.0.1:${port}/owner?key=testtoken`);
  assert.equal(oRight.status, 200);
  const oHtml = await oRight.text();
  // إشعارات الموبايل: المفتاح العام بيرجع، والاشتراك الغلط بيترفض
  const pk = await fetch(`http://127.0.0.1:${port}/push/key`);
  assert.equal(pk.status, 200);
  const pkJson = await pk.json();
  assert.ok(typeof pkJson.key === 'string' && pkJson.key.length > 40);
  ok('مفتاح الإشعارات بيرجع من السيرفر');

  const badSub = await fetch(`http://127.0.0.1:${port}/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid: 'someone00001111', subscription: { endpoint: 'x' } }),
  });
  assert.equal(badSub.status, 400);
  const goodSub = await fetch(`http://127.0.0.1:${port}/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sid: 'someone00001111',
      subscription: { endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } },
    }),
  });
  assert.equal(goodSub.status, 200);
  ok('الاشتراك في الإشعارات بيتسجل والاشتراك الناقص بيترفض');

  // إشعار تجريبي لجهاز مش مسجّل: السيرفر بيقول كده بصراحة
  const noSub = await fetch(`http://127.0.0.1:${port}/push/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid: 'nobody0000111122' }),
  });
  const noSubJson = await noSub.json();
  assert.equal(noSubJson.ok, false);
  assert.equal(noSubJson.error, 'no_subscription');
  ok('الإشعار التجريبي بيقول لو الجهاز مش مسجّل');

  assert.ok(oHtml.includes('لوحة الموقع'));
  assert.ok(oHtml.includes('آخر البلاغات') && oHtml.includes('rude'));
  assert.ok(!/online right now|Owner dashboard/.test(oHtml));
  ok('لوحة الموقع مفتوحة بس بالتوكن وبتوري الأرقام وآخر البلاغات');

  V.ws.close();
  await sleep(150);
  srv.kill();
}

async function runReconnect() {
  // سيرفر خاص بالاختبار ده عشان مفيش حد مستني من اختبارات تانية
  const port = DEMO_PORT + 5;
  const url = `ws://127.0.0.1:${port}`;
  const srv = startServer(port, { RECONNECT_GRACE_MS: '1200' });
  await waitPort(port);

  const A = await connect('RC1', url);
  const B = await connect('RC2', url);
  send(A, { t: 'hello', sid: 'reconnect111aaaa', auto: false });
  send(B, { t: 'hello', sid: 'reconnect222bbbb', auto: false });
  await waitFor(A, is('hello'), 'hello rc');
  await waitFor(B, is('hello'), 'hello rc');
  send(A, { t: 'start' });
  send(B, { t: 'start' });
  await waitFor(A, is('matched'), 'matched rc');
  const matchedB = await waitFor(B, is('matched'), 'matched rc');
  assert.ok(matchedB.token, 'الغرفة ليها توكن');

  // A بيقطع: B بياخد مهلة، مش إغلاق
  A.ws.close();
  const away = await waitFor(B, is('peer_away'), 'away');
  assert.ok(away.seconds >= 1);
  ok('قطع الاتصال بيدي مهلة للطرف التاني');

  // A بيرجع بنفس الـ sid: بيرجع لنفس الغرفة
  const A2 = await connect('RC1b', url);
  send(A2, { t: 'hello', sid: 'reconnect111aaaa', auto: false });
  await waitFor(A2, is('hello'), 'hello back');
  const resumed = await waitFor(A2, is('resumed'), 'resumed');
  assert.equal(resumed.token, matchedB.token);
  await waitFor(B, is('peer_back'), 'peer back');
  ok('اللي رجع بنفس الـ sid بيرجع لنفس الشات');

  send(A2, { t: 'msg', text: 'back again' });
  const got = await waitFor(B, is('msg'), 'msg after resume');
  assert.equal(got.text, 'back again');
  ok('وبيقدر يكمّل كلام في نفس الشات');

  // المهلة بتخلص: الطرف التاني بياخد إشعار خروج
  A2.ws.close();
  await waitFor(B, is('peer_away'), 'away again');
  const left = await waitFor(B, is('peer_left'), 'left after grace', 5000);
  assert.equal(left.reason, 'gone');
  ok('لو مرجعش في المهلة، الشات بيقفل زي الأول');
  B.ws.close();
  await sleep(200);

  // استئناف بعد restart: الاتنين بيبعتوا نفس التوكن، فبيتلّموا في غرفة جديدة
  const C = await connect('RC3', url);
  const D = await connect('RC4', url);
  send(C, { t: 'hello', sid: 'reconnect333cccc', auto: false });
  send(D, { t: 'hello', sid: 'reconnect444dddd', auto: false });
  await waitFor(C, is('hello'), 'hello resume');
  await waitFor(D, is('hello'), 'hello resume');
  send(C, { t: 'resume', token: 'resumetoken12345678' });
  await waitFor(C, is('resume_waiting'), 'resume waiting');
  send(D, { t: 'resume', token: 'resumetoken12345678' });
  const m1 = await waitFor(C, is('matched'), 'resume matched');
  const m2 = await waitFor(D, is('matched'), 'resume matched');
  assert.equal(m1.resumed, true);
  assert.equal(m2.resumed, true);
  assert.equal(m1.token, 'resumetoken12345678');
  ok('بعد restart: نفس التوكن بيرجّع الاتنين لنفس الغرفة');
  C.ws.close();
  D.ws.close();
  await sleep(200);
  srv.kill();
}

async function runGames(E, F) {
  // ------------------------------------------------ إكس-أو
  const start = await inviteGame(E, F, 'ttt');
  assert.equal(start.a.game, 'ttt');
  assert.equal(start.a.state.turn, 'me');
  assert.equal(start.b.state.turn, 'them');
  assert.equal(start.a.state.cells.length, 9);
  ok('إكس-أو: البورد بيفتح للاتنين بنفس الشكل');

  send(F, { t: 'game', game: 'ttt', action: 'move', cell: 4 });
  assert.equal((await waitFor(F, is('notice'), 'turn')).code, 'game_turn');
  ok('إكس-أو: مينفعش تلعب دور مش دورك');

  send(E, { t: 'game', game: 'ttt', action: 'move', cell: 0 });
  const st = await both(E, F, 'ttt move');
  assert.equal(st.a.state.cells[0], 'me');
  assert.equal(st.b.state.cells[0], 'them');
  assert.equal(st.b.state.turn, 'me');
  ok('إكس-أو: الحركة بتوصل للطرف التاني زي ما هي');

  send(F, { t: 'game', game: 'ttt', action: 'move', cell: 0 });
  assert.equal((await waitFor(F, is('notice'), 'taken')).code, 'game_taken');
  ok('إكس-أو: مينفعش تلعب على خانة ماخوذة');

  send(F, { t: 'game', game: 'ttt', action: 'move', cell: 3 });
  await both(E, F, 'ttt 3');
  send(E, { t: 'game', game: 'ttt', action: 'move', cell: 1 });
  await both(E, F, 'ttt 1');
  send(F, { t: 'game', game: 'ttt', action: 'move', cell: 4 });
  await both(E, F, 'ttt 4');
  send(E, { t: 'game', game: 'ttt', action: 'move', cell: 2 });
  const win = await both(E, F, 'ttt win');
  assert.equal(win.a.state.winner, 'me');
  assert.equal(win.b.state.winner, 'them');
  assert.deepEqual(win.a.state.line, [0, 1, 2]);
  assert.equal(win.a.state.turn, null);
  ok('إكس-أو: الفوز بيتحسب في السيرفر والاتنين شايفينه');

  // ------------------------------------------ أربعة في صف
  const c4 = await inviteGame(E, F, 'c4');
  assert.equal(c4.a.game, 'c4');
  assert.equal(c4.a.state.cells.length, 42);
  assert.equal(c4.a.state.turn, 'me');
  ok('أربعة في صف: البورد 7×6 بيفتح للاتنين');

  send(E, { t: 'game', game: 'c4', action: 'move', col: 3 });
  const drop = await both(E, F, 'c4 drop');
  assert.equal(drop.a.state.cells[38], 'me'); // آخر صف في العمود الرابع
  assert.equal(drop.b.state.cells[38], 'them');
  ok('أربعة في صف: الحجر بينزل لتحت وبيوصل للطرف التاني');

  send(F, { t: 'game', game: 'c4', action: 'move', col: 99 });
  assert.equal((await waitFor(F, is('notice'), 'bad col')).code, 'game_bad');
  ok('أربعة في صف: عمود غلط بيترفض');

  // -------------------------------------------- حجر ورقة مقص
  const rps = await inviteGame(E, F, 'rps');
  assert.equal(rps.a.game, 'rps');
  assert.equal(rps.a.state.mine, null);
  ok('حجر ورقة مقص: بتبدأ فاضية');

  send(E, { t: 'game', game: 'rps', action: 'pick', pick: 'rock' });
  const pick = await both(E, F, 'rps pick');
  assert.equal(pick.a.state.mine, 'rock');
  assert.equal(pick.b.state.theirs, null, 'اختيار الخصم لازم يفضل مخفي');
  assert.equal(pick.b.state.picked.them, true);
  ok('حجر ورقة مقص: اختيار الخصم مخفي لحد ما الاتنين يختاروا');

  send(F, { t: 'game', game: 'rps', action: 'pick', pick: 'scissors' });
  const reveal = await both(E, F, 'rps reveal');
  assert.equal(reveal.a.state.result, 'win');
  assert.equal(reveal.a.state.theirs, 'scissors');
  assert.equal(reveal.a.state.score.me, 1);
  assert.equal(reveal.b.state.result, 'lose');
  ok('حجر ورقة مقص: النتيجة والنقط بيتحسبوا صح');

  send(E, { t: 'game', game: 'rps', action: 'again' });
  const again = await both(E, F, 'rps again');
  assert.equal(again.a.state.mine, null);
  assert.equal(again.a.state.score.me, 1);
  ok('حجر ورقة مقص: جولة جديدة بتحافظ على النقط');

  // -------------------------------------------- تفضل إيه
  const wyr = await inviteGame(E, F, 'wyr');
  assert.equal(wyr.a.game, 'wyr');
  assert.equal(wyr.a.state.question.length, 2);
  assert.equal(wyr.a.state.mine, null);
  ok('تفضل إيه: سؤال جديد للاتنين');

  send(E, { t: 'game', game: 'wyr', action: 'vote', option: 0 });
  const vote = await both(E, F, 'wyr vote');
  assert.equal(vote.a.state.mine, 0);
  assert.equal(vote.a.state.revealed, false);
  assert.equal(vote.b.state.theirs, null);
  ok('تفضل إيه: تصويتك مخفي لحد ما الاتنين يصوّتوا');

  send(F, { t: 'game', game: 'wyr', action: 'vote', option: 1 });
  const voted = await both(E, F, 'wyr reveal');
  assert.equal(voted.a.state.revealed, true);
  assert.equal(voted.a.state.theirs, 1);
  assert.equal(voted.b.state.mine, 1);
  ok('تفضل إيه: الاختيارات بتتكشف لما الاتنين يصوّتوا');

  send(E, { t: 'game', game: 'wyr', action: 'next' });
  const next = await both(E, F, 'wyr next');
  assert.equal(next.a.state.revealed, false);
  assert.equal(next.a.state.mine, null);
  ok('تفضل إيه: سؤال جديد بعد التصويت');

  // -------------------------------------------- هذا ولا ده
  const tot = await inviteGame(E, F, 'tot');
  assert.equal(tot.a.game, 'tot');
  assert.equal(tot.a.state.question.length, 2);
  assert.equal(tot.a.state.mine, null);
  ok('هذا ولا ده: سؤال جديد للاتنين');

  send(E, { t: 'game', game: 'tot', action: 'vote', option: 1 });
  const totVote = await both(E, F, 'tot vote');
  assert.equal(totVote.a.state.mine, 1);
  assert.equal(totVote.b.state.theirs, null);
  ok('هذا ولا ده: تصويتك مخفي لحد ما الاتنين يصوّتوا');

  send(F, { t: 'game', game: 'tot', action: 'vote', option: 1 });
  const totBoth = await both(E, F, 'tot reveal');
  assert.equal(totBoth.a.state.revealed, true);
  assert.equal(totBoth.a.state.theirs, 1);
  ok('هذا ولا ده: الاختيارين بيتكشفوا مع بعض');

  // ---------------------------------- تلاتة حاجات وواحدة كدبة
  const tr = await inviteGame(E, F, 'truths');
  assert.equal(tr.a.game, 'truths');
  assert.equal(tr.a.state.role, 'set');
  assert.equal(tr.b.state.role, 'guess');
  assert.equal(tr.a.state.phase, 'write');
  ok('تلاتة وواحدة كدبة: اللي دعا بيكتب الأول');

  send(E, { t: 'game', game: 'truths', action: 'guess', index: 0 });
  assert.equal((await waitFor(E, is('notice'), 'truths turn')).code, 'game_turn');
  ok('تلاتة: الكاتب مينفعش يخمّن');

  send(E, { t: 'game', game: 'truths', action: 'write', lines: ['I have a cat', 'I play guitar', 'call me on 01012345678'], lie: 0 });
  assert.equal((await waitFor(E, is('notice'), 'truths filter')).code, 'game_contact');
  ok('تلاتة: الفلتر بيشتغل على الكلام اللي بيتكتب جوه اللعبة');

  send(E, { t: 'game', game: 'truths', action: 'write', lines: ['I have a cat', 'I play guitar', 'I have been to Japan'], lie: 2 });
  const written = await both(E, F, 'truths write');
  assert.equal(written.a.state.phase, 'guess');
  assert.equal(written.b.state.lines.length, 3);
  assert.equal(written.a.state.lines[2].lie, true, 'صاحب السطور شايف الكدبة');
  assert.equal(written.b.state.lines[2].lie, null, 'الخصم مش شايفها');
  ok('تلاتة: السطور بتوصل للخصم من غير ما يعرف الكدبة');

  send(F, { t: 'game', game: 'truths', action: 'guess', index: 1 });
  const trReveal = await both(E, F, 'truths reveal');
  assert.equal(trReveal.a.state.phase, 'reveal');
  assert.equal(trReveal.a.state.winner, 'me');
  assert.equal(trReveal.a.score.me, 1);
  assert.equal(trReveal.b.state.winner, 'them');
  assert.equal(trReveal.b.state.lines[2].lie, true);
  ok('تلاتة: التخمين الغلط بيدي النقطة للكاتب');

  send(E, { t: 'game', game: 'truths', action: 'rematch' });
  const trNext = await both(E, F, 'truths next');
  assert.equal(trNext.a.state.role, 'guess');
  assert.equal(trNext.b.state.role, 'set');
  assert.equal(trNext.a.state.phase, 'write');
  ok('تلاتة: الأدوار بتتبدل في الجولة اللي بعدها');

  // -------------------------------------------- عشرين سؤال
  const q = await inviteGame(E, F, 'q20');
  assert.equal(q.a.game, 'q20');
  assert.equal(q.a.state.role, 'think');
  assert.equal(q.b.state.role, 'guess');
  assert.ok(q.a.state.secret);
  assert.equal(q.b.state.secret, null);
  assert.equal(q.a.state.left, 20);
  ok('عشرين سؤال: السر مع صاحبه بس');

  send(F, { t: 'game', game: 'q20', action: 'ask', text: 'is it alive?' });
  const asked = await both(E, F, 'q20 ask');
  assert.equal(asked.a.state.waiting, true);
  assert.equal(asked.b.state.waiting, true);
  assert.equal(asked.a.state.left, 19);
  ok('عشرين سؤال: السؤال بيوصل والاتنين مستنيين');

  send(F, { t: 'game', game: 'q20', action: 'answer', value: 'yes' });
  assert.equal((await waitFor(F, is('notice'), 'q20 answer turn')).code, 'game_turn');
  ok('عشرين سؤال: اللي بيسأل مينفعش يرد');

  send(E, { t: 'game', game: 'q20', action: 'answer', value: 'yes' });
  const answered = await both(E, F, 'q20 answer');
  assert.equal(answered.b.state.log[0].a, 'yes');
  assert.equal(answered.b.state.waiting, false);
  ok('عشرين سؤال: الرد بيظهر للاتنين');

  send(F, { t: 'game', game: 'q20', action: 'guess', text: q.a.state.secret });
  const qWin = await both(E, F, 'q20 win');
  assert.equal(qWin.b.state.phase, 'over');
  assert.equal(qWin.b.state.winner, 'me');
  assert.equal(qWin.b.score.me, 1);
  assert.equal(qWin.b.state.secret, q.a.state.secret);
  ok('عشرين سؤال: التخمين الصح بيكسب الجولة وبيكشف السر');

  // -------------------------------------------- قصة إيموجي
  const em = await inviteGame(E, F, 'emoji');
  assert.equal(em.a.game, 'emoji');
  assert.equal(em.a.state.prompt.length, 4);
  assert.equal(em.a.state.turn, 'me');
  assert.equal(em.b.state.turn, 'them');
  ok('قصة إيموجي: أربع إيموجي ودور للاتنين');

  send(F, { t: 'game', game: 'emoji', action: 'line', text: 'not my turn' });
  assert.equal((await waitFor(F, is('notice'), 'emoji turn')).code, 'game_turn');
  ok('قصة إيموجي: مينفعش تكتب في دور مش دورك');

  let emojiState = null;
  for (let i = 0; i < 6; i++) {
    const who = i % 2 === 0 ? E : F;
    send(who, { t: 'game', game: 'emoji', action: 'line', text: 'line ' + (i + 1) });
    const st = await both(E, F, 'emoji line ' + i);
    emojiState = st.a.state;
  }
  assert.equal(emojiState.done, true);
  assert.equal(emojiState.lines.length, 6);
  assert.equal(emojiState.lines[0].mine, true);
  assert.equal(emojiState.lines[1].mine, false);
  ok('قصة إيموجي: ست سطور بالتناوب وبعدها القصة تخلص');

  const isStory = (m) => m.t === 'msg' && typeof m.text === 'string' && m.text.includes('Our emoji story');
  send(E, { t: 'game', game: 'emoji', action: 'share' });
  const shared = await Promise.all([waitFor(E, isStory, 'share E'), waitFor(F, isStory, 'share F')]);
  assert.equal(shared[0].mine, true);
  assert.equal(shared[1].mine, false);
  const sharedState = await both(E, F, 'share state');
  assert.equal(sharedState.a.state.shared, true);
  ok('قصة إيموجي: القصة بتتبعت للشات كرسالة');

  // -------------------------------------------- نقط وخطوط
  const dots = await inviteGame(E, F, 'dots');
  assert.equal(dots.a.game, 'dots');
  assert.equal(dots.a.state.h.length, 20);
  assert.equal(dots.a.state.v.length, 20);
  assert.equal(dots.a.state.boxes.length, 16);
  assert.equal(dots.a.state.turn, 'me');
  ok('نقط وخطوط: البورد 5×5 بيفتح للاتنين');

  send(F, { t: 'game', game: 'dots', action: 'line', kind: 'h', index: 0 });
  assert.equal((await waitFor(F, is('notice'), 'dots turn')).code, 'game_turn');
  ok('نقط وخطوط: مينفعش ترسم في دور مش دورك');

  send(E, { t: 'game', game: 'dots', action: 'line', kind: 'h', index: 0 });
  await both(E, F, 'dots h0');
  send(F, { t: 'game', game: 'dots', action: 'line', kind: 'v', index: 0 });
  await both(E, F, 'dots v0');
  send(E, { t: 'game', game: 'dots', action: 'line', kind: 'h', index: 4 });
  await both(E, F, 'dots h4');
  send(F, { t: 'game', game: 'dots', action: 'line', kind: 'h', index: 0 });
  assert.equal((await waitFor(F, is('notice'), 'dots taken')).code, 'game_taken');
  ok('نقط وخطوط: الخط اللي اترسم ميتكررش');

  send(F, { t: 'game', game: 'dots', action: 'line', kind: 'v', index: 1 });
  const box = await both(E, F, 'dots box');
  assert.equal(box.b.state.boxes[0], 'me');
  assert.equal(box.b.state.score.me, 1);
  assert.equal(box.a.state.boxes[0], 'them');
  assert.equal(box.b.state.turn, 'me', 'اللي قفل المربع بيكمل دور تاني');
  ok('نقط وخطوط: قفل المربع بياخد النقطة ويدّي دور تاني');

  // -------------------------------------------- معركة البحر
  const battle = await inviteGame(E, F, 'battle');
  assert.equal(battle.a.game, 'battle');
  assert.equal(battle.a.state.mine.length, 7);
  assert.equal(battle.a.state.left, 7);
  assert.equal(battle.b.state.left, 7);
  assert.ok(battle.a.state.fired && Object.keys(battle.a.state.fired).length === 0);
  ok('معركة البحر: 7 خلايا سفن لكل واحد وكل واحد شايف أسطوله بس');

  // F يشوف سفنه هو؛ E يضرب عليها كلها
  const enemyShips = battle.b.state.mine;
  let shotState = null;
  for (const cell of enemyShips) {
    send(E, { t: 'game', game: 'battle', action: 'fire', cell });
    shotState = await both(E, F, 'battle fire ' + cell);
  }
  assert.equal(shotState.a.state.done, true);
  assert.equal(shotState.a.state.winner, 'me');
  assert.equal(shotState.a.state.left, 0);
  assert.equal(shotState.a.score.me, 1);
  ok('معركة البحر: الإصابة بتدّي دور تاني والفوز لما كل السفن تغرق');

  send(F, { t: 'game', game: 'battle', action: 'fire', cell: 0 });
  assert.equal((await waitFor(F, is('notice'), 'battle over')).code, 'game_over');
  ok('معركة البحر: مفيش ضرب بعد نهاية الجولة');

  // -------------------------------------------- لاقي الأزواج
  const pairs = await inviteGame(E, F, 'pairs');
  assert.equal(pairs.a.game, 'pairs');
  assert.equal(pairs.a.state.cards.length, 16);
  assert.equal(pairs.a.state.total, 8);
  assert.ok(pairs.a.state.cards.every((c) => c.sym === null), 'الكروت كلها مقلوبة');
  ok('لاقي الأزواج: 16 كارت مقلوب');

  send(E, { t: 'game', game: 'pairs', action: 'flip', index: 0 });
  const one = await both(E, F, 'pairs flip 1');
  assert.ok(one.a.state.cards[0].sym, 'الكارت اللي اتقلب بيتشاف');
  assert.equal(one.a.state.turn, 'me', 'الدور لسه معايا لحد ما أقلب التاني');
  ok('لاقي الأزواج: أول كارت بيتقلب والدور بيفضل معاك');

  send(E, { t: 'game', game: 'pairs', action: 'flip', index: 1 });
  const two = await both(E, F, 'pairs flip 2');
  assert.ok(two.a.state.last, 'الزوج الأخير معروف');
  if (two.a.state.last.match) {
    assert.equal(two.a.state.score.me, 1);
    assert.equal(two.a.state.turn, 'me', 'الزوج الصح بيدّي دور تاني');
  } else {
    assert.equal(two.a.state.score.me, 0);
    assert.equal(two.a.state.turn, 'them', 'الغلط بيودّي الدور للخصم');
  }
  assert.ok(two.a.state.cards[0].sym && two.a.state.cards[1].sym, 'الاتنين فضلوا مكشوفين شوية');
  ok('لاقي الأزواج: الزوج الصح بياخد النقطة والغلط بيودّي الدور');

  // -------------------------------------------- صيد الأرقام
  const hunt = await inviteGame(E, F, 'hunt');
  assert.equal(hunt.a.game, 'hunt');
  assert.equal(hunt.a.state.cells.length, 25);
  assert.ok(hunt.a.state.target >= 1 && hunt.a.state.target <= 25);
  assert.equal(hunt.a.state.left, 25);
  ok('صيد الأرقام: 25 خانة ورقم مطلوب');

  send(E, { t: 'game', game: 'hunt', action: 'pick', index: 7 });
  const pickOne = await both(E, F, 'hunt pick');
  assert.ok(pickOne.a.state.cells[7].n >= 1);
  assert.equal(pickOne.a.state.left, 24);
  assert.ok(pickOne.a.state.target >= 1 && pickOne.a.state.target <= 25);
  ok('صيد الأرقام: الخانة بتتكشف والرقم المطلوب بيتغير');

  const sameCell = pickOne.a.state.turn === 'me' ? E : F;
  send(sameCell, { t: 'game', game: 'hunt', action: 'pick', index: 7 });
  assert.equal((await waitFor(sameCell, is('notice'), 'hunt taken')).code, 'game_taken');
  ok('صيد الأرقام: خانة مكشوفة ميتعادش اختيارها');

  // ------------------------------------------------- الستيكرز
  send(E, { t: 'sticker', id: 'wave' });
  const sent = await Promise.all([waitFor(E, is('sticker'), 'sticker'), waitFor(F, is('sticker'), 'sticker')]);
  assert.equal(sent[0].emoji, '👋');
  assert.equal(sent[0].mine, true);
  assert.equal(sent[1].mine, false);
  ok('الستيكر بيوصل للطرف التاني');

  send(E, { t: 'sticker', id: 'not-a-sticker' });
  await sleep(250);
  assert.ok(!E.inbox.some(is('sticker')) && !F.inbox.some(is('sticker')));
  ok('ستيكر مش في القائمة بيترفض');

  // --------------------------------------------------- قفل اللعبة
  send(F, { t: 'game', action: 'end' });
  const end = await both(E, F, 'game end');
  assert.equal(end.a.game, null);
  assert.equal(end.b.game, null);
  ok('قفل اللعبة بيقفلها للاتنين');
}

/* ------------------------------------------------------------- الأصدقاء */

async function runFriends() {
  const X = await connect('X');
  const Y = await connect('Y');
  send(X, { t: 'hello', sid: 'xxxxxxxxyyyy1111' });
  await waitFor(X, is('hello'), 'hello');
  send(Y, { t: 'hello', sid: 'yyyyyyyyzzzz2222' });
  await waitFor(Y, is('hello'), 'hello');

  const mX = await waitFor(X, is('matched'), 'matched');
  await waitFor(Y, is('matched'), 'matched');
  assert.equal(mX.friend, false);
  assert.ok(!('sid' in mX.peer), 'مفيش sid في شات عادي');
  ok('شات عادي: مفيش sid ولا علامة صاحب');

  send(X, { t: 'friend_offer' });
  await waitFor(X, is('friend_offer_sent'), 'offer sent');
  await waitFor(Y, is('friend_offer'), 'offer');
  ok('خليك على تواصل: الطرف التاني بياخد إشعار');

  send(Y, { t: 'friend_offer' });
  const fx = await waitFor(X, is('friend_ok'), 'friend ok');
  const fy = await waitFor(Y, is('friend_ok'), 'friend ok');
  assert.equal(fx.peer.sid, 'yyyyyyyyzzzz2222');
  assert.equal(fy.peer.sid, 'xxxxxxxxyyyy1111');
  ok('لما الاتنين يدوسوا: كل واحد بياخد sid التاني');

  send(X, { t: 'skip' });
  await waitFor(Y, is('peer_left'), 'skip');
  await waitFor(X, is('waiting'), 'waiting');

  send(X, { t: 'friend_ping', sid: 'yyyyyyyyzzzz2222' });
  await waitFor(X, is('friend_ping_sent'), 'ping sent');
  const ping = await waitFor(Y, is('friend_ping'), 'ping');
  assert.equal(ping.from.sid, 'xxxxxxxxyyyy1111');
  ok('طلب شات من صاحب بيوصل للطرف التاني');

  send(Y, { t: 'friend_decline', sid: 'xxxxxxxxyyyy1111' });
  await waitFor(X, is('friend_declined'), 'declined');
  ok('لو رفض، اللي طلب بياخد إشعار');

  send(X, { t: 'friend_ping', sid: 'yyyyyyyyzzzz2222' });
  await waitFor(X, is('friend_ping_sent'), 'ping again');
  await waitFor(Y, is('friend_ping'), 'ping again');
  send(Y, { t: 'friend_accept', sid: 'xxxxxxxxyyyy1111' });
  const mx = await waitFor(X, is('matched'), 'friend matched');
  const my = await waitFor(Y, is('matched'), 'friend matched');
  assert.equal(mx.friend, true);
  assert.equal(mx.peer.sid, 'yyyyyyyyzzzz2222');
  assert.equal(my.peer.sid, 'xxxxxxxxyyyy1111');
  ok('لو الاتنين موافقين: بيتطابقوا في شات صاحبين');

  const Z = await connect('Z');
  send(Z, { t: 'hello', sid: 'zzzzzzzzaaaa3333' });
  await waitFor(Z, is('hello'), 'hello');

  send(Z, { t: 'friend_ping', sid: 'nobodyhere1234567' });
  assert.equal((await waitFor(Z, is('friend_error'), 'offline')).code, 'offline');
  ok('صاحب مش أونلاين: رسالة واضحة');

  send(Z, { t: 'friend_ping', sid: 'xxxxxxxxyyyy1111' });
  assert.equal((await waitFor(Z, is('friend_error'), 'busy')).code, 'busy');
  ok('صاحب في شات: الطلب مبيتبعتش');

  X.ws.close();
  Y.ws.close();
  Z.ws.close();
  await sleep(200);
}

/* ------------------------------------------------------------- البلد */

async function runSettings() {
  // سيرفر تجربة نضيف عشان ترتيب البلدان يبقى معروف: EG, BR, EG, BR...
  const srv = startServer(DEMO_PORT + 2, { SC_DEMO_COUNTRY: 'EG,BR' });
  const url = `ws://127.0.0.1:${DEMO_PORT + 2}`;
  await sleep(800);

  // ١) «مين تقابل»: اللي طالب بلد مبيتقابلش مع حد من بلد تانية
  const a1 = await connect('S1', url);            // EG
  const a2 = await connect('S2', url);            // BR
  const a3 = await connect('S3', url);            // EG
  send(a1, { t: 'hello', sid: 'ssssssss1111aaaa', prefs: { country: 'EG' } });
  await waitFor(a1, is('hello'), 'hello a1');
  send(a1, { t: 'start', prefs: { country: 'EG' } });
  await waitFor(a1, is('waiting'), 'waiting a1');

  send(a2, { t: 'hello', sid: 'ssssssss2222bbbb' });
  await waitFor(a2, is('hello'), 'hello a2');
  send(a2, { t: 'start' });
  await waitFor(a2, is('waiting'), 'waiting a2');
  await sleep(400);
  assert.ok(!a1.inbox.some(is('matched')) && !a2.inbox.some(is('matched')));
  ok('طالب مصر مش بيتطابق مع حد من البرازيل');

  send(a3, { t: 'hello', sid: 'ssssssss3333cccc' });
  await waitFor(a3, is('hello'), 'hello a3');
  send(a3, { t: 'start' });
  const mA1 = await waitFor(a1, is('matched'), 'matched a1');
  await waitFor(a3, is('matched'), 'matched a3');
  assert.equal(mA1.peer.country, 'EG');
  ok('طالب مصر بيتطابق مع واحد من مصر');

  a1.ws.close();
  a2.ws.close();
  a3.ws.close();
  await sleep(200);

  // ٢) «ورّي بلدي» مقفول: الطرف التاني مبيشوفش البلد خالص
  const b1 = await connect('S4', url);            // BR
  const b2 = await connect('S5', url);            // EG
  send(b1, { t: 'hello', sid: 'ssssssss4444dddd', shareCountry: false });
  await waitFor(b1, is('hello'), 'hello b1');
  send(b2, { t: 'hello', sid: 'ssssssss5555eeee' });
  await waitFor(b2, is('hello'), 'hello b2');

  const mB2 = await waitFor(b2, is('matched'), 'matched b2');
  await waitFor(b1, is('matched'), 'matched b1');
  assert.equal(mB2.peer.country, null);
  assert.equal(mB2.peer.hidden, true);
  assert.ok(!JSON.stringify(mB2).includes('BR'));
  ok('«ورّي بلدي» مقفول: البلد مش بيتبعت للطرف التاني');

  // ٣) تغيير الإعداد وسط الشات بيوصل للطرف التاني على طول
  send(b1, { t: 'prefs', shareCountry: true });
  const live = await waitFor(b2, (m) => m.t === 'peer_country', 'peer_country');
  assert.equal(live.country, 'BR');
  assert.equal(live.hidden, false);
  send(b1, { t: 'prefs', shareCountry: false });
  const live2 = await waitFor(b2, (m) => m.t === 'peer_country', 'peer_country 2');
  assert.equal(live2.hidden, true);
  ok('تغيير «ورّي بلدي» وسط الشات بيوصل فورًا');

  b1.ws.close();
  b2.ws.close();
  await sleep(200);

  // ٤) تغيير البلد وانت مستني: بيتطابق على طول لو بقى مناسب
  const c1 = await connect('S6', url);            // EG
  const c2 = await connect('S7', url);            // EG
  send(c1, { t: 'hello', sid: 'ssssssss6666ffff', prefs: { country: 'BR' } });
  await waitFor(c1, is('hello'), 'hello c1');
  send(c1, { t: 'start', prefs: { country: 'BR' } });
  await waitFor(c1, is('waiting'), 'waiting c1');
  send(c2, { t: 'hello', sid: 'ssssssss7777gggg' });
  await waitFor(c2, is('hello'), 'hello c2');
  send(c2, { t: 'start' });
  await waitFor(c2, is('waiting'), 'waiting c2');
  await sleep(400);
  assert.ok(!c1.inbox.some(is('matched')));
  send(c1, { t: 'prefs', prefs: { country: 'EG' } });
  await waitFor(c1, is('matched'), 'matched c1');
  ok('تغيير «مين تقابل» وانت مستني بيعمل مطابقة على طول');

  c1.ws.close();
  c2.ws.close();
  await sleep(150);
  srv.kill();
}

async function runCountry() {
  demoServer = startServer(DEMO_PORT, { SC_DEMO_COUNTRY: 'EG,BR' });
  await sleep(800);

  const G = await connect('G', DEMO_URL);
  const H = await connect('H', DEMO_URL);
  send(G, { t: 'hello', sid: 'ggggggggoooo1111' });
  await waitFor(G, is('hello'), 'hello');
  send(H, { t: 'hello', sid: 'hhhhhhhhpppp2222' });
  await waitFor(H, is('hello'), 'hello');

  const mG = await waitFor(G, is('matched'), 'matched');
  const mH = await waitFor(H, is('matched'), 'matched');
  assert.equal(mG.peer.country, 'BR');
  assert.equal(mH.peer.country, 'EG');
  ok('البلد بتوصل للطرف التاني ككود ISO (مش IP)');

  const wire = JSON.stringify([mG, mH]);
  assert.ok(!wire.includes('127.0.0.1'));
  assert.ok(!/"(ip|address)"/.test(wire));
  ok('مفيش أي IP جوه رسالة المطابقة');

  G.ws.close();
  H.ws.close();
  await sleep(100);
  demoServer.kill();
  demoServer = null;
}

/* ------------------------------------------------------------------ البلوك */

async function runBlock() {
  const A = await connect('B1');
  const B = await connect('B2');
  send(A, { t: 'hello', sid: 'bbbbbbbb1111aaaa' });
  send(B, { t: 'hello', sid: 'bbbbbbbb2222bbbb' });
  await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'block' });
  await waitFor(A, is('blocked_done'), 'blocked');
  assert.equal((await waitFor(B, is('peer_left'), 'left')).reason, 'blocked');
  ok('البلوك بيقفل الشات للطرفين');

  send(A, { t: 'start' });
  send(B, { t: 'start' });
  await sleep(500);
  assert.ok(!A.inbox.some(is('matched')) && !B.inbox.some(is('matched')));
  ok('اللي اتبلع عنهم مش بيتقابلوا تاني في نفس الجلسة');

  A.ws.close();
  B.ws.close();
  await sleep(200);
}

/* ------------------------------------------------------------------ الصور */

const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function runImages() {
  const A = await connect('IM1');
  const B = await connect('IM2');
  send(A, { t: 'hello', sid: 'imimimim1111aaaa' });
  send(B, { t: 'hello', sid: 'imimimim2222bbbb' });
  await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'image', data: TINY_PNG });
  const imgA = await waitFor(A, is('image'), 'image A');
  const imgB = await waitFor(B, is('image'), 'image B');
  assert.equal(imgA.id, imgB.id);
  assert.equal(imgA.mine, true);
  assert.equal(imgB.mine, false);
  assert.ok(imgB.data.startsWith('data:image/png;base64,'));
  ok('الصورة بتوصل للطرف التاني زي ما هي');

  send(A, { t: 'image', data: 'data:text/plain;base64,aGVsbG8=' });
  assert.equal((await waitFor(A, is('blocked'), 'wrong type')).reason, 'image_type');
  ok('نوع ملف مش صورة بيترفض');

  send(A, { t: 'image', data: 'data:image/png;base64,aGVsbG8gd29ybGQhISE=' });
  assert.equal((await waitFor(A, is('blocked'), 'fake png')).reason, 'image_type');
  ok('صورة مزيفة (البايتات مش صورة) بتترفض');

  const huge = 'data:image/jpeg;base64,' + Buffer.alloc(800 * 1024, 0xff).toString('base64');
  send(A, { t: 'image', data: huge });
  assert.equal((await waitFor(A, is('blocked'), 'too big')).reason, 'image_big');
  ok('صورة أكبر من الحد بتترفض');

  send(A, { t: 'image', data: TINY_PNG });
  assert.equal((await waitFor(A, is('notice'), 'too fast')).code, 'image_slow');
  ok('مفيش صور ورا بعض بسرعة');

  A.ws.close();
  B.ws.close();
  await sleep(200);
}

/* ------------------------------------------------- الماتشنج باللغة والاهتمام */

async function runPrefs() {
  const A = await connect('L1');
  const B = await connect('L2');
  const C = await connect('L3');

  send(A, { t: 'hello', sid: 'llllllll1111aaaa', prefs: { lang: 'ar', interests: ['music'] } });
  await waitFor(A, is('hello'), 'hello');
  send(A, { t: 'start' });
  await waitFor(A, is('waiting'), 'waiting');

  // لغة مختلفة: مش بيتطابقوا، الاتنين بيفضلوا مستنيين
  send(B, { t: 'hello', sid: 'llllllll2222bbbb', prefs: { lang: 'en' } });
  await waitFor(B, is('hello'), 'hello');
  send(B, { t: 'start' });
  await waitFor(B, is('waiting'), 'waiting B');
  await sleep(400);
  assert.ok(!A.inbox.some(is('matched')) && !B.inbox.some(is('matched')));
  ok('لغة مختلفة مش بتتطابق');

  // نفس اللغة + اهتمام مشترك: بيتطابقوا
  send(C, { t: 'hello', sid: 'llllllll3333cccc', prefs: { lang: 'ar', interests: ['music', 'games'] } });
  await waitFor(C, is('hello'), 'hello');
  send(C, { t: 'start' });
  const mC = await waitFor(C, is('matched'), 'matched C');
  const mA = await waitFor(A, is('matched'), 'matched A');
  assert.deepEqual(mA.shared, ['music']);
  assert.deepEqual(mC.shared, ['music']);
  ok('نفس اللغة والاهتمام المشترك بيتطابقوا وبيشوفوا المشترك');

  A.ws.close();
  B.ws.close();
  C.ws.close();
  await sleep(200);
}

/* --------------------------------------------------- الأصدقاء أونلاين */

async function runPresence() {
  const A = await connect('P1');
  const B = await connect('P2');
  send(A, { t: 'hello', sid: 'pppppppp1111aaaa' });
  send(B, { t: 'hello', sid: 'pppppppp2222bbbb' });
  await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'friend_offer' });
  await waitFor(A, is('friend_offer_sent'), 'offer sent');
  await waitFor(B, is('friend_offer'), 'offer');
  send(B, { t: 'friend_offer' });
  const okA = await waitFor(A, is('friend_ok'), 'friend ok');
  await waitFor(B, is('friend_ok'), 'friend ok');
  const bSid = okA.peer.sid;
  ok('الاتنين بقوا أصدقاء وكل واحد خد sid التاني');

  send(A, { t: 'friends_watch', sids: [bSid] });
  const online = await waitFor(A, is('friends_status'), 'status');
  assert.equal(online.status[bSid].online, true);
  assert.equal(online.status[bSid].lastSeen, null);
  ok('الصاحب اللي أونلاين بيبان أونلاين');

  B.ws.close();
  const offline = await waitFor(A, is('friends_status'), 'offline', 4000);
  assert.equal(offline.status[bSid].online, false);
  assert.equal(typeof offline.status[bSid].lastSeen, 'number');
  ok('لما يقفل، بيبان أوفلاين ومعاه آخر ظهور');

  const C = await connect('P3');
  send(C, { t: 'hello', sid: 'pppppppp3333cccc', presence: false });
  await waitFor(C, is('hello'), 'hello');
  send(A, { t: 'friends_watch', sids: ['pppppppp3333cccc'] });
  const hidden = await waitFor(A, is('friends_status'), 'hidden');
  assert.equal(hidden.status['pppppppp3333cccc'].online, false);
  assert.equal(hidden.status['pppppppp3333cccc'].hidden, true);
  assert.equal(hidden.status['pppppppp3333cccc'].lastSeen, null);
  ok('اللي مخفي أونلاين مش بيبان لحد');

  send(C, { t: 'presence', visible: true });
  const shown = await waitFor(A, is('friends_status'), 'shown');
  assert.equal(shown.status['pppppppp3333cccc'].online, true);
  ok('لما يرجّع الظهور، التحديث بيوصل فورًا');

  A.ws.close();
  C.ws.close();
  await sleep(200);
}

/* ------------------------------------------- الدعوات والنقط والريماچ */

async function runGameFlow() {
  const A = await connect('G1');
  const B = await connect('G2');
  send(A, { t: 'hello', sid: 'gggggggg1111aaaa' });
  send(B, { t: 'hello', sid: 'gggggggg2222bbbb' });
  await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'game', game: 'ttt', action: 'invite' });
  const inv = await both(A, B, 'invite');
  assert.equal(inv.a.status, 'invited');
  assert.equal(inv.b.status, 'invited');
  assert.equal(inv.a.invitedByMe, true);
  assert.equal(inv.b.invitedByMe, false);
  assert.equal(inv.b.state, null);
  ok('دعوة اللعبة بتروح للطرف التاني من غير ما اللعبة تبدأ');

  send(A, { t: 'game', game: 'ttt', action: 'invite' });
  assert.equal((await waitFor(A, is('notice'), 'pending')).code, 'game_invite_pending');
  ok('مش هينفع تبعت دعوتين ورا بعض');

  send(B, { t: 'game', game: 'ttt', action: 'decline' });
  assert.equal((await waitFor(A, is('game_declined'), 'declined')).game, 'ttt');
  assert.equal((await waitFor(A, is('game'), 'closed')).game, null);
  await waitFor(B, is('game'), 'closed');
  ok('لو رفض، الدعوة بتتلغي واللي دعا بياخد إشعار');

  const live = await inviteGame(A, B, 'ttt');
  assert.equal(live.a.score.me, 0);
  assert.equal(live.a.round, 1);

  // مين بيبدأ بيعتمد على ترتيب الطابور، فبناخده من السيرفر
  const first = live.a.you === 'a' ? A : B;
  const second = first === A ? B : A;
  const firstIsA = first === A;

  let won = null;
  for (const [who, cell] of [[first, 0], [second, 3], [first, 1], [second, 4], [first, 2]]) {
    send(who, { t: 'game', game: 'ttt', action: 'move', cell });
    won = await both(A, B, 'ttt move ' + cell);
  }
  assert.equal(won.a.state.winner, firstIsA ? 'me' : 'them');
  assert.equal(won.a.score.me, firstIsA ? 1 : 0);
  assert.equal(won.b.score.me, firstIsA ? 0 : 1);
  assert.equal(won.a.round, 1);
  ok('النقط بتتحسب على السيرفر بعد الجولة');

  send(A, { t: 'game', game: 'ttt', action: 'rematch' });
  const re = await both(A, B, 'rematch');
  assert.equal(re.a.round, 2);
  assert.equal(re.a.score.me, firstIsA ? 1 : 0);
  assert.equal(re.a.state.winner, null);
  assert.ok(re.a.state.cells.every((c) => c === null));
  ok('الريماچ بيبدأ بورد جديد والنقط بتفضل');

  send(B, { t: 'game', action: 'end' });
  assert.equal((await waitFor(A, is('game'), 'ended')).game, null);
  await waitFor(B, is('game'), 'ended');
  ok('قفل اللعبة بيمسحها للاتنين');

  A.ws.close();
  B.ws.close();
  await sleep(200);
}

/* ---------------------------------------------------------- الـ ice breakers */

async function runIce() {
  const A = await connect('I1');
  const B = await connect('I2');
  send(A, { t: 'hello', sid: 'iiiiiiii1111aaaa' });
  const hello = await waitFor(A, is('hello'), 'hello');
  assert.ok(Array.isArray(hello.ice) && hello.ice.length === 7);
  assert.ok(hello.ice.every((c) => c.id && c.label && c.count > 0));
  ok('سبع أنواع أسئلة بتوصل مع الـ hello');

  send(B, { t: 'hello', sid: 'iiiiiiii2222bbbb' });
  await waitFor(B, is('hello'), 'hello');
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'ice', action: 'next', category: 'funny' });
  const preview = await waitFor(A, is('ice_preview'), 'preview');
  assert.equal(preview.q.cat, 'funny');
  assert.ok(preview.q.text.length > 10);
  await sleep(200);
  assert.ok(!B.inbox.some(is('ice_preview')), 'المعاينة تبقى لصاحبها بس');
  ok('معاينة السؤال بتيجي للي طلبها بس');

  send(A, { t: 'ice', action: 'send', id: preview.q.id });
  const sentA = await waitFor(A, is('ice'), 'ice A');
  const sentB = await waitFor(B, is('ice'), 'ice B');
  assert.equal(sentA.q.id, preview.q.id);
  assert.equal(sentB.q.id, preview.q.id);
  assert.equal(sentA.mine, true);
  assert.equal(sentB.mine, false);
  ok('السؤال بيوصل للطرفين في نفس اللحظة');

  // مش بيتكرر: نبعت كام سؤال ونشوف إن اللي جاي جديد
  const used = new Set([preview.q.id]);
  for (let i = 0; i < 4; i++) {
    await sleep(320);   // المعاينة ليها ليميت خفيف على السيرفر
    send(A, { t: 'ice', action: 'next', category: 'funny' });
    const p = await waitFor(A, is('ice_preview'), 'preview ' + i);
    assert.ok(!used.has(p.q.id), 'السؤال ميتكررش');
    used.add(p.q.id);
    send(A, { t: 'ice', action: 'send', id: p.q.id });
    await waitFor(A, is('ice'), 'ice A ' + i);
    await waitFor(B, is('ice'), 'ice B ' + i);
  }
  ok('مفيش سؤال بيتكرر في نفس الشات');

  send(A, { t: 'ice', action: 'send', id: 'nope-999' });
  await sleep(200);
  assert.ok(!A.inbox.some(is('ice')) && !B.inbox.some(is('ice')));
  ok('سؤال مش موجود بيترفض');

  A.ws.close();
  B.ws.close();
  await sleep(200);
}

/* ------------------------------------------------------------- الرياكشنز */

async function runReactions() {
  const A = await connect('R1');
  const B = await connect('R2');
  send(A, { t: 'hello', sid: 'rrrrrrrr1111aaaa' });
  send(B, { t: 'hello', sid: 'rrrrrrrr2222bbbb' });
  await waitFor(A, is('hello'), 'hello');
  await waitFor(B, is('hello'), 'hello');
  send(A, { t: 'start' });
  send(B, { t: 'start' });
  await waitFor(A, is('matched'), 'matched');
  await waitFor(B, is('matched'), 'matched');

  send(A, { t: 'msg', text: 'hello there, nice to meet you' });
  const echo = await waitFor(A, is('msg'), 'echo');
  const relay = await waitFor(B, is('msg'), 'relay');
  assert.ok(typeof echo.id === 'string' && echo.id.length > 1);
  assert.equal(echo.id, relay.id, 'الاتنين لازم يشوفوا نفس id الرسالة');
  ok('كل رسالة ليها id واحد للطرفين');

  send(B, { t: 'react', id: echo.id, emoji: '\u2764\ufe0f' });
  const rA = await waitFor(A, is('react'), 'react A');
  const rB = await waitFor(B, is('react'), 'react B');
  assert.equal(rA.id, echo.id);
  assert.deepEqual(rA.reactions, [{ e: '\u2764\ufe0f', n: 1, mine: false }]);
  assert.deepEqual(rB.reactions, [{ e: '\u2764\ufe0f', n: 1, mine: true }]);
  ok('رياكشن بيوصل للطرفين في الوقت الحقيقي');

  send(A, { t: 'react', id: echo.id, emoji: '\u2764\ufe0f' });
  const both1 = await waitFor(A, is('react'), 'react A2');
  assert.deepEqual(both1.reactions, [{ e: '\u2764\ufe0f', n: 2, mine: true }]);
  await waitFor(B, is('react'), 'react B2');
  ok('عدد الرياكشنز بيزيد لما الاتنين يدوسوا');

  send(B, { t: 'react', id: echo.id, emoji: '\u1F525'.replace('\u1F525', '\u{1F525}') });
  const changed = await waitFor(B, is('react'), 'react changed');
  const heart = changed.reactions.find((r) => r.e === '\u2764\ufe0f');
  const fire = changed.reactions.find((r) => r.e === '\u{1F525}');
  assert.equal(heart.n, 1);
  assert.equal(fire.n, 1);
  assert.equal(fire.mine, true);
  await waitFor(A, is('react'), 'react A3');
  ok('الطرف يقدر يغيّر رياكشنه (واحد بس في المرة)');

  send(B, { t: 'react', id: echo.id, emoji: null });
  const removed = await waitFor(B, is('react'), 'react removed');
  assert.ok(!removed.reactions.some((r) => r.e === '\u{1F525}'));
  assert.equal(removed.reactions.find((r) => r.e === '\u2764\ufe0f').n, 1);
  await waitFor(A, is('react'), 'react A4');
  ok('الطرف يقدر يشيل رياكشنه');

  // إيموجي مش في القائمة، أو رسالة مش موجودة: مفيش أي رد
  send(A, { t: 'react', id: echo.id, emoji: '\u{1F4A9}' });
  send(A, { t: 'react', id: 'm9999', emoji: '\u2764\ufe0f' });
  await sleep(250);
  assert.ok(!A.inbox.some(is('react')) && !B.inbox.some(is('react')));
  ok('الرياكشنز محدودة بقائمة السيرفر');

  send(A, { t: 'typing' });
  await waitFor(B, is('typing'), 'typing');
  send(A, { t: 'typing' });
  await sleep(300);
  assert.ok(!B.inbox.some(is('typing')));
  ok('إشعار "بيكتب" بيتبعت مرة واحدة في الفترة');

  A.ws.close();
  B.ws.close();
  await sleep(200);
}

/* ---------------------------------------------------------------- التشغيل */

async function main() {
  await runCore();
  const { E, F, lone } = await runMatching();
  await runGames(E, F);
  await runScoreGames(E, F);
  await runCapacity();
  await runReconnect();
  await runReports();
  E.ws.close();
  F.ws.close();
  lone.ws.close();
  await sleep(200);
  await runBlock();
  await runImages();
  await runPrefs();
  await runPresence();
  await runGameFlow();
  await runIce();
  await runReactions();
  await runFriends();
  await runFriendNotes();
  await runCountry();
  await runSettings();
  console.log(`\n  كل الاختبارات نجحت (${passed})\n`);
}

main()
  .then(() => {
    server.kill();
    if (demoServer) demoServer.kill();
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n  فشل الاختبار:', err.message, '\n');
    server.kill();
    if (demoServer) demoServer.kill();
    process.exit(1);
  });
