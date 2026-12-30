'use strict';

/* ------------------------------------------------------------------ *
 * Stranger — client
 * Messages pass through the server and are never stored there. The only
 * things kept are in this browser: the last chats (7 days) and friends.
 * ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);

const el = {
  particles: $('particles'),

  tabChat: $('tab-chat'),
  tabFriends: $('tab-friends'),
  tabHistory: $('tab-history'),
  tabs: document.querySelectorAll('.tab'),
  navItems: document.querySelectorAll('.nav-item'),
  friendsBadge: $('friends-badge'),
  friendsNavBadge: $('friends-nav-badge'),
  online: $('online-text'),
  onlineWrap: $('online'),

  viewLanding: $('view-landing'),
  viewSearch: $('view-search'),
  viewChat: $('view-chat'),
  viewFriends: $('view-friends'),
  viewHistory: $('view-history'),

  heroOnline: $('hero-online'),
  langChips: $('lang-chips'),
  interestChips: $('interest-chips'),
  start: $('start'),
  how: $('how'),
  features: $('features'),

  searchTitle: $('search-title'),
  searchSub: $('search-sub'),
  elapsed: $('elapsed'),
  cancelSearch: $('cancel-search'),

  peerFlag: $('peer-flag'),
  peerCountry: $('peer-country'),
  peerSub: $('peer-sub'),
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
  shuffle: $('shuffle'),
  iceBtn: $('ice-btn'),
  iceCats: $('ice-cats'),
  iceCard: $('ice-card'),
  iceTag: $('ice-tag'),
  iceQ: $('ice-q'),
  iceSend: $('ice-send'),
  typing: $('typing'),
  ended: $('ended'),
  endedCopy: $('ended-copy'),
  endedKeep: $('ended-keep'),
  findNew: $('find-new'),

  stickerPop: $('sticker-pop'),
  stickerGrid: $('sticker-grid'),
  stickerBtn: $('sticker-btn'),
  imgBtn: $('img-btn'),
  imgInput: $('img-input'),
  skipInline: $('skip-inline'),
  gamesBtn: $('games-btn'),
  gamesBtnWide: $('games-btn-wide'),
  gameSheetClose: $('game-sheet-close'),
  stickerClose: $('sticker-close'),

  input: $('input'),
  send: $('send'),
  note: $('note'),

  friendsList: $('friends-list'),
  friendsSearch: $('friends-search'),
  presenceToggle: $('presence-toggle'),
  bell: $('bell'),
  bellBadge: $('bell-badge'),
  notifPanel: $('notif-panel'),
  notifList: $('notif-list'),
  notifClear: $('notif-clear'),
  historyList: $('history-list'),
  historySearch: $('history-search'),
  historyListWrap: $('history-list-wrap'),
  historyDetail: $('history-detail'),
  historyMessages: $('history-messages'),
  historyBack: $('history-back'),
  historyFlag: $('history-flag'),
  historyCountry: $('history-country'),
  historyDate: $('history-date'),
  historyClear: $('history-clear'),

  viewSettings: $('view-settings'),
  whoToMeet: $('who-to-meet'),
  whoSub: $('who-to-meet-sub'),
  setShareCountry: $('set-share-country'),
  passportRow: $('passport-row'),
  passportSub: $('passport-sub'),
  setSaveHistory: $('set-save-history'),
  setSounds: $('set-sounds'),
  setDark: $('set-dark'),
  langRow: $('lang-row'),
  langSub: $('lang-sub'),
  langValue: $('lang-value'),
  transferRow: $('transfer-row'),
  settingsBack: $('settings-back'),
  sheet: $('sheet'),
  sheetTitle: $('sheet-title'),
  sheetBody: $('sheet-body'),
  sheetClose: $('sheet-close'),
  legal: $('legal'),
  legalClose: $('legal-close'),
  legalRow: $('legal-row'),
  footLegal: $('foot-legal'),

  ping: $('ping'),
  pingFlag: $('ping-flag'),
  pingName: $('ping-name'),
  pingAccept: $('ping-accept'),
  pingDecline: $('ping-decline'),

  reactPop: $('react-pop'),
  toast: $('toast'),
  overlay: $('overlay'),
  reasons: $('reasons'),
  confirmReport: $('confirm-report'),
  blockPerson: $('block-person'),
  cancelReport: $('cancel-report'),
};

const NOTE_DEFAULT = 'Phone numbers, emails and links are blocked automatically.';
const NOTE_LIMIT = 500;
const HKEY = 'sc.history';
const FKEY = 'sc.friends';
const PKEY = 'sc.presence';
const NKEY = 'sc.notifs';
const SKEY = 'sc.settings';    // إعدادات الشات — في المتصفح ده بس
const PPKEY = 'sc.passport';   // الباسبور: بلدان وأيام — في المتصفح ده بس
const MAX_NOTIFS = 50;
const WEEK = 7 * 24 * 60 * 60 * 1000;
const MAX_HISTORY = 40;
const MAX_FRIENDS = 60;
const TYPING_GAP = 1500;      // client throttle for "typing"
const TYPING_HOLD = 2800;     // how long their typing dots stay up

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
  tot: 'This or that',
  truths: 'Two truths and a lie',
  q20: '20 questions',
  emoji: 'Emoji story',
  dots: 'Dots and boxes',
  battle: 'Sea battle',
  pairs: 'Find the pairs',
  hunt: 'Number hunt',
  pulse: 'Pulse',
  pour: 'Pour',
  quick: 'Quick draw',
  clock: 'Stop the clock',
  halves: 'Halves',
  dodge: 'Dodge line',
  flash: 'Flash pattern',
  bounce: 'Bounce shot',
};

const RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };

let socket = null;
let roomToken = null;          // توكن آخر شات، عشان نقدر نرجع لنفس الشخص بعد restart
let phase = 'landing';        // landing | search | chat
let tab = 'chat';
let retry = 0;
let elapsedTimer = null;
let waitingSince = 0;
let noteTimer = null;
let toastTimer = null;
let typingTimer = null;
let lastTypingSent = 0;
let selectedReason = null;
let stickers = [];
let iceCatalog = [];
let iceCat = 'random';
let iceCurrent = null;

// تفضيلات المطابقة: في الذاكرة بس، مش بروفايل ومش بتتخزن على السيرفر
const LANGS = [
  { id: 'any', label: 'Any language' },
  { id: 'en', label: 'English' },
  { id: 'ar', label: 'العربية' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
];
const INTERESTS = [
  { id: 'football', label: 'Football' },
  { id: 'music', label: 'Music' },
  { id: 'games', label: 'Games' },
  { id: 'movies', label: 'Movies' },
  { id: 'study', label: 'Study' },
  { id: 'travel', label: 'Travel' },
  { id: 'art', label: 'Art' },
  { id: 'tech', label: 'Tech' },
];
const prefs = { lang: 'any', interests: [], country: null };
let gameType = null;
let gameView = null;
let pendingInvite = null;
let inviteEl = null;

let session = null;           // {at, country, msgs:[]}
let currentCountry = null;
let peerSid = null;
let keptSid = null;      // friend we made during this chat
let keepState = 'idle';       // idle | asked | friends
let pendingPing = null;
let msgCount = 0;
let friendUnread = 0;
let waitingNotes = [];        // رسايل صحابي اللي مستنية (في الذاكرة على السيرفر)
const friendStatus = new Map();   // sid -> { online, lastSeen, hidden }

const msgNodes = new Map();   // message id -> { row, reacts }
let reactTarget = null;       // message id the picker is open for

/* --------------------------------------------------------------- helpers */

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function svg(paths, size = 16, width = 2) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', size);
  s.setAttribute('height', size);
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', width);
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    s.append(p);
  }
  return s;
}

