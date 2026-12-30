'use strict';

/**
 * Stranger Chat — سيرفر صغير لموقع دردشة عشوائية.
 *
 * - Node.js بس، من غير أي مكتبات خارجية (الـ WebSocket مكتوب هنا بنفسه).
 * - كل حاجة في الذاكرة: طابور انتظار + غرف. مفيش قاعدة بيانات، ومفيش رسالة بتتخزن.
 * - المطابقة أوتوماتيك: أول ما حد يفتح الصفحة بيدخل الطابور، وأول ما يبقى
 *   فيه اتنين بيبقوا في غرفة على طول من غير ما حد يدوس Start.
 * - بلد الطرف التاني بتتجاب من الـ IP على السيرفر (ip-api.com) والـ IP نفسه
 *   مبيتبعتش لأي حد.
 */

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { inspectMessage } = require('./lib/filter');
const { GAMES, isGame } = require('./lib/games');
const { getSticker, stickerCatalog } = require('./lib/stickers');
const icebreakers = require('./lib/icebreakers');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_TEXT = 500;        // أقصى طول للرسالة
const MAX_FRAME = 1400 * 1024;
const MAX_UNSENT_BYTES = 4 * 1024 * 1024; // عميل مش بيسحب: بنقفله بعد 4 ميجا معلقة // أقصى حجم لأي frame (صورة ٧٠٠ كيلو بتبقى ~٩٣٠ كيلو base64)
const MAX_WAIT_MS = 10 * 60 * 1000;
const REACTIONS = ['❤️', '😂', '🔥', '👍', '😢', '😮'];
const REACTION_SET = new Set(REACTIONS);
const MAX_ROOM_MSGS = 200;
const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS) || 30 * 1000;   // لو الاتصال قطع، بنستنى الطرف ده يرجع
const RESUME_WAIT_MS = 60 * 1000;       // وبعد restart، بنلم الاتنين بنفس التوكن
const MAX_IMAGE_BYTES = 700 * 1024;        // صورة واحدة: ٧٠٠ كيلو
const MAX_ROOM_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_IMAGES_PER_ROOM = 10;
const IMAGE_GAP_MS = 4000;   // آخر ٢٠٠ رسالة في الغرفة، عشان الرياكشنز
const TYPING_GAP_MS = 1200;  // أقصى تكرار لإشعار "بيكتب" من نفس العميل
const SKIP_COOLDOWN_MS = 30 * 1000;
const PREF_FALLBACK_MS = Number(process.env.PREF_FALLBACK_MS) || 20 * 1000; // لو مفيش توافق، بنطابق عشوائي بعد شوية // مش هنرجع نطابق نفس الشخصين على طول بعد Skip

/* ------------------------------------------------------------------ */
/* ملفات الموقع                                                        */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

/**
 * صفحة صاحب الموقع: آخر البلاغات. مفتوحة بس بـ REPORTS_TOKEN في البيئة،
 * ولو مش متظبط بترجّع رسالة تقول كده بدل ما تفتح لأي حد.
 */
function serveReports(req, res) {
  const token = process.env.REPORTS_TOKEN || '';
  let key = '';
  try {
    key = new URL(req.url, 'http://localhost').searchParams.get('key') || '';
  } catch { /* ignore */ }

  if (!token) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Set REPORTS_TOKEN in this service\'s environment, then open /reports?key=<that value>.');
    return;
  }
  if (key !== token) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const rows = reports.slice().reverse().map((r) => (
    '<tr><td>' + esc(new Date(r.at).toISOString().replace('T', ' ').slice(0, 19))
    + '</td><td>' + esc(r.reason) + '</td><td>' + esc(r.from) + '</td><td>' + esc(r.about)
    + '</td><td>' + esc(r.country) + '</td></tr>'
  )).join('');
  const blocked = Array.from(autoBlocked.keys()).map((sid) => '<li>' + esc(sid.slice(0, 6)) + '</li>').join('');

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>البلاغات</title>'
    + '<style>body{font:14px system-ui;background:#111;color:#eee;padding:24px}'
    + 'table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #333;padding:6px 8px;text-align:start}'
    + 'th{color:#888;font-weight:600}</style>'
    + '<h1>البلاغات</h1><p>' + reports.length + ' في الذاكرة (آخر ' + REPORT_LOG_MAX + ')، الأحدث الأول. '
    + 'وبتتكتب كمان في لوج السيرفر بسطر [report].</p>'
    + '<table><tr><th>الوقت (UTC)</th><th>السبب</th><th>من</th><th>عن</th><th>البلد</th></tr>'
    + rows + '</table>'
    + '<h2>محجوبين تلقائي دلوقتي</h2><ul>' + (blocked || '<li>مفيش</li>') + '</ul>');
}

function ownerKey() {
  return process.env.OWNER_TOKEN || process.env.REPORTS_TOKEN || '';
}

function reportsRows() {
  return reports.slice().reverse().map((r) => (
    '<tr><td>' + esc(new Date(r.at).toISOString().replace('T', ' ').slice(0, 19))
    + '</td><td>' + esc(r.reason) + '</td><td>' + esc(r.from) + '</td><td>' + esc(r.about)
    + '</td><td>' + esc(r.country) + '</td></tr>'
  )).join('');
}

function pageShell(title, body) {
  return '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>' + esc(title) + '</title>'
    + '<style>'
    + ':root{color-scheme:dark}'
    + 'body{margin:0;padding:16px;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#101114;color:#eceef2}'
    + 'h1{font-size:18px;margin:4px 0 14px}h2{font-size:14px;color:#9aa1ad;margin:22px 0 8px;text-transform:uppercase;letter-spacing:.06em}'
    + 'a{color:#A78BFA}'
    + '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}'
    + '.card{background:#1a1c22;border:1px solid #2a2d35;border-radius:14px;padding:12px 14px}'
    + '.card b{display:block;font-size:26px;line-height:1.15;font-weight:700}'
    + '.card span{color:#9aa1ad;font-size:12px}'
    + '.wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}'
    + 'table{border-collapse:collapse;width:100%;min-width:520px}td,th{border-bottom:1px solid #2a2d35;padding:7px 8px;text-align:start;font-size:13px}'
    + 'th{color:#9aa1ad;font-weight:600}'
    + '.note{color:#9aa1ad;font-size:12px;margin-top:6px}'
    + '</style>'
    + body;
}

/**
 * لوحة المالك: أرقام مجمّعة بس — متصلين دلوقتي، شاتات النهارده، البلاغات.
 * نفس توكن /reports (أو OWNER_TOKEN لو متظبط). مفيش أي بيانات عن شخص بعينه.
 */
function serveOwner(req, res) {
  const token = ownerKey();
  let key = '';
  try {
    key = new URL(req.url, 'http://localhost').searchParams.get('key') || '';
  } catch { /* ignore */ }

  if (!token) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Set REPORTS_TOKEN (or OWNER_TOKEN) in this service\'s environment, then open /owner?key=<that value>.');
    return;
  }
  if (key !== token) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  let waiting = 0;
  for (const c of clients.values()) if (c.status === 'waiting') waiting += 1;
  const online = clients.size;
  const blocked = autoBlocked.size;
  const cards = [
    [online, 'متصلين دلوقتي'],
    [waiting, 'مستنيين يبدأ معاهم شات'],
    [ownerCounters.chatsToday, 'شاتات بدأت النهارده (UTC)'],
    [ownerCounters.chatsTotal, 'شاتات من آخر تشغيل'],
    [ownerCounters.reportsTotal, 'بلاغات من آخر تشغيل'],
    [reports.length, 'بلاغات محفوظة في الذاكرة'],
    [blocked, 'محجوبين تلقائي دلوقتي'],
  ].map(([n, label]) => '<div class="card"><b>' + esc(n) + '</b><span>' + esc(label) + '</span></div>').join('');

  const body = '<h1>لوحة الموقع</h1>'
    + '<div class="grid">' + cards + '</div>'
    + '<p class="note">كل الأرقام دي في الذاكرة: أي إعادة تشغيل بترجّع العدادات من الأول. '
    + 'الصفحة بتحدّث نفسها كل ٢٠ ثانية.</p>'
    + '<h2>آخر البلاغات</h2>'
    + '<div class="wrap"><table><tr><th>الوقت (UTC)</th><th>السبب</th><th>من</th><th>عن</th><th>البلد</th></tr>'
    + reportsRows() + '</table></div>'
    + '<p class="note">الأرقام القصيرة دي هي نفسها اللي في صفحة البلاغات. '
    + '<a href="/reports?key=' + encodeURIComponent(key) + '">صفحة البلاغات كاملة</a></p>'
    + '<meta http-equiv="refresh" content="20">';

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(pageShell('لوحة الموقع', body));
}

