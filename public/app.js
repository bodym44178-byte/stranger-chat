'use strict';

/* ------------------------------------------------------------------ *
 * Stranger — client
 * الرسايل بتتحفظ في المتصفح بس، ومبتتبعتش للسيرفر غير وهي عابرة.
 * ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);

const el = {
  card: $('card'),
  paneIdle: $('pane-idle'),
  paneWaiting: $('pane-waiting'),
  paneChat: $('pane-chat'),
  start: $('start'),
  cancel: $('cancel'),
  skip: $('skip'),
  report: $('report'),
  send: $('send'),
  input: $('input'),
  messages: $('messages'),
  banner: $('banner'),
  elapsed: $('elapsed'),
  online: $('online-text'),
  overlay: $('overlay'),
  reasons: $('reasons'),
  confirmReport: $('confirm-report'),
  cancelReport: $('cancel-report'),
  note: $('composer-note'),
};

const NOTE_DEFAULT = 'Phone numbers, emails and links are blocked automatically.';
const NOTE_LIMIT = 500;

const TEXT = {
  blockedLink: 'Links aren’t allowed here.',
  blockedContact: 'Phone numbers and emails aren’t allowed here.',
  blockedProfanity: 'Let’s keep it civil. That message wasn’t sent.',
  tooLong: `Keep it under ${NOTE_LIMIT} characters.`,
  slowDown: 'Slow down a little.',
  peerLeft: 'The stranger left.',
  peerSkipped: 'The stranger skipped to someone else.',
  peerReported: 'The stranger ended the chat.',
  reported: 'You reported this person. The chat has ended.',
  timeout: 'Nobody was free just now. Try again.',
  connectionLost: 'Connection lost. Reconnecting…',
  startAgain: 'Start chatting',
  findNew: 'Find someone new',
};

let socket = null;
let state = 'idle';
let retry = 0;
let reconnecting = false;
let wasChatting = false;
let elapsedTimer = null;
let startedAt = 0;
let noteTimer = null;
let selectedReason = null;

/* --------------------------------------------------------------- session */

function loadSid() {
  let sid = null;
  try { sid = localStorage.getItem('sc.sid'); } catch { /* private mode */ }
  if (!sid || !/^[A-Za-z0-9_-]{8,64}$/.test(sid)) {
    sid = newSid();
    saveSid(sid);
  }
  return sid;
}

function newSid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function saveSid(sid) {
  try { localStorage.setItem('sc.sid', sid); } catch { /* ignore */ }
}

/* ---------------------------------------------------------------- socket */

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  socket = new WebSocket(`${proto}://${location.host}`);

  socket.addEventListener('open', () => {
    retry = 0;
    if (reconnecting) {
      reconnecting = false;
      setNote(NOTE_DEFAULT, false);
    }
    send({ t: 'hello', sid: loadSid() });
    if (wasChatting) {
      wasChatting = false;
      showIdle(TEXT.connectionLost);
    }
  });

  socket.addEventListener('message', (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    handle(msg);
  });

  socket.addEventListener('close', () => {
    if (state === 'chat') {
      wasChatting = true;
      sys(TEXT.connectionLost);
    } else if (state === 'waiting') {
      showIdle(TEXT.connectionLost);
    }
    state = 'idle';
    el.online.textContent = 'offline';
    const delay = Math.min(8000, 500 * Math.pow(2, retry++));
    setTimeout(connect, delay);
  });
}

function send(obj) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(obj));
    return true;
  }
  return false;
}

/* -------------------------------------------------------------- messages */

function handle(msg) {
  switch (msg.t) {
    case 'hello':
      if (msg.sid) saveSid(msg.sid);
      break;

    case 'stats':
      setOnline(msg.online, msg.waiting);
      break;

    case 'waiting':
      showWaiting();
      break;

    case 'matched':
      showChat();
      sys('You’re now chatting with a random stranger.');
      el.input.focus();
      break;

    case 'msg':
      bubble(msg.text, msg.mine === true);
      break;

    case 'blocked':
      if (msg.reason === 'link') setNote(TEXT.blockedLink, true);
      else if (msg.reason === 'profanity') setNote(TEXT.blockedProfanity, true);
      else setNote(TEXT.blockedContact, true);
      break;

    case 'notice':
      setNote(msg.code === 'slow_down' ? TEXT.slowDown : TEXT.tooLong, true);
      break;

    case 'peer_left':
      if (msg.reason === 'skip') sys(TEXT.peerSkipped);
      else if (msg.reason === 'report') sys(TEXT.peerReported);
      else sys(TEXT.peerLeft);
      setTimeout(() => {
        if (state === 'chat') showIdle(TEXT.peerLeft + ' Press start to meet someone else.');
      }, 900);
      break;

    case 'reported':
      sys(TEXT.reported);
      setTimeout(() => {
        if (state === 'chat') showIdle(TEXT.reported);
      }, 900);
      break;

    case 'idle':
      showIdle();
      break;

    case 'timeout':
      showIdle(TEXT.timeout);
      break;

    default:
      break;
  }
}