function flagEmoji(code) {
  if (typeof code !== 'string' || !/^[A-Za-z]{2}$/.test(code)) return '🌍';
  return String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

let regionNames = null;
let regionLang = 'en';
function countryName(code) {
  if (typeof code !== 'string' || !/^[A-Za-z]{2}$/.test(code)) return '';
  try {
    if (!regionNames || regionLang !== appLang) {
      regionNames = new Intl.DisplayNames([appLang], { type: 'region' });
      regionLang = appLang;
    }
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

/* -------------------------------------------------------------- viewport */

// Android Chrome does not resize the layout viewport for the keyboard: it only
// shrinks the visual viewport and then scrolls the page, which pushed the chat
// header off screen and left the composer under the keyboard. Size the app to
// the visual viewport instead, so the header stays put and the composer sits
// right above the keyboard.
const vv = window.visualViewport;
let keyboardOpen = false;

function syncViewport() {
  const h = vv ? Math.round(vv.height) : window.innerHeight;
  const top = vv ? Math.round(vv.offsetTop) : 0;
  const root = document.documentElement;
  root.style.setProperty('--app-h', `${h}px`);
  root.style.setProperty('--app-top', `${top}px`);

  const open = Boolean(vv) && window.innerHeight - vv.height > 140;
  if (open !== keyboardOpen) {
    keyboardOpen = open;
    root.classList.toggle('kb-open', open);
    if (open) {
      closeStickers();
      closeReactPop();
      setGamesSheet(false);
    }
  }
  if (phase === 'chat') setTimeout(scrollDown, 40);
}

if (vv) {
  vv.addEventListener('resize', syncViewport);
  vv.addEventListener('scroll', syncViewport);
}
window.addEventListener('resize', syncViewport);
window.addEventListener('orientationchange', syncViewport);

/* ------------------------------------------------------- matching prefs */

function renderPrefs() {
  el.langChips.replaceChildren(...LANGS.map((l) => {
    const b = node('button', 'prefs-chip', l.label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(prefs.lang === l.id));
    b.addEventListener('click', () => {
      prefs.lang = l.id;
      renderPrefs();
    });
    return b;
  }));

  el.interestChips.replaceChildren(...INTERESTS.map((i) => {
    const b = node('button', 'prefs-chip', i.label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(prefs.interests.includes(i.id)));
    b.addEventListener('click', () => {
      const at = prefs.interests.indexOf(i.id);
      if (at === -1) prefs.interests.push(i.id);
      else prefs.interests.splice(at, 1);
      renderPrefs();
    });
    return b;
  }));
}

/* ------------------------------------------------------------ background */

function spawnParticles() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('span');
    const size = 2 + Math.random() * 3;
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${20 + Math.random() * 80}%`;
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.style.animationDuration = `${9 + Math.random() * 12}s`;
    s.style.animationDelay = `${-Math.random() * 12}s`;
    s.style.opacity = String(0.25 + Math.random() * 0.4);
    frag.append(s);
  }
  el.particles.append(frag);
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
  try { roomToken = sessionStorage.getItem('sc.room') || null; } catch { /* private mode */ }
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
  if (session.msgs.length && settings.saveHistory) {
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

function loadPresence() {
  try { return localStorage.getItem(PKEY) !== '0'; } catch { return true; }
}

function savePresence(on) {
  try { localStorage.setItem(PKEY, on ? '1' : '0'); } catch { /* ignore */ }
}

function sendFriendsWatch() {
  const sids = loadFriends().map((f) => f.sid).slice(0, 200);
  if (sids.length) send({ t: 'friends_watch', sids });
}

function presenceLine(sid) {
  const st = friendStatus.get(sid);
  if (!st) return { text: 'Checking…', online: false };
  if (st.online) return { text: 'Online now', online: true };
  if (st.hidden) return { text: 'Online status hidden', online: false };
  if (st.lastSeen) return { text: `Last seen ${relTime(st.lastSeen)}`, online: false };
  return { text: 'Offline', online: false };
}

function removeFriend(sid) {
  saveFriends(loadFriends().filter((f) => f.sid !== sid));
  renderFriends();
}

/* ----------------------------------------------------------- notifications */

function loadNotifs() {
  try {
    const raw = JSON.parse(localStorage.getItem(NKEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((n) => n && typeof n.at === 'number' && Date.now() - n.at < WEEK)
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX_NOTIFS);
  } catch {
    return [];
  }
}

function saveNotifs(list) {
  try { localStorage.setItem(NKEY, JSON.stringify(list.slice(0, MAX_NOTIFS))); } catch { /* ignore */ }
}

/** إشعار واحد بس لكل حاجة: نفس النوع ونفس الشخص في نفس الدقيقة مش بيتكرر */
function notify(type, title, body, key) {
  const list = loadNotifs();
  const now = Date.now();
  const dupe = list.some((n) => n.type === type && n.key === key && now - n.at < 60 * 1000);
  if (dupe) return;
  list.unshift({ id: `${type}-${now}-${Math.random().toString(36).slice(2, 7)}`, type, title, body, key, at: now, read: false });
  saveNotifs(list);
  renderNotifs();
}

function renderNotifs() {
  const list = loadNotifs();
  const unread = list.filter((n) => !n.read).length;
  el.bellBadge.hidden = unread === 0;
  el.bellBadge.textContent = unread > 9 ? '9+' : String(unread);

  el.notifList.replaceChildren();
  if (!list.length) {
    el.notifList.append(node('div', 'notif-empty', 'Nothing yet. Friend requests, game invites and messages show up here.'));
    return;
  }

  for (const n of list) {
    const row = node('div', 'notif-item' + (n.read ? '' : ' unread'));
    row.append(node('span', 'notif-ico', n.type === 'message' ? '💬' : n.type === 'friend' ? '🤝' : n.type === 'game' ? '🎮' : '🔔'));
    const body = node('div', 'notif-body');
    body.append(node('strong', null, n.title));
    if (n.body) body.append(node('span', null, n.body));
    body.append(node('time', null, relTime(n.at)));
    row.append(body);
    el.notifList.append(row);
  }
}

function markAllRead() {
  const list = loadNotifs();
  let changed = false;
  for (const n of list) {
    if (!n.read) { n.read = true; changed = true; }
  }
  if (changed) {
    saveNotifs(list);
    renderNotifs();
  }
}

function setNotifPanel(open) {
  el.notifPanel.hidden = !open;
  el.bell.setAttribute('aria-expanded', String(Boolean(open)));
  if (open) {
    renderNotifs();
    setTimeout(markAllRead, 1200);
  }
}

el.bell.addEventListener('click', (e) => {
  e.stopPropagation();
  setNotifPanel(el.notifPanel.hidden);
});

el.notifClear.addEventListener('click', () => {
  saveNotifs([]);
  renderNotifs();
});

/* ---------------------------------------------------------------- socket */

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  socket = new WebSocket(`${proto}://${location.host}`);

  socket.addEventListener('open', () => {
    retry = 0;
    // auto:false — the landing page decides when to join the queue.
    send({ t: 'hello', sid: loadSid(), auto: false, presence: loadPresence(), prefs: prefsForServer(), shareCountry: settings.shareCountry });
  });

  socket.addEventListener('message', (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    handle(msg);
  });

  socket.addEventListener('close', () => {
    if (phase === 'chat') sys(TEXT.connectionLost);
    stopElapsed();
    el.online.textContent = 'offline';
    el.onlineWrap.classList.remove('is-live');
    if (phase === 'search') {
      el.searchTitle.textContent = 'Connection lost';
      el.searchSub.textContent = 'Trying to reconnect…';
    }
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
      if (typeof msg.country !== 'undefined') ownCountry = msg.country || null;
      renderSettings();
      if (Array.isArray(msg.stickers)) {
        stickers = msg.stickers;
        renderStickers();
      }
      if (Array.isArray(msg.ice)) {
        iceCatalog = msg.ice;
        renderIceCats();
      }
      // لو كنا في شات وقطعنا، بنحاول نرجع لنفس الشخص
      if (roomToken && phase === 'chat') send({ t: 'resume', token: roomToken });
      break;

    case 'stats':
      setOnline(msg.online, msg.waiting);
      break;

    case 'waiting':
      if (phase !== 'chat') showSearch();
      break;

    case 'matched': {
      finishSession();
      const peer = msg.peer || {};
      showChat(peer.country, msg.friend === true, peer.sid, peer.hidden === true);
      setRoomToken(msg.token || null);
      chime('match');
      if (msg.resumed === true) {
        sys('The server restarted. You are back with the same person — the old messages are gone.');
      }
      if (Array.isArray(msg.shared) && msg.shared.length) {
        const labels = msg.shared.map((id) => (INTERESTS.find((i) => i.id === id) || {}).label || id);
        sys(`You both like ${labels.join(' and ')}.`);
      }
      break;
    }

    case 'msg':
      if (msg.mine !== true) chime('message');
      if (msg.mine !== true && tab !== 'chat') {
        notify('message', 'New message', msg.text.slice(0, 80), 'msg');
      }
      addMessage({ id: msg.id, kind: 'text', value: msg.text, mine: msg.mine === true });
      record('t', msg.text, msg.mine === true);
      break;

    case 'sticker':
      addMessage({ id: msg.id, kind: 'sticker', value: msg.emoji, mine: msg.mine === true });
      record('s', msg.emoji, msg.mine === true);
      break;

    case 'image':
      addMessage({ id: msg.id, kind: 'image', value: msg.data, mine: msg.mine === true });
      record('p', 'Photo', msg.mine === true);
      break;

    case 'react':
      applyReactions(msg.id, msg.reactions || []);
      break;

    case 'typing':
      showTyping();
      break;

    case 'ice_preview':
      if (Array.isArray(msg.categories) && msg.categories.length && !iceCatalog.length) {
        iceCatalog = msg.categories;
        renderIceCats();
      }
      setIceQuestion(msg.q);
      break;

    case 'ice':
      addIceCard(msg.q, msg.mine === true);
      record('i', msg.q.text, msg.mine === true);
      break;

    case 'game':
      renderGame(msg);
      break;

    case 'blocked':
      if (msg.reason === 'link') setNote(TEXT.blockedLink, true);
      else if (msg.reason === 'profanity') setNote(TEXT.blockedProfanity, true);
      else if (msg.reason === 'image_type') setNote('That file is not a photo we can show (JPEG, PNG, WebP or GIF).', true);
      else if (msg.reason === 'image_big') setNote('That photo is too big — keep it under 700 KB.', true);
      else setNote(TEXT.blockedContact, true);
      break;

    case 'notice':
      setNote(noticeText(msg.code), true);
      break;

    case 'peer_country':
      setPeer(msg.country, msg.hidden === true);
      break;

    case 'resumed':
      setRoomToken(msg.token || roomToken);
      if (phase !== 'chat') showChat(null, false, null, false);
      sys('Back in the same chat.');
      break;

    case 'peer_away':
      sys(`They lost connection — giving them ${msg.seconds || 30} seconds to come back.`);
      break;

    case 'peer_back':
      sys('They are back.');
      break;

    case 'resume_waiting':
      sys('Getting you back to the same person…');
      break;

    case 'resume_failed':
      setRoomToken(null);
      showEnded('That chat ended when the server restarted. Press Start to meet someone new.');
      break;

    case 'peer_left':
      showEnded(msg.reason === 'skip' ? TEXT.peerSkipped
        : msg.reason === 'report' ? TEXT.peerReported
          : TEXT.peerLeft);
      break;

    case 'banned':
      setRoomToken(null);
      showEnded('This connection was blocked after several reports. It cannot be matched again today.');
      break;

    case 'reported':
      showEnded(TEXT.reported);
      break;

    case 'blocked_done':
      showEnded('You blocked them. You will not be matched with them again in this session.');
      break;

    case 'idle':
      if (phase !== 'chat') showSearch();
      break;

    case 'timeout':
      showAlone();
      setTimeout(() => { if (phase === 'search') send({ t: 'start' }); }, 5000);
      break;

    case 'friend_ok': {
      const peer = msg.peer || {};
      notify('friend', 'You are friends now', 'You both pressed keep in touch.', peer.sid || '');
      addFriend(peer.sid, peer.country);
      keptSid = peer.sid || null;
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
      notify('friend', 'A friend wants to chat', countryName(pendingPing.country) ? `Someone from ${countryName(pendingPing.country)}` : 'A friend', pendingPing.sid || '');
      showPing();
      break;

    case 'friend_ping_sent':
      toast('Asked them to chat');
      break;

    case 'friend_notes':
      waitingNotes = Array.isArray(msg.notes) ? msg.notes.slice() : [];
      renderFriends();
      if (waitingNotes.length) {
        notify('friend', 'A friend left you a message', waitingNotes[waitingNotes.length - 1].text.slice(0, 90), waitingNotes[waitingNotes.length - 1].from || '');
      }
      break;

    case 'friend_note':
      waitingNotes.push({ id: msg.id, from: (msg.from && msg.from.sid) || '', text: msg.text, at: msg.at });
      renderFriends();
      toast('A friend left you a message');
      break;

    case 'friend_note_saved':
      toast(msg.delivered ? 'Sent — they are online now' : 'Saved — it reaches them when they come online');
      break;

    case 'friend_declined':
      toast('They can’t chat right now');
      break;

    case 'friends_status': {
      if (msg.status && typeof msg.status === 'object') {
        for (const [sid, st] of Object.entries(msg.status)) {
          const before = friendStatus.get(sid);
          friendStatus.set(sid, st);
          if (st.online && before && !before.online && tab !== 'friends') {
            const f = loadFriends().find((x) => x.sid === sid);
            notify('friend', 'A friend is online', countryName(f && f.country) || 'They are here now', sid);
          }
        }
        if (tab === 'friends') renderFriends();
      }
      break;
    }

    case 'game_declined':
      toast('They said not right now');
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
    case 'game_invite_pending': return 'An invite is already waiting for them.';
    case 'game_abandoned': return 'That game was left for too long, so it closed.';
    case 'game_fill': return 'Fill that in first.';
    case 'game_same': return 'Make the three lines different.';
    case 'game_long': return 'That is a bit too long.';
    case 'game_contact': return 'No phone numbers or emails in the game.';
    case 'game_link': return 'No links in the game.';
    case 'game_profanity': return 'Keep it clean.';
    case 'game_wait': return 'Wait for their move first.';
    case 'game_bad': return 'That did not go through.';
    case 'image_slow': return 'One photo at a time — give it a few seconds.';
    case 'image_limit': return 'That is enough photos for this chat.';
    default: return 'That didn’t go through.';
  }
}

function setOnline(online, waiting) {
  if (typeof online !== 'number') return;
  if (online <= 1) el.online.textContent = 'alone';
  else el.online.textContent = `${online} online`;
  el.onlineWrap.title = typeof waiting === 'number'
    ? `${online} connected · ${waiting} waiting`
    : 'People connected right now';
  el.heroOnline.textContent = online > 1
    ? `${online} people online right now`
    : 'Matching people right now';
}

/* ---------------------------------------------------------- chat messages */

function addMessage({ id, kind, value, mine, into }) {
  const target = into || el.messagesInner;
  const row = node('div', 'msg-row' + (mine ? ' mine' : ''));
  const line = node('div', 'msg-line');

  if (kind === 'sticker') {
    line.append(node('span', 'sticker-bubble', value));
  } else if (kind === 'image') {
    const box = node('div', 'bubble photo');
    const img = document.createElement('img');
    img.src = value;
    img.alt = 'Photo';
    img.loading = 'lazy';
    img.addEventListener('load', () => { if (!into) scrollDown(); });
    box.append(img);
    line.append(box);
  } else {
    const bubble = node('div', 'bubble', value);
    // كل رسالة بتتكتب في اتجاهها هي: عربي يمين، إنجليزي شمال
    bubble.setAttribute('dir', 'auto');
    line.append(bubble);
  }

  // reaction trigger
  const add = node('button', 'react-add');
  add.type = 'button';
  add.setAttribute('aria-label', 'React to this message');
  add.append(svg(['M12 5v14', 'M5 12h14'], 13, 2.4));
  if (id && !into) {
    add.addEventListener('click', (e) => {
      e.stopPropagation();
      openReactPop(add, id);
    });
  } else {
    add.hidden = true;
  }
  line.append(add);

  row.append(line);

  const reacts = node('div', 'reacts');
  reacts.hidden = true;
  row.append(reacts);

  target.append(row);

  if (id && !into) {
    msgNodes.set(id, { row, reacts });
    row.addEventListener('click', () => row.classList.add('show-react'));
  }

  if (!into) {
    msgCount++;
    el.openers.hidden = true;
    hideTyping();
    scrollDown();
  }
  return row;
}

function setRoomToken(token) {
  roomToken = token || null;
  try {
    if (token) sessionStorage.setItem('sc.room', token);
    else sessionStorage.removeItem('sc.room');
  } catch { /* private mode */ }
}

function sys(text, into) {
  (into || el.messagesInner).append(node('div', 'sys', text));
  if (!into) scrollDown();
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

/* -------------------------------------------------------------- reactions */

function applyReactions(id, reactions) {
  const entry = msgNodes.get(id);
  if (!entry) return;
  const box = entry.reacts;
  const previous = new Set([...box.querySelectorAll('.react-chip')].map((c) => c.dataset.emoji));

  box.replaceChildren();
  box.hidden = reactions.length === 0;

  for (const r of reactions) {
    const chip = node('button', 'react-chip' + (r.mine ? ' mine' : ''));
    chip.type = 'button';
    chip.dataset.emoji = r.e;
    chip.setAttribute('aria-pressed', String(Boolean(r.mine)));
    chip.setAttribute('aria-label', `${r.e} ${r.n}`);
    chip.append(node('span', null, r.e));
    chip.append(node('span', null, String(r.n)));
    if (previous.has(r.e)) chip.classList.add('bump');
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      send({ t: 'react', id, emoji: r.mine ? null : r.e });
    });
    box.append(chip);
  }
}

function openReactPop(anchor, id) {
  reactTarget = id;
  const rect = anchor.getBoundingClientRect();
  el.reactPop.hidden = false;
  const popW = el.reactPop.offsetWidth || 236;
  const left = Math.min(Math.max(8, rect.left + rect.width / 2 - popW / 2), window.innerWidth - popW - 8);
  const top = rect.top - el.reactPop.offsetHeight - 8;
  el.reactPop.style.left = `${left}px`;
  el.reactPop.style.top = `${Math.max(8, top)}px`;
}

function closeReactPop() {
  el.reactPop.hidden = true;
  reactTarget = null;
}

el.reactPop.addEventListener('click', (e) => {
  const opt = e.target.closest('.react-opt');
  if (!opt || !reactTarget) return;
  send({ t: 'react', id: reactTarget, emoji: opt.dataset.emoji });
  closeReactPop();
});

/* ----------------------------------------------------------------- typing */

function sendTyping() {
  const now = Date.now();
  if (now - lastTypingSent < TYPING_GAP) return;
  lastTypingSent = now;
  send({ t: 'typing' });
}

function showTyping() {
  if (phase !== 'chat') return;
  el.typing.hidden = false;
  el.typing.classList.add('show');
  clearTimeout(typingTimer);
  typingTimer = setTimeout(hideTyping, TYPING_HOLD);
  scrollDown();
}

function hideTyping() {
  clearTimeout(typingTimer);
  el.typing.hidden = true;
  el.typing.classList.remove('show');
}

/* ------------------------------------------------------------------ tabs */

const tabsWrap = document.querySelector('.tabs');
let tabIndicator = null;

function moveTabIndicator(animate = true) {
  if (!tabsWrap) return;
  if (!tabIndicator) {
    tabIndicator = document.createElement('span');
    tabIndicator.className = 'tab-indicator';
    tabIndicator.setAttribute('aria-hidden', 'true');
    tabsWrap.prepend(tabIndicator);
  }
  const active = tabsWrap.querySelector('.tab.is-active');
  const c = tabsWrap.getBoundingClientRect();
  if (!active || !active.getBoundingClientRect().width) {
    tabIndicator.classList.remove('is-ready');
    return;
  }
  const r = active.getBoundingClientRect();
  if (!animate) tabIndicator.style.transition = 'none';
  tabIndicator.style.width = `${r.width}px`;
  tabIndicator.style.height = `${r.height}px`;
  tabIndicator.style.transform = `translate(${r.left - c.left}px, ${r.top - c.top}px)`;
  tabIndicator.classList.add('is-ready');
  if (!animate) {
    void tabIndicator.offsetWidth;
    tabIndicator.style.transition = '';
  }
}

/* ------------------------------------------------------- swipe between tabs */

const TAB_ORDER = ['chat', 'friends', 'history', 'settings'];
const SWIPE_LOCK = 12;
const SWIPE_SLOP = 1.2;
let swipe = null;
let swallowClickUntil = 0;

function tabGeometry(name) {
  const el2 = tabsWrap && tabsWrap.querySelector(`.tab[data-tab="${name}"]`);
  if (!el2) return null;
  const c = tabsWrap.getBoundingClientRect();
  const r = el2.getBoundingClientRect();
  if (!r.width) return null;
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}

function paintIndicator(g) {
  if (!tabIndicator || !g) return;
  tabIndicator.style.width = `${g.w}px`;
  tabIndicator.style.height = `${g.h}px`;
  tabIndicator.style.transform = `translate(${g.x}px, ${g.y}px)`;
  tabIndicator.classList.add('is-ready');
}

function swipeRender(dx) {
  const from = tabGeometry(TAB_ORDER[swipe.i0]);
  if (!from) return;
  const rtl = document.documentElement.dir === 'rtl';
  const forward = dx < 0 ? (rtl ? -1 : 1) : (rtl ? 1 : -1);
  const to = tabGeometry(TAB_ORDER[swipe.i0 + forward]);
  if (!to) {
    // آخر تاب: مقاومة بدل ما نعدي
    const rubber = Math.max(-1, Math.min(1, dx / from.w)) * 0.22;
    paintIndicator({ x: from.x + rubber * from.w, y: from.y, w: from.w, h: from.h });
    return;
  }
  const p = Math.max(0, Math.min(1, Math.abs(dx) / from.w));
  paintIndicator({
    x: from.x + (to.x - from.x) * p,
    y: from.y,
    w: from.w + (to.w - from.w) * p,
    h: from.h,
  });
}

function swipeTarget(t) {
  if (!t || !t.closest) return false;
  if (!t.closest('.tabs, .stage')) return false;
  if (t.closest('input, textarea, select, [contenteditable], .game-sheet, .sheet, .modal, .notif-panel, .sticker-pop, .react-pop, [data-noswipe]')) return false;
  return true;
}

function swipeBegin(target, x, y, kind) {
  if (swipe) return;
  if (!swipeTarget(target)) return;
  swipe = { kind, x0: x, y0: y, dx: 0, i0: Math.max(0, TAB_ORDER.indexOf(tab)), locked: false };
}

function swipeUpdate(x, y) {
  if (!swipe) return false;
  const dx = x - swipe.x0;
  const dy = y - swipe.y0;
  if (!swipe.locked) {
    if (Math.abs(dy) > SWIPE_LOCK && Math.abs(dy) > Math.abs(dx)) { swipe = null; return false; }
    if (Math.abs(dx) < SWIPE_LOCK || Math.abs(dx) < Math.abs(dy) * SWIPE_SLOP) return false;
    swipe.locked = true;
    document.body.classList.add('is-swiping');
  }
  swipe.dx = dx;
  swipeRender(dx);
  return true;
}

function swipeFinish() {
  if (!swipe) return;
  const s = swipe;
  swipe = null;
  document.body.classList.remove('is-swiping');
  if (!s.locked) return;
  swallowClickUntil = performance.now() + 320;
  const from = tabGeometry(TAB_ORDER[s.i0]);
  const rtl = document.documentElement.dir === 'rtl';
  const forward = s.dx < 0 ? (rtl ? -1 : 1) : (rtl ? 1 : -1);
  const p = from ? Math.min(1, Math.abs(s.dx) / from.w) : 0;
  let next = s.i0;
  if (p > 0.5 && TAB_ORDER[s.i0 + forward]) next = s.i0 + forward;
  if (tabIndicator) {
    tabIndicator.style.transition = '';
    void tabIndicator.offsetWidth;
  }
  setTab(TAB_ORDER[next]);
}

/* لمس: بنمسك الحركة بنفسنا عشان نمنع السكرول بس لما نتأكد إنها أفقية */
document.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) return;
  swipeBegin(e.target, e.touches[0].clientX, e.touches[0].clientY, 'touch');
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (!swipe || swipe.kind !== 'touch') return;
  const t = e.touches[0];
  if (!t) return;
  if (swipeUpdate(t.clientX, t.clientY) && e.cancelable) e.preventDefault();
}, { passive: false });

