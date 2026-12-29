'use strict';

/**
 * الألعاب اللي جوه الشات: إكس-أو، أربعة في صف، حجر ورقة مقص، و"تفضل إيه".
 *
 * السيرفر هو الحكم: هو اللي بيحتفظ بالبورد وبيتحقق من الدور ومن الحركة،
 * وبعدين بيبعت نفس الحالة للاتنين. كده البورد مبيختلفش بين الجهتين.
 *
 * كل لعبة ليها:
 *   create()                      -> حالة جديدة
 *   act(state, side, action, msg) -> {ok:true} أو {error:'...'}
 *   view(state, side)             -> الحالة زي ما الطرف ده يشوفها (me / them)
 */

const SIDES = ['a', 'b'];
const other = (side) => (side === 'a' ? 'b' : 'a');

const { inspectMessage, normalize } = require('./filter');

/* ------------------------------------------------------- إكس-أو (ttt) */

const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function newTtt() {
  return { board: new Array(9).fill(null), turn: 'a', winner: null, line: null, moves: 0 };
}

function tttMove(s, side, cell) {
  if (s.winner) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return { error: 'bad' };
  if (s.board[cell]) return { error: 'taken' };

  s.board[cell] = side;
  s.moves++;

  for (const line of TTT_LINES) {
    const [x, y, z] = line;
    if (s.board[x] && s.board[x] === s.board[y] && s.board[y] === s.board[z]) {
      s.winner = side;
      s.line = line;
      break;
    }
  }
  if (!s.winner && s.moves === 9) s.winner = 'draw';
  s.turn = other(side);
  return { ok: true };
}

function tttView(s, side) {
  const mark = (v) => (v === null ? null : v === side ? 'me' : 'them');
  return {
    game: 'ttt',
    cells: s.board.map(mark),
    turn: s.winner ? null : s.turn === side ? 'me' : 'them',
    winner: s.winner === 'draw' ? 'draw' : s.winner ? (s.winner === side ? 'me' : 'them') : null,
    line: s.line,
  };
}

/* -------------------------------------------------- أربعة في صف (c4) */

const C4_COLS = 7;
const C4_ROWS = 6;
const C4_DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

function newC4() {
  return { board: new Array(C4_COLS * C4_ROWS).fill(null), turn: 'a', winner: null, line: null, moves: 0 };
}

function c4Drop(s, side, col) {
  if (s.winner) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return { error: 'bad' };

  let row = -1;
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (!s.board[r * C4_COLS + col]) { row = r; break; }
  }
  if (row < 0) return { error: 'full' };

  const at = row * C4_COLS + col;
  s.board[at] = side;
  s.moves++;

  for (const [dr, dc] of C4_DIRS) {
    const line = [at];
    for (const dir of [1, -1]) {
      let r = row + dr * dir;
      let c = col + dc * dir;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && s.board[r * C4_COLS + c] === side) {
        const idx = r * C4_COLS + c;
        if (dir === 1) line.push(idx); else line.unshift(idx);
        r += dr * dir;
        c += dc * dir;
      }
    }
    if (line.length >= 4) {
      s.winner = side;
      s.line = line;
      break;
    }
  }
  if (!s.winner && s.moves === C4_COLS * C4_ROWS) s.winner = 'draw';
  s.turn = other(side);
  return { ok: true };
}

function c4View(s, side) {
  const mark = (v) => (v === null ? null : v === side ? 'me' : 'them');
  return {
    game: 'c4',
    cols: C4_COLS,
    rows: C4_ROWS,
    cells: s.board.map(mark),
    turn: s.winner ? null : s.turn === side ? 'me' : 'them',
    winner: s.winner === 'draw' ? 'draw' : s.winner ? (s.winner === side ? 'me' : 'them') : null,
    line: s.line,
  };
}

/* ------------------------------------------------ حجر ورقة مقص (rps) */

const RPS_PICKS = ['rock', 'paper', 'scissors'];
const RPS_BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

function newRps() {
  return { picks: { a: null, b: null }, score: { a: 0, b: 0 }, round: 1, result: null };
}

function rpsPick(s, side, pick) {
  if (!RPS_PICKS.includes(pick)) return { error: 'bad' };
  if (s.result) return { error: 'round_over' };
  if (s.picks[side]) return { error: 'already' };

  s.picks[side] = pick;
  if (s.picks.a && s.picks.b) {
    if (s.picks.a === s.picks.b) {
      s.result = 'draw';
    } else {
      s.result = RPS_BEATS[s.picks.a] === s.picks.b ? 'a' : 'b';
      s.score[s.result]++;
    }
  }
  return { ok: true };
}

