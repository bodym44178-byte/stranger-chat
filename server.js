'use strict';

/**
 * Stranger Chat — سيرفر صغير لموقع دردشة عشوائية.
 *
 * - Node.js بس، من غير أي مكتبات خارجية (الـ WebSocket مكتوب هنا بنفسه).
 * - كل حاجة في الذاكرة: طابور انتظار + غرف. مفيش قاعدة بيانات.
 * - الرسايل بتتبعت وتخلص، مش بتتخزن على السيرفر.
 */

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { inspectMessage } = require('./lib/filter');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_TEXT = 500;        // أقصى طول للرسالة
const MAX_FRAME = 16 * 1024; // أقصى حجم لأي frame جاي من المتصفح
const MAX_WAIT_MS = 10 * 60 * 1000;

/* ------------------------------------------------------------------ */
/* ملفات الموقع                                                        */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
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
      res.end('<!doctype html><meta charset="utf-8"><title>404</title><p>مش موجود / Not found</p>');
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
/* WebSocket بسيط (RFC 6455 — جزء صغير منه بس اللي محتاجينه)           */
/* ------------------------------------------------------------------ */

class WSConnection {
  constructor(socket, onMessage, onClose) {
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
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
    this.buffer = Buffer.concat([this.buffer, chunk]);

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
      if (buf.length < offset + len) return;

      const mask = masked ? buf.subarray(offset - 4, offset) : null;
      const payload = Buffer.from(buf.subarray(offset, offset + len));
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];

      this.buffer = buf.subarray(offset + len);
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
      this.socket.write(Buffer.concat([header, payload]));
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

  const client = new Client(conn);
  clients.set(conn, client);
  broadcastStats();
});

/* ------------------------------------------------------------------ */
/* حالة السيرفر: الطابور والغرف (في الذاكرة بس)                        */
/* ------------------------------------------------------------------ */

const clients = new Map();   // WSConnection -> Client
const queue = [];            // Client[] اللي مستنيين
const blockedPairs = new Set(); // "sidA|sidB" — اللي اتبلع عنهم بلاغ
const reportCount = new Map();  // sid -> عدد البلاغات

let nextClientId = 1;
let nextRoomId = 1;

class Client {
  constructor(conn) {
    this.conn = conn;
    this.id = nextClientId++;
    this.sid = null;
    this.room = null;
    this.status = 'idle'; // idle | waiting | chatting
    this.sentAt = [];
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
  for (const c of clients.values()) {
    if (c.sid === sid) return true;
  }
  return false;
}

function broadcastStats() {
  let waiting = 0;
  for (const c of clients.values()) if (c.status === 'waiting') waiting++;
  const payload = { t: 'stats', online: clients.size, waiting };
  for (const c of clients.values()) c.send(payload);
}

/* ------------------------------------------------------------------ */
/* المطابقة                                                            */
/* ------------------------------------------------------------------ */

function startSearch(client) {
  if (client.status === 'chatting' && client.room) return;

  if (client.status !== 'waiting') {
    client.status = 'waiting';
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
  }

  client.send({ t: 'waiting' });
  tryMatch();
  broadcastStats();
}

function removeFromQueue(client) {
  const i = queue.indexOf(client);
  if (i !== -1) queue.splice(i, 1);
  clearTimeout(client.waitTimer);
  client.waitTimer = null;
}

function tryMatch() {
  // نظّف الطابور من اللي قفل أو مش مستني
  for (let i = queue.length - 1; i >= 0; i--) {
    const c = queue[i];
    if (!c.conn.open || c.status !== 'waiting') queue.splice(i, 1);
  }

  for (let i = 0; i < queue.length; i++) {
    for (let j = i + 1; j < queue.length; j++) {
      const a = queue[i];
      const b = queue[j];
      if (!a.sid || !b.sid) continue;
      if (a.sid === b.sid) continue;
      if (blockedPairs.has(pairKey(a.sid, b.sid))) continue;

      queue.splice(j, 1);
      queue.splice(i, 1);
      clearTimeout(a.waitTimer);
      clearTimeout(b.waitTimer);
      a.waitTimer = b.waitTimer = null;
      openRoom(a, b);
      return tryMatch();
    }
  }
}

function openRoom(a, b) {
  const room = { id: nextRoomId++, a, b, openedAt: Date.now() };
  a.room = room;
  b.room = room;
  a.status = b.status = 'chatting';

  a.send({ t: 'matched', room: room.id });
  b.send({ t: 'matched', room: room.id });
}

function closeRoom(room, leaver, reason) {
  const other = room.a === leaver ? room.b : room.a;
  room.a.room = null;
  room.b.room = null;
  if (leaver.status === 'chatting') leaver.status = 'idle';
  if (other.status === 'chatting') other.status = 'idle';
  other.send({ t: 'peer_left', reason });
  return other;
}

/* ------------------------------------------------------------------ */
/* أوامر العميل                                                        */
/* ------------------------------------------------------------------ */

function handleMessage(client, raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }
  if (!msg || typeof msg.t !== 'string') return;

  switch (msg.t) {
    case 'hello': {
      const wanted = sanitizeSid(msg.sid);
      const sid = wanted && !sidInUse(wanted) ? wanted : crypto.randomUUID().replace(/-/g, '');
      client.sid = sid;
      client.send({ t: 'hello', sid });
      client.send({ t: 'stats', online: clients.size, waiting: queue.length });
      break;
    }

    case 'start':
      if (!client.sid) return;
      startSearch(client);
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

      const now = Date.now();
      client.sentAt = client.sentAt.filter((t) => now - t < 5000);
      if (client.sentAt.length >= 8) {
        client.send({ t: 'notice', code: 'slow_down' });
        return;
      }
      client.sentAt.push(now);

      const verdict = inspectMessage(text);
      if (!verdict.ok) {
        client.send({ t: 'blocked', reason: verdict.reason });
        return;
      }

      const room = client.room;
      const other = room.a === client ? room.b : room.a;
      client.send({ t: 'msg', text, mine: true });
      other.send({ t: 'msg', text, mine: false });
      break;
    }

    case 'skip': {
      if (client.room) {
        const room = client.room;
        closeRoom(room, client, 'skip');
        startSearch(client); // اللي عمل Skip بيدور على حد جديد على طول
      } else if (client.status === 'waiting') {
        removeFromQueue(client);
        client.status = 'idle';
        client.send({ t: 'idle' });
      }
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
        if (other.sid && client.sid) blockedPairs.add(pairKey(client.sid, other.sid));
        closeRoom(room, client, 'report');
        // اللي عمل بلاغ مبيدور على اللي بلغ عنه تاني في نفس الجلسة
        client.blockedWith = client.blockedWith || new Set();
        if (other.sid) client.blockedWith.add(other.sid);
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
  removeFromQueue(client);
  if (client.room) closeRoom(client.room, client, 'gone');
  client.status = 'idle';
  broadcastStats();
}

/* ------------------------------------------------------------------ */
/* نبضات: نتأكد إن الاتصال لسه عايش                                     */
/* ------------------------------------------------------------------ */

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
  broadcastStats();
}, 30000).unref();

server.listen(PORT, () => {
  console.log('');
  console.log('  stranger-chat شغال على: http://localhost:' + PORT);
  console.log('  اقفل السيرفر بـ Ctrl+C');
  console.log('');
});
