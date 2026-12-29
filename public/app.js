'use strict';

/* ------------------------------------------------------------------ *
 * Stranger — client
 * الرسايل بتعدي على السيرفر ومبتتخزنش هناك. الحاجة الوحيدة اللي بتتحفظ
 * هي في المتصفح: آخر الشاتات (7 أيام) والأصدقاء.
 * ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);

const el = {
  app: document.querySelector('.app'),
  tabs: document.querySelectorAll('.tab'),
  viewChat: $('view-chat'),
  viewFriends: $('view-friends'),
  viewHistory: $('view-history'),
  friendsBadge: $('friends-badge'),
  online: $('online-text'),

  paneHero: $('pane-hero'),
  paneChat: $('pane-chat'),
  heroStatus: $('hero-status'),
  waiting: $('waiting'),
  waitingTitle: $('waiting-title'),
  waitingSub: $('waiting-sub'),
  elapsed: $('elapsed'),
  retry: $('retry'),

  peerFlag: $('peer-flag'),
  peerSubLead: $('peer-sub-lead'),
  peerCountry: $('peer-country'),
  keep: $('keep'),
  keepLabel: $('keep-label'),
  skip: $('skip'),
  report: $('report'),

  gameBar: $('game-bar'),
  gamePanel: $('game-panel'),
  gameTitle: $('game-title'),
  gameStatus: $('game-status'),
  gameBody: $('game-body'),
  gameClose: $('game-close'),

  messages: $('messages'),
  messagesInner: $('messages-inner'),
  openers: $('openers'),
  openerList: $('opener-list'),
  shuffle: $('shuffle'),

  stickerPop: $('sticker-pop'),
  stickerGrid: $('sticker-grid'),
  stickerBtn: $('sticker-btn'),
  stickerClose: $('sticker-close'),

  input: $('input'),
  send: $('send'),
  note: $('note'),

  friendsList: $('friends-list'),
  historyList: $('history-list'),
  historyListWrap: $('history-list-wrap'),
  historyDetail: $('history-detail'),
  historyMessages: $('history-messages'),
  historyBack: $('history-back'),
  historyFlag: $('history-flag'),
  historyCountry: $('history-country'),
  historyDate: $('history-date'),
  historyClear: $('history-clear'),

  ping: $('ping'),
  pingFlag: $('ping-flag'),
  pingName: $('ping-name'),
  pingAccept: $('ping-accept'),
  pingDecline: $('ping-decline'),

  toast: $('toast'),
  overlay: $('overlay'),
  reasons: $('reasons'),
  confirmReport: $('confirm-report'),
  cancelReport: $('cancel-report'),
};

const NOTE_DEFAULT = 'Phone numbers, emails and links are blocked automatically.';
const NOTE_LIMIT = 500;
const HKEY = 'sc.history';
const FKEY = 'sc.friends';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const MAX_HISTORY = 40;
const MAX_FRIENDS = 60;

const TEXT = {
  blockedLink: 'Links aren’t allowed here.',
  blockedContact: 'Phone numbers and emails aren’t allowed here.',
  blockedProfanity: 'Let’s keep it civil. That message wasn’t sent.',
  tooLong: `Keep it under ${NOTE_LIMIT} characters.`,
  slowDown: 'Slow down a little.',
  gameTurn: 'Not your turn yet.',
  gameOver: 'That round is over.',
  gameTaken: 'That square is taken.',
  gameFull: 'That column is full.',
  connectionLost: 'Connection lost. Reconnecting…',
  peerLeft: 'They left.',
  peerSkipped: 'They skipped to someone else.',
  peerReported: 'They ended the chat.',
  reported: 'You reported them. The chat has ended.',
};

const GAME_TITLES = {
  ttt: 'Tic-tac-toe',
  c4: 'Four in a row',
  rps: 'Rock paper scissors',
  wyr: 'Would you rather',
};

const RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };

const OPENERS = [
  'Night owl or early riser?',
  'What’s the best thing you ate this week?',
  'If you could teleport anywhere right now, where would you go?',
  'What are you supposed to be doing right now?',
  'Coffee person or tea person?',
  'What’s the last song you played?',
  'Beach or mountains?',
  'What’s something small that made your day today?',
  'Free afternoon tomorrow: what do you do with it?',
  'Cats or dogs?',
  'What’s a show you would happily rewatch?',
  'Sweet or salty?',
  'What’s your most useless talent?',
  'Rain or sunshine?',
  'Best city you’ve ever been to?',
  'One thing you want to learn this year?',
  'Would you rather always be early or always be late?',
  'What’s your comfort food?',
];

let socket = null;
let state = 'offline';        // offline | waiting | chat
let tab = 'chat';
let retry = 0;
let elapsedTimer = null;
let waitingSince = 0;
let noteTimer = null;
let toastTimer = null;
let selectedReason = null;
let stickers = [];
let gameType = null;
let gameView = null;

let session = null;           // {at, country, msgs:[]}
let currentCountry = null;
let peerSid = null;
let keepState = 'idle';       // idle | asked | friends
let pendingPing = null;
let msgCount = 0;

/* --------------------------------------------------------------- helpers */

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function flagEmoji(code) {
  if (typeof code !== 'string' || !/^[A-Za-z]{2}$/.test(code)) return '🌍';
  return String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

let regionNames = null;
function countryName(code) {
  if (typeof code !== 'string' || !/^[A-Za-z]{2}$/.test(code)) return '';
  try {
    if (!regionNames) regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

function relTime(ts) {
  const diff = Date.now() - ts;
  if (diff < 60 * 1000) return 'just now';
  if (diff < 60 * 60 * 1000) return `${Math.round(diff / 60000)} min ago`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.round(diff / 3600000)} h ago`;
  if (diff < 48 * 60 * 60 * 1000) return 'yesterday';
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function toast(text) {
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2600);
}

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

/* --------------------------------------------------------------- history */

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HKEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((h) => h && typeof h.at === 'number' && Array.isArray(h.msgs) && Date.now() - h.at < WEEK)
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(list) {
  try {
    localStorage.setItem(HKEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
  } catch {
    /* storage full or blocked: history is a nicety, never break the chat */
  }
}

function startSession(country) {
  session = { at: Date.now(), country: country || null, msgs: [] };
}

function record(kind, value, mine) {
  if (!session) startSession(currentCountry);
  if (session.msgs.length < 400) session.msgs.push({ m: mine ? 1 : 0, k: kind, v: value });
}

function finishSession() {
  if (!session) return;
  if (session.msgs.length) {
    const list = loadHistory();
    list.unshift(session);
    saveHistory(list);
  }
  session = null;
}

/* --------------------------------------------------------------- friends */

function loadFriends() {
  try {
    const raw = JSON.parse(localStorage.getItem(FKEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((f) => f && typeof f.sid === 'string' && f.sid.length >= 8).slice(0, MAX_FRIENDS);
  } catch {
    return [];
  }
}

function saveFriends(list) {
  try { localStorage.setItem(FKEY, JSON.stringify(list.slice(0, MAX_FRIENDS))); } catch { /* ignore */ }
}

function isFriend(sid) {
  return Boolean(sid) && loadFriends().some((f) => f.sid === sid);
}

function addFriend(sid, country) {
  if (!sid) return;
  const list = loadFriends();
  if (list.some((f) => f.sid === sid)) return;
  list.unshift({ sid, country: country || null, since: Date.now() });
  saveFriends(list);
  renderFriends();
}

function removeFriend(sid) {
  saveFriends(loadFriends().filter((f) => f.sid !== sid));
  renderFriends();
}

/* ---------------------------------------------------------------- socket */

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  socket = new WebSocket(`${proto}://${location.host}`);

  socket.addEventListener('open', () => {
    retry = 0;
    send({ t: 'hello', sid: loadSid() });
  });

  socket.addEventListener('message', (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    handle(msg);
  });

  socket.addEventListener('close', () => {
    if (state === 'chat') sys(TEXT.connectionLost);
    state = 'offline';
    stopElapsed();
    el.online.textContent = 'offline';
    el.heroStatus.textContent = 'Reconnecting…';
    el.waitingTitle.textContent = 'Connection lost';
    el.waitingSub.textContent = 'Trying to reconnect…';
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
      if (Array.isArray(msg.stickers)) {
        stickers = msg.stickers;
        renderStickers();
      }
      break;

    case 'stats':
      setOnline(msg.online, msg.waiting);
      break;

    case 'waiting':
      if (state !== 'chat') showWaiting();
      break;

    case 'matched': {
      finishSession();
      const peer = msg.peer || {};
      showChat(peer.country, msg.friend === true, peer.sid);
      break;
    }

    case 'msg':
      bubble(msg.text, msg.mine === true);
      record('t', msg.text, msg.mine === true);
      break;

    case 'sticker':
      stickerBubble(msg.emoji, msg.mine === true);
      record('s', msg.emoji, msg.mine === true);
      break;

    case 'game':
      renderGame(msg);
      break;

    case 'blocked':
      if (msg.reason === 'link') setNote(TEXT.blockedLink, true);
      else if (msg.reason === 'profanity') setNote(TEXT.blockedProfanity, true);
      else setNote(TEXT.blockedContact, true);
      break;

    case 'notice':
      setNote(noticeText(msg.code), true);
      break;

    case 'peer_left':
      finishSession();
      sys(msg.reason === 'skip' ? TEXT.peerSkipped
        : msg.reason === 'report' ? TEXT.peerReported
          : TEXT.peerLeft);
      setTimeout(() => {
        if (state !== 'chat') return;
        send({ t: 'start' });
        showWaiting('Looking for someone new…');
      }, 900);
      break;

    case 'reported':
      finishSession();
      sys(TEXT.reported);
      setTimeout(() => {
        if (state !== 'chat') return;
        send({ t: 'start' });
        showWaiting('Finding someone new…');
      }, 900);
      break;

    case 'idle':
      if (state !== 'chat') showWaiting();
      break;

    case 'timeout':
      showAlone();
      setTimeout(() => { if (state === 'waiting') send({ t: 'start' }); }, 5000);
      break;

    case 'friend_ok': {
      const peer = msg.peer || {};
      addFriend(peer.sid, peer.country);
      keepState = 'friends';
      updateKeep();
      sys('You’re friends now. They’re in your Friends tab 🤝');
      toast('Added to Friends');
      break;
    }

    case 'friend_offer':
      el.keep.classList.add('wants');
      sys('They’d like to keep in touch 🤝');
      break;

    case 'friend_offer_sent':
      break;

    case 'friend_ping':
      pendingPing = msg.from || null;
      showPing();
      break;

    case 'friend_ping_sent':
      toast('Asked them to chat');
      break;

    case 'friend_declined':
      toast('They can’t chat right now');
      break;

    case 'friend_error':
      toast(friendErrorText(msg.code));
      break;

    default:
      break;
  }
}

function friendErrorText(code) {
  if (code === 'offline') return 'They’re offline right now';
  if (code === 'busy') return 'They’re in another chat right now';
  if (code === 'busy_you') return 'Finish this chat first';
  return 'That didn’t work, try again';
}

function noticeText(code) {
  switch (code) {
    case 'slow_down': return TEXT.slowDown;
    case 'too_long': return TEXT.tooLong;
    case 'game_turn': return TEXT.gameTurn;
    case 'game_over': return TEXT.gameOver;
    case 'game_taken': return TEXT.gameTaken;
    case 'game_full': return TEXT.gameFull;
    case 'game_in_progress': return 'Finish this round first.';
    case 'game_round_over': return 'That round is over.';
    case 'game_already': return 'You already went.';
    default: return 'That didn’t go through.';
  }
}

function setOnline(online, waiting) {
  if (typeof online !== 'number') return;
  if (online <= 1) el.online.textContent = 'alone';
  else el.online.textContent = `${online} online`;
  el.online.title = typeof waiting === 'number'
    ? `${online} connected · ${waiting} waiting`
    : 'People connected right now';
}

function bubble(text, mine, into) {
  const div = node('div', 'msg ' + (mine ? 'mine' : 'theirs'), text);
  (into || el.messagesInner).append(div);
  afterMessage(into);
}

function stickerBubble(emoji, mine, into) {
  (into || el.messagesInner).append(node('div', 'sticker' + (mine ? ' mine' : ''), emoji));
  afterMessage(into);
}

function afterMessage(into) {
  if (into) return;
  msgCount++;
  el.openers.hidden = true;
  scrollDown();
}

function sys(text) {
  el.messagesInner.append(node('div', 'sys', text));
  scrollDown();
}

function scrollDown() {
  el.messages.scrollTop = el.messages.scrollHeight;
}

function setNote(text, warn) {
  el.note.textContent = text;
  el.note.classList.toggle('warn', Boolean(warn));
  clearTimeout(noteTimer);
  if (warn) noteTimer = setTimeout(() => setNote(NOTE_DEFAULT, false), 4500);
}

/* ------------------------------------------------------------------ tabs */

function setTab(name) {
  tab = name;
  el.viewChat.hidden = name !== 'chat';
  el.viewFriends.hidden = name !== 'friends';
  el.viewHistory.hidden = name !== 'history';
  for (const t of el.tabs) {
    const on = t.dataset.tab === name;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', String(on));
  }
  if (name === 'friends') renderFriends();
  if (name === 'history') renderHistory();
}

for (const t of el.tabs) {
  t.addEventListener('click', () => {
    setTab(t.dataset.tab);
    if (t.dataset.tab === 'friends') el.friendsBadge.hidden = true;
  });
}

/* ----------------------------------------------------------------- views */

function showWaiting(sub) {
  finishSession();
  state = 'waiting';
  closeGame();
  closeStickers();
  el.paneHero.hidden = false;
  el.paneChat.hidden = true;
  el.heroStatus.textContent = 'Connecting you now…';
  el.waitingTitle.textContent = 'Waiting for someone to arrive…';
  el.waitingSub.textContent = sub || 'You’ll be connected automatically.';
  startElapsed();
}

function showAlone() {
  state = 'waiting';
  stopElapsed();
  el.paneHero.hidden = false;
  el.paneChat.hidden = true;
  el.heroStatus.textContent = 'Nobody’s here right now';
  el.waitingTitle.textContent = 'You’re the only one here';
  el.waitingSub.textContent = 'Stay on the page — you’ll be connected the moment someone else arrives.';
}

function startElapsed() {
  waitingSince = Date.now();
  el.elapsed.textContent = '0:00';
  clearInterval(elapsedTimer);
  elapsedTimer = setInterval(() => {
    const s = Math.floor((Date.now() - waitingSince) / 1000);
    el.elapsed.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 500);
}

function stopElapsed() {
  clearInterval(elapsedTimer);
  elapsedTimer = null;
}

function setPeer(code) {
  currentCountry = code || null;
  const name = countryName(code);
  if (name) {
    el.peerFlag.textContent = flagEmoji(code);
    el.peerCountry.textContent = name;
    el.peerCountry.title = `Your stranger is from ${name}`;
  } else {
    el.peerFlag.textContent = '🌍';
    el.peerCountry.textContent = 'Stranger';
    el.peerCountry.title = 'Country unknown';
  }
}

function updateKeep() {
  const on = keepState !== 'idle';
  el.keep.setAttribute('aria-pressed', String(on));
  el.keep.classList.toggle('wants', false);
  el.keepLabel.textContent = keepState === 'friends' ? 'Friends' : keepState === 'asked' ? 'Waiting' : 'Keep';
  el.keep.title = keepState === 'friends' ? 'You are friends'
    : keepState === 'asked' ? 'Waiting for them to press too'
      : 'Keep in touch';
}

function showChat(country, isFriend, sid) {
  stopElapsed();
  closeStickers();
  el.messagesInner.replaceChildren();
  el.messagesInner.append(el.openers);
  el.openers.hidden = false;
  msgCount = 0;
  el.gamePanel.hidden = true;
  gameType = null;
  gameView = null;
  setChips(null);
  setPeer(country);
  peerSid = sid || null;
  keepState = isFriend ? 'friends' : 'idle';
  updateKeep();
  setNote(NOTE_DEFAULT, false);
  state = 'chat';
  el.paneHero.hidden = true;
  el.paneChat.hidden = false;
  el.input.value = '';
  el.input.style.height = 'auto';
  startSession(country);
  newOpeners();
  el.peerSubLead.textContent = isFriend ? 'Friend · ' : 'Anonymous · ';
  setTab('chat');
  setTimeout(() => { if (state === 'chat') el.input.focus(); }, 40);
}

/* --------------------------------------------------------------- openers */

function newOpeners() {
  const pool = OPENERS.filter((o) => !currentOpeners().includes(o));
  const picked = [];
  while (picked.length < 3 && pool.length) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  renderOpeners(picked);
}

let openersShown = [];
function currentOpeners() { return openersShown; }

function renderOpeners(list) {
  openersShown = list || openersShown;
  el.openerList.replaceChildren(...openersShown.map((text) => {
    const b = node('button', 'opener', text);
    b.type = 'button';
    b.addEventListener('click', () => {
      el.input.value = text;
      el.input.focus();
      el.input.style.height = 'auto';
      el.input.style.height = Math.min(el.input.scrollHeight, 120) + 'px';
    });
    return b;
  }));
}

el.shuffle.addEventListener('click', newOpeners);

/* ----------------------------------------------------------------- games */

function setChips(active) {
  for (const chip of el.gameBar.querySelectorAll('.game-chip')) {
    chip.setAttribute('aria-pressed', String(chip.dataset.game === active));
  }
}

function gameAction(action, extra) {
  if (!gameType) return;
  send({ t: 'game', game: gameType, action, ...(extra || {}) });
}

function closeGame() {
  if (gameType && state === 'chat') send({ t: 'game', action: 'end' });
  el.gamePanel.hidden = true;
  gameType = null;
  gameView = null;
  setChips(null);
}

function renderGame(msg) {
  if (!msg.game) {
    el.gamePanel.hidden = true;
    gameType = null;
    gameView = null;
    setChips(null);
    scrollDown();
    return;
  }
  gameType = msg.game;
  gameView = msg.state;
  el.gamePanel.hidden = false;
  el.gameTitle.textContent = GAME_TITLES[msg.game] || 'Game';
  el.gameStatus.textContent = statusLine(msg.game, msg.state);
  setChips(msg.game);
  el.gameBody.replaceChildren(...buildGame(msg.game, msg.state));
  scrollDown();
}

function statusLine(type, s) {
  if (type === 'ttt' || type === 'c4') {
    if (s.winner === 'me') return 'You won 🎉';
    if (s.winner === 'them') return 'They won';
    if (s.winner === 'draw') return 'It’s a draw';
    return s.turn === 'me' ? 'Your turn' : 'Their turn';
  }
  if (type === 'rps') {
    if (s.result === 'win') return 'You win this round 🎉';
    if (s.result === 'lose') return 'They win this round';
    if (s.result === 'draw') return 'It’s a draw';
    if (s.mine) return 'Waiting for them…';
    if (s.picked.them) return 'They picked — your turn';
    return 'Pick one';
  }
  if (type === 'wyr') {
    if (s.revealed) return s.mine === s.theirs ? 'Same answer!' : 'Different answers';
    if (s.mine !== null) return 'Waiting for them…';
    if (s.picked.them) return 'They picked — your turn';
    return 'Pick one';
  }
  return '';
}

function buildGame(type, s) {
  if (type === 'ttt') return withNewGame([buildTtt(s)], s);
  if (type === 'c4') return withNewGame([buildC4(s)], s);
  if (type === 'rps') return buildRps(s);
  if (type === 'wyr') return buildWyr(s);
  return [];
}

function actionButton(label, action) {
  const b = node('button', 'btn btn-soft btn-sm', label);
  b.type = 'button';
  b.addEventListener('click', () => gameAction(action));
  return b;
}

function withNewGame(parts, s) {
  if (s.winner) parts.push(actionButton('New game', 'start'));
  return parts;
}

function buildTtt(s) {
  const grid = node('div', 'ttt-grid');
  s.cells.forEach((v, i) => {
    const cls = 'ttt-cell' + (v ? ' ' + v : '') + (s.line && s.line.includes(i) ? ' win' : '');
    const b = node('button', cls, v === 'me' ? 'X' : v === 'them' ? 'O' : '');
    b.type = 'button';
    b.disabled = Boolean(v) || Boolean(s.winner) || s.turn !== 'me';
    b.setAttribute('aria-label', `Square ${i + 1}${v ? ', taken' : ''}`);
    b.addEventListener('click', () => gameAction('move', { cell: i }));
    grid.append(b);
  });
  return grid;
}

function buildC4(s) {
  const grid = node('div', 'c4-grid');
  const full = [];
  for (let c = 0; c < s.cols; c++) full[c] = s.cells[c] !== null;

  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      const i = r * s.cols + c;
      const v = s.cells[i];
      const cls = 'c4-cell' + (v ? ' ' + v : '') + (s.line && s.line.includes(i) ? ' win' : '');
      const b = node('button', cls);
      b.type = 'button';
      b.disabled = Boolean(v) || Boolean(s.winner) || s.turn !== 'me' || full[c];
      b.setAttribute('aria-label', `Column ${c + 1}`);
      b.addEventListener('click', () => gameAction('move', { col: c }));
      grid.append(b);
    }
  }
  return grid;
}

function buildRps(s) {
  const row = node('div', 'rps-row');
  for (const pick of ['rock', 'paper', 'scissors']) {
    const b = node('button', 'rps-btn', RPS_EMOJI[pick]);
    b.type = 'button';
    b.title = pick[0].toUpperCase() + pick.slice(1);
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(s.mine === pick));
    b.disabled = Boolean(s.mine) || Boolean(s.result);
    b.addEventListener('click', () => gameAction('pick', { pick }));
    row.append(b);
  }

  const parts = [row];

  if (s.result) {
    const reveal = node('div', 'rps-reveal');
    const mine = node('div', 'rps-pick');
    mine.append(node('em', null, RPS_EMOJI[s.mine] || '❔'));
    mine.append(node('span', null, 'You'));
    const theirs = node('div', 'rps-pick');
    theirs.append(node('em', null, RPS_EMOJI[s.theirs] || '❔'));
    theirs.append(node('span', null, 'Them'));
    reveal.append(mine, node('span', 'rps-vs', 'vs'), theirs);
    parts.push(reveal);
    parts.push(actionButton('Play again', 'again'));
  }

  parts.push(node('div', 'rps-score', `Round ${s.round} · you ${s.score.me} — them ${s.score.them}`));
  return parts;
}

function buildWyr(s) {
  const parts = [node('div', 'wyr-q', 'Would you rather…')];
  const opts = node('div', 'wyr-opts');

  s.question.forEach((label, i) => {
    const b = node('button', 'wyr-opt', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(s.mine === i));
    b.disabled = s.mine !== null || s.revealed;
    b.addEventListener('click', () => gameAction('vote', { option: i }));

    if (s.revealed) {
      const mineHere = s.mine === i;
      const theirsHere = s.theirs === i;
      const badge = mineHere && theirsHere ? 'Both of you'
        : mineHere ? 'You'
          : theirsHere ? 'Them'
            : '';
      if (badge) b.append(node('span', 'wyr-badge', badge));
    }
    opts.append(b);
  });
  parts.push(opts);

  if (s.revealed) parts.push(actionButton('Next question', 'next'));
  return parts;
}

/* -------------------------------------------------------------- stickers */

function renderStickers() {
  el.stickerGrid.replaceChildren(...stickers.map((s) => {
    const b = node('button', 'sticker-pick', s.emoji);
    b.type = 'button';
    b.title = s.label || 'Sticker';
    b.setAttribute('aria-label', s.label || 'Sticker');
    b.addEventListener('click', () => {
      send({ t: 'sticker', id: s.id });
      closeStickers();
    });
    return b;
  }));
}

function openStickers() {
  if (state !== 'chat') return;
  el.stickerPop.hidden = false;
  el.stickerBtn.setAttribute('aria-expanded', 'true');
}

function closeStickers() {
  el.stickerPop.hidden = true;
  el.stickerBtn.setAttribute('aria-expanded', 'false');
}

/* --------------------------------------------------------------- friends */

function renderFriends() {
  const list = loadFriends();
  el.friendsList.replaceChildren();

  if (!list.length) {
    const empty = node('div', 'empty');
    empty.append(node('strong', null, 'No friends yet'));
    empty.append(node('span', null,
      'In a chat, press the heart next to Report. If the other person presses it too, they show up here.'));
    el.friendsList.append(empty);
    return;
  }

  for (const f of list) {
    const row = node('div', 'row');
    const flag = node('span', 'flag small', flagEmoji(f.country));
    flag.setAttribute('aria-hidden', 'true');

    const main = node('div', 'row-main');
    main.append(node('strong', null, countryName(f.country) || 'Stranger'));
    main.append(node('span', null, `Friend since ${relTime(f.since)}`));

    const actions = node('div', 'row-actions');
    const chat = node('button', 'btn btn-soft btn-sm', 'Chat');
    chat.type = 'button';
    chat.addEventListener('click', () => {
      if (!send({ t: 'friend_ping', sid: f.sid })) toast('Still connecting…');
    });
    const remove = node('button', 'btn btn-ghost btn-sm', 'Remove');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      removeFriend(f.sid);
      toast('Removed');
    });
    actions.append(chat, remove);

    row.append(flag, main, actions);
    el.friendsList.append(row);
  }
}