document.addEventListener('touchend', () => swipeFinish(), { passive: true });
document.addEventListener('touchcancel', () => swipeFinish(), { passive: true });

/* ماوس: نفس الحكاية للسحب بالماوس */
document.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  swipeBegin(e.target, e.clientX, e.clientY, 'mouse');
}, { passive: true });

document.addEventListener('mousemove', (e) => {
  if (!swipe || swipe.kind !== 'mouse') return;
  swipeUpdate(e.clientX, e.clientY);
}, { passive: true });

document.addEventListener('mouseup', () => swipeFinish(), { passive: true });

document.addEventListener('click', (e) => {
  if (performance.now() < swallowClickUntil) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

function setTab(name) {
  tab = name;
  for (const t of el.tabs) {
    const on = t.dataset.tab === name;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', String(on));
  }
  for (const n of el.navItems) n.classList.toggle('is-active', n.dataset.tab === name);
  moveTabIndicator();

  el.viewFriends.hidden = name !== 'friends';
  el.viewHistory.hidden = name !== 'history';
  el.viewSettings.hidden = name !== 'settings';

  if (name === 'chat') {
    renderPhase();
  } else {
    el.viewLanding.hidden = true;
    el.viewSearch.hidden = true;
    el.viewChat.hidden = true;
    if (name === 'friends') {
      friendUnread = 0;
      updateFriendBadges();
      renderFriends();
      sendFriendsWatch();
    }
    if (name === 'history') renderHistory();
    if (name === 'settings') renderSettings();
  }
}

for (const t of el.tabs) t.addEventListener('click', () => setTab(t.dataset.tab));

window.addEventListener('resize', () => moveTabIndicator(false));

/* التابات بتتغير عرضها (لغة، بادج) — المؤشر يتبع من غير حركة */
if (window.ResizeObserver) new ResizeObserver(() => moveTabIndicator(false)).observe(tabsWrap);
if (window.MutationObserver) {
  new MutationObserver(() => moveTabIndicator(false)).observe(tabsWrap, { childList: true, subtree: true, characterData: true });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveTabIndicator(false));
window.addEventListener('load', () => moveTabIndicator(false));
for (const n of el.navItems) n.addEventListener('click', () => setTab(n.dataset.tab));

function renderPhase() {
  el.viewLanding.hidden = phase !== 'landing';
  el.viewSearch.hidden = phase !== 'search';
  el.viewChat.hidden = !(phase === 'chat' || phase === 'ended');
}

function updateFriendBadges() {
  const on = friendUnread > 0;
  el.friendsBadge.hidden = !on;
  el.friendsBadge.textContent = on ? String(friendUnread) : '';
  el.friendsNavBadge.hidden = !on;
}

/* ------------------------------------------------------------------ phases */

function showLanding() {
  phase = 'landing';
  stopElapsed();
  closeGame();
  closeStickers();
  closeReactPop();
  renderPhase();
  setTab('chat');
}

function showSearch(sub) {
  if (phase === 'chat') finishSession();
  phase = 'search';
  closeGame();
  closeStickers();
  closeReactPop();
  el.searchTitle.textContent = 'Looking for someone…';
  el.searchSub.textContent = sub || 'You’ll be connected the moment another person arrives.';
  renderPhase();
  if (tab !== 'chat') setTab('chat');
  startElapsed();
}

function showAlone() {
  phase = 'search';
  stopElapsed();
  el.searchTitle.textContent = 'You’re the only one here';
  el.searchSub.textContent = 'Stay on the page — you’ll be connected the moment someone else arrives.';
  renderPhase();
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

function setPeer(code, hidden) {
  currentCountry = code || null;
  const name = countryName(code);
  if (hidden) {
    el.peerFlag.textContent = '🌍';
    el.peerCountry.textContent = L('Country hidden', 'البلد مخفي');
    el.peerCountry.title = L('They keep their country to themselves', 'مبيقولش بلده');
    return;
  }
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

function showChat(country, isFriend, sid, hidden) {
  stopElapsed();
  closeStickers();
  closeReactPop();
  hideTyping();
  el.messagesInner.replaceChildren();
  el.messagesInner.append(el.openers, el.typing, el.ended);
  el.ended.hidden = true;
  el.skip.hidden = false;
  el.report.hidden = false;
  keptSid = null;
  el.gameBar.hidden = false;
  setGamesSheet(false);
  document.querySelector('.composer-wrap').hidden = false;
  el.peerFlag.classList.remove('ended');
  el.openers.hidden = false;
  msgNodes.clear();
  msgCount = 0;
  el.gamePanel.hidden = true;
  gameType = null;
  gameView = null;
  clearInvite();
  setChips(null);
  setPeer(country, hidden);
  if (country) passportAdd(country);
  peerSid = sid || null;
  keepState = isFriend ? 'friends' : 'idle';
  updateKeep();
  setNote(NOTE_DEFAULT, false);
  phase = 'chat';
  el.peerSub.textContent = (isFriend ? 'Friend · ' : 'Anonymous · ') + 'connected';
  el.input.value = '';
  el.input.style.height = 'auto';
  startSession(country);
  iceCurrent = null;
  el.iceQ.textContent = 'Picking a question…';
  requestIce();
  renderPhase();
  if (tab !== 'chat') setTab('chat');
  setTimeout(() => { if (phase === 'chat') el.input.focus(); }, 40);
}

/* ----------------------------------------------------------- ended state */

function showEnded(reason) {
  const hadMessages = msgCount > 0;
  finishSession();
  hideTyping();
  closeGame();
  closeStickers();
  closeReactPop();
  phase = 'ended';
  el.ended.hidden = false;
  el.skip.hidden = true;
  el.report.hidden = true;
  el.gameBar.hidden = true;
  document.querySelector('.composer-wrap').hidden = true;
  el.peerSub.textContent = 'Chat ended';
  el.peerFlag.classList.add('ended');

  if (hadMessages) sys(`${reason} This chat is in your History for 7 days.`);
  else sys(reason);

  const friends = Boolean(keptSid) || Boolean(peerSid && isFriend(peerSid));
  el.endedCopy.textContent = friends
    ? 'You two kept in touch — they are in your Friends tab, and you can ask them for a chat whenever they are here.'
    : 'You can only become friends while you are both in the chat. Next time, press the heart while the chat is still open.';
  el.endedKeep.hidden = !friends;

  el.messagesInner.append(el.ended);   // the card sits under the transcript and the system line
  renderPhase();
  scrollDown();
}

el.endedKeep.addEventListener('click', () => setTab('friends'));

el.findNew.addEventListener('click', () => {
  el.ended.hidden = true;
  el.gameBar.hidden = false;
  document.querySelector('.composer-wrap').hidden = false;
  el.peerFlag.classList.remove('ended');
  el.messagesInner.replaceChildren(el.openers, el.typing, el.ended);
  msgNodes.clear();
  msgCount = 0;
  if (!send({ t: 'start', prefs })) {
    showLanding();
    return;
  }
  showSearch();
});

/* --------------------------------------------------------------- openers */

function renderIceCats() {
  el.iceCats.replaceChildren(...iceCatalog.map((c) => {
    const b = node('button', 'ice-cat', c.label);
    b.type = 'button';
    b.dataset.cat = c.id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(c.id === iceCat));
    b.addEventListener('click', () => {
      iceCat = c.id;
      renderIceCats();
      requestIce();
    });
    return b;
  }));
}

function requestIce() {
  if (phase !== 'chat') return;
  send({ t: 'ice', action: 'next', category: iceCat });
}

function setIceQuestion(q) {
  if (!q) return;
  iceCurrent = q;
  const cat = iceCatalog.find((c) => c.id === q.cat);
  el.iceTag.textContent = cat ? cat.label : 'Question';
  el.iceQ.textContent = q.text;
  el.iceCard.classList.remove('ice-in');
  void el.iceCard.offsetWidth;
  el.iceCard.classList.add('ice-in');
}

function addIceCard(q, mine, into) {
  if (!q) return;
  const target = into || el.messagesInner;
  const row = node('div', 'msg-row ice-row' + (mine ? ' mine' : ''));
  const card = node('div', 'ice-msg');
  const cat = iceCatalog.find((c) => c.id === q.cat);
  card.append(node('span', 'ice-tag', cat ? `${cat.label} question` : 'Question'));
  card.append(node('p', 'ice-q', q.text));
  card.append(node('span', 'ice-from', mine ? 'You asked' : 'They asked'));
  row.append(card);
  target.append(row);
  if (!into) {
    msgCount++;
    el.openers.hidden = true;
    scrollDown();
  }
}

el.shuffle.addEventListener('click', () => {
  requestIce();
});

el.iceSend.addEventListener('click', () => {
  if (!iceCurrent || phase !== 'chat') return;
  send({ t: 'ice', action: 'send', id: iceCurrent.id });
  requestIce();
});

el.iceBtn.addEventListener('click', () => {
  if (phase !== 'chat') return;
  el.openers.hidden = false;
  requestIce();
  el.openers.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

/* ----------------------------------------------------------------- games */

function setChips(active) {
  for (const card of el.gameBar.querySelectorAll('.game-card')) {
    card.setAttribute('aria-pressed', String(card.dataset.game === active));
  }
}

function gameAction(action, extra) {
  if (!gameType) return;
  send({ t: 'game', game: gameType, action, ...(extra || {}) });
}

function closeGame() {
  if (gameType && phase === 'chat') send({ t: 'game', action: 'end' });
  clearInvite();
  el.gamePanel.hidden = true;
  gameType = null;
  gameView = null;
  setChips(null);
}

function clearInvite() {
  if (inviteEl) {
    inviteEl.remove();
    inviteEl = null;
  }
  pendingInvite = null;
}

function renderInvite(msg) {
  clearInvite();
  pendingInvite = { game: msg.game };
  const row = node('div', 'msg-row');
  const card = node('div', 'game-invite');
  card.append(node('span', 'ice-tag', 'Game invite'));
  card.append(node('p', 'ice-q', `They want to play ${GAME_TITLES[msg.game] || 'a game'}.`));
  const actions = node('div', 'row-actions');
  const accept = node('button', 'btn btn-primary btn-sm', 'Accept');
  accept.type = 'button';
  accept.addEventListener('click', () => {
    send({ t: 'game', game: msg.game, action: 'accept' });
    clearInvite();
  });
  const decline = node('button', 'btn btn-ghost btn-sm', 'Not now');
  decline.type = 'button';
  decline.addEventListener('click', () => {
    send({ t: 'game', game: msg.game, action: 'decline' });
    clearInvite();
  });
  actions.append(accept, decline);
  card.append(actions);
  row.append(card);
  el.messagesInner.append(row);
  inviteEl = row;
  scrollDown();
}

/** بنحفظ اللي مكتوب في خانات اللعبة قبل إعادة الرسم، عشان الكتابة متضيعش. */
function gameInputState() {
  const state = {};
  for (const input of el.gameBody.querySelectorAll('input, textarea')) {
    const key = input.dataset.k;
    if (!key) continue;
    state[key] = input.type === 'radio' || input.type === 'checkbox' ? input.checked : input.value;
  }
  return state;
}

function restoreGameInputs(state) {
  for (const input of el.gameBody.querySelectorAll('input, textarea')) {
    const key = input.dataset.k;
    if (!key || state[key] === undefined) continue;
    if (input.type === 'radio' || input.type === 'checkbox') input.checked = Boolean(state[key]);
    else input.value = state[key];
  }
}

function renderGame(msg) {
  if (!msg.game) {
    el.gamePanel.hidden = true;
    gameType = null;
    gameView = null;
    setChips(null);
    clearInvite();
    scrollDown();
    return;
  }

  if (msg.status === 'invited') {
    el.gamePanel.hidden = true;
    gameType = null;
    setChips(null);
    if (msg.invitedByMe) {
      clearInvite();
      el.gameStatus.textContent = '';
      setNote(`Invite sent — waiting for them to accept the ${GAME_TITLES[msg.game] || 'game'}.`, false);
    } else {
      renderInvite(msg);
      notify('game', 'Game invite', `They want to play ${GAME_TITLES[msg.game] || 'a game'}.`, msg.game);
    }
    return;
  }

  clearInvite();
  gameType = msg.game;
  gameView = msg.state;
  el.gamePanel.hidden = false;
  el.gameTitle.textContent = GAME_TITLES[msg.game] || 'Game';
  // النقط والجولة بيظهروا بس لما يبقى فيهم حاجة تستاهل
  const total = msg.score ? msg.score.me + msg.score.them : 0;
  const score = total > 0 ? `You ${msg.score.me} — ${msg.score.them} Them` : '';
  const round = msg.round > 1 ? `Round ${msg.round}` : '';
  if (/^Invite sent/.test(el.note.textContent)) setNote(NOTE_DEFAULT, false);
  const line = statusLine(msg.game, msg.state);
  el.gameStatus.textContent = [line, score, round].filter(Boolean).join(' · ');
  setChips(msg.game);

  const typed = gameInputState();
  el.gameBody.replaceChildren(...buildGame(msg.game, msg.state));
  restoreGameInputs(typed);
  // الألعاب اللي بتبني سجل (قصة/أسئلة) بتنزل لآخر حاجة؛ البوردات لأ
  if (msg.game === 'emoji' || msg.game === 'q20') el.gameBody.scrollTop = el.gameBody.scrollHeight;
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
  if (type === 'wyr' || type === 'tot') {
    if (s.revealed) return s.mine === s.theirs ? 'Same answer!' : 'Different answers';
    if (s.mine !== null) return 'Waiting for them…';
    if (s.picked.them) return 'They picked — your turn';
    return 'Pick one';
  }
  if (type === 'truths') {
    if (s.winner === 'me') return 'You won this round 🎉';
    if (s.winner === 'them') return 'They won this round';
    if (s.phase === 'write') return s.role === 'set' ? 'Your turn — write three' : 'They are writing';
    if (s.phase === 'guess') return s.role === 'guess' ? 'Pick the lie' : 'They are guessing';
    return '';
  }
  if (type === 'q20') {
    if (s.winner === 'me') return 'You won this round 🎉';
    if (s.winner === 'them') return 'They won this round';
    if (s.role === 'think') return s.waiting ? 'Answer their question' : 'Waiting for a question';
    return s.waiting ? 'Waiting for their answer' : 'Your question';
  }
  if (type === 'emoji') {
    if (s.done) return 'Story complete';
    return s.turn === 'me' ? 'Your turn' : 'Their turn';
  }
  if (type === 'dots') {
    if (s.done) return s.winner === 'draw' ? 'It’s a draw' : s.winner === 'me' ? 'You won 🎉' : 'They won';
    return s.turn === 'me' ? 'Your turn — draw a line' : 'Their turn';
  }
  if (type === 'battle') {
    if (s.done) return s.winner === 'me' ? 'You sank them 🎉' : 'They sank you';
    return s.turn === 'me' ? 'Your shot' : 'Their shot';
  }
  if (type === 'pairs') {
    if (s.done) return s.winner === 'draw' ? 'It’s a draw' : s.winner === 'me' ? 'You won 🎉' : 'They won';
    return s.turn === 'me' ? 'Flip two cards' : 'Their turn';
  }
  if (type === 'hunt') {
    if (s.done) return s.winner === 'draw' ? 'It’s a draw' : s.winner === 'me' ? 'You won 🎉' : 'They won';
    return s.turn === 'me' ? 'Your pick' : 'Their pick';
  }
  if (DUEL_GAMES.includes(type)) {
    if (s.phase === 'result') {
      return s.winner === 'draw' ? 'It’s a draw' : s.winner === 'me' ? 'You won 🎉' : 'They won';
    }
    return s.turn === 'me' ? 'Your turn — play it' : 'They are playing…';
  }
  return '';
}

/* --------------------------------------- ألعاب السكور (اكسر رقمه) */

const DUEL_GAMES = ['pulse', 'pour', 'quick', 'clock', 'halves', 'dodge', 'flash', 'bounce'];

function duelVerdict(s) {
  if (s.winner === 'draw') return 'Same number — nobody takes the round.';
  if (s.winner === 'me') return 'Your number holds.';
  return 'They beat it.';
}

function duelStartButton(stage, type, onStart) {
  const go = node('button', 'btn btn-primary btn-sm', 'Start');
  go.type = 'button';
  go.addEventListener('click', () => {
    go.remove();
    onStart();
  });
  stage.append(go);
}

/* مرة واحدة بس: أي لعبة بتبلّغ السكور مرة واحدة وبس */
function duelOnce(fn) {
  let sent = false;
  return (value) => {
    if (sent) return;
    sent = true;
    fn(Math.max(0, Math.round(value)));
  };
}

/* ------------------------------------------------------------ نبض */
function runPulse(stage, done) {
  const track = node('div', 'pulse-track');
  track.append(node('div', 'pulse-zone'), node('div', 'pulse-mark'));
  const mark = track.lastChild;
  const hint = node('p', 'duel-hint', 'Tap when the marker is in the light. Five taps.');
  stage.append(track, hint);
  let pos = 0;
  let dir = 1;
  let taps = 0;
  let total = 0;
  let raf = 0;
  let live = true;
  const step = () => {
    if (!live) return;
    pos += dir * 1.7;
    if (pos >= 100) { pos = 100; dir = -1; }
    if (pos <= 0) { pos = 0; dir = 1; }
    mark.style.left = pos + '%';
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  track.addEventListener('pointerdown', () => {
    if (!live) return;
    total += Math.max(0, 100 - Math.abs(pos - 50) * 4);
    taps += 1;
    if (taps >= 5) {
      live = false;
      cancelAnimationFrame(raf);
      hint.textContent = 'Done';
      setTimeout(() => done(total / 5), 400);
      return;
    }
    hint.textContent = `${taps} of 5`;
  });
}

/* ------------------------------------------------------------ صب */
function runPour(stage, done) {
  const target = 32 + Math.round(Math.random() * 42);
  const glass = node('div', 'pour-glass');
  const fill = node('div', 'pour-fill');
  const line = node('div', 'pour-target');
  line.style.bottom = target + '%';
  glass.append(fill, line);
  const hint = node('p', 'duel-hint', 'Hold to pour. Let go at the line.');
  stage.append(glass, hint);
  let level = 0;
  let raf = 0;
  let holding = false;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    const off = Math.abs(level - target);
    hint.textContent = off < 3 ? 'Dead on' : `${Math.round(off)}% off`;
    setTimeout(() => done(100 - off * 3), 550);
  };
  const tick = () => {
    if (!holding) return;
    level = Math.min(100, level + 1.4);
    fill.style.height = level + '%';
    if (level >= 100) { holding = false; finish(); return; }
    raf = requestAnimationFrame(tick);
  };
  glass.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (holding || over) return;
    holding = true;
    raf = requestAnimationFrame(tick);
  });
  const release = () => {
    if (!holding) return;
    holding = false;
    finish();
  };
  glass.addEventListener('pointerup', release);
  glass.addEventListener('pointerleave', release);
  glass.addEventListener('pointercancel', release);
}

/* ------------------------------------------------------ سحب سريع */
function runQuick(stage, done) {
  const pad = node('div', 'quick-pad', 'Wait for it…');
  const hint = node('p', 'duel-hint', 'Tap the moment it says DRAW.');
  stage.append(pad, hint);
  let armed = false;
  let over = false;
  let t0 = 0;
  const timer = setTimeout(() => {
    armed = true;
    t0 = performance.now();
    pad.textContent = 'DRAW!';
    pad.classList.add('go');
  }, 1300 + Math.random() * 2200);
  pad.addEventListener('pointerdown', () => {
    if (over) return;
    over = true;
    if (!armed) {
      clearTimeout(timer);
      pad.textContent = 'Too soon';
      hint.textContent = 'You moved before DRAW.';
      setTimeout(() => done(0), 700);
      return;
    }
    const ms = performance.now() - t0;
    pad.textContent = `${Math.round(ms)} ms`;
    hint.textContent = ms < 180 ? 'Lightning' : ms < 300 ? 'Quick' : 'Slow hand';
    setTimeout(() => done(100 - (ms - 170) / 6), 550);
  });
}

/* ------------------------------------------------ وقّف الساعة */
function runClock(stage, done) {
  const pad = node('div', 'clock-pad', 'Stop at exactly 10.00s');
  const btn = node('button', 'btn btn-primary btn-sm', 'Start');
  btn.type = 'button';
  const hint = node('p', 'duel-hint', 'No timer on screen. Count in your head.');
  stage.append(pad, btn, hint);
  let running = false;
  let t0 = 0;
  btn.addEventListener('click', () => {
    if (!running) {
      running = true;
      t0 = performance.now();
      pad.textContent = 'Counting…';
      btn.textContent = 'Stop';
      return;
    }
    const secs = (performance.now() - t0) / 1000;
    running = false;
    btn.remove();
    pad.textContent = `${secs.toFixed(2)}s`;
    hint.textContent = `${secs > 10 ? 'Late' : 'Early'} by ${Math.abs(secs - 10).toFixed(2)}s`;
    setTimeout(() => done(100 - Math.abs(secs - 10) * 25), 650);
  });
}

/* ------------------------------------------------------------ نص */
function runHalves(stage, done) {
  const bar = node('div', 'halves-bar');
  const cut = node('div', 'halves-cut');
  bar.append(cut);
  const hint = node('p', 'duel-hint', 'Tap where half of the bar is.');
  let pct = null;
  bar.addEventListener('pointerdown', (e) => {
    const r = bar.getBoundingClientRect();
    pct = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    cut.style.left = pct + '%';
    hint.textContent = `${Math.round(pct)}% — lock it in`;
  });
  const lock = node('button', 'btn btn-primary btn-sm', 'Lock it in');
  lock.type = 'button';
  lock.addEventListener('click', () => {
    if (pct === null) {
      hint.textContent = 'Tap the bar first.';
      return;
    }
    const off = Math.abs(pct - 50);
    lock.remove();
    hint.textContent = off < 1 ? 'Perfect half' : `${(off * 2).toFixed(0)}% off`;
    setTimeout(() => done(100 - off * 4), 600);
  });
  stage.append(bar, hint, lock);
}

/* ------------------------------------------------------ اتجنب الخط */
function runDodge(stage, done) {
  const field = node('div', 'dodge-field');
  const runner = node('div', 'dodge-runner');
  const line = node('div', 'dodge-line');
  field.append(runner, line);
  const hint = node('p', 'duel-hint', 'Tap to jump the line. One miss ends it.');
  stage.append(field, hint);
  let x = 0;
  let dir = 1;
  let jumps = 0;
  let jumpFrames = 0;
  let raf = 0;
  let live = true;
  const step = () => {
    if (!live) return;
    const prev = x;
    x += dir * 2.7;
    if (x >= 100) { x = 100; dir = -1; }
    if (x <= 0) { x = 0; dir = 1; }
    line.style.left = x + '%';
    if (jumpFrames > 0) {
      jumpFrames -= 1;
      if (jumpFrames === 0) runner.classList.remove('up');
    }
    if ((prev - 50) * (x - 50) <= 0) {
      if (jumpFrames > 0) {
        jumps += 1;
        hint.textContent = `${jumps} dodged`;
      } else {
        live = false;
        cancelAnimationFrame(raf);
        hint.textContent = jumps === 1 ? '1 dodge' : `${jumps} dodged`;
        setTimeout(() => done(jumps), 500);
        return;
      }
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  const jump = () => {
    if (!live) return;
    if (jumpFrames > 0) return;
    jumpFrames = 16;
    runner.classList.add('up');
  };
  field.addEventListener('pointerdown', jump);
}

/* ---------------------------------------------------- لمعة متكررة */
function runFlash(stage, done) {
  const grid = node('div', 'flash-grid');
  const cells = [];
  for (let i = 0; i < 9; i += 1) {
    const c = node('div', 'flash-cell');
    grid.append(c);
    cells.push(c);
  }
  const hint = node('p', 'duel-hint', 'Watch the pattern, then tap it back.');
  stage.append(grid, hint);
  let seq = [];
  let step = 0;
  let showing = true;
  let level = 0;
  let over = false;
  const lit = (i) => new Promise((resolve) => {
    cells[i].classList.add('lit');
    setTimeout(() => {
      cells[i].classList.remove('lit');
      setTimeout(resolve, 150);
    }, 360);
  });
  const playSeq = async () => {
    showing = true;
    hint.textContent = 'Watch…';
    for (const i of seq) {
      if (over) return;
      await lit(i);
    }
    showing = false;
    step = 0;
    hint.textContent = `Repeat ${seq.length}`;
  };
  const grow = async () => {
    if (over) return;
    level += 1;
    seq = seq.concat([Math.floor(Math.random() * 9)]);
    await playSeq();
  };
  const fail = () => {
    over = true;
    hint.textContent = level <= 1 ? 'Missed the first one' : `You got ${level - 1} in a row`;
    setTimeout(() => done(level - 1), 600);
  };
  cells.forEach((c, i) => c.addEventListener('pointerdown', () => {
    if (showing || over) return;
    if (seq[step] !== i) {
      fail();
      return;
    }
    cells[i].classList.add('lit');
    setTimeout(() => cells[i].classList.remove('lit'), 180);
    step += 1;
    if (step >= seq.length) {
      showing = true;
      setTimeout(() => grow(), 420);
    }
  }));
  grow();
}

/* ------------------------------------------------------ طلقة مرتدة */
function runBounce(stage, done) {
  const target = 24 + Math.round(Math.random() * 52);
  const lane = node('div', 'bounce-lane');
  const bull = node('div', 'bounce-bull');
  bull.style.left = target + '%';
  const ball = node('div', 'bounce-ball');
  lane.append(bull, ball);
  const meter = node('div', 'bounce-meter');
  const power = node('div', 'bounce-power');
  meter.append(power);
  const hint = node('p', 'duel-hint', 'Tap to stop the power. Land on the ring.');
  stage.append(lane, meter, hint);
  let p = 0;
  let dir = 1;
  let raf = 0;
  let over = false;
  const tick = () => {
    if (over) return;
    p += dir * 2.1;
    if (p >= 100) { p = 100; dir = -1; }
    if (p <= 0) { p = 0; dir = 1; }
    power.style.width = p + '%';
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  stage.addEventListener('pointerdown', () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    ball.style.left = p + '%';
    const off = Math.abs(p - target);
    hint.textContent = off < 5 ? 'Bullseye' : `${Math.round(off)} off`;
    setTimeout(() => done(100 - off * 3), 700);
  });
}

const DUEL_RUNNERS = {
  pulse: runPulse,
  pour: runPour,
  quick: runQuick,
  clock: runClock,
  halves: runHalves,
  dodge: runDodge,
  flash: runFlash,
  bounce: runBounce,
};

function buildDuel(type, s) {
  const wrap = node('div', 'duel-wrap');
  const parts = [wrap];

  if (s.phase === 'result') {
    wrap.append(node('div', 'duel-scores', `You ${s.mine} — ${s.theirs} Them`));
    wrap.append(node('p', 'duel-hint', duelVerdict(s)));
    return withNewGame(parts, s);
  }

  if (s.turn === 'them') {
    wrap.append(node('p', 'duel-hint', s.mine === null
      ? 'They are playing…'
      : `You scored ${s.mine}. They are playing…`));
    return withNewGame(parts, s);
  }

  if (s.theirs !== null) {
    wrap.append(node('p', 'duel-hint', `They scored ${s.theirs}. Beat it.`));
  } else {
    wrap.append(node('p', 'duel-hint', 'You go first.'));
  }

  const stage = node('div', 'duel-stage');
  wrap.append(stage);
  const report = duelOnce((value) => {
    stage.replaceChildren(node('p', 'duel-hint', `You scored ${value}. Waiting for them…`));
    gameAction('score', { value });
  });
  duelStartButton(stage, type, () => DUEL_RUNNERS[type](stage, report));
  return withNewGame(parts, s);
}

function buildGame(type, s) {
  if (type === 'ttt') return withNewGame([buildTtt(s)], s);
  if (type === 'c4') return withNewGame([buildC4(s)], s);
  if (type === 'rps') return buildRps(s);
  if (type === 'wyr') return buildPair(s, 'Would you rather…');
  if (type === 'tot') return buildPair(s, 'This or that?');
  if (type === 'truths') return buildTruths(s);
  if (type === 'q20') return buildQ20(s);
  if (type === 'emoji') return buildEmoji(s);
  if (type === 'dots') return buildDots(s);
  if (type === 'battle') return buildBattle(s);
  if (type === 'pairs') return buildPairs(s);
  if (type === 'hunt') return buildHunt(s);
  if (DUEL_GAMES.includes(type)) return buildDuel(type, s);
  return [];
}

function actionButton(label, action) {
  const b = node('button', 'btn btn-soft btn-sm', label);
  b.type = 'button';
  b.addEventListener('click', () => gameAction(action));
  return b;
}

function withNewGame(parts, s) {
  if (s.winner) parts.push(actionButton('Rematch', 'rematch'));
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

/* ألعاب الكلام: تفضل إيه / هذا ولا ده — نفس الشكل، سؤالين واختيار */

function buildPair(s, prompt) {
  const parts = [node('div', 'wyr-q', prompt)];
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

  if (s.revealed) parts.push(actionButton('Next one', 'next'));
  return parts;
}

/* تلاتة حاجات وواحدة كدبة */

function talkInput(key, placeholder, max) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'talk-input';
  input.maxLength = max;
  input.placeholder = placeholder;
  input.dataset.k = key;
  input.autocomplete = 'off';
  return input;
}

function buildTruths(s) {
  const parts = [];

  if (s.phase === 'write' && s.role === 'set') {
    parts.push(node('div', 'wyr-q', 'Two true things and one lie about you'));
    const form = node('div', 'talk-form');
    const rows = [];

    for (let i = 0; i < 3; i++) {
      const row = node('div', 'talk-row');
      row.append(talkInput('line' + i, i === 2 ? 'One more…' : 'Something about you…', 140));
      const pick = node('label', 'talk-lie');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'sc-lie';
      radio.value = String(i);
      radio.dataset.k = 'lie' + i;
      pick.append(radio, node('span', null, 'Lie'));
      row.append(pick);
      form.append(row);
      rows.push(row);
    }

    const go = node('button', 'btn btn-primary btn-sm', 'Send it');
    go.type = 'button';
    go.addEventListener('click', () => {
      const lines = [0, 1, 2].map((i) => (form.querySelector(`[data-k="line${i}"]`).value || '').trim());
      const lie = form.querySelector('input[name="sc-lie"]:checked');
      if (lines.some((t) => !t)) {
        setNote('Fill all three lines first.', true);
        return;
      }
      if (!lie) {
        setNote('Pick which one is the lie.', true);
        return;
      }
      gameAction('write', { lines, lie: Number(lie.value) });
    });
    form.append(go);
    parts.push(form);
    parts.push(node('p', 'talk-note', 'They will see the three lines and pick the lie.'));
    return parts;
  }

  if (s.phase === 'write') {
    parts.push(node('div', 'wyr-q', 'They are writing three things'));
    parts.push(node('p', 'talk-note', 'Two are true, one is a lie. Wait for their lines.'));
    return parts;
  }

  if (s.lines) {
    const list = node('div', 'talk-list');
    s.lines.forEach((line, i) => {
      const revealed = s.phase === 'reveal';
      const cls = 'talk-line' + (revealed ? (line.lie ? ' lie' : ' truth') : '');
      if (s.phase === 'guess' && s.role === 'guess') {
        const b = node('button', cls, line.text);
        b.type = 'button';
        b.addEventListener('click', () => gameAction('guess', { index: i }));
        list.append(b);
      } else {
        const row = node('div', cls);
        row.append(node('span', 'talk-text', line.text));
        if (revealed) row.append(node('span', 'talk-tag', line.lie ? 'Lie' : 'True'));
        list.append(row);
      }
    });
    parts.push(list);
  }

  if (s.phase === 'guess') {
    parts.push(node('p', 'talk-note', s.role === 'guess'
      ? 'Pick the one you think is a lie.'
      : 'Waiting for their guess…'));
  }

  if (s.phase === 'reveal') {
    const picked = typeof s.guess === 'number' ? s.guess + 1 : null;
    if (picked) {
      parts.push(node('p', 'talk-note', s.role === 'guess'
        ? `You picked line ${picked}.`
        : `They picked line ${picked}.`));
    }
    parts.push(actionButton('Next round', 'rematch'));
  }

  return parts;
}

/* عشرين سؤال */

function buildQ20(s) {
  const parts = [];
  const head = node('div', 'q20-head');
  head.append(node('span', 'wyr-q', `Category · ${s.cat}`));
  head.append(node('span', 'q20-left', `${s.left} of 20 left`));
  parts.push(head);

  if (s.role === 'think') {
    parts.push(node('div', 'q20-secret', `Your thing: ${s.secret || '—'}`));
  }

  const log = node('div', 'q20-log');
  if (!s.log.length && s.role === 'guess') {
    log.append(node('p', 'talk-note', 'Ask a yes or no question.'));
  }
  for (const entry of s.log) {
    const row = node('div', 'q20-entry' + (entry.guess ? ' guess' : ''));
    row.append(node('span', 'q20-q', entry.q));
    row.append(node('span', 'q20-a ' + (entry.a || 'wait'),
      entry.a === 'yes' ? 'Yes' : entry.a === 'no' ? 'No' : entry.a === 'kindof' ? 'Kind of' : '…'));
    log.append(row);
  }
  parts.push(log);

  if (s.phase === 'ask' && s.role === 'think') {
    if (s.waiting) {
      const row = node('div', 'q20-answers');
      for (const [value, label] of [['yes', 'Yes'], ['no', 'No'], ['kindof', 'Kind of']]) {
        const b = node('button', 'btn btn-soft btn-sm', label);
        b.type = 'button';
        b.addEventListener('click', () => gameAction('answer', { value }));
        row.append(b);
      }
      parts.push(row);
    }
  }

  if (s.phase === 'ask' && s.role === 'guess') {
    const form = node('div', 'talk-form');
    const input = talkInput('ask', 'Is it alive? Can you hold it?', 120);
    input.disabled = s.waiting;

    const ask = () => {
      const text = input.value.trim();
      if (!text) {
        setNote('Type a question first.', true);
        return;
      }
      input.value = '';
      gameAction('ask', { text });
    };
    const guess = () => {
      const text = input.value.trim();
      if (!text) {
        setNote('Type your guess first.', true);
        return;
      }
      input.value = '';
      gameAction('guess', { text });
    };

    const buttons = node('div', 'q20-buttons');
    const askBtn = node('button', 'btn btn-soft btn-sm', 'Ask');
    askBtn.type = 'button';
    askBtn.disabled = s.waiting;
    askBtn.addEventListener('click', ask);
    const guessBtn = node('button', 'btn btn-primary btn-sm', 'Guess it');
    guessBtn.type = 'button';
    guessBtn.disabled = s.waiting;
    guessBtn.addEventListener('click', guess);
    buttons.append(askBtn, guessBtn);

    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (!s.waiting) ask();
    });

    form.append(input, buttons);
    parts.push(form);
  }

  if (s.phase === 'over') {
    if (s.secret) parts.push(node('p', 'talk-note', `It was ${s.secret}.`));
    parts.push(actionButton('Next round', 'rematch'));
  }

  return parts;
}

/* قصة إيموجي */

function buildEmoji(s) {
  const parts = [];

  const strip = node('div', 'emoji-prompt');
  for (const e of s.prompt) strip.append(node('span', 'emoji-tile', e));
  parts.push(strip);
  parts.push(node('p', 'talk-note', 'Tell a story together, one line each, using these four.'));

  const list = node('div', 'emoji-lines');
  if (!s.lines.length) {
    list.append(node('p', 'talk-note', s.turn === 'me' ? 'First line is yours.' : 'They start.'));
  }
  for (const line of s.lines) {
    const row = node('div', 'emoji-line' + (line.mine ? ' mine' : ''));
    row.append(node('span', 'emoji-who', line.mine ? 'You' : 'Them'));
    row.append(node('span', 'emoji-text', line.text));
    list.append(row);
  }
  parts.push(list);

  if (!s.done) {
    if (s.turn === 'me') {
      const form = node('div', 'talk-form');
      const input = talkInput('line', 'Your line…', 160);
      const go = node('button', 'btn btn-primary btn-sm', 'Add');
      go.type = 'button';
      const submit = () => {
        const text = input.value.trim();
        if (!text) {
          setNote('Write a line first.', true);
          return;
        }
        input.value = '';
        gameAction('line', { text });
      };
      go.addEventListener('click', submit);
      input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        submit();
      });
      form.append(input, go);
      parts.push(form);
    } else {
      parts.push(node('p', 'talk-note', 'Waiting for their line…'));
    }
  } else {
    const row = node('div', 'q20-buttons');
    const share = node('button', 'btn btn-primary btn-sm', s.shared ? 'Sent to chat' : 'Send to chat');
    share.type = 'button';
    share.disabled = s.shared;
    share.addEventListener('click', () => gameAction('share'));
    row.append(share, actionButton('New story', 'rematch'));
    parts.push(row);
  }

  return parts;
}
/* ------------------------------------------------- نقط وخطوط */

const NS = 'http://www.w3.org/2000/svg';

function dotsEdge(owner, x1, y1, x2, y2, canPick, payload) {
  const line = document.createElementNS(NS, 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  line.setAttribute('class', 'dots-line' + (owner ? ' on ' + owner : ''));
  if (!owner && canPick) {
    line.classList.add('pick');
    line.addEventListener('click', () => gameAction('line', payload));
  }
  return line;
}

function buildDots(s) {
  const cell = 58;
  const pad = 20;
  const w = pad * 2 + (s.cols - 1) * cell;
  const h = pad * 2 + (s.rows - 1) * cell;
  const board = document.createElementNS(NS, 'svg');
  board.setAttribute('viewBox', `0 0 ${w} ${h}`);
  board.setAttribute('class', 'dots-board');
  board.setAttribute('aria-label', 'Dots and boxes board');

  const myTurn = s.turn === 'me' && !s.done;
  const C = s.cols - 1;

  for (let r = 0; r < s.rows - 1; r++) {
    for (let c = 0; c < C; c++) {
      const owner = s.boxes[r * C + c];
      if (!owner) continue;
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', pad + c * cell + 4);
      rect.setAttribute('y', pad + r * cell + 4);
      rect.setAttribute('width', cell - 8);
      rect.setAttribute('height', cell - 8);
      rect.setAttribute('rx', 8);
      rect.setAttribute('class', 'dots-box ' + owner);
      board.append(rect);
    }
  }

  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < C; c++) {
      const i = r * C + c;
      board.append(dotsEdge(s.h[i], pad + c * cell, pad + r * cell, pad + (c + 1) * cell, pad + r * cell,
        myTurn, { kind: 'h', index: i }));
    }
  }

  for (let r = 0; r < s.rows - 1; r++) {
    for (let c = 0; c < s.cols; c++) {
      const i = r * s.cols + c;
      board.append(dotsEdge(s.v[i], pad + c * cell, pad + r * cell, pad + c * cell, pad + (r + 1) * cell,
        myTurn, { kind: 'v', index: i }));
    }
  }

  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', pad + c * cell);
      dot.setAttribute('cy', pad + r * cell);
      dot.setAttribute('r', 4);
      dot.setAttribute('class', 'dots-dot');
      board.append(dot);
    }
  }

  const parts = [board, node('div', 'rps-score', `Boxes: you ${s.score.me} — them ${s.score.them}`)];
  if (s.done) parts.push(actionButton('Rematch', 'rematch'));
  return parts;
}

