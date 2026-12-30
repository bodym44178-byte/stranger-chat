'use strict';

/**
 * Capacity probe. Runs the real server in this process, opens real WebSocket
 * clients against it, and reports what the event loop and the matcher do.
 *
 *   node loadtest.js            # defaults: 200 matching clients, 600 waiting
 *   node loadtest.js 400 1200   # custom sizes
 *
 * Numbers printed are measured here, on this machine, in one process. They are
 * a comparison tool (before/after a change), not a claim about production.
 */

const serverModule = require('./server.js');
const { server } = serverModule;

const MATCH_CLIENTS = Number(process.argv[2] || 200);
const QUEUE_CLIENTS = Number(process.argv[3] || 600);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------ event-loop lag probe */
const lag = { samples: [], timer: null };
function startLag() {
  let last = performance.now();
  lag.samples = [];
  lag.timer = setInterval(() => {
    const now = performance.now();
    const drift = now - last - 50;
    last = now;
    lag.samples.push(Math.max(0, drift));
  }, 50);
}
function stopLag() {
  clearInterval(lag.timer);
  lag.timer = null;
  const s = [...lag.samples].sort((a, b) => a - b);
  if (!s.length) return { p50: 0, p95: 0, max: 0 };
  return {
    p50: +s[Math.floor(s.length * 0.5)].toFixed(1),
    p95: +s[Math.floor(s.length * 0.95)].toFixed(1),
    max: +s[s.length - 1].toFixed(1),
  };
}

const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1) : 0;
};

/* ------------------------------------------------------------ clients */
let sidSeq = 0;
function client(port, prefs) {
  const sid = 'load' + String(++sidSeq).padStart(10, '0');
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const state = { ws, sid, matchedAt: null, waitingAt: null, startAt: null, got: null, counts: {} };
  state.inboxCount = (type) => state.counts[type] || 0;
  state.ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ t: 'hello', sid, auto: false, prefs, shareCountry: true }));
    });
    ws.addEventListener('message', (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'hello') resolve(state);
      else if (m.t === 'matched' && !state.matchedAt) state.matchedAt = performance.now();
      else if (m.t === 'waiting' && !state.waitingAt) state.waitingAt = performance.now();
      state.got = m.t;
      state.counts = state.counts || {};
      state.counts[m.t] = (state.counts[m.t] || 0) + 1;
    });
    ws.addEventListener('error', reject);
  });
  return state;
}

const startMatch = (c) => { c.startAt = performance.now(); c.ws.send(JSON.stringify({ t: 'start' })); };

/* ------------------------------------------------------------ phases */
async function phaseMatch(port) {
  const clients = [];
  for (let i = 0; i < MATCH_CLIENTS; i += 1) clients.push(client(port, { lang: 'any', interests: [] }));
  await Promise.all(clients.map((c) => c.ready));
  startLag();
  const t0 = performance.now();
  clients.forEach(startMatch);
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline && clients.some((c) => !c.matchedAt)) await sleep(20);
  const wall = performance.now() - t0;
  const lagStats = stopLag();
  const latencies = clients.filter((c) => c.matchedAt).map((c) => c.matchedAt - c.startAt);
  for (const c of clients) c.ws.close();
  await sleep(150);
  return {
    clients: MATCH_CLIENTS,
    matched: latencies.length,
    wallMs: +wall.toFixed(0),
    matchLatency: { p50: pct(latencies, 0.5), p95: pct(latencies, 0.95), max: pct(latencies, 1) },
    eventLoopLagMs: lagStats,
  };
}

async function phaseQueue(port) {
  const clients = [];
  for (let i = 0; i < QUEUE_CLIENTS; i += 1) {
    // كل واحد طالب بلد مختلف، فمفيش اتنين يتطابقوا: الطابور بيكبر
    const country = String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26) % 26);
    clients.push(client(port, { lang: 'any', interests: [], country }));
  }
  await Promise.all(clients.map((c) => c.ready));
  startLag();
  const fillStart = performance.now();
  clients.forEach(startMatch);
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline && clients.some((c) => !c.waitingAt)) await sleep(20);
  const fillMs = performance.now() - fillStart;
  const lagStats = stopLag();
  const waits = clients.filter((c) => c.waitingAt).map((c) => c.waitingAt - c.startAt);

  // تكلفة دخول واحد جديد والطابور مليان
  startLag();
  const extra = [];
  for (let i = 0; i < 10; i += 1) {
    const c = client(port, { lang: 'any', interests: [], country: 'ZZ' });
    await c.ready;
    startMatch(c);
    const t = performance.now();
    while (!c.waitingAt && performance.now() - t < 5000) await sleep(5);
    extra.push(c.waitingAt ? c.waitingAt - c.startAt : 5000);
    clients.push(c);
  }
  const fullLag = stopLag();
  for (const c of clients) c.ws.close();
  await sleep(150);
  return {
    queueSize: QUEUE_CLIENTS,
    fillMs: +fillMs.toFixed(0),
    enqueueLatency: { p50: pct(waits, 0.5), p95: pct(waits, 0.95), max: pct(waits, 1) },
    eventLoopLagDuringFillMs: lagStats,
    enqueueLatencyAtFullQueue: { p50: pct(extra, 0.5), max: pct(extra, 1) },
    eventLoopLagAtFullQueueMs: fullLag,
  };
}

async function phaseImages(port) {
  // غرفة واحدة + ٣ صور كبيرة، وبنسأل السيرفر نفسه: كام حرف محتجز في ذاكرة الغرف
  const a = client(port, { lang: 'any', interests: [] });
  const b = client(port, { lang: 'any', interests: [] });
  await Promise.all([a.ready, b.ready]);
  a.ws.send(JSON.stringify({ t: 'start' }));
  await sleep(50);
  b.ws.send(JSON.stringify({ t: 'start' }));
  const t = Date.now();
  while (Date.now() - t < 5000 && (!a.matchedAt || !b.matchedAt)) await sleep(20);
  // هيدر JPEG حقيقي (السيرفر بيتأكد من أول بايتات) وبعده حشو
  const payload = 'data:image/jpeg;base64,/9j/4AAQ' + 'A'.repeat(600 * 1024);
  for (let i = 0; i < 3; i += 1) {
    a.ws.send(JSON.stringify({ t: 'image', data: payload }));
    await sleep(4200); // IMAGE_GAP_MS
  }
  await sleep(400);
  const bytes = typeof serverModule.roomPayloadBytes === 'function' ? serverModule.roomPayloadBytes() : null;
  const delivered = b.inboxCount ? b.inboxCount('image') : null;
  a.ws.close();
  b.ws.close();
  await sleep(150);
  return { imagesSent: 3, deliveredToPeer: delivered, messageCharsHeldInRooms: bytes };
}

/* --------------------------------------------------------------- run */
server.listen(0, async () => {
  const port = server.address().port;
  const out = { node: process.version, at: new Date().toISOString(), port };
  try {
    out.match = await phaseMatch(port);
    console.log('  phase match done');
    out.queue = await phaseQueue(port);
    console.log('  phase queue done');
    out.images = await phaseImages(port);
    console.log('  phase images done');
  } catch (err) {
    out.error = err.message;
  }
  console.log(JSON.stringify(out, null, 2));
  server.close();
  process.exit(0);
});