function rpsAgain(s) {
  if (!s.result) return { error: 'in_progress' };
  s.picks = { a: null, b: null };
  s.result = null;
  s.round++;
  return { ok: true };
}

function rpsView(s, side) {
  const o = other(side);
  const mine = s.picks[side];
  const theirs = s.result ? s.picks[o] : null;
  return {
    game: 'rps',
    round: s.round,
    score: { me: s.score[side], them: s.score[o] },
    mine,
    theirs,
    picked: { me: Boolean(mine), them: Boolean(s.picks[o]) },
    result: s.result === null ? null : s.result === 'draw' ? 'draw' : s.result === side ? 'win' : 'lose',
  };
}

/* --------------------------------- ألعاب الاختيار بين اتنين (pair games) */

function newPair(pairs) {
  return { index: Math.floor(Math.random() * pairs.length), votes: { a: null, b: null }, round: 1 };
}

function pairVote(s, side, option) {
  if (option !== 0 && option !== 1) return { error: 'bad' };
  if (s.votes[side] !== null) return { error: 'already' };
  s.votes[side] = option;
  return { ok: true };
}

function pairNext(pairs, s) {
  const revealed = s.votes.a !== null && s.votes.b !== null;
  const untouched = s.votes.a === null && s.votes.b === null;
  if (!revealed && !untouched) return { error: 'in_progress' };
  let next = Math.floor(Math.random() * pairs.length);
  if (pairs.length > 1 && next === s.index) next = (next + 1) % pairs.length;
  s.index = next;
  s.votes = { a: null, b: null };
  s.round++;
  return { ok: true };
}

function pairView(game, pairs, s, side) {
  const o = other(side);
  const [x, y] = pairs[s.index];
  const revealed = s.votes.a !== null && s.votes.b !== null;
  return {
    game,
    round: s.round,
    question: [x, y],
    mine: s.votes[side],
    // اختيار الخصم مبيتبعتش غير لما الاتنين يصوّتوا
    theirs: revealed ? s.votes[o] : null,
    picked: { me: s.votes[side] !== null, them: s.votes[o] !== null },
    revealed,
  };
}

const WYR_QUESTIONS = [
  ['Be able to fly', 'Be able to turn invisible'],
  ['Only sweet food forever', 'Only spicy food forever'],
  ['Never use social media again', 'Never watch another movie'],
  ['Live without music', 'Live without movies'],
  ['Always be 10 minutes late', 'Always be 20 minutes early'],
  ['Unlimited money', 'Unlimited time'],
  ['Talk to animals', 'Speak every language'],
  ['A rewind button for your life', 'A pause button for your life'],
  ['Only texts, never calls', 'Only calls, never texts'],
  ['Winter forever', 'Summer forever'],
  ['Always know what people really think', 'Never need to sleep'],
  ['Free travel for life', 'Free food for life'],
  ['Be the funniest person in the room', 'Be the smartest person in the room'],
  ['Live in a huge city', 'Live by the sea'],
  ['Teleport anywhere, any time', 'Travel in time, once'],
  ['Never lose your phone again', 'Never lose your keys again'],
  ['A job you love that pays little', 'A job you hate that pays a lot'],
  ['Always be the first to know', 'Always be the last to speak'],
];

/* هذا ولا ده: نفس آلية التصويت، أسئلة مختلفة */
const TOT_PAIRS = [
  ['Coffee', 'Tea'],
  ['Beach', 'Mountains'],
  ['Cats', 'Dogs'],
  ['Sweet', 'Salty'],
  ['Night owl', 'Early riser'],
  ['Texts', 'Calls'],
  ['Sunrise', 'Sunset'],
  ['City walk', 'Long drive'],
  ['Cook at home', 'Eat out'],
  ['One series in a go', 'One episode a week'],
  ['Summer', 'Winter'],
  ['Pizza', 'Burger'],
  ['Window seat', 'Aisle seat'],
  ['Morning shower', 'Night shower'],
  ['A book', 'A movie'],
  ['Football', 'Basketball'],
  ['Plan the trip', 'Wander and see'],
  ['Group chat', 'One to one'],
  ['Mute your phone', 'Keep it loud'],
  ['First to arrive', 'Last to leave'],
];

/* --------------------------------------- تلاتة حاجات، واحدة كدبة (truths) */

const TRUTHS_MAX = 140;