/* -------------------------------------------------- معركة البحر */

function buildBattle(s) {
  const row = node('div', 'battle-row');

  const mineWrap = node('div', 'battle-wrap');
  mineWrap.append(node('span', 'battle-label', 'Your fleet'));
  const mine = node('div', 'battle-grid mine');
  for (let i = 0; i < s.size * s.size; i++) {
    const ship = s.mine.includes(i);
    const shot = s.incoming[i];
    const cell = node('div', 'battle-cell' + (ship ? ' ship' : '') + (shot ? ' ' + shot : ''),
      shot === 'hit' ? '✕' : shot === 'miss' ? '·' : '');
    mine.append(cell);
  }
  mineWrap.append(mine);

  const theirsWrap = node('div', 'battle-wrap');
  theirsWrap.append(node('span', 'battle-label', `Their sea · ${s.left} left`));
  const grid = node('div', 'battle-grid');
  for (let i = 0; i < s.size * s.size; i++) {
    const state = s.fired[i];
    const b = node('button', 'battle-cell' + (state ? ' ' + state : ''), state === 'hit' ? '✕' : state === 'miss' ? '·' : '');
    b.type = 'button';
    b.disabled = Boolean(state) || s.done || s.turn !== 'me';
    b.setAttribute('aria-label', `Cell ${i + 1}${state ? ', ' + state : ''}`);
    b.addEventListener('click', () => gameAction('fire', { cell: i }));
    grid.append(b);
  }
  theirsWrap.append(grid);
  row.append(mineWrap, theirsWrap);

  const parts = [row];
  if (s.done) parts.push(actionButton('Rematch', 'rematch'));
  return parts;
}