function showPing() {
  if (!pendingPing) return;
  const name = countryName(pendingPing.country);
  el.pingFlag.textContent = flagEmoji(pendingPing.country);
  el.pingName.textContent = name ? `Stranger from ${name}` : 'A friend';
  el.ping.hidden = false;
  el.friendsBadge.hidden = false;
}

function hidePing() {
  el.ping.hidden = true;
  pendingPing = null;
}

el.pingAccept.addEventListener('click', () => {
  if (!pendingPing) return;
  const from = pendingPing.sid;
  hidePing();
  send({ t: 'friend_accept', sid: from });
});

el.pingDecline.addEventListener('click', () => {
  if (!pendingPing) return;
  const from = pendingPing.sid;
  hidePing();
  send({ t: 'friend_decline', sid: from });
});

el.keep.addEventListener('click', () => {
  if (state !== 'chat') return;
  if (keepState === 'friends') { toast('You’re already friends'); return; }
  if (keepState === 'asked') { toast('Waiting for them to press too'); return; }
  if (!send({ t: 'friend_offer' })) return;
  keepState = 'asked';
  updateKeep();
  toast('Asked to keep in touch');
});

/* --------------------------------------------------------------- history */

function renderHistory() {
  const list = loadHistory();
  el.historyListWrap.hidden = false;
  el.historyDetail.hidden = true;
  el.historyList.replaceChildren();
  el.historyClear.hidden = list.length === 0;

  if (!list.length) {
    const empty = node('div', 'empty');
    empty.append(node('strong', null, 'No chats yet'));
    empty.append(node('span', null, 'Your chats show up here after they end, and disappear after 7 days.'));
    el.historyList.append(empty);
    return;
  }

  for (const item of list) {
    const row = node('button', 'row clickable');
    row.type = 'button';

    const flag = node('span', 'flag small', flagEmoji(item.country));
    flag.setAttribute('aria-hidden', 'true');

    const main = node('div', 'row-main');
    main.append(node('strong', null, countryName(item.country) || 'Stranger'));

    const last = item.msgs[item.msgs.length - 1];
    const preview = last ? (last.k === 's' ? `${last.v} sticker` : last.v) : 'No messages';
    main.append(node('span', null, `${relTime(item.at)} · ${preview}`));

    row.append(flag, main);
    row.addEventListener('click', () => openHistoryItem(item));
    el.historyList.append(row);
  }
}