/** تنضيف سطر بيكتبه اللاعب: مسافات، طول، وفلتر الشتايم واللينكات والأرقام. */
function cleanLine(raw, max) {
  if (typeof raw !== 'string') return { error: 'fill' };
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return { error: 'fill' };
  if (text.length > max) return { error: 'long' };
  const verdict = inspectMessage(text);
  if (!verdict.ok) return { error: verdict.reason }; // contact | link | profanity
  return { text };
}

function newTruths(rounds, invitedBy) {
  const first = invitedBy === 'b' ? 'b' : 'a';
  const setter = Number(rounds) % 2 === 1 ? first : other(first);
  return { setter, phase: 'write', lines: null, lie: null, guess: null, winner: null };
}

function truthsAct(s, side, action, msg) {
  if (action === 'write') {
    if (s.phase !== 'write' || side !== s.setter) return { error: 'turn' };
    const raw = Array.isArray(msg.lines) ? msg.lines : [];
    if (raw.length !== 3) return { error: 'fill' };
    const lines = [];
    for (const one of raw) {
      const clean = cleanLine(one, TRUTHS_MAX);
      if (clean.error) return { error: clean.error };
      lines.push(clean.text);
    }
    if (new Set(lines.map((t) => t.toLowerCase())).size !== 3) return { error: 'same' };
    const lie = Number(msg.lie);
    if (!Number.isInteger(lie) || lie < 0 || lie > 2) return { error: 'fill' };
    s.lines = lines;
    s.lie = lie;
    s.phase = 'guess';
    return { ok: true };
  }

  if (action === 'guess') {
    if (s.phase !== 'guess' || side === s.setter) return { error: 'turn' };
    const index = Number(msg.index);
    if (!Number.isInteger(index) || index < 0 || index > 2) return { error: 'bad' };
    s.guess = index;
    s.winner = index === s.lie ? side : s.setter;
    s.phase = 'reveal';
    return { ok: true };
  }

  return { error: 'action' };
}