function serveStatic(req, res) {
  // الاشتراك في الإشعارات هو الـPOST الوحيد المسموح
  const pushPath = String(req.url || '').split('?')[0];
  const isPushPost = req.method === 'POST' && (pushPath === '/push/subscribe' || pushPath === '/push/test');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !isPushPost) {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/reports') {
      serveReports(req, res);
      return;
    }
    if (pathname === '/owner') {
      serveOwner(req, res);
      return;
    }
    if (pathname === '/push/key') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ key: vapidKeys ? vapidKeys.publicKey : null, ready: Boolean(webpush), stable: vapidStable, why: pushError }));
      return;
    }
    if (pathname === '/push/test') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }
      let raw = '';
      req.on('data', (chunk) => { raw += chunk; if (raw.length > 4000) req.destroy(); });
      req.on('end', async () => {
        let body = null;
        try { body = JSON.parse(raw); } catch { body = null; }
        const sid = body && sanitizeSid(body.sid);
        if (!sid) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: 'bad_sid' }));
          return;
        }
        const result = await pushTo(sid, {
          title: 'Stranger',
          body: 'الإشعارات شغالة على الجهاز ده ✅',
          url: '/',
          tag: 'test',
        });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (pathname === '/push/subscribe') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }
      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
        if (raw.length > 20000) req.destroy();
      });
      req.on('end', () => {
        let body = null;
        try { body = JSON.parse(raw); } catch { body = null; }
        const sid = body && sanitizeSid(body.sid);
        const sub = body && body.subscription;
        const okSub = sub && typeof sub.endpoint === 'string' && sub.keys && typeof sub.keys.p256dh === 'string' && typeof sub.keys.auth === 'string';
        if (!sid || !okSub) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: 'bad_request' }));
          return;
        }
        pushSubs.set(sid, { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true }));
      });
      return;
    }
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }

  if (pathname === '/' || pathname === '') pathname = '/index.html';

  const filePath = path.join(PUBLIC_DIR, pathname);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>404</title><p>Not found</p>');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

/* ------------------------------------------------------------------ */
/* بلد الزائر — من الـ IP، على السيرفر، ومحفوظة في الكاش                */
/* ------------------------------------------------------------------ */

const COUNTRY_TTL = 6 * 60 * 60 * 1000;      // بلد معروف: 6 ساعات
const COUNTRY_FAIL_TTL = 10 * 60 * 1000;     // محاولة فاشلة: 10 دقايق
const COUNTRY_CACHE_MAX = 4000;
const COUNTRY_TIMEOUT = 1200;

// للتجربة المحلية بس: SC_DEMO_COUNTRY=EG,BR بيخلي الاتصالات من localhost
// تاخد البلدان دي بالترتيب بدل ما تسأل ip-api (لأن 127.0.0.1 مالوش بلد).
const DEMO_COUNTRIES = String(process.env.SC_DEMO_COUNTRY || '')
  .split(',')
  .map((c) => c.trim().toUpperCase())
  .filter((c) => /^[A-Z]{2}$/.test(c));
let demoCursor = 0;

const countryCache = new Map();

function clientIp(req) {
  const raw = req.headers['x-forwarded-for'];
  const first = String(Array.isArray(raw) ? raw[0] : raw || '').split(',')[0].trim();
  const ip = first || req.socket.remoteAddress || '';
  return String(ip).replace(/^::ffff:/i, '').replace(/^\[|\]$/g, '');
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '::1' || ip === 'localhost') return true;
  if (/^127\./.test(ip)) return true;
  if (/^10\./.test(ip)) return true;
  if (/^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^169\.254\./.test(ip)) return true;
  if (/^(fc|fd|fe80)/i.test(ip) && ip.includes(':')) return true;
  return false;
}

function cacheGet(ip) {
  const hit = countryCache.get(ip);
  if (!hit) return undefined;
  const ttl = hit.code ? COUNTRY_TTL : COUNTRY_FAIL_TTL;
  if (Date.now() - hit.at > ttl) {
    countryCache.delete(ip);
    return undefined;
  }
  return hit.code;
}

function cacheSet(ip, code) {
  if (countryCache.size >= COUNTRY_CACHE_MAX) {
    const oldest = countryCache.keys().next().value;
    countryCache.delete(oldest);
  }
  countryCache.set(ip, { code, at: Date.now() });
}

function lookupCountry(ip) {
  if (!ip || isPrivateIp(ip) || !/^[0-9a-f.:]+$/i.test(ip)) return Promise.resolve(null);

  const cached = cacheGet(ip);
  if (cached !== undefined) return Promise.resolve(cached);

  return new Promise((resolve) => {
    let done = false;
    const finish = (code) => {
      if (done) return;
      done = true;
      cacheSet(ip, code);
      resolve(code);
    };

    let req;
    try {
      req = http.get(
        {
          host: 'ip-api.com',
          path: '/json/' + encodeURIComponent(ip) + '?fields=status,countryCode',
          timeout: COUNTRY_TIMEOUT,
          headers: { 'User-Agent': 'stranger-chat/1.0', Accept: 'application/json' },
        },
        (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => {
            body += chunk;
            if (body.length > 2000) { req.destroy(); finish(null); }
          });
          res.on('end', () => {
            try {
              const data = JSON.parse(body);
              const code = data && data.status === 'success' ? String(data.countryCode || '').toUpperCase() : '';
              finish(/^[A-Z]{2}$/.test(code) ? code : null);
            } catch {
              finish(null);
            }
          });
          res.on('error', () => finish(null));
        }
      );
    } catch {
      finish(null);
      return;
    }

    req.on('timeout', () => { req.destroy(); finish(null); });
    req.on('error', () => finish(null));
  });
}

function countryForConnection(ip) {
  if (DEMO_COUNTRIES.length && isPrivateIp(ip)) {
    const code = DEMO_COUNTRIES[demoCursor++ % DEMO_COUNTRIES.length];
    return Promise.resolve(code);
  }
  return lookupCountry(ip);
}

/* ------------------------------------------------------------------ */
/* WebSocket بسيط (RFC 6455 — جزء صغير منه بس اللي محتاجينه)           */
/* ------------------------------------------------------------------ */

class WSConnection {
  constructor(socket, onMessage, onClose) {
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.parts = [];        // أجزاء الـ frame الكبير قبل ما يكتمل
    this.partsLen = 0;
    this.need = 0;          // طول الـ frame اللي مستنيينه بالبايت
    this.open = true;
    this.alive = true;
    this.onMessage = onMessage;
    this.onClose = onClose;

    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('error', () => this.destroy());
    socket.on('close', () => this._closed());
    socket.setTimeout(0);
    socket.setNoDelay(true);
  }

  _onData(chunk) {
    if (this.need) {
      // بنلم الأجزاء في مصفوفة ونعمل concat مرة واحدة بس لما الـ frame يكمل،
      // بدل ما ننسخ اللي اتجمع مع كل جزء جديد (صورة ٩٠٠ كيلو كانت بتتنسخ ~7 ميجا).
      this.parts.push(chunk);
      this.partsLen += chunk.length;
      if (this.partsLen < this.need) return;
      this.buffer = Buffer.concat(this.parts, this.partsLen);
      this.parts = [];
      this.partsLen = 0;
      this.need = 0;
    } else {
      this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
    }

    for (;;) {
      const buf = this.buffer;
      if (buf.length < 2) return;

      const fin = (buf[0] & 0x80) !== 0;
      const opcode = buf[0] & 0x0f;
      const masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        const big = buf.readBigUInt64BE(2);
        if (big > BigInt(MAX_FRAME)) return this.close(1009, 'too big');
        len = Number(big);
        offset = 10;
      }

      if (len > MAX_FRAME) return this.close(1009, 'too big');
      if (masked) {
        if (buf.length < offset + 4) return;
        offset += 4;
      }
      const need = offset + len;
      if (buf.length < need) {
        this.need = need;
        this.parts = [buf];
        this.partsLen = buf.length;
        return;
      }

      const mask = masked ? buf.subarray(offset - 4, offset) : null;
      const payload = Buffer.from(buf.subarray(offset, need));
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];