function setOnline(online, waiting) {
  if (typeof online !== 'number') return;
  if (online <= 1) el.online.textContent = 'you’re the only one here';
  else el.online.textContent = `${online} online`;
  el.online.title = typeof waiting === 'number'
    ? `${online} connected · ${waiting} waiting`
    : 'People connected right now';
}

function bubble(text, mine) {
  const div = document.createElement('div');
  div.className = 'msg ' + (mine ? 'mine' : 'theirs');
  div.textContent = text;
  el.messages.appendChild(div);
  scrollDown();
}

function sys(text) {
  const div = document.createElement('div');
  div.className = 'sys';
  div.textContent = text;
  el.messages.appendChild(div);
  scrollDown();
}

function scrollDown() {
  el.messages.scrollTop = el.messages.scrollHeight;
}

function setNote(text, warn) {
  el.note.textContent = text;
  el.note.classList.toggle('warn', Boolean(warn));
  clearTimeout(noteTimer);
  if (warn) {
    noteTimer = setTimeout(() => setNote(NOTE_DEFAULT, false), 4500);
  }
}

/* ----------------------------------------------------------------- views */

function showState(name) {
  state = name;
  el.card.dataset.state = name;
  el.paneIdle.hidden = name !== 'idle';
  el.paneWaiting.hidden = name !== 'waiting';
  el.paneChat.hidden = name !== 'chat';
}

function showIdle(banner) {
  clearInterval(elapsedTimer);
  showState('idle');
  el.banner.hidden = !banner;
  el.banner.textContent = banner || '';
  el.start.textContent = hasChatted ? TEXT.findNew : TEXT.startAgain;
  setNote(NOTE_DEFAULT, false);
}

let hasChatted = false;

function showWaiting() {
  showState('waiting');
  startedAt = Date.now();
  el.elapsed.textContent = '0:00';
  clearInterval(elapsedTimer);
  elapsedTimer = setInterval(() => {
    const s = Math.floor((Date.now() - startedAt) / 1000);
    el.elapsed.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 500);
}

function showChat() {
  clearInterval(elapsedTimer);
  hasChatted = true;
  el.messages.replaceChildren();
  el.input.value = '';
  el.input.style.height = 'auto';
  setNote(NOTE_DEFAULT, false);
  showState('chat');
}

/* ------------------------------------------------------------------ acts */

el.start.addEventListener('click', () => {
  el.banner.hidden = true;
  if (!send({ t: 'start' })) {
    el.banner.hidden = false;
    el.banner.textContent = 'Still connecting… try again in a second.';
    return;
  }
  showWaiting();
});

el.cancel.addEventListener('click', () => {
  send({ t: 'cancel' });
  showIdle();
});

el.skip.addEventListener('click', () => {
  if (!send({ t: 'skip' })) return;
  el.messages.replaceChildren();
  showWaiting();
});

el.send.addEventListener('click', sendMessage);

el.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

el.input.addEventListener('input', () => {
  el.input.style.height = 'auto';
  el.input.style.height = Math.min(el.input.scrollHeight, 128) + 'px';
  const len = el.input.value.length;
  if (len > NOTE_LIMIT - 80) setNote(`${len} / ${NOTE_LIMIT}`, false);
  else if (!el.note.classList.contains('warn')) setNote(NOTE_DEFAULT, false);
});

function sendMessage() {
  const text = el.input.value.trim();
  if (!text || state !== 'chat') return;
  if (!send({ t: 'msg', text })) {
    setNote(TEXT.connectionLost, true);
    return;
  }
  el.input.value = '';
  el.input.style.height = 'auto';
  el.input.focus();
  if (!el.note.classList.contains('warn')) setNote(NOTE_DEFAULT, false);
}

/* ----------------------------------------------------------------- report */

el.report.addEventListener('click', openReport);
el.cancelReport.addEventListener('click', closeReport);
el.confirmReport.addEventListener('click', () => {
  send({ t: 'report', reason: selectedReason || '' });
  closeReport();
});

el.reasons.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const wasChecked = chip.getAttribute('aria-checked') === 'true';
  for (const c of el.reasons.querySelectorAll('.chip')) c.setAttribute('aria-checked', 'false');
  chip.setAttribute('aria-checked', wasChecked ? 'false' : 'true');
  selectedReason = wasChecked ? null : chip.dataset.reason;
});

function openReport() {
  selectedReason = null;
  for (const c of el.reasons.querySelectorAll('.chip')) c.setAttribute('aria-checked', 'false');
  el.overlay.hidden = false;
  el.cancelReport.focus();
}

function closeReport() {
  el.overlay.hidden = true;
}

el.overlay.addEventListener('click', (e) => {
  if (e.target === el.overlay) closeReport();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !el.overlay.hidden) closeReport();
});

window.addEventListener('beforeunload', () => {
  if (socket && socket.readyState === WebSocket.OPEN) socket.close();
});

/* ------------------------------------------------------------------ boot */

showIdle();
connect();