function openHistoryItem(item) {
  el.historyListWrap.hidden = true;
  el.historyDetail.hidden = false;
  el.historyFlag.textContent = flagEmoji(item.country);
  el.historyCountry.textContent = countryName(item.country) || 'Stranger';
  el.historyDate.textContent = new Date(item.at).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  el.historyMessages.replaceChildren();
  for (const m of item.msgs) {
    if (m.k === 's') el.historyMessages.append(node('div', 'sticker' + (m.m ? ' mine' : ''), m.v));
    else el.historyMessages.append(node('div', 'msg ' + (m.m ? 'mine' : 'theirs'), m.v));
  }
  el.historyMessages.parentElement.scrollTop = 0;
}

el.historyBack.addEventListener('click', () => {
  el.historyDetail.hidden = true;
  el.historyListWrap.hidden = false;
});

el.historyClear.addEventListener('click', () => {
  saveHistory([]);
  renderHistory();
  toast('History cleared');
});

/* ------------------------------------------------------------------ acts */

el.skip.addEventListener('click', () => {
  if (state !== 'chat') return;
  finishSession();
  closeGame();
  el.messagesInner.replaceChildren();
  if (!send({ t: 'skip' })) return;
  showWaiting('Looking for someone new…');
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
  el.input.style.height = Math.min(el.input.scrollHeight, 120) + 'px';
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

el.retry.addEventListener('click', () => {
  send({ t: 'start' });
  if (state !== 'waiting') {
    showWaiting();
    return;
  }
  startElapsed();
  el.waiting.classList.remove('pulse');
  void el.waiting.offsetWidth;
  el.waiting.classList.add('pulse');
});

el.stickerBtn.addEventListener('click', () => {
  if (el.stickerPop.hidden) openStickers();
  else closeStickers();
});

el.stickerClose.addEventListener('click', closeStickers);

el.gameClose.addEventListener('click', closeGame);

el.gameBar.addEventListener('click', (e) => {
  const chip = e.target.closest('.game-chip');
  if (!chip || state !== 'chat') return;
  const name = chip.dataset.game;
  if (name === gameType) {
    closeGame();
    return;
  }
  send({ t: 'game', game: name, action: 'start' });
});

/* ---------------------------------------------------------------- report */

el.report.addEventListener('click', openReport);
el.cancelReport.addEventListener('click', closeReport);
el.confirmReport.addEventListener('click', () => {
  if (!send({ t: 'report', reason: selectedReason || '' })) return;
  closeReport();
  closeGame();
  finishSession();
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
  if (state !== 'chat') return;
  closeStickers();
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
  if (e.key !== 'Escape') return;
  if (!el.overlay.hidden) closeReport();
  else if (!el.stickerPop.hidden) closeStickers();
});

document.addEventListener('click', (e) => {
  if (el.stickerPop.hidden) return;
  if (e.target.closest('#sticker-pop') || e.target.closest('#sticker-btn')) return;
  closeStickers();
});

window.addEventListener('beforeunload', () => {
  finishSession();
  if (socket && socket.readyState === WebSocket.OPEN) socket.close();
});

/* ------------------------------------------------------------------ boot */

showWaiting();
newOpeners();
renderFriends();
setTab('chat');
connect();