      this.buffer = buf.subarray(need);
      this._frame(fin, opcode, payload);
      if (!this.open) return;
    }
  }

  _frame(fin, opcode, payload) {
    if (opcode === 0x8) return this.close(1000);
    if (opcode === 0x9) return this._write(0xa, payload);      // ping -> pong
    if (opcode === 0xa) { this.alive = true; return; }          // pong
    if (opcode !== 0x1 && opcode !== 0x0) return;               // نص بس

    this.fragments.push(payload);
    const total = this.fragments.reduce((n, b) => n + b.length, 0);
    if (total > MAX_FRAME) return this.close(1009, 'too big');
    if (!fin) return;

    const text = Buffer.concat(this.fragments).toString('utf8');
    this.fragments = [];
    if (this.onMessage) this.onMessage(text);
  }

  _write(opcode, payload) {
    if (!this.open) return;
    const len = payload.length;
    let header;
    if (len < 126) {
      header = Buffer.alloc(2);
      header[1] = len;
    } else if (len < 65536) {
      header = Buffer.alloc(4);
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }
    header[0] = 0x80 | opcode;
    try {
      this.socket.write(header);
      const drained = this.socket.write(payload);
      // عميل بطيء: لو مبعتش اللي عليه واتأخر كتير، بنقفله بدل ما يلم في ذاكرتنا
      if (!drained && this.socket.writableLength > MAX_UNSENT_BYTES) this.destroy();
    } catch {
      this.destroy();
    }
  }

  send(text) {
    this._write(0x1, Buffer.from(text, 'utf8'));
  }

  ping() {
    this._write(0x9, Buffer.alloc(0));
  }

  close(code = 1000) {
    if (!this.open) return;
    const payload = Buffer.alloc(2);
    payload.writeUInt16BE(code, 0);
    this._write(0x8, payload);
    this.open = false;
    try { this.socket.end(); } catch { /* ignore */ }
    this._closed();
  }

  destroy() {
    this.open = false;
    try { this.socket.destroy(); } catch { /* ignore */ }
    this._closed();
  }

  _closed() {
    if (this._notified) return;
    this._notified = true;
    this.open = false;
    if (this.onClose) this.onClose();
  }
}

const server = http.createServer(serveStatic);

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  const upgrade = String(req.headers.upgrade || '').toLowerCase();
  if (!key || upgrade !== 'websocket') {
    socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
    socket.destroy();
    return;
  }

  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
  );

  const conn = new WSConnection(
    socket,
    (text) => {
      const client = clients.get(conn);
      if (client) handleMessage(client, text);
    },
    () => {
      const client = clients.get(conn);
      clients.delete(conn);
      if (client) onGone(client);
    }
  );

  const client = new Client(conn, clientIp(req));
  clients.set(conn, client);
  broadcastStats();
});

/* ------------------------------------------------------------------ */
/* حالة السيرفر: الطابور والغرف (في الذاكرة بس)                        */
/* ------------------------------------------------------------------ */

const clients = new Map();      // WSConnection -> Client
const bySid = new Map();        // sid -> Client (عشان الأصدقاء يلاقوا بعض)
const queue = [];               // Client[] اللي مستنيين
const blockedPairs = new Set(); // "sidA|sidB" — اللي اتبلع عنهم بلاغ
const skipCooldown = new Map(); // "sidA|sidB" -> وقت الـ Skip
const reportCount = new Map();  // sid -> عدد البلاغات
const lastSeen = new Map();     // sid -> آخر مرة كان متصل (للأصدقاء بس)
const watchers = new Map();     // sid -> Set<Client> اللي بيتابعوا ظهوره
const pausedRooms = new Map();  // sid -> { room, side, timer } — غرفة مستنية صاحبها يرجع
const resumeWait = new Map();   // token -> { client, timer } — لمّ الاتنين بعد restart
const reports = [];             // آخر البلاغات (في الذاكرة بس)

/* عدّادات لوحة المالك — أرقام مجمّعة بس، مفيش أي حاجة عن شخص بعينه */
const ownerCounters = {
  day: new Date().toISOString().slice(0, 10),
  chatsToday: 0,
  chatsTotal: 0,
  reportsTotal: 0,
};

function countChat() {
  const day = new Date().toISOString().slice(0, 10);
  if (day !== ownerCounters.day) {
    ownerCounters.day = day;
    ownerCounters.chatsToday = 0;
  }
  ownerCounters.chatsToday += 1;
  ownerCounters.chatsTotal += 1;
}
const reportsAgainst = new Map(); // sid -> Map<reporterSid, وقت>
const autoBlocked = new Map();  // sid -> لحد امتى محجوب

/* رسايل بتستنى لصاحبك — في الذاكرة بس، ومبتعيش بعد إعادة التشغيل */
const friendNotes = new Map();   // sid -> [{ id, from, at, text }]
const NOTE_MAX = 10;             // أقصى عدد رسايل مستنية لأي شخص
const NOTE_TEXT_MAX = 280;
const NOTE_TTL_MS = 24 * 60 * 60 * 1000;

/* إشعارات الموبايل: مفاتيح VAPID بتتولد مع كل تشغيل، والاشتراكات في الذاكرة.
   يعني بعد أي إعادة تشغيل لازم الصفحة تتفتح تاني عشان تسجّل نفسها. */
let webpush = null;
let pushError = null;
try { webpush = require('web-push'); } catch (err) { webpush = null; pushError = String(err && err.message ? err.message : err).slice(0, 200); }
let vapidKeys = null;
let vapidStable = false;
if (webpush) {
  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (envPub && envPriv) {
    vapidKeys = { publicKey: envPub, privateKey: envPriv };
    vapidStable = true;
  } else {
    // مفيش مفاتيح في البيئة: بنولّد كل مرة، وده معناه إن الاشتراكات بتموت مع كل نشر
    vapidKeys = webpush.generateVAPIDKeys();
    vapidStable = false;
    console.log('[push] no VAPID keys in env — generated a temporary pair; set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to keep subscriptions alive across deploys');
  }
  try {
    webpush.setVapidDetails('mailto:owner@stranger-chat.local', vapidKeys.publicKey, vapidKeys.privateKey);
  } catch (err) {
    console.log('[push] setVapidDetails failed', err && err.message);
    webpush = null;
  }
}
const pushSubs = new Map();   // sid -> subscription

function pushTo(sid, payload) {
  if (!webpush || !sid) return Promise.resolve({ ok: false, error: 'push_off' });
  const sub = pushSubs.get(sid);
  if (!sub) return Promise.resolve({ ok: false, error: 'no_subscription' });
  return webpush.sendNotification(sub, JSON.stringify(payload)).then((res) => {
    console.log('[push] sent', sid.slice(0, 6), res && res.statusCode);
    return { ok: true, statusCode: res && res.statusCode };
  }).catch((err) => {
    const code = err && err.statusCode;
    console.log('[push] failed', sid.slice(0, 6), code || (err && err.message));
    if (code === 404 || code === 410) {
      pushSubs.delete(sid);
      console.log('[push] dropped dead subscription', sid.slice(0, 6), code);
    }
    return { ok: false, statusCode: code || null, error: String((err && err.message) || err).slice(0, 120) };
  });
}
let nextNoteId = 1;

function pruneNotes(sid) {
  const list = friendNotes.get(sid);
  if (!list) return [];
  const alive = list.filter((n) => Date.now() - n.at < NOTE_TTL_MS);
  if (alive.length) friendNotes.set(sid, alive); else friendNotes.delete(sid);
  return alive;
}

function saveNote(toSid, fromSid, text) {
  const list = pruneNotes(toSid);
  const note = { id: 'n' + nextNoteId++, from: fromSid, at: Date.now(), text };
  list.push(note);
  while (list.length > NOTE_MAX) list.shift();
  friendNotes.set(toSid, list);
  return { note, count: list.length };
}

const REPORT_LOG_MAX = 200;
const AUTO_BLOCK_REPORTS = 3;                     // ٣ أشخاص مختلفين
const AUTO_BLOCK_WINDOW_MS = 24 * 60 * 60 * 1000;
const LAST_SEEN_MAX = 20000;

let nextClientId = 1;
let nextRoomId = 1;