/* ------------------------------------------------ لاقي الأزواج */

function buildPairs(s) {
  const grid = node('div', 'pairs-grid');
  s.cards.forEach((card, i) => {
    const cls = 'pair-card' + (card.sym ? ' up' : '')
      + (card.mine ? ' mine' : '') + (card.them ? ' them' : '') + (card.last ? ' last' : '');
    const b = node('button', cls, card.sym || '');
    b.type = 'button';
    b.disabled = Boolean(card.sym) || s.done || s.turn !== 'me';
    b.setAttribute('aria-label', card.sym ? 'Card, face up' : 'Hidden card');
    b.addEventListener('click', () => gameAction('flip', { index: i }));
    grid.append(b);
  });

  const parts = [grid, node('div', 'rps-score', `${s.found} of ${s.total} pairs`)];
  if (s.done) parts.push(actionButton('Rematch', 'rematch'));
  return parts;
}

/* ------------------------------------------------- صيد الأرقام */

function buildHunt(s) {
  const head = node('div', 'q20-head');
  head.append(node('span', 'wyr-q', `Find ${s.target}`));
  head.append(node('span', 'q20-left', `${s.left} left`));

  const grid = node('div', 'hunt-grid');
  s.cells.forEach((cell, i) => {
    const cls = 'hunt-cell' + (cell.n ? ' open' : '') + (cell.mine ? ' mine' : '') + (cell.them ? ' them' : '');
    const b = node('button', cls, cell.n ? String(cell.n) : '');
    b.type = 'button';
    b.disabled = Boolean(cell.n) || s.done || s.turn !== 'me';
    b.setAttribute('aria-label', cell.n ? `Number ${cell.n}` : 'Hidden number');
    b.addEventListener('click', () => gameAction('pick', { index: i }));
    grid.append(b);
  });

  const parts = [head, grid, node('div', 'rps-score', `Found: you ${s.score.me} — them ${s.score.them}`)];
  if (s.done) parts.push(actionButton('Rematch', 'rematch'));
  return parts;
}