function truthsView(s, side) {
  const mine = s.setter === side;
  return {
    game: 'truths',
    phase: s.phase,
    role: mine ? 'set' : 'guess',
    // الكدبة معروفة لصاحبها من الأول، وللخصم بعد التخمين بس
    lines: s.lines
      ? s.lines.map((text, i) => ({ text, lie: mine || s.phase === 'reveal' ? i === s.lie : null }))
      : null,
    guess: s.phase === 'reveal' ? s.guess : null,
    winner: s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* ------------------------------------------------ عشرين سؤال (q20) */

const Q20_MAX = 20;
const Q20_ASK_MAX = 120;
const Q20_GUESS_MAX = 60;

const Q20_ITEMS = [
  { label: 'a cat', aliases: ['cat', 'kitten'], cat: 'Animal' },
  { label: 'a dog', aliases: ['dog', 'puppy'], cat: 'Animal' },
  { label: 'an elephant', aliases: ['elephant'], cat: 'Animal' },
  { label: 'a shark', aliases: ['shark'], cat: 'Animal' },
  { label: 'a penguin', aliases: ['penguin'], cat: 'Animal' },
  { label: 'a spider', aliases: ['spider'], cat: 'Animal' },
  { label: 'a horse', aliases: ['horse'], cat: 'Animal' },
  { label: 'a bee', aliases: ['bee', 'honey bee'], cat: 'Animal' },
  { label: 'the sun', aliases: ['sun'], cat: 'Nature' },
  { label: 'the moon', aliases: ['moon'], cat: 'Nature' },
  { label: 'rain', aliases: ['rain', 'rainwater'], cat: 'Nature' },
  { label: 'a mountain', aliases: ['mountain'], cat: 'Nature' },
  { label: 'the sea', aliases: ['sea', 'ocean'], cat: 'Nature' },
  { label: 'snow', aliases: ['snow'], cat: 'Nature' },
  { label: 'a phone', aliases: ['phone', 'mobile', 'cellphone'], cat: 'Object' },
  { label: 'a bicycle', aliases: ['bicycle', 'bike'], cat: 'Object' },
  { label: 'a guitar', aliases: ['guitar'], cat: 'Object' },
  { label: 'a mirror', aliases: ['mirror'], cat: 'Object' },
  { label: 'an umbrella', aliases: ['umbrella'], cat: 'Object' },
  { label: 'a clock', aliases: ['clock', 'watch'], cat: 'Object' },
  { label: 'a key', aliases: ['key'], cat: 'Object' },
  { label: 'a pillow', aliases: ['pillow'], cat: 'Object' },
  { label: 'shoes', aliases: ['shoe', 'shoes'], cat: 'Object' },
  { label: 'a toothbrush', aliases: ['toothbrush'], cat: 'Object' },
  { label: 'pizza', aliases: ['pizza'], cat: 'Food' },
  { label: 'coffee', aliases: ['coffee'], cat: 'Food' },
  { label: 'a banana', aliases: ['banana'], cat: 'Food' },
  { label: 'chocolate', aliases: ['chocolate'], cat: 'Food' },
  { label: 'bread', aliases: ['bread'], cat: 'Food' },
  { label: 'an apple', aliases: ['apple'], cat: 'Food' },
  { label: 'a school', aliases: ['school'], cat: 'Place' },
  { label: 'a hospital', aliases: ['hospital'], cat: 'Place' },
  { label: 'a library', aliases: ['library'], cat: 'Place' },
  { label: 'an airport', aliases: ['airport'], cat: 'Place' },
  { label: 'a stadium', aliases: ['stadium'], cat: 'Place' },
  { label: 'a bridge', aliases: ['bridge'], cat: 'Place' },
];

function newQ20(rounds, invitedBy) {
  const first = invitedBy === 'b' ? 'b' : 'a';
  const thinker = Number(rounds) % 2 === 1 ? first : other(first);
  const item = Q20_ITEMS[Math.floor(Math.random() * Q20_ITEMS.length)];
  return { thinker, item, log: [], phase: 'ask', winner: null };
}

function q20Waiting(s) {
  return s.log.length > 0 && s.log[s.log.length - 1].a === null;
}

function q20Matches(text, item) {
  const words = new Set(normalize(text).replace(/[^a-z\u0600-\u06FF0-9 ]+/g, ' ').split(/\s+/).filter(Boolean));
  return [item.label, ...item.aliases].some((name) => {
    const parts = normalize(name).split(' ').filter(Boolean);
    return parts.length > 0 && parts.every((p) => words.has(p));
  });
}

function q20Act(s, side, action, msg) {
  const thinker = side === s.thinker;
  const waiting = q20Waiting(s);

  if (action === 'ask') {
    if (thinker) return { error: 'turn' };
    if (s.phase !== 'ask') return { error: 'over' };
    if (waiting) return { error: 'wait' };
    const clean = cleanLine(msg.text, Q20_ASK_MAX);
    if (clean.error) return { error: clean.error };
    s.log.push({ q: clean.text, a: null, guess: false });
    return { ok: true };
  }

  if (action === 'answer') {
    if (!thinker) return { error: 'turn' };
    if (s.phase !== 'ask' || !waiting) return { error: 'wait' };
    if (!['yes', 'no', 'kindof'].includes(msg.value)) return { error: 'bad' };
    s.log[s.log.length - 1].a = msg.value;
    if (s.log.length >= Q20_MAX) {
      s.phase = 'over';
      s.winner = s.thinker;
    }
    return { ok: true };
  }

  if (action === 'guess') {
    if (thinker) return { error: 'turn' };
    if (s.phase !== 'ask') return { error: 'over' };
    if (waiting) return { error: 'wait' };
    const clean = cleanLine(msg.text, Q20_GUESS_MAX);
    if (clean.error) return { error: clean.error };
    if (q20Matches(clean.text, s.item)) {
      s.log.push({ q: `Is it ${s.item.label}?`, a: 'yes', guess: true });
      s.phase = 'over';
      s.winner = side;
      return { ok: true };
    }
    s.log.push({ q: `Is it ${clean.text}?`, a: 'no', guess: true });
    if (s.log.length >= Q20_MAX) {
      s.phase = 'over';
      s.winner = s.thinker;
    }
    return { ok: true };
  }

  return { error: 'action' };
}

function q20View(s, side) {
  const thinker = side === s.thinker;
  return {
    game: 'q20',
    phase: s.phase,
    role: thinker ? 'think' : 'guess',
    cat: s.item.cat,
    // السر لصاحبه، وللخصم بعد ما الجولة تخلص
    secret: thinker || s.phase === 'over' ? s.item.label : null,
    log: s.log.map((e) => ({ q: e.q, a: e.a, guess: Boolean(e.guess) })),
    waiting: q20Waiting(s),
    left: Math.max(0, Q20_MAX - s.log.length),
    winner: s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* ------------------------------------------------- قصة إيموجي (emoji) */

const EMOJI_LINES = 6;        // ٣ لكل واحد
const EMOJI_LINE_MAX = 160;

const EMOJI_SETS = [
  ['🌙', '🐱', '🍕', '🎸'],
  ['🚀', '🔥', '🌊', '🍦'],
  ['🐶', '⚽', '🎁', '🌈'],
  ['☕', '🚲', '🎈', '🐟'],
  ['🌵', '🍫', '🎩', '⏰'],
  ['🍔', '🎬', '📚', '🌻'],
  ['🐝', '❄️', '🎲', '🔔'],
  ['🌍', '🍎', '🎤', '🐢'],
];

function newEmoji(rounds, invitedBy) {
  const first = invitedBy === 'b' ? 'b' : 'a';
  const turn = Number(rounds) % 2 === 1 ? first : other(first);
  const prompt = EMOJI_SETS[Math.floor(Math.random() * EMOJI_SETS.length)];
  return { prompt, turn, lines: [], done: false, shared: false };
}

function emojiAct(s, side, action, msg) {
  if (action === 'line') {
    if (s.done) return { error: 'over' };
    if (s.turn !== side) return { error: 'turn' };
    const clean = cleanLine(msg.text, EMOJI_LINE_MAX);
    if (clean.error) return { error: clean.error };
    s.lines.push({ side, text: clean.text });
    if (s.lines.length >= EMOJI_LINES) {
      s.done = true;
      s.turn = null;
    } else {
      s.turn = other(side);
    }
    return { ok: true };
  }

  if (action === 'share') {
    if (!s.done) return { error: 'wait' };
    if (s.shared) return { error: 'already' };
    s.shared = true;
    const body = s.lines.map((l) => `“${l.text}”`).join(' ');
    return { ok: true, share: `Our emoji story ${s.prompt.join(' ')} — ${body}`.slice(0, 480) };
  }

  return { error: 'action' };
}

function emojiView(s, side) {
  return {
    game: 'emoji',
    prompt: s.prompt,
    lines: s.lines.map((l) => ({ text: l.text, mine: l.side === side })),
    turn: s.done ? null : s.turn === side ? 'me' : 'them',
    done: s.done,
    shared: s.shared,
    total: EMOJI_LINES,
  };
}

/* ------------------------------------------------- نقط وخطوط (dots) */

const DOTS_ROWS = 5;
const DOTS_COLS = 5;

function firstSide(rounds, invitedBy) {
  const first = invitedBy === 'b' ? 'b' : 'a';
  return Number(rounds) % 2 === 1 ? first : other(first);
}

function newDots(rounds, invitedBy) {
  return {
    rows: DOTS_ROWS,
    cols: DOTS_COLS,
    h: new Array(DOTS_ROWS * (DOTS_COLS - 1)).fill(null),
    v: new Array((DOTS_ROWS - 1) * DOTS_COLS).fill(null),
    boxes: new Array((DOTS_ROWS - 1) * (DOTS_COLS - 1)).fill(null),
    turn: firstSide(rounds, invitedBy),
    score: { a: 0, b: 0 },
    done: false,
    winner: null,
  };
}

function dotsLine(s, side, kind, index) {
  if (s.done) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  const list = kind === 'h' ? s.h : kind === 'v' ? s.v : null;
  if (!list) return { error: 'bad' };
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return { error: 'bad' };
  if (list[index]) return { error: 'taken' };
  list[index] = side;

  // كل مربع ليه أربع حواف: فوق، تحت، شمال، يمين
  const C = s.cols - 1;
  let claimed = 0;
  for (let r = 0; r < s.rows - 1; r++) {
    for (let c = 0; c < C; c++) {
      const at = r * C + c;
      if (s.boxes[at]) continue;
      const top = s.h[r * C + c];
      const bottom = s.h[(r + 1) * C + c];
      const left = s.v[r * s.cols + c];
      const right = s.v[r * s.cols + c + 1];
      if (top && bottom && left && right) {
        s.boxes[at] = side;
        s.score[side] += 1;
        claimed++;
      }
    }
  }

  if (s.boxes.every(Boolean)) {
    s.done = true;
    s.turn = null;
    s.winner = s.score.a === s.score.b ? 'draw' : s.score.a > s.score.b ? 'a' : 'b';
  } else if (!claimed) {
    s.turn = other(side); // قافل مربع = دور تاني
  }
  return { ok: true };
}

function dotsView(s, side) {
  const mark = (v) => (v === null ? null : v === side ? 'me' : 'them');
  const o = other(side);
  return {
    game: 'dots',
    rows: s.rows,
    cols: s.cols,
    h: s.h.map(mark),
    v: s.v.map(mark),
    boxes: s.boxes.map(mark),
    turn: s.done ? null : s.turn === side ? 'me' : 'them',
    score: { me: s.score[side], them: s.score[o] },
    done: s.done,
    winner: s.winner === 'draw' ? 'draw' : s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* -------------------------------------------------- معركة البحر (battle) */

const BATTLE_SIZE = 6;
const BATTLE_SHIPS = [3, 2, 2];

function battleNeighbours(at) {
  const r = Math.floor(at / BATTLE_SIZE);
  const c = at % BATTLE_SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < BATTLE_SIZE && cc >= 0 && cc < BATTLE_SIZE) out.push(rr * BATTLE_SIZE + cc);
    }
  }
  return out;
}

/** توزيع عشوائي للسفن، من غير تلامس ولا بالقطر. */
function placeFleet(tries = 0) {
  const taken = new Set();
  const ships = [];
  for (const size of BATTLE_SHIPS) {
    let placed = null;
    for (let attempt = 0; attempt < 300 && !placed; attempt++) {
      const horiz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horiz ? BATTLE_SIZE : BATTLE_SIZE - size + 1));
      const c = Math.floor(Math.random() * (horiz ? BATTLE_SIZE - size + 1 : BATTLE_SIZE));
      const line = [];
      for (let i = 0; i < size; i++) line.push(horiz ? r * BATTLE_SIZE + c + i : (r + i) * BATTLE_SIZE + c);
      const clash = line.some((at) => taken.has(at) || battleNeighbours(at).some((n) => taken.has(n)));
      if (!clash) placed = line;
    }
    if (!placed) {
      if (tries > 8) return placeFleet(tries + 1); // احتياطي: يعيد من الأول
      return placeFleet(tries + 1);
    }
    placed.forEach((at) => taken.add(at));
    ships.push(placed);
  }
  return ships.flat();
}

function newBattle(rounds, invitedBy) {
  return {
    ships: { a: placeFleet(), b: placeFleet() },
    shots: { a: [], b: [] },
    turn: firstSide(rounds, invitedBy),
    winner: null,
    done: false,
  };
}

function battleFire(s, side, cell) {
  if (s.done) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  if (!Number.isInteger(cell) || cell < 0 || cell >= BATTLE_SIZE * BATTLE_SIZE) return { error: 'bad' };
  if (s.shots[side].includes(cell)) return { error: 'taken' };

  s.shots[side].push(cell);
  const enemy = other(side);
  const enemyShips = s.ships[enemy];
  const hit = enemyShips.includes(cell);
  const sunkAll = enemyShips.every((at) => s.shots[side].includes(at));

  if (sunkAll) {
    s.done = true;
    s.turn = null;
    s.winner = side;
    return { ok: true };
  }
  s.turn = hit ? side : enemy; // الإصابة بتديك ضربة تانية
  return { ok: true };
}

function battleView(s, side) {
  const o = other(side);
  const enemyShips = s.ships[o];
  const mineShips = s.ships[side];
  const myShots = s.shots[side];
  const theirShots = s.shots[o];

  const fired = {};
  for (const at of myShots) fired[at] = enemyShips.includes(at) ? 'hit' : 'miss';
  const incoming = {};
  for (const at of theirShots) incoming[at] = mineShips.includes(at) ? 'hit' : 'miss';

  return {
    game: 'battle',
    size: BATTLE_SIZE,
    mine: mineShips.slice(),
    sunkMine: mineShips.every((at) => theirShots.includes(at)),
    fired,
    incoming,
    left: enemyShips.filter((at) => !myShots.includes(at)).length,
    turn: s.done ? null : s.turn === side ? 'me' : 'them',
    done: s.done,
    winner: s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* ------------------------------------------------ لاقي الأزواج (pairs) */

const PAIR_SYMBOLS = ['🌙', '🐱', '🍕', '🎸', '🚀', '🔥', '🌊', '🍦'];

function newPairs(rounds, invitedBy) {
  const deck = [];
  PAIR_SYMBOLS.forEach((sym, k) => {
    deck.push({ k, sym });
    deck.push({ k, sym });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return {
    deck,
    open: [],
    matched: new Array(deck.length).fill(null),
    last: null,
    turn: firstSide(rounds, invitedBy),
    score: { a: 0, b: 0 },
    done: false,
    winner: null,
  };
}

function pairsFlip(s, side, index) {
  if (s.done) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  if (!Number.isInteger(index) || index < 0 || index >= s.deck.length) return { error: 'bad' };
  if (s.matched[index] || s.open.includes(index)) return { error: 'taken' };

  s.last = null;
  s.open.push(index);
  if (s.open.length < 2) return { ok: true };

  const [x, y] = s.open;
  const match = s.deck[x].k === s.deck[y].k;
  s.last = { pair: [x, y], match };
  if (match) {
    s.matched[x] = side;
    s.matched[y] = side;
    s.score[side] += 1;
  } else {
    s.turn = other(side);
  }
  s.open = [];

  if (s.matched.every(Boolean)) {
    s.done = true;
    s.turn = null;
    s.winner = s.score.a === s.score.b ? 'draw' : s.score.a > s.score.b ? 'a' : 'b';
  }
  return { ok: true };
}

function pairsView(s, side) {
  const o = other(side);
  const shown = new Set(s.open);
  if (s.last) s.last.pair.forEach((at) => shown.add(at));
  return {
    game: 'pairs',
    cards: s.deck.map((card, i) => ({
      sym: shown.has(i) || s.matched[i] ? card.sym : null,
      mine: s.matched[i] === side,
      them: Boolean(s.matched[i]) && s.matched[i] !== side,
      last: Boolean(s.last && s.last.pair.includes(i)),
    })),
    last: s.last ? { match: s.last.match } : null,
    turn: s.done ? null : s.turn === side ? 'me' : 'them',
    score: { me: s.score[side], them: s.score[o] },
    found: s.matched.filter(Boolean).length / 2,
    total: PAIR_SYMBOLS.length,
    done: s.done,
    winner: s.winner === 'draw' ? 'draw' : s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* ------------------------------------------------- صيد الأرقام (hunt) */

const HUNT_SIZE = 25;

function newHunt(rounds, invitedBy) {
  const nums = Array.from({ length: HUNT_SIZE }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = nums[i];
    nums[i] = nums[j];
    nums[j] = tmp;
  }
  return {
    nums,
    open: new Array(HUNT_SIZE).fill(null),
    target: nums[Math.floor(Math.random() * nums.length)],
    turn: firstSide(rounds, invitedBy),
    score: { a: 0, b: 0 },
    done: false,
    winner: null,
  };
}

function huntPick(s, side, index) {
  if (s.done) return { error: 'over' };
  if (s.turn !== side) return { error: 'turn' };
  if (!Number.isInteger(index) || index < 0 || index >= HUNT_SIZE) return { error: 'bad' };
  if (s.open[index]) return { error: 'taken' };

  const value = s.nums[index];
  s.open[index] = side;
  const hit = value === s.target;
  if (hit) s.score[side] += 1;

  const hidden = [];
  for (let i = 0; i < HUNT_SIZE; i++) if (!s.open[i]) hidden.push(s.nums[i]);
  if (hidden.length) s.target = hidden[Math.floor(Math.random() * hidden.length)];

  if (s.open.every(Boolean)) {
    s.done = true;
    s.turn = null;
    s.winner = s.score.a === s.score.b ? 'draw' : s.score.a > s.score.b ? 'a' : 'b';
  } else if (!hit) {
    s.turn = other(side);
  }
  return { ok: true };
}

function huntView(s, side) {
  const o = other(side);
  return {
    game: 'hunt',
    cells: s.nums.map((n, i) => ({
      n: s.open[i] ? n : null,
      mine: s.open[i] === side,
      them: Boolean(s.open[i]) && s.open[i] !== side,
    })),
    target: s.target,
    left: s.open.filter((v) => !v).length,
    turn: s.done ? null : s.turn === side ? 'me' : 'them',
    score: { me: s.score[side], them: s.score[o] },
    done: s.done,
    winner: s.winner === 'draw' ? 'draw' : s.winner ? (s.winner === side ? 'me' : 'them') : null,
  };
}

/* ------------------------------------------------------------- التسجيل */

const GAMES = {
  ttt: {
    create: newTtt,
    view: tttView,
    act: (s, side, action, msg) => (action === 'move' ? tttMove(s, side, msg.cell) : { error: 'action' }),
  },
  c4: {
    create: newC4,
    view: c4View,
    act: (s, side, action, msg) => (action === 'move' ? c4Drop(s, side, msg.col) : { error: 'action' }),
  },
  rps: {
    create: newRps,
    view: rpsView,
    act: (s, side, action, msg) => {
      if (action === 'pick') return rpsPick(s, side, msg.pick);
      if (action === 'again') return rpsAgain(s);
      return { error: 'action' };
    },
  },
  wyr: {
    create: () => newPair(WYR_QUESTIONS),
    view: (s, side) => pairView('wyr', WYR_QUESTIONS, s, side),
    act: (s, side, action, msg) => {
      if (action === 'vote') return pairVote(s, side, msg.option);
      if (action === 'next') return pairNext(WYR_QUESTIONS, s);
      return { error: 'action' };
    },
  },
  tot: {
    create: () => newPair(TOT_PAIRS),
    view: (s, side) => pairView('tot', TOT_PAIRS, s, side),
    act: (s, side, action, msg) => {
      if (action === 'vote') return pairVote(s, side, msg.option);
      if (action === 'next') return pairNext(TOT_PAIRS, s);
      return { error: 'action' };
    },
  },
  truths: {
    create: newTruths,
    view: truthsView,
    act: truthsAct,
  },
  q20: {
    create: newQ20,
    view: q20View,
    act: q20Act,
  },
  emoji: {
    create: newEmoji,
    view: emojiView,
    act: emojiAct,
  },
  dots: {
    create: newDots,
    view: dotsView,
    act: (s, side, action, msg) => (action === 'line' ? dotsLine(s, side, msg.kind, msg.index) : { error: 'action' }),
  },
  battle: {
    create: newBattle,
    view: battleView,
    act: (s, side, action, msg) => (action === 'fire' ? battleFire(s, side, msg.cell) : { error: 'action' }),
  },
  pairs: {
    create: newPairs,
    view: pairsView,
    act: (s, side, action, msg) => (action === 'flip' ? pairsFlip(s, side, msg.index) : { error: 'action' }),
  },
  hunt: {
    create: newHunt,
    view: huntView,
    act: (s, side, action, msg) => (action === 'pick' ? huntPick(s, side, msg.index) : { error: 'action' }),
  },
};

/* ------------------------------------------- ألعاب السكور (اكسر رقمه) */

/*
  كل لعبة هنا محاولة واحدة لكل واحد: واحد بيلعب ورقمه بيتسجل، وبعدها التاني
  بيحاول يكسر الرقم. السيرفر هو اللي بيحكم على الدور، وبيشيل السكور اللي
  وصل له كل واحد، وهو اللي بيقول مين كسب. الأرقام كلها 0..max وكل ما زادت
  كان أحسن.
*/

const DUEL_MAX = {
  pulse: 100,
  pour: 100,
  quick: 100,
  clock: 100,
  halves: 100,
  dodge: 20,
  flash: 20,
  bounce: 100,
};

const DUEL_GAMES = Object.keys(DUEL_MAX);

function newDuel(game, rounds, invitedBy) {
  return {
    game,
    phase: 'play',
    turn: firstSide(rounds, invitedBy),
    scores: { a: null, b: null },
    winner: null,
  };
}

function duelView(s, side) {
  const other = side === 'a' ? 'b' : 'a';
  const winner = s.winner === null ? null : s.winner === 'draw' ? 'draw' : s.winner === side ? 'me' : 'them';
  return {
    phase: s.phase,
    turn: s.turn === side ? 'me' : 'them',
    mine: s.scores[side],
    theirs: s.scores[other],
    winner,
    max: DUEL_MAX[s.game],
  };
}

function duelScore(s, side, value) {
  if (s.phase !== 'play') return { error: 'turn' };
  if (s.turn !== side) return { error: 'turn' };
  const max = DUEL_MAX[s.game];
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0 || n > max) return { error: 'score' };
  s.scores[side] = n;
  const other = side === 'a' ? 'b' : 'a';
  if (s.scores[other] === null) {
    s.turn = other;
  } else {
    s.phase = 'result';
    const mine = s.scores[side];
    const theirs = s.scores[other];
    s.winner = mine === theirs ? 'draw' : mine > theirs ? side : other;
  }
  return {};
}

function duelSpec(game) {
  return {
    create: (rounds, invitedBy) => newDuel(game, rounds, invitedBy),
    view: duelView,
    act: (s, side, action, msg) => (action === 'score' ? duelScore(s, side, msg.value) : { error: 'action' }),
  };
}

for (const game of DUEL_GAMES) GAMES[game] = duelSpec(game);

function isGame(name) {
  return Object.prototype.hasOwnProperty.call(GAMES, name);
}

module.exports = {
  GAMES,
  DUEL_GAMES,
  DUEL_MAX,
  isGame,
  SIDES,
  other,
  WYR_QUESTIONS,
  TOT_PAIRS,
  Q20_ITEMS,
  TRUTHS_MAX,
};