class Client {
  constructor(conn, ip) {
    this.conn = conn;
    this.id = nextClientId++;
    this.ip = ip || '';          // بيفضل على السيرفر، مبيتبعتش لأي حد
    this.country = null;         // ISO code أو null
    this.countryPromise = countryForConnection(this.ip);
    this.shareCountry = true;    // من الإعدادات: بيشوفوا بلده ولا لأ
    this.prefs = { lang: 'any', interests: [], country: null };
    this.sid = null;
    this.room = null;
    this.status = 'idle';        // idle | waiting | chatting
    this.sentAt = [];
    this.lastTypingAt = 0;
    this.waitTimer = null;
  }

  send(obj) {
    this.conn.send(JSON.stringify(obj));
  }

  get label() {
    return 'c' + this.id;
  }
}

const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

function sanitizeSid(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(value) ? value : null;
}

function sidInUse(sid) {
  const c = bySid.get(sid);
  return Boolean(c && c.conn.open);
}

/*
  الإحصائيات: أي تغيير في العدد كان بيتبعت لكل واحد متصل على طول، فكل دخول
  أو خروج كان بيكلّف قد كل المتصلين. دلوقتي التغييرات بتتلم في نافذة صغيرة
  وبتتبعت مرة واحدة بالأرقام النهائية — نفس الأرقام اللي الشاشة بتوريها.
*/
const STATS_COALESCE_MS = 150;
let statsTimer = null;
let statsSent = { online: -1, waiting: -1 };

function broadcastStats() {
  if (statsTimer) return;
  statsTimer = setTimeout(flushStats, STATS_COALESCE_MS);
  if (statsTimer.unref) statsTimer.unref();
}

function flushStats() {
  statsTimer = null;
  let waiting = 0;
  for (const c of clients.values()) if (c.status === 'waiting') waiting++;
  const online = clients.size;
  if (online === statsSent.online && waiting === statsSent.waiting) return;
  statsSent = { online, waiting };
  const payload = { t: 'stats', online, waiting };
  for (const c of clients.values()) c.send(payload);
}

/* ------------------------------------------------------------------ */
/* المطابقة                                                            */
/* ------------------------------------------------------------------ */

function recentSkip(a, b) {
  const at = skipCooldown.get(pairKey(a, b));
  if (!at) return false;
  if (Date.now() - at > SKIP_COOLDOWN_MS) {
    skipCooldown.delete(pairKey(a, b));
    return false;
  }
  return true;
}

const LANGS = ['any', 'en', 'ar', 'fr', 'es', 'de', 'tr', 'hi'];
const INTERESTS = ['football', 'music', 'games', 'movies', 'study', 'travel', 'art', 'tech'];

function cleanPrefs(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const lang = LANGS.includes(p.lang) ? p.lang : 'any';
  const interests = Array.isArray(p.interests)
    ? p.interests.filter((i) => INTERESTS.includes(i)).slice(0, 8)
    : [];
  // بلد معيّن يختاره العميل من الإعدادات: كود ISO بس، أو null يعني أي حد
  const country = typeof p.country === 'string' && /^[A-Z]{2}$/.test(p.country.trim().toUpperCase())
    ? p.country.trim().toUpperCase()
    : null;
  return { lang, interests, country };
}

/** بلد اللي بيدور على حد: لو حد طالب بلد، التاني لازم يكون منها فعلًا. */
function countryOk(a, b) {
  const wa = (a.prefs && a.prefs.country) || null;
  const wb = (b.prefs && b.prefs.country) || null;
  if (wa && b.country !== wa) return false;
  if (wb && a.country !== wb) return false;
  return true;
}

/** نتيجة التوافق: -1 يعني لغة مختلفة تمامًا (مش بنطابقهم)، وأعلى أحسن. */
function prefsScore(a, b) {
  const pa = a.prefs || { lang: 'any', interests: [] };
  const pb = b.prefs || { lang: 'any', interests: [] };
  let score = 0;
  if (pa.lang === pb.lang) score += 3;
  else if (pa.lang === 'any' || pb.lang === 'any') score += 1;
  else return -1;

  const ib = new Set(pb.interests);
  let shared = 0;
  for (const i of pa.interests) if (ib.has(i)) shared++;
  return score + Math.min(shared, 3);
}

function sharedInterests(a, b) {
  const ib = new Set((b.prefs && b.prefs.interests) || []);
  return ((a.prefs && a.prefs.interests) || []).filter((i) => ib.has(i));
}

/** بيدخّل العميل في الطابور. لو فيه حد مستني، بيتطابقوا على طول. */
function enqueue(client) {
  if (!client.sid || !client.conn.open) return;
  if (client.status === 'chatting' || client.status === 'waiting') return;
  if (isBanned(client.sid)) {
    client.send({ t: 'banned' });
    return;
  }

  client.status = 'waiting';
  client.waitingSince = Date.now();
  queue.push(client);

  clearTimeout(client.waitTimer);
  client.waitTimer = setTimeout(() => {
    if (client.status === 'waiting') {
      removeFromQueue(client);
      client.status = 'idle';
      client.send({ t: 'timeout' });
      broadcastStats();
    }
  }, MAX_WAIT_MS);

  tryMatch(client);

  // لو لسه مستني، نبلغه إنه في الطابور
  if (client.status === 'waiting') {
    client.send({ t: 'waiting', online: clients.size, waiting: countWaiting() });
  }
  broadcastStats();
}

function countWaiting() {
  let n = 0;
  for (const c of clients.values()) if (c.status === 'waiting') n++;
  return n;
}

function removeFromQueue(client) {
  const i = queue.indexOf(client);
  if (i !== -1) queue.splice(i, 1);
  clearTimeout(client.waitTimer);
  client.waitTimer = null;
}

function usablePair(a, b) {
  return Boolean(
    a.sid && b.sid && a.sid !== b.sid
    && !blockedPairs.has(pairKey(a.sid, b.sid))
    && !recentSkip(a.sid, b.sid),
  );
}

/**
 * أحسن شريك لعميل واحد: لفة واحدة على الطابور.
 * قبل كده كنا بنقارن كل واحد بكل واحد (n×n) مع كل دخول، وده اللي كان بيجمّد
 * السيرفر لما الطابور يكبر. الاختيار نفسه لسه بنفس الدرجات: اللغة أهم،
 * وبعدها الاهتمامات المشتركة (بحد أقصى 3).
 */