/* ---------------------------------------------------------------- photos */

const MAX_PHOTO_EDGE = 1280;
const MAX_PHOTO_BYTES = 700 * 1024;

function pickPhoto() {
  if (phase !== 'chat') return;
  el.imgInput.value = '';
  el.imgInput.click();
}

function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);

      // بنعيد الترميز دايمًا: بيصغّر الصورة وبيشيل بيانات الكاميرا والموقع من الـ EXIF
      let quality = 0.82;
      let out = canvas.toDataURL('image/jpeg', quality);
      while (out.length * 0.75 > MAX_PHOTO_BYTES && quality > 0.4) {
        quality -= 0.12;
        out = canvas.toDataURL('image/jpeg', quality);
      }
      if (out.length * 0.75 > MAX_PHOTO_BYTES) {
        reject(new Error('big'));
        return;
      }
      resolve(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('type'));
    };
    img.src = url;
  });
}

el.imgBtn.addEventListener('click', pickPhoto);

el.imgInput.addEventListener('change', async () => {
  const file = el.imgInput.files && el.imgInput.files[0];
  if (!file || phase !== 'chat') return;
  if (!/^image\//.test(file.type)) {
    setNote('That file is not a photo we can show.', true);
    return;
  }
  try {
    const data = await shrinkPhoto(file);
    if (!send({ t: 'image', data })) setNote(TEXT.connectionLost, true);
  } catch (err) {
    setNote(err.message === 'big' ? 'That photo is too big — keep it under 700 KB.' : 'That file is not a photo we can show.', true);
  }
});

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
  if (phase !== 'chat') return;
  el.stickerPop.hidden = false;
  el.stickerBtn.setAttribute('aria-expanded', 'true');
}

function closeStickers() {
  el.stickerPop.hidden = true;
  el.stickerBtn.setAttribute('aria-expanded', 'false');
}

/* --------------------------------------------------------------- friends */

function renderFriends() {
  const all = loadFriends();
  const q = (el.friendsSearch.value || '').trim().toLowerCase();
  const list = q
    ? all.filter((f) => (countryName(f.country) || 'stranger').toLowerCase().includes(q))
    : all;

  el.friendsList.replaceChildren();

  if (waitingNotes.length) {
    const box = node('div', 'notes');
    box.append(node('strong', 'notes-title', 'Waiting for you'));
    for (const n of waitingNotes.slice().reverse()) {
      const item = node('div', 'note');
      const who = node('span', 'note-from', 'From ' + String(n.from || '').slice(0, 6));
      const text = node('p', 'note-text', n.text);
      const done = node('button', 'btn btn-ghost btn-sm', 'Got it');
      done.type = 'button';
      done.addEventListener('click', () => {
        waitingNotes = waitingNotes.filter((x) => x.id !== n.id);
        renderFriends();
      });
      item.append(who, text, done);
      box.append(item);
    }
    el.friendsList.append(box);
  }

  if (!all.length) {
    el.friendsList.append(emptyState(
      ['M20.8 8.6a5 5 0 0 0-7.1-7L12 3.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 17.5l8.8-8.9Z'],
      'No friends yet',
      'In a chat, press the heart next to Report. If the other person presses it too, they show up here.'
    ));
    return;
  }

  if (!list.length) {
    el.friendsList.append(emptyState(null, 'Nothing matches', 'Try another name or country.'));
    return;
  }

  for (const f of list) {
    const row = node('div', 'row');
    const flag = node('span', 'peer-flag small', flagEmoji(f.country));
    flag.setAttribute('aria-hidden', 'true');

    const main = node('div', 'row-main');
    main.append(node('strong', null, countryName(f.country) || 'Stranger'));
    const p = presenceLine(f.sid);
    const sub = node('span', 'presence' + (p.online ? ' online' : ''));
    sub.append(node('i', 'dot'));
    sub.append(node('span', null, p.text));
    main.append(sub);

    const actions = node('div', 'row-actions');
    const chat = node('button', 'btn btn-soft btn-sm', 'Chat');
    chat.type = 'button';
    chat.addEventListener('click', () => {
      if (!send({ t: 'friend_ping', sid: f.sid })) toast('Still connecting…');
    });
    const note = node('button', 'btn btn-ghost btn-sm', 'Leave a note');
    note.type = 'button';
    note.addEventListener('click', () => {
      if (row.querySelector('.note-compose')) return;
      const wrap = node('div', 'note-compose');
      const input = node('input', 'note-input');
      input.type = 'text';
      input.maxLength = 280;
      input.placeholder = 'Say something for them to find later';
      input.setAttribute('aria-label', 'Message for ' + (countryName(f.country) || 'your friend'));
      const go = node('button', 'btn btn-soft btn-sm', 'Send');
      go.type = 'button';
      const submit = () => {
        const text = (input.value || '').trim();
        if (!text) return;
        if (!send({ t: 'friend_note', sid: f.sid, text })) { toast('Still connecting…'); return; }
        wrap.remove();
      };
      go.addEventListener('click', submit);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      wrap.append(input, go);
      row.after(wrap);
      input.focus();
    });

    const remove = node('button', 'btn btn-ghost btn-sm', 'Remove');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      removeFriend(f.sid);
      toast('Removed');
    });
    actions.append(chat, note, remove);

    row.append(flag, main, actions);
    el.friendsList.append(row);
  }
}

function emptyState(iconPaths, title, copy) {
  const box = node('div', 'empty');
  if (iconPaths) {
    const ico = node('span', 'empty-ico');
    ico.append(svg(iconPaths, 20, 1.8));
    box.append(ico);
  }
  box.append(node('strong', null, title));
  box.append(node('span', null, copy));
  return box;
}

function showPing() {
  if (!pendingPing) return;
  const name = countryName(pendingPing.country);
  el.pingFlag.textContent = flagEmoji(pendingPing.country);
  el.pingName.textContent = name ? `Stranger from ${name}` : 'A friend';
  el.ping.hidden = false;
  friendUnread++;
  updateFriendBadges();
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
  if (phase !== 'chat') return;
  if (keepState === 'friends') { toast('You’re already friends'); return; }
  if (keepState === 'asked') { toast('Waiting for them to press too'); return; }
  if (!send({ t: 'friend_offer' })) return;
  keepState = 'asked';
  updateKeep();
  toast('Asked to keep in touch');
});

/* --------------------------------------------------------------- history */

function renderHistory() {
  const all = loadHistory();
  const q = (el.historySearch.value || '').trim().toLowerCase();
  const list = q
    ? all.filter((h) => {
      const name = (countryName(h.country) || 'stranger').toLowerCase();
      if (name.includes(q)) return true;
      return h.msgs.some((m) => typeof m.v === 'string' && m.v.toLowerCase().includes(q));
    })
    : all;

  el.historyListWrap.hidden = false;
  el.historyDetail.hidden = true;
  el.historyList.replaceChildren();
  el.historyClear.hidden = all.length === 0;

  if (!all.length) {
    el.historyList.append(emptyState(
      ['M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4.5V9h4.5', 'M12 8v4.4l3 1.8'],
      'No chats yet',
      'Your chats show up here after they end, and disappear after 7 days.'
    ));
    return;
  }

  if (!list.length) {
    el.historyList.append(emptyState(null, 'Nothing matches', 'Try another word or country.'));
    return;
  }

  for (const item of list) {
    const row = node('button', 'row clickable');
    row.type = 'button';

    const flag = node('span', 'peer-flag small', flagEmoji(item.country));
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
    if (m.k === 'p') {
      const row = node('div', 'msg-row' + (m.m ? ' mine' : ''));
      row.append(node('div', 'bubble', 'Photo (not saved)'));
      el.historyMessages.append(row);
      continue;
    }
    if (m.k === 'i') {
      const row = node('div', 'msg-row ice-row' + (m.m ? ' mine' : ''));
      const card = node('div', 'ice-msg');
      card.append(node('span', 'ice-tag', 'Question'));
      card.append(node('p', 'ice-q', m.v));
      row.append(card);
      el.historyMessages.append(row);
      continue;
    }
    addMessage({
      kind: m.k === 's' ? 'sticker' : 'text',
      value: m.v,
      mine: Boolean(m.m),
      into: el.historyMessages,
    });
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

el.friendsSearch.addEventListener('input', renderFriends);

el.presenceToggle.checked = loadPresence();
el.presenceToggle.addEventListener('change', () => {
  savePresence(el.presenceToggle.checked);
  send({ t: 'presence', visible: el.presenceToggle.checked });
  toast(el.presenceToggle.checked ? 'Friends can see when you are online' : 'You are hidden from friends');
});
el.historySearch.addEventListener('input', renderHistory);

/* ------------------------------------------------------------------ acts */

el.start.addEventListener('click', () => {
  setTab('chat');
  if (!send({ t: 'start', prefs })) {
    toast('Still connecting…');
    return;
  }
  showSearch();
});

el.how.addEventListener('click', () => {
  el.features.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

$('brand').addEventListener('click', () => setTab('chat'));

el.cancelSearch.addEventListener('click', () => {
  send({ t: 'cancel' });
  showLanding();
});

function doSkip() {
  if (phase !== 'chat') return;
  finishSession();
  closeGame();
  hideTyping();
  el.messagesInner.replaceChildren(el.openers, el.typing, el.ended);
  el.ended.hidden = true;
  el.gameBar.hidden = false;
  document.querySelector('.composer-wrap').hidden = false;
  msgNodes.clear();
  if (!send({ t: 'skip' })) return;
  showSearch('Looking for someone new…');
}

el.skip.addEventListener('click', doSkip);
el.skipInline.addEventListener('click', doSkip);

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
  if (len > 0) {
    sendTyping();
    scrollDown();
  }
});

function sendMessage() {
  const text = el.input.value.trim();
  if (!text || phase !== 'chat') return;
  if (!send({ t: 'msg', text })) {
    setNote(TEXT.connectionLost, true);
    return;
  }
  el.input.value = '';
  el.input.style.height = 'auto';
  el.input.focus();
  if (!el.note.classList.contains('warn')) setNote(NOTE_DEFAULT, false);
}

el.stickerBtn.addEventListener('click', () => {
  if (el.stickerPop.hidden) openStickers();
  else closeStickers();
});

el.stickerClose.addEventListener('click', closeStickers);

el.gameClose.addEventListener('click', closeGame);

function setSheetOrigin() {
  const bar = el.gameBar.getBoundingClientRect();
  if (!bar.width || !bar.height) return;
  const btn = el.gamesBtnWide && el.gamesBtnWide.offsetParent ? el.gamesBtnWide : el.gamesBtn;
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  const ox = ((r.left + r.width / 2) - bar.left) / bar.width * 100;
  const oy = ((r.top + r.height / 2) - bar.top) / bar.height * 100;
  el.gameBar.style.setProperty('--ox', `${Math.round(Math.max(-60, Math.min(160, ox)))}%`);
  el.gameBar.style.setProperty('--oy', `${Math.round(Math.max(-60, Math.min(160, oy)))}%`);
}

function setGamesSheet(open) {
  if (open) {
    setSheetOrigin();
    el.gameBar.querySelectorAll('.game-card').forEach((card, i) => card.style.setProperty('--i', String(i)));
  }
  el.gameBar.classList.toggle('open', Boolean(open));
  el.gamesBtn.setAttribute('aria-expanded', String(Boolean(open)));
  if (el.gamesBtnWide) el.gamesBtnWide.setAttribute('aria-expanded', String(Boolean(open)));
}

function toggleGamesSheet(e) {
  e.stopPropagation();
  setGamesSheet(!el.gameBar.classList.contains('open'));
}

el.gamesBtn.addEventListener('click', toggleGamesSheet);
if (el.gamesBtnWide) el.gamesBtnWide.addEventListener('click', toggleGamesSheet);
if (el.gameSheetClose) el.gameSheetClose.addEventListener('click', () => setGamesSheet(false));

el.gameBar.addEventListener('pointerdown', (e) => {
  const card = e.target.closest('.game-card');
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--px', `${Math.round(((e.clientX - r.left) / r.width) * 100)}%`);
  card.style.setProperty('--py', `${Math.round(((e.clientY - r.top) / r.height) * 100)}%`);
});

el.gameBar.addEventListener('click', (e) => {
  const card = e.target.closest('.game-card');
  if (!card || !card.dataset.game || phase !== 'chat') return;
  setGamesSheet(false);
  const name = card.dataset.game;
  if (name === gameType) {
    closeGame();
    return;
  }
  send({ t: 'game', game: name, action: 'invite' });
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

el.blockPerson.addEventListener('click', () => {
  if (!send({ t: 'block' })) return;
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
  if (phase !== 'chat') return;
  closeStickers();
  closeReactPop();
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
  if (!el.notifPanel.hidden) setNotifPanel(false);
  else if (el.gameBar.classList.contains('open')) setGamesSheet(false);
  else if (!el.overlay.hidden) closeReport();
  else if (!el.stickerPop.hidden) closeStickers();
  else if (!el.reactPop.hidden) closeReactPop();
});

document.addEventListener('click', (e) => {
  if (el.stickerPop.hidden) {
    // keep the sticker sheet open until a tap outside it
  } else if (!e.target.closest('#sticker-pop') && !e.target.closest('#sticker-btn')) {
    closeStickers();
  }
  if (!el.reactPop.hidden && !e.target.closest('#react-pop') && !e.target.closest('.react-add')) {
    closeReactPop();
  }
  if (el.gameBar.classList.contains('open') && !e.target.closest('#game-bar')
    && !e.target.closest('#games-btn') && !e.target.closest('#games-btn-wide')) {
    setGamesSheet(false);
  }
  if (!el.notifPanel.hidden && !e.target.closest('#notif-panel') && !e.target.closest('#bell')) {
    setNotifPanel(false);
  }
});

window.addEventListener('beforeunload', () => {
  finishSession();
  if (socket && socket.readyState === WebSocket.OPEN) socket.close();
});


/* ================================================================ settings */
/* كل إعدادات الشات عايشة في المتصفح ده بس — مفيش أي حاجة بتترفع للسيرفر.   */

const DEFAULT_SETTINGS = {
  country: null,       // البلد اللي عايز تقابل منها، أو null يعني أي حد
  shareCountry: true,  // اللي تقابله يشوف بلدك ولا لأ
  saveHistory: true,   // احفظ الشاتات في السجل
  sounds: true,
  dark: true,
  lang: 'en',
};

// appLang قبل settings عشان الدوال اللي فوق تقدر تقراها من غير مشاكل
var appLang = 'en';

function loadSettings() {
  const out = { ...DEFAULT_SETTINGS };
  try {
    const raw = JSON.parse(localStorage.getItem(SKEY) || '{}');
    if (raw && typeof raw === 'object') {
      if (raw.country === null) out.country = null;
      else if (typeof raw.country === 'string' && /^[A-Z]{2}$/.test(raw.country)) out.country = raw.country;
      if (typeof raw.shareCountry === 'boolean') out.shareCountry = raw.shareCountry;
      if (typeof raw.saveHistory === 'boolean') out.saveHistory = raw.saveHistory;
      if (typeof raw.sounds === 'boolean') out.sounds = raw.sounds;
      if (typeof raw.dark === 'boolean') out.dark = raw.dark;
      if (raw.lang === 'ar' || raw.lang === 'en') out.lang = raw.lang;
    }
  } catch { /* private mode: keep the defaults */ }
  return out;
}

let settings = loadSettings();
let ownCountry = null;
let audioCtx = null;

function saveSettings() {
  try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

function L(en, ar) {
  return appLang === 'ar' ? ar : en;
}

function prefsForServer() {
  return { lang: prefs.lang, interests: prefs.interests, country: settings.country };
}

function pushPrefs() {
  prefs.country = settings.country;
  send({ t: 'prefs', prefs: prefsForServer(), shareCountry: settings.shareCountry });
}

/* ------------------------------------------------------------- appearance */

function applyTheme() {
  const html = document.documentElement;
  html.setAttribute('data-theme', settings.dark ? 'dark' : 'light');
  html.style.colorScheme = settings.dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', settings.dark ? '#101114' : '#F5F3EF');
}

function warmMeetWord() {
  // عشان كلمة stranger? تكون محمّلة قبل ما شاشة البحث تظهر، مش في أول لفة
  try {
    const src = document.documentElement.dataset.theme === 'light' ? '/brand-word-light.svg' : '/brand-word-dark.svg';
    const img = new Image();
    img.src = src;
  } catch {}
}

function applyLang() {
  appLang = settings.lang === 'ar' ? 'ar' : 'en';
  if (window.I18N) I18N.setLang(appLang);
  applyTheme();
  warmMeetWord();
  renderSettings();
  if (tab === 'friends') renderFriends();
  if (tab === 'history') renderHistory();
}

/* ---------------------------------------------------------------- sounds */

function chime(kind) {
  if (!settings.sounds) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.01;
    const notes = kind === 'match' ? [659, 988] : [587];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const at = t0 + i * 0.1;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.075, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(at);
      osc.stop(at + 0.3);
    });
  } catch { /* no audio, never break the chat */ }
}

/* -------------------------------------------------------------- passport */

function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadPassport() {
  try {
    const raw = JSON.parse(localStorage.getItem(PPKEY) || '{}');
    const c = raw && typeof raw.c === 'object' && raw.c ? raw.c : {};
    const d = Array.isArray(raw && raw.d) ? raw.d.filter((x) => typeof x === 'string') : [];
    const clean = {};
    for (const [code, n] of Object.entries(c)) {
      if (/^[A-Z]{2}$/.test(code) && Number.isFinite(n) && n > 0) clean[code] = Math.min(9999, Math.round(n));
    }
    return { c: clean, d };
  } catch {
    return { c: {}, d: [] };
  }
}

function savePassport(p) {
  try { localStorage.setItem(PPKEY, JSON.stringify(p)); } catch { /* ignore */ }
}

function passportAdd(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return;
  const p = loadPassport();
  const up = code.toUpperCase();
  p.c[up] = (p.c[up] || 0) + 1;
  const today = dayKey(Date.now());
  if (!p.d.includes(today)) p.d.push(today);
  p.d = p.d.slice(-180);
  savePassport(p);
  renderSettings();
}

function passportStats() {
  const p = loadPassport();
  const days = new Set(p.d);
  const list = Object.entries(p.c).sort((a, b) => b[1] - a[1]);
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
    if (streak > 400) break;
  }
  return { list, count: list.length, streak, days: p.d.length };
}

/* ---------------------------------------------------------------- sheets */

function openSheet(title, build) {
  el.sheetTitle.textContent = title;
  el.sheetBody.replaceChildren();
  build(el.sheetBody);
  el.sheet.hidden = false;
  if (window.I18N) I18N.refresh();
}

function closeSheet() {
  if (el.sheet.hidden) return;
  el.sheet.hidden = true;
  el.sheetBody.replaceChildren();
}

function openLegal() {
  el.legal.hidden = false;
  if (window.I18N) I18N.refresh();
}

function closeLegal() {
  if (el.legal.hidden) return;
  el.legal.hidden = true;
}

/* --------------------------------------------------------------- country */

const COUNTRY_CODES = ('EG SA AE KW QA BH OM JO LB SY IQ PS YE LY TN DZ MA SD MR SO DJ KM '
  + 'TR IR IL CY GR IT ES PT FR DE NL BE LU CH AT DK SE NO FI IS IE GB PL CZ SK HU RO BG RS HR '
  + 'SI BA ME MK AL UA BY LT LV EE MD RU GE AM AZ KZ UZ KG TJ TM MN CN JP KR TW HK MO IN PK BD '
  + 'LK NP BT MM TH VN KH LA MY SG ID PH BN TL AU NZ FJ PG US CA MX GT BZ SV HN NI CR PA CU DO '
  + 'HT JM TT BB BS PR CO VE EC PE BO BR AR CL UY PY GY SR ZA NG GH KE ET TZ UG RW BI CD CG CM '
  + 'CI SN ML BF NE TD GN SL LR TG BJ GM GW GA AO MZ ZW ZM MW BW NA LS SZ MG MU SC CV ST').split(' ');

/* أسماء البلاد بالعربي: بنمرّر الترتيب للترجمة عشان تعرف تحوّل اسم البلد */
const EN_COUNTRY = new Map();
try {
  const en = new Intl.DisplayNames(['en'], { type: 'region' });
  for (const code of COUNTRY_CODES) {
    const name = en.of(code);
    if (name) EN_COUNTRY.set(name, code);
  }
} catch { /* no Intl.DisplayNames: country names stay as codes */ }

if (window.I18N && I18N.setCountryResolver) {
  I18N.setCountryResolver((name) => {
    const code = EN_COUNTRY.get(name);
    return code ? countryName(code) : null;
  });
}

function sortedCountries() {
  return COUNTRY_CODES
    .map((code) => ({ code, name: countryName(code) || code }))
    .sort((a, b) => a.name.localeCompare(b.name, appLang));
}

function openCountryPicker() {
  openSheet(L('Choose who you meet', 'اختار تقابل مين'), (body) => {
    const search = node('label', 'pick-search');
    const input = node('input');
    input.type = 'search';
    input.placeholder = L('Search a country', 'دوّر على بلد');
    input.setAttribute('aria-label', L('Search a country', 'دوّر على بلد'));
    search.append(input);
    const list = node('div', 'pick-list');
    const hint = node('p', 'sheet-copy',
      L('You will only be matched with people from the country you pick. If nobody from there is online, you wait.',
        'هتتقابل بس مع ناس من البلد اللي تختارها. لو مفيش حد منها أونلاين، هتستنى.'));
    body.append(search, hint, list);

    const choose = (code) => {
      settings.country = code;
      saveSettings();
      pushPrefs();
      prefs.country = code;
      renderSettings();
      closeSheet();
      if (phase === 'search') {
        el.searchSub.textContent = code
          ? L(`Waiting for someone from ${countryName(code)}…`, `مستنيين حد من ${countryName(code)}…`)
          : L('You’ll be connected the moment another person arrives.', 'هنتوصّل أول ما حد تاني يوصل.');
      }
      toast(code ? L(`Looking for people from ${countryName(code)}.`, `بندور على ناس من ${countryName(code)}.`)
        : L('Looking for anyone, anywhere.', 'بندور على أي حد، من أي مكان.'));
    };

    const draw = () => {
      const q = input.value.trim().toLowerCase();
      list.replaceChildren();
      if (!q || 'anyone anywhere'.includes(q) || (appLang === 'ar' && 'أي حد'.includes(q))) {
        const any = node('button', 'pick-item' + (settings.country ? '' : ' on'), null);
        any.type = 'button';
        any.append(node('span', 'pick-flag', '🌍'), node('span', '', L('Anyone, anywhere', 'أي حد، من أي مكان')));
        any.addEventListener('click', () => choose(null));
        list.append(any);
      }
      const rows = sortedCountries().filter((c) => !q || c.name.toLowerCase().includes(q));
      if (!rows.length) {
        list.append(node('p', 'pick-empty', L('No country matches that.', 'مفيش بلد بالاسم ده.')));
        return;
      }
      for (const c of rows) {
        const b = node('button', 'pick-item' + (settings.country === c.code ? ' on' : ''), null);
        b.type = 'button';
        const name = node('span', '', c.name);
        b.append(node('span', 'pick-flag', flagEmoji(c.code)), name);
        if (ownCountry && c.code === ownCountry) {
          name.append(node('em', '', L(' · your country', ' · بلدك')));
        }
        b.addEventListener('click', () => choose(c.code));
        list.append(b);
      }
    };

    input.addEventListener('input', draw);
    draw();
    setTimeout(() => input.focus(), 60);
  });
}

/* -------------------------------------------------------------- passport */

function openPassport() {
  openSheet(L('Your passport', 'الباسبور بتاعك'), (body) => {
    const st = passportStats();
    const stats = node('div', 'pp-stats');
    const box = (num, label) => {
      const b = node('div', 'pp-stat');
      b.append(node('b', '', String(num)), node('span', '', label));
      return b;
    };
    stats.append(
      box(st.count, L('countries', 'بلدان')),
      box(st.streak, appLang === 'ar' ? 'أيام ورا بعض' : 'days in a row'),
    );
    body.append(stats, node('p', 'sheet-copy',
      L('Every country you met here, counted on this device.', 'كل بلد قابلت حد منها هنا، محسوب على الجهاز ده.')));

    if (!st.list.length) {
      body.append(node('p', 'pick-empty', L('Nothing yet — meet someone and your passport starts.',
        'مفيش حاجة لسه — قابل حد وباسبورك يبدأ.')));
      return;
    }
    const list = node('div', 'pp-list');
    for (const [code, n] of st.list) {
      const row = node('div', 'pp-item');
      row.append(
        node('span', 'pick-flag', flagEmoji(code)),
        node('span', '', countryName(code) || code),
        node('em', '', L(`${n} chat${n === 1 ? '' : 's'}`, `${n} شات`)),
      );
      list.append(row);
    }
    body.append(list);
  });
}

/* --------------------------------------------------------------- transfer */

function downloadData() {
  const payload = {
    app: 'stranger',
    v: 1,
    at: Date.now(),
    friends: loadFriends(),
    history: loadHistory(),
    passport: loadPassport(),
    settings,
  };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `stranger-${dayKey(Date.now())}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(L('Saved to a file.', 'اتحفظ في ملف.'));
}

function restoreData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data = null;
    try { data = JSON.parse(String(reader.result)); } catch { data = null; }
    if (!data || data.app !== 'stranger' || !data.v) {
      toast(L('That file is not one of ours.', 'الملف ده مش من عندنا.'));
      return;
    }
    // الأصحاب: دمج من غير تكرار
    if (Array.isArray(data.friends)) {
      const mine = loadFriends();
      const seen = new Set(mine.map((f) => f.sid));
      for (const f of data.friends) {
        if (f && typeof f.sid === 'string' && !seen.has(f.sid)) { mine.push(f); seen.add(f.sid); }
      }
      saveFriends(mine.slice(0, MAX_FRIENDS));
    }
    // السجل: دمج من غير تكرار، والأحدث الأول
    if (Array.isArray(data.history)) {
      const mine = loadHistory();
      const seen = new Set(mine.map((h) => h.at));
      for (const h of data.history) {
        if (h && typeof h.at === 'number' && Array.isArray(h.msgs) && !seen.has(h.at)) mine.push(h);
      }
      saveHistory(mine.sort((a, b) => b.at - a.at).slice(0, MAX_HISTORY));
    }
    // الباسبور: أعلى عدد لكل بلد، وكل الأيام
    if (data.passport && typeof data.passport === 'object') {
      const mine = loadPassport();
      const c = data.passport.c && typeof data.passport.c === 'object' ? data.passport.c : {};
      for (const [code, n] of Object.entries(c)) {
        if (!/^[A-Z]{2}$/.test(code) || !Number.isFinite(n)) continue;
        mine.c[code] = Math.max(mine.c[code] || 0, Math.round(n));
      }
      if (Array.isArray(data.passport.d)) {
        const days = new Set(mine.d);
        for (const day of data.passport.d) if (typeof day === 'string') days.add(day);
        mine.d = Array.from(days).sort().slice(-180);
      }
      savePassport(mine);
    }
    // الإعدادات
    if (data.settings && typeof data.settings === 'object') {
      const s = data.settings;
      if (s.country === null || (typeof s.country === 'string' && /^[A-Z]{2}$/.test(s.country))) settings.country = s.country;
      for (const k of ['shareCountry', 'saveHistory', 'sounds', 'dark']) {
        if (typeof s[k] === 'boolean') settings[k] = s[k];
      }
      if (s.lang === 'ar' || s.lang === 'en') settings.lang = s.lang;
      saveSettings();
      applyLang();
      pushPrefs();
    }
    renderSettings();
    renderFriends();
    renderHistory();
    closeSheet();
    toast(L('Restored. Everything is back.', 'اترجّع. كله رجع.'));
  };
  reader.readAsText(file);
}

function openTransfer() {
  openSheet(L('Move to a new phone', 'انقل لموبايل جديد'), (body) => {
    body.append(node('p', 'sheet-copy',
      L('Your friends, history, passport and these settings go into one file. Move it to the new phone yourself and restore it there. Nothing is uploaded.',
        'أصحابك وسجلك وباسبورك والإعدادات بيتجمعوا في ملف واحد. انقله للموبايل الجديد بنفسك وارجّعه هناك. مفيش حاجة بتترفع.')));

    const actions = node('div', 'sheet-actions');
    const save = node('button', 'btn btn-primary', null);
    save.type = 'button';
    save.textContent = L('Download your data', 'نزّل بياناتك');
    save.addEventListener('click', downloadData);

    const input = node('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.hidden = true;
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (file) restoreData(file);
    });

    const load = node('button', 'btn btn-ghost', null);
    load.type = 'button';
    load.textContent = L('Restore from a file', 'رجّع من ملف');
    load.addEventListener('click', () => input.click());

    actions.append(save, load, input);
    body.append(actions);
  });
}

/* ----------------------------------------------------------- render + wire */

function countLabel(n, enOne, enMany, arOne, arMany) {
  if (appLang === 'ar') return n === 1 ? arOne : `${n} ${arMany}`;
  return `${n} ${n === 1 ? enOne : enMany}`;
}

function renderSettings() {
  if (!el.viewSettings) return;
  const st = passportStats();
  el.whoSub.textContent = settings.country
    ? L(`People from ${countryName(settings.country)}`, `ناس من ${countryName(settings.country)}`)
    : L('Anyone, anywhere', 'أي حد، من أي مكان');
  el.setShareCountry.checked = settings.shareCountry;
  el.setSaveHistory.checked = settings.saveHistory;
  el.setSounds.checked = settings.sounds;
  el.setDark.checked = settings.dark;
  el.passportSub.textContent = st.count
    ? `${countLabel(st.count, 'country', 'countries', 'بلد واحد', 'بلدان')} · ${countLabel(st.streak, 'day', 'days', 'يوم واحد', 'أيام')}${appLang === 'ar' ? ' ورا بعض' : ' in a row'}`
    : L('No countries yet', 'مفيش بلدان لسه');
  el.langValue.textContent = appLang === 'ar' ? 'English' : 'العربية';
  el.langSub.textContent = appLang === 'ar'
    ? 'شاشات الشات بالعربي.'
    : 'The chat screens are in English.';
}

el.whoToMeet.addEventListener('click', openCountryPicker);
el.passportRow.addEventListener('click', openPassport);
el.transferRow.addEventListener('click', openTransfer);
el.settingsBack.addEventListener('click', () => setTab('chat'));
el.sheetClose.addEventListener('click', closeSheet);
el.legalClose.addEventListener('click', closeLegal);
el.legalRow.addEventListener('click', openLegal);
el.footLegal.addEventListener('click', openLegal);
el.legal.addEventListener('click', (e) => { if (e.target === el.legal) closeLegal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLegal(); });
el.sheet.addEventListener('click', (e) => { if (e.target === el.sheet) closeSheet(); });

el.setShareCountry.addEventListener('change', () => {
  settings.shareCountry = el.setShareCountry.checked;
  saveSettings();
  pushPrefs();
});

el.setSaveHistory.addEventListener('change', () => {
  settings.saveHistory = el.setSaveHistory.checked;
  saveSettings();
  if (!settings.saveHistory) toast(L('New chats will not be saved in History.', 'الشاتات الجديدة مش هتتحفظ في السجل.'));
});

el.setSounds.addEventListener('change', () => {
  settings.sounds = el.setSounds.checked;
  saveSettings();
  if (settings.sounds) chime('match');
});

el.setDark.addEventListener('change', () => {
  settings.dark = el.setDark.checked;
  saveSettings();
  applyTheme();
});

el.langRow.addEventListener('click', () => {
  settings.lang = settings.lang === 'ar' ? 'en' : 'ar';
  saveSettings();
  applyLang();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !el.sheet.hidden) closeSheet();
});

/* أول ما الصفحة تفتح: طبّق الإعدادات المحفوظة */
applyLang();
prefs.country = settings.country;

/* ------------------------------------------------------------------ boot */

spawnParticles();
syncViewport();
renderPrefs();
renderNotifs();
renderFriends();
updateFriendBadges();
setTab('chat');
showLanding();
connect();

/* ------------------------------------------------------------------ PWA */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* offline shell بس */ });
  });
}

/* ------------------------------------------------------- إشعارات الموبايل */

const pushRow = document.getElementById('push-row');
const pushState = document.getElementById('push-state');

function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlB64ToUint8(base64) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

const pushHint = document.getElementById('push-hint');
const pushTest = document.getElementById('push-test');
const pushResult = document.getElementById('push-result');

function paintPushResult(text, bad) {
  if (!pushResult) return;
  if (!text) { pushResult.hidden = true; return; }
  pushResult.hidden = false;
  pushResult.textContent = text;
  pushResult.classList.toggle('is-bad', Boolean(bad));
}

async function sendTestPush() {
  paintPushResult('Sending…', false);
  try {
    const res = await fetch('/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid: loadSid() }),
    });
    const out = await res.json().catch(() => ({}));
    if (out && out.ok) {
      paintPushResult('Accepted by the push service (status ' + (out.statusCode || 'ok') + '). It should land on this phone in a second.', false);
    } else if (out && out.error === 'no_subscription') {
      paintPushResult('This device is not subscribed yet — turn the row above on first.', true);
    } else {
      paintPushResult('The push service refused it: ' + (out.statusCode || out.error || 'unknown') + '. Try turning notifications off and on again.', true);
    }
  } catch {
    paintPushResult('Could not reach the server to send the test.', true);
  }
}

function paintPush(state) {
  if (!pushState) return;
  pushState.textContent = state;
  if (pushHint) pushHint.hidden = state !== 'Blocked';
  if (pushTest) pushTest.hidden = state !== 'On';
}

async function subscribePush() {
  if (!pushSupported()) return false;
  const reg = await navigator.serviceWorker.ready;
  const res = await fetch('/push/key', { cache: 'no-store' });
  const data = await res.json();
  if (!data || !data.key) return false;
  const keyBytes = urlB64ToUint8(data.key);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    // لو مفتاح السيرفر اتغير، الاشتراك القديم بيبقى ميت — بنستبدله بواحد جديد
    const used = sub.options && sub.options.applicationServerKey
      ? new Uint8Array(sub.options.applicationServerKey)
      : null;
    const same = used && used.length === keyBytes.length && used.every((v, i) => v === keyBytes[i]);
    if (!same) {
      try { await sub.unsubscribe(); } catch { /* ignore */ }
      sub = null;
    }
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes,
    });
  }
  const out = await fetch('/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid: loadSid(), subscription: sub.toJSON() }),
  });
  return out.ok;
}

async function refreshPushState() {
  if (!pushSupported()) { paintPush('Not supported'); return; }
  if (Notification.permission === 'granted') {
    try {
      const ok = await subscribePush();
      paintPush(ok ? 'On' : 'Off');
    } catch { paintPush('Off'); }
    return;
  }
  paintPush(Notification.permission === 'denied' ? 'Blocked' : 'Off');
}

if (pushRow) {
  pushRow.addEventListener('click', async () => {
    if (!pushSupported()) { toast('This browser cannot show notifications'); return; }
    if (Notification.permission === 'denied') {
      paintPush('Blocked');
      toast('Notifications are blocked — the steps are under this row');
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') { paintPush('Off'); return; }
    try {
      const ok = await subscribePush();
      paintPush(ok ? 'On' : 'Off');
      toast(ok ? 'Notifications are on for this device' : 'Could not turn notifications on');
    } catch {
      paintPush('Off');
      toast('Could not turn notifications on');
    }
  });
}

if (pushTest) {
  pushTest.addEventListener('click', () => { sendTestPush().catch(() => {}); });
}

window.addEventListener('load', () => { refreshPushState().catch(() => {}); });

// لو رجع للتاب بعد ما ظبط الإذن من إعدادات المتصفح: بيتظبط لوحده
window.addEventListener('focus', () => { refreshPushState().catch(() => {}); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshPushState().catch(() => {});
});