function findBestPartner(client) {
  let best = null;
  let bestScore = 0;
  for (const other of queue) {
    if (other === client) continue;
    if (!other.conn.open || other.status !== 'waiting') continue;
    if (!usablePair(client, other)) continue;
    if (!countryOk(client, other)) continue;
    const score = prefsScore(client, other);
    if (score > bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

/** أول واحد ينفع من غير ما نبص على اللغة ولا الاهتمامات (زمن الانتظار). */
function findAnyPartner(client) {
  for (const other of queue) {
    if (other === client) continue;
    if (!other.conn.open || other.status !== 'waiting') continue;
    if (!usablePair(client, other)) continue;
    if (!countryOk(client, other)) continue;
    return other;
  }
  return null;
}

function pruneQueue() {
  for (let i = queue.length - 1; i >= 0; i--) {
    const c = queue[i];
    if (!c.conn.open || c.status !== 'waiting') queue.splice(i, 1);
  }
}

function pairUp(first, second) {
  // اللي دخل الطابور الأول يفضل 'a' زي الأول، عشان ترتيب الطرفين ميتغيرش
  const i1 = queue.indexOf(first);
  const i2 = queue.indexOf(second);
  const a = i2 === -1 || (i1 !== -1 && i1 < i2) ? first : second;
  const b = a === first ? second : first;
  const i = queue.indexOf(a);
  if (i !== -1) queue.splice(i, 1);
  const j = queue.indexOf(b);
  if (j !== -1) queue.splice(j, 1);
  clearTimeout(a.waitTimer);
  clearTimeout(b.waitTimer);
  a.waitTimer = b.waitTimer = null;
  openRoom(a, b);
}

/**
 * بيدوّر على شريك: الأول للعميل الجديد (أو للي إحنا عايزين نشغله)، وبعدين
 * للي مستني من الأول لو عدّى عليه 20 ثانية من غير توافق.
 * كل محاولة لفة واحدة على الطابور، مش n×n.
 */
function tryMatch(preferred) {
  pruneQueue();
  if (queue.length < 2) return;

  let seed = preferred && preferred.status === 'waiting' && queue.includes(preferred)
    ? preferred
    : queue[0];

  // سقف للمطابقات في الحدث الواحد، عشان الشغل يفضل محدود
  for (let round = 0; round < 8 && queue.length > 1; round += 1) {
    let partner = findBestPartner(seed);

    if (!partner) {
      const head = queue[0];
      const waited = head && Date.now() - (head.waitingSince || 0) > PREF_FALLBACK_MS;
      if (!waited) return;
      partner = findAnyPartner(seed);
      if (!partner && head && head !== seed) {
        seed = head;
        partner = findAnyPartner(seed);
      }
    }

    if (!partner) return;
    pairUp(seed, partner);
    seed = queue[0];
  }
}

function openRoom(a, b, isFriend, opts = {}) {
  countChat();
  const room = {
    id: nextRoomId++,
    token: opts.token || crypto.randomUUID(),
    a,
    b,
    openedAt: Date.now(),
    game: null,
    friend: Boolean(isFriend),
    offers: { a: false, b: false },
    msgs: [],      // { id, side, kind, value, reactions:{a,b} } — في الذاكرة بس
    msgSeq: 0,
    recentIce: [], // آخر أسئلة اتسألت في الغرفة، عشان ميتكررش السؤال
  };
  a.room = room;
  b.room = room;
  a.status = b.status = 'chatting';

  // كل واحد بياخد بلد التاني (كود ISO بس — مفيش IP).
  // الـ sid بيتبعت بس في شات الأصدقاء، عشان الاتنين يعرفوا يكلموا بعض تاني.
  const peerFor = (other, withSid) => ({
    country: other.shareCountry === false ? null : (other.country || null),
    hidden: other.shareCountry === false,
    ...(withSid && other.sid ? { sid: other.sid } : {}),
  });
  const shared = sharedInterests(a, b);
  const resumed = opts.resumed === true;
  a.send({ t: 'matched', room: room.id, token: room.token, you: 'a', friend: room.friend, peer: peerFor(b, room.friend), shared, resumed });
  b.send({ t: 'matched', room: room.id, token: room.token, you: 'b', friend: room.friend, peer: peerFor(a, room.friend), shared, resumed });
}


/* ------------------------------------------------------------------ */
/* الحضور: مين أونلاين، وآخر ظهور — للأصدقاء اللي عندهم الـ sid بس     */
/* ------------------------------------------------------------------ */

function noteLastSeen(sid) {
  if (!sid) return;
  lastSeen.set(sid, Date.now());
  if (lastSeen.size > LAST_SEEN_MAX) lastSeen.delete(lastSeen.keys().next().value);
}

function presenceOf(sid) {
  const c = bySid.get(sid);
  if (c && c.conn.open && !c.invisible) return { online: true, lastSeen: null, hidden: false };
  if (c && c.invisible) return { online: false, lastSeen: null, hidden: true };
  return { online: false, lastSeen: lastSeen.get(sid) || null, hidden: false };
}

/** بنعيد بناء قائمة المتابعين لعميل واحد بس (مش لكل المتصلين). */
function setWatch(client, list) {
  if (client.watch) {
    for (const sid of client.watch) {
      const set = watchers.get(sid);
      if (!set) continue;
      set.delete(client);
      if (!set.size) watchers.delete(sid);
    }
  }
  client.watch = new Set(list);
  for (const sid of client.watch) {
    let set = watchers.get(sid);
    if (!set) {
      set = new Set();
      watchers.set(sid, set);
    }
    set.add(client);
  }
}

/** بيبلّغ بس اللي بيتابعوا الـ sid ده، مش كل المتصلين. */
function notifyWatchers(sid) {
  if (!sid) return;
  const set = watchers.get(sid);
  if (!set || !set.size) return;
  const status = presenceOf(sid);
  for (const c of set) c.send({ t: 'friends_status', status: { [sid]: status } });
}

function dropWatcher(client) {
  if (!client.watch) return;
  for (const sid of client.watch) {
    const set = watchers.get(sid);
    if (!set) continue;
    set.delete(client);
    if (!set.size) watchers.delete(sid);
  }
  client.watch = new Set();
}

/* ------------------------------------------------------------------ */
/* الرياكشنز: الرد على رسالة معينة بإيموجي واحد بس من كل طرف            */
/* ------------------------------------------------------------------ */

/** بيسجّل رسالة في ذاكرة الغرفة ويرجّعها بـ id ثابت للطرفين. */
/** بيتأكد إن اللي جاي صورة فعلًا من أول بايتات الملف، مش مجرد اسم. */
function looksLikeImage(buf, kind) {
  if (buf.length < 12) return false;
  if (kind === 'jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (kind === 'png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (kind === 'gif') return buf.subarray(0, 3).toString('ascii') === 'GIF';
  if (kind === 'webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

function roomMessage(room, side, kind, value) {
  const entry = { id: 'm' + (++room.msgSeq), side, kind, value, reactions: { a: null, b: null } };
  room.msgs.push(entry);
  if (room.msgs.length > MAX_ROOM_MSGS) room.msgs.shift();
  return entry;
}

/** الرياكشنز اللي الطرف ده يشوفها: إيموجي + العدد + إذا كان هو اللي حطها. */
function reactionView(entry, side) {
  const counts = new Map();
  for (const s of ['a', 'b']) {
    const emoji = entry.reactions[s];
    if (emoji) counts.set(emoji, (counts.get(emoji) || 0) + 1);
  }
  return REACTIONS.filter((e) => counts.has(e)).map((e) => ({
    e,
    n: counts.get(e),
    mine: entry.reactions[side] === e,
  }));
}

function sendReactions(room, entry) {
  room.a.send({ t: 'react', id: entry.id, reactions: reactionView(entry, 'a') });
  room.b.send({ t: 'react', id: entry.id, reactions: reactionView(entry, 'b') });
}

/** غرفة مباشرة بين صاحبين (الاتنين لازم يكونوا فاضيين). */
function pairFriends(a, b) {
  if (!a || !b || !a.conn.open || !b.conn.open) return false;
  if (a.status === 'chatting' || b.status === 'chatting') return false;
  removeFromQueue(a);
  removeFromQueue(b);
  a.status = b.status = 'idle';
  openRoom(a, b, true);
  broadcastStats();
  return true;
}

/**
 * بلاغ: بيتسجل، وبيتبعت للسجل بتاع الاستضافة، ولو ٣ أشخاص مختلفين بلّغوا عن نفس
 * الشخص في ٢٤ ساعة بيتحجب أوتوماتيك.
 */
function noteReport(reporter, target, reason) {
  const at = Date.now();
  const entry = {
    at,
    reason: String(reason || '').slice(0, 40),
    from: reporter && reporter.sid ? reporter.sid.slice(0, 6) : null,
    about: target && target.sid ? target.sid.slice(0, 6) : null,
    country: target ? (target.country || null) : null,
  };
  reports.push(entry);
  ownerCounters.reportsTotal += 1;
  if (reports.length > REPORT_LOG_MAX) reports.shift();
  console.log('[report]', JSON.stringify(entry));

  if (!target || !target.sid || !reporter || !reporter.sid) return;
  let by = reportsAgainst.get(target.sid);
  if (!by) {
    by = new Map();
    reportsAgainst.set(target.sid, by);
  }
  by.set(reporter.sid, at);
  for (const [sid, when] of by) {
    if (at - when > AUTO_BLOCK_WINDOW_MS) by.delete(sid);
  }
  if (by.size >= AUTO_BLOCK_REPORTS) {
    autoBlocked.set(target.sid, at + AUTO_BLOCK_WINDOW_MS);
    console.log('[auto-block]', target.sid.slice(0, 6), 'distinct reports', by.size);
    target.send({ t: 'banned' });
    if (target.room) closeRoom(target.room, target, 'blocked');
    target.status = 'idle';
    broadcastStats();
  }
}

function isBanned(sid) {
  if (!sid) return false;
  const until = autoBlocked.get(sid);
  if (!until) return false;
  if (Date.now() > until) {
    autoBlocked.delete(sid);
    return false;
  }
  return true;
}

function closeRoom(room, leaver, reason) {
  const other = room.a === leaver ? room.b : room.a;
  // ممكن يكون طرف من الاتنين مش موجود (اتصال قطع ومستني مهلة)، فبنمشي بأمان
  for (const side of [room.a, room.b]) {
    if (side) side.room = null;
  }
  room.a = null;
  room.b = null;
  room.game = null;
  if (leaver && leaver.status === 'chatting') leaver.status = 'idle';
  if (other) {
    if (other.status === 'chatting') other.status = 'idle';
    other.send({ t: 'peer_left', reason });
  }
  return other;
}

/* ------------------------------------------------------------------ */
/* الألعاب                                                             */
/* ------------------------------------------------------------------ */

function gameView(room, side) {
  const g = room.game;
  if (!g) return { t: 'game', game: null };
  const other = side === 'a' ? 'b' : 'a';
  const spec = GAMES[g.type];
  return {
    t: 'game',
    game: g.type,
    you: side,
    status: g.status,                 // invited | playing
    invitedByMe: g.invitedBy === side,
    score: { me: g.score[side], them: g.score[other] },
    round: g.rounds,
    state: g.state ? spec.view(g.state, side) : null,
  };
}

function sendGame(room) {
  room.a.send(gameView(room, 'a'));
  room.b.send(gameView(room, 'b'));
}

// مين كسب الجولة دي (لو خلصت)
const ROUND_WINNER = {
  ttt: (s) => s.winner,
  c4: (s) => s.winner,
  rps: (s) => s.result,
  wyr: () => null,
  tot: () => null,
  truths: (s) => s.winner,
  q20: (s) => s.winner,
  emoji: () => null,
  dots: (s) => s.winner,
  battle: (s) => s.winner,
  pairs: (s) => s.winner,
  hunt: (s) => s.winner,
  pulse: (s) => s.winner,
  pour: (s) => s.winner,
  quick: (s) => s.winner,
  clock: (s) => s.winner,
  halves: (s) => s.winner,
  dodge: (s) => s.winner,
  flash: (s) => s.winner,
  bounce: (s) => s.winner,
};

function handleGame(client, msg) {
  const room = client.room;
  if (!room) return;

  const side = room.a === client ? 'a' : 'b';
  const otherSide = side === 'a' ? 'b' : 'a';
  const other = room[otherSide];
  const name = typeof msg.game === 'string' ? msg.game : null;
  const action = typeof msg.action === 'string' ? msg.action : '';
  const g = room.game;

  if (action === 'end' || name === null) {
    if (g) {
      room.game = null;
      sendGame(room);
    }
    return;
  }

  if (action === 'invite') {
    if (!isGame(name)) return;
    if (g && g.status === 'invited') {
      client.send({ t: 'notice', code: 'game_invite_pending' });
      return;
    }
    room.game = {
      type: name,
      status: 'invited',
      invitedBy: side,
      score: { a: 0, b: 0 },
      rounds: 0,
      state: null,
      scored: false,
      lastMoveAt: Date.now(),
    };
    sendGame(room);
    return;
  }

  if (action === 'accept') {
    if (!g || g.status !== 'invited' || g.invitedBy === side) return;
    g.status = 'playing';
    g.rounds = 1;
    g.state = GAMES[g.type].create(g.rounds, g.invitedBy);
    g.scored = false;
    g.lastMoveAt = Date.now();
    sendGame(room);
    return;
  }

  if (action === 'decline') {
    if (!g || g.status !== 'invited' || g.invitedBy === side) return;
    const inviter = room[g.invitedBy];
    room.game = null;
    inviter.send({ t: 'game_declined', game: g.type });
    sendGame(room);
    return;
  }

  if (action === 'rematch') {
    if (!g || g.status !== 'playing') return;
    g.rounds += 1;
    g.state = GAMES[g.type].create(g.rounds, g.invitedBy);
    g.scored = false;
    g.lastMoveAt = Date.now();
    sendGame(room);
    return;
  }

  if (!g || g.status !== 'playing' || g.type !== name) return;

  const spec = GAMES[name];
  const result = spec.act(g.state, side, action, msg);
  if (result && result.error) {
    client.send({ t: 'notice', code: 'game_' + result.error });
    return;
  }
  g.lastMoveAt = Date.now();

  // "قصة الإيموجي" لما تخلص تقدر تتبعت للشات كرسالة عادية
  if (result && result.share) {
    const entry = roomMessage(room, side, 'text', result.share);
    room.a.send({ t: 'msg', id: entry.id, text: result.share, mine: room.a === client });
    room.b.send({ t: 'msg', id: entry.id, text: result.share, mine: room.b === client });
  }

  const winner = ROUND_WINNER[name](g.state);
  if (winner) {
    if (!g.scored) {
      g.scored = true;
      if (winner === 'a' || winner === 'b') g.score[winner] += 1;
    }
  } else {
    g.scored = false;
  }

  sendGame(room);
}

/* ------------------------------------------------------------------ */
/* أوامر العميل                                                        */
/* ------------------------------------------------------------------ */

function bumpRate(client) {
  const now = Date.now();
  client.sentAt = client.sentAt.filter((t) => now - t < 5000);
  if (client.sentAt.length >= 8) return false;        // دفعة سريعة
  client.sentMinute = (client.sentMinute || []).filter((t) => now - t < 60000);
  if (client.sentMinute.length >= 30) return false;   // ٣٠ في الدقيقة كحد أقصى
  client.sentAt.push(now);
  client.sentMinute.push(now);
  return true;
}

async function handleMessage(client, raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }
  if (!msg || typeof msg.t !== 'string') return;

  switch (msg.t) {
    case 'hello': {
      client.prefs = cleanPrefs(msg.prefs);
      client.shareCountry = msg.shareCountry !== false;
      const wanted = sanitizeSid(msg.sid);
      const sid = wanted && !sidInUse(wanted) ? wanted : crypto.randomUUID().replace(/-/g, '');
      client.sid = sid;
      client.invisible = msg.presence === false;
      bySid.set(sid, client);
      notifyWatchers(sid);

      // بلد الاتصال: بنستنى نتيجة اللوكأب (بحد أقصى ~1.2 ثانية) قبل المطابقة
      // عشان الطرف التاني يشوف العلم من أول لحظة.
      if (!client.country) {
        try {
          client.country = await client.countryPromise;
        } catch {
          client.country = null;
        }
      }
      if (!client.conn.open) return;

      client.send({ t: 'hello', sid, country: client.country || null, stickers: stickerCatalog(), ice: icebreakers.catalog() });
      client.send({ t: 'stats', online: clients.size, waiting: countWaiting() });

      // رسايل مستنية من صحابه وهو مش موجود
      const pendingNotes = pruneNotes(sid);
      if (pendingNotes.length) client.send({ t: 'friend_notes', notes: pendingNotes });

      // رجع بنفس الـ sid وله غرفة مستنية؟ يفضل مع نفس الشخص.
      if (reattachRoom(client)) break;

      // مطابقة أوتوماتيك: مفيش زرار Start.
      // auto:false يعني العميل عايز يفضل في اللاندنج لحد ما يدوس Start.
      if (msg.auto !== false) enqueue(client);
      break;
    }

    case 'resume': {
      // بعد restart السيرفر بيفقد الغرف، فالاتنين بيبعتوا نفس التوكن وبنلمهم تاني.
      const token = typeof msg.token === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(msg.token) ? msg.token : null;
      if (!token || client.room || client.status === 'waiting') break;
      const waiting = resumeWait.get(token);
      if (waiting && waiting.client !== client && waiting.client.conn.open) {
        clearTimeout(waiting.timer);
        resumeWait.delete(token);
        openRoom(waiting.client, client, false, { resumed: true, token });
        break;
      }
      if (waiting && waiting.client === client) break;
      const timer = setTimeout(() => {
        const entry = resumeWait.get(token);
        if (entry && entry.client === client) {
          resumeWait.delete(token);
          client.send({ t: 'resume_failed' });
        }
      }, RESUME_WAIT_MS);
      if (timer.unref) timer.unref();
      resumeWait.set(token, { client, timer });
      client.send({ t: 'resume_waiting' });
      break;
    }

    case 'prefs': {
      const before = client.shareCountry;
      if (msg.prefs) client.prefs = cleanPrefs(msg.prefs);
      if (msg.shareCountry !== undefined) client.shareCountry = msg.shareCountry !== false;
      // لو غيّر «هوّن بلدي» وهو في شات، الطرف التاني لازم يشوف التغيير على طول
      if (client.room && before !== client.shareCountry) {
        const other = client.room.a === client ? client.room.b : client.room.a;
        other.send({
          t: 'peer_country',
          country: client.shareCountry ? (client.country || null) : null,
          hidden: !client.shareCountry,
        });
      }
      if (client.status === 'waiting') tryMatch();
      break;
    }

    case 'start':
      // سايبينها للتوافق: بترجّعك الطابور لو مش فيه
      if (msg.prefs) client.prefs = cleanPrefs(msg.prefs);
      enqueue(client);
      break;

    case 'cancel':
      if (client.status === 'waiting') {
        removeFromQueue(client);
        client.status = 'idle';
        client.send({ t: 'idle' });
        broadcastStats();
      }
      break;

    case 'msg': {
      if (client.status !== 'chatting' || !client.room) return;
      const text = String(msg.text == null ? '' : msg.text).replace(/\s+/g, ' ').trim();
      if (!text) return;
      if (text.length > MAX_TEXT) {
        client.send({ t: 'notice', code: 'too_long' });
        return;
      }
      if (!bumpRate(client)) {
        client.send({ t: 'notice', code: 'slow_down' });
        return;
      }

      const verdict = inspectMessage(text);
      if (!verdict.ok) {
        client.send({ t: 'blocked', reason: verdict.reason });
        return;
      }

      const room = client.room;
      const side = room.a === client ? 'a' : 'b';
      const other = room.a === client ? room.b : room.a;
      const entry = roomMessage(room, side, 'text', text);
      client.send({ t: 'msg', id: entry.id, text, mine: true });
      other.send({ t: 'msg', id: entry.id, text, mine: false });
      break;
    }

    case 'sticker': {
      if (client.status !== 'chatting' || !client.room) return;
      const sticker = getSticker(msg.id);
      if (!sticker) return;
      if (!bumpRate(client)) {
        client.send({ t: 'notice', code: 'slow_down' });
        return;
      }
      const room = client.room;
      const side = room.a === client ? 'a' : 'b';
      const other = room.a === client ? room.b : room.a;
      const entry = roomMessage(room, side, 'sticker', sticker.emoji);
      client.send({ t: 'sticker', id: entry.id, sticker: sticker.id, emoji: sticker.emoji, mine: true });
      other.send({ t: 'sticker', id: entry.id, sticker: sticker.id, emoji: sticker.emoji, mine: false });
      break;
    }

    case 'image': {
      if (client.status !== 'chatting' || !client.room) return;
      const room = client.room;

      // الصور بتعدي في الذاكرة بس: مش بتتكتب على ديسك ولا بتتحفظ، وبتختفي مع الغرفة
      const data = typeof msg.data === 'string' ? msg.data : '';
      const match = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(data);
      if (!match) {
        client.send({ t: 'blocked', reason: 'image_type' });
        return;
      }

      const bytes = Buffer.from(match[2], 'base64');
      if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
        client.send({ t: 'blocked', reason: 'image_big' });
        return;
      }
      if (!looksLikeImage(bytes, match[1])) {
        client.send({ t: 'blocked', reason: 'image_type' });
        return;
      }

      const now = Date.now();
      if (now - (client.lastImageAt || 0) < IMAGE_GAP_MS) {
        client.send({ t: 'notice', code: 'image_slow' });
        return;
      }
      if ((room.imageCount || 0) >= MAX_IMAGES_PER_ROOM
        || (room.imageBytes || 0) + bytes.length > MAX_ROOM_IMAGE_BYTES) {
        client.send({ t: 'notice', code: 'image_limit' });
        return;
      }

      client.lastImageAt = now;
      room.imageCount = (room.imageCount || 0) + 1;
      room.imageBytes = (room.imageBytes || 0) + bytes.length;

      const side = room.a === client ? 'a' : 'b';
      const other = room.a === client ? room.b : room.a;
      // بنسجّل الرسالة بالـ id بس: الصورة نفسها بتوصل للطرفين وخلاص،
      // ومفيش داعي تفضل قاعدة في ذاكرة الغرفة (كانت بتوصل 6 ميجا للغرفة).
      const entry = roomMessage(room, side, 'image', null);
      client.send({ t: 'image', id: entry.id, data, mine: true });
      other.send({ t: 'image', id: entry.id, data, mine: false });
      break;
    }

    case 'react': {
      if (client.status !== 'chatting' || !client.room) return;
      const room = client.room;
      const side = room.a === client ? 'a' : 'b';
      const entry = room.msgs.find((m) => m.id === msg.id);
      if (!entry) return;

      // null يعني شيل رياكشنك؛ أي إيموجي تاني لازم يكون من القائمة
      const emoji = msg.emoji === null ? null : String(msg.emoji || '');
      if (emoji !== null && !REACTION_SET.has(emoji)) return;
      if (!bumpRate(client)) {
        client.send({ t: 'notice', code: 'slow_down' });
        return;
      }

      entry.reactions[side] = entry.reactions[side] === emoji ? null : emoji;
      sendReactions(room, entry);
      break;
    }

    case 'ice': {
      if (client.status !== 'chatting' || !client.room) return;
      const room = client.room;
      const other = room.a === client ? room.b : room.a;
      const action = typeof msg.action === 'string' ? msg.action : 'next';

      if (action === 'next') {
        // معاينة بس، مش رسالة في الشات: ليها ليميت خفيف لوحدها
        const now = Date.now();
        if (now - (client.lastIceAt || 0) < 250) return;
        client.lastIceAt = now;
        const q = icebreakers.pickQuestion(msg.category, room.recentIce);
        client.send({ t: 'ice_preview', q, categories: icebreakers.catalog() });
        return;
      }

      if (action === 'send') {
        const q = icebreakers.getQuestion(typeof msg.id === 'string' ? msg.id : '');
        if (!q) return;
        if (!bumpRate(client)) {
          client.send({ t: 'notice', code: 'slow_down' });
          return;
        }
        room.recentIce.push(q.id);
        if (room.recentIce.length > 40) room.recentIce.shift();
        client.send({ t: 'ice', q, mine: true });
        other.send({ t: 'ice', q, mine: false });
        return;
      }
      break;
    }

    case 'friends_watch': {
      const list = Array.isArray(msg.sids) ? msg.sids : [];
      setWatch(client, list.map(sanitizeSid).filter(Boolean).slice(0, 200));
      const status = {};
      for (const sid of client.watch) status[sid] = presenceOf(sid);
      client.send({ t: 'friends_status', status });
      break;
    }

    case 'presence': {
      client.invisible = msg.visible === false;
      if (client.sid) notifyWatchers(client.sid);
      break;
    }

    case 'typing': {
      if (client.status !== 'chatting' || !client.room) return;
      const now = Date.now();
      if (now - (client.lastTypingAt || 0) < TYPING_GAP_MS) return;
      client.lastTypingAt = now;
      const room = client.room;
      const other = room.a === client ? room.b : room.a;
      other.send({ t: 'typing' });
      break;
    }

    case 'game':
      handleGame(client, msg);
      break;

    case 'friend_offer': {
      // "خليك على تواصل": لو الاتنين داسوا، الاتنين بياخدوا sid التاني
      const room = client.room;
      if (!room) return;
      const side = room.a === client ? 'a' : 'b';
      const other = room.a === client ? room.b : room.a;
      room.offers[side] = true;
      if (room.offers.a && room.offers.b) {
        room.a.send({ t: 'friend_ok', peer: { sid: room.b.sid, country: room.b.shareCountry === false ? null : (room.b.country || null) } });
        room.b.send({ t: 'friend_ok', peer: { sid: room.a.sid, country: room.a.shareCountry === false ? null : (room.a.country || null) } });
      } else {
        client.send({ t: 'friend_offer_sent' });
        other.send({ t: 'friend_offer' });
      }
      break;
    }

    case 'friend_ping': {
      const target = bySid.get(sanitizeSid(msg.sid));
      if (!target || target === client || !target.conn.open) {
        client.send({ t: 'friend_error', code: 'offline' });
        return;
      }
      if (client.status === 'chatting') {
        client.send({ t: 'friend_error', code: 'busy_you' });
        return;
      }
      if (target.status === 'chatting') {
        client.send({ t: 'friend_error', code: 'busy' });
        return;
      }
      target.send({ t: 'friend_ping', from: { sid: client.sid, country: client.shareCountry === false ? null : (client.country || null) } });
      client.send({ t: 'friend_ping_sent', sid: target.sid });
      break;
    }

    case 'friend_accept': {
      const target = bySid.get(sanitizeSid(msg.sid));
      if (!target || target === client || !target.conn.open) {
        client.send({ t: 'friend_error', code: 'offline' });
        return;
      }
      if (!pairFriends(client, target)) {
        client.send({ t: 'friend_error', code: 'busy' });
      }
      break;
    }

    case 'friend_decline': {
      const target = bySid.get(sanitizeSid(msg.sid));
      if (target && target.conn.open) target.send({ t: 'friend_declined' });
      break;
    }

    case 'friend_note': {
      // رسالة لصاحب مش أونلاين: بتتحفظ في الذاكرة وتوصله أول ما يدخل
      const text = String(msg.text == null ? '' : msg.text).replace(/\s+/g, ' ').trim();
      if (!text) return;
      if (text.length > NOTE_TEXT_MAX) {
        client.send({ t: 'notice', code: 'too_long' });
        return;
      }
      const toSid = sanitizeSid(msg.sid);
      if (!toSid || toSid === client.sid) {
        client.send({ t: 'friend_error', code: 'bad_sid' });
        return;
      }
      if (!bumpRate(client)) {
        client.send({ t: 'notice', code: 'slow_down' });
        return;
      }
      const verdict = inspectMessage(text);
      if (!verdict.ok) {
        client.send({ t: 'blocked', reason: verdict.reason });
        return;
      }
      const { note, count } = saveNote(toSid, client.sid, text);
      const targetOnline = Boolean(bySid.get(toSid) && bySid.get(toSid).conn.open);
      if (!targetOnline) {
        pushTo(toSid, {
          title: 'صاحبك سابلك رسالة',
          body: text.slice(0, 90),
          url: '/',
          tag: 'note-' + note.id,
        });
      }
      const target = bySid.get(toSid);
      if (target && target.conn.open) {
        target.send({ t: 'friend_note', id: note.id, text: note.text, at: note.at, from: { sid: client.sid, country: client.showCountry === false ? null : (client.country || null) } });
      }
      client.send({ t: 'friend_note_saved', sid: toSid, count, delivered: Boolean(target && target.conn.open) });
      break;
    }

    case 'skip': {
      if (client.room) {
        const room = client.room;
        const other = room.a === client ? room.b : room.a;
        if (other.sid && client.sid) skipCooldown.set(pairKey(client.sid, other.sid), Date.now());
        closeRoom(room, client, 'skip');
        enqueue(client); // اللي عمل Skip بيرجع الطابور على طول
      } else if (client.status === 'waiting') {
        removeFromQueue(client);
        client.status = 'idle';
        client.send({ t: 'idle' });
      }
      broadcastStats();
      break;
    }

    case 'block': {
      // بلوك من غير بلاغ: بيقفل الشات والاتنين مش هيتقابلوا تاني في الجلسة دي
      const room = client.room;
      if (room) {
        const other = room.a === client ? room.b : room.a;
        if (other.sid && client.sid) {
          blockedPairs.add(pairKey(client.sid, other.sid));
          if (blockedPairs.size > 20000) blockedPairs.delete(blockedPairs.values().next().value);
        }
        closeRoom(room, client, 'blocked');
      }
      client.status = 'idle';
      client.send({ t: 'blocked_done' });
      broadcastStats();
      break;
    }

    case 'report': {
      const reason = String(msg.reason == null ? '' : msg.reason).slice(0, 40);
      if (client.sid) {
        reportCount.set(client.sid, (reportCount.get(client.sid) || 0) + 1);
      }
      if (client.room) {
        const room = client.room;
        const other = room.a === client ? room.b : room.a;
        if (other.sid && client.sid) {
          blockedPairs.add(pairKey(client.sid, other.sid));
          if (blockedPairs.size > 20000) {
            blockedPairs.delete(blockedPairs.values().next().value);
          }
        }
        noteReport(client, other, reason);
        closeRoom(room, client, 'report');
      } else {
        noteReport(client, null, reason);
      }
      client.send({ t: 'reported', reason });
      client.status = 'idle';
      broadcastStats();
      break;
    }

    default:
      break;
  }
}

function onGone(client) {
  const goneSid = client.sid;
  if (goneSid && bySid.get(goneSid) === client) {
    bySid.delete(goneSid);
    noteLastSeen(goneSid);
  }
  removeFromQueue(client);
  dropWatcher(client);
  if (client.room) pauseRoom(client);
  client.status = 'idle';
  broadcastStats();
  if (goneSid) notifyWatchers(goneSid);
}

/**
 * الاتصال قطع والطرف التاني لسه موجود: بنسيب الغرفة مفتوحة شوية بدل ما نقفلها
 * على طول، عشان اللي رجع بنفس الـ sid يلاقي اللي كان بيتكلم معاه.
 */
function pauseRoom(client) {
  const room = client.room;
  const side = room.a === client ? 'a' : 'b';
  const other = side === 'a' ? room.b : room.a;
  const sid = client.sid;
  client.room = null;

  if (!sid || !other || !other.conn.open) {
    client.status = 'idle';
    closeRoom(room, client, 'gone');
    return;
  }

  room[side] = null;
  const entry = { room, side, sid, timer: null };
  entry.timer = setTimeout(() => {
    pausedRooms.delete(sid);
    const left = room.a || room.b;
    room.a = null;
    room.b = null;
    room.game = null;
    if (left) {
      left.room = null;
      if (left.status === 'chatting') left.status = 'idle';
      left.send({ t: 'peer_left', reason: 'gone' });
    }
    broadcastStats();
  }, RECONNECT_GRACE_MS);
  if (entry.timer.unref) entry.timer.unref();
  pausedRooms.set(sid, entry);
  other.send({ t: 'peer_away', seconds: Math.round(RECONNECT_GRACE_MS / 1000) });
}

/** بيرجّع العميل اللي رجع لغرفته لو لسه في وقت السماح. */
function reattachRoom(client) {
  const paused = pausedRooms.get(client.sid);
  if (!paused) return false;
  const room = paused.room;
  const other = room.a || room.b;
  if (!other || !other.conn.open) {
    clearTimeout(paused.timer);
    pausedRooms.delete(client.sid);
    return false;
  }
  clearTimeout(paused.timer);
  pausedRooms.delete(client.sid);
  room[paused.side] = client;
  client.room = room;
  client.status = 'chatting';
  client.send({ t: 'resumed', room: room.id, token: room.token, role: paused.side });
  other.send({ t: 'peer_back' });
  sendGame(room);
  return true;
}

/* ------------------------------------------------------------------ */
/* نبضات: نتأكد إن الاتصال لسه عايش                                     */
/* ------------------------------------------------------------------ */

const GAME_IDLE_MS = 10 * 60 * 1000;

setInterval(() => {
  for (const [conn, client] of clients) {
    if (!conn.alive) {
      conn.destroy();
      clients.delete(conn);
      onGone(client);
      continue;
    }
    conn.alive = false;
    conn.ping();
  }

  // لعبة سايبها الاتنين: بنقفلها بدل ما تفضل معلقة
  for (const client of clients.values()) {
    const room = client.room;
    if (!room || !room.game) continue;
    if (Date.now() - room.game.lastMoveAt < GAME_IDLE_MS) continue;
    room.game = null;
    room.a.send({ t: 'notice', code: 'game_abandoned' });
    room.b.send({ t: 'notice', code: 'game_abandoned' });
    sendGame(room);
  }

  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  for (const [sid, at] of lastSeen) {
    if (at < cutoff) lastSeen.delete(sid);
  }

  broadcastStats();
}, 30000).unref();

if (require.main === module) {
  server.listen(PORT, () => {
    console.log('');
    console.log('  stranger-chat running on http://localhost:' + PORT);
    if (DEMO_COUNTRIES.length) {
      console.log('  demo countries for localhost: ' + DEMO_COUNTRIES.join(', '));
    }
    console.log('  press Ctrl+C to stop');
    console.log('');
  });
}

/* للاختبارات بس: كام حرف رسايل محتجزة في ذاكرة الغرف دلوقتي (قراءة فقط). */
function roomPayloadBytes() {
  let n = 0;
  for (const c of clients.values()) {
    if (!c.room) continue;
    for (const m of c.room.msgs) if (typeof m.value === 'string') n += m.value.length;
  }
  return n;
}

module.exports = { server, lookupCountry, isPrivateIp, clientIp, countryCache, roomPayloadBytes };
