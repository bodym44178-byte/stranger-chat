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

/* --------------------------------------------- تفضل إيه (would you rather) */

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

function newWyr() {
  const i = Math.floor(Math.random() * WYR_QUESTIONS.length);
  return { index: i, votes: { a: null, b: null }, round: 1 };
}

function wyrVote(s, side, option) {
  if (option !== 0 && option !== 1) return { error: 'bad' };
  if (s.votes[side] !== null) return { error: 'already' };
  s.votes[side] = option;
  return { ok: true };
}

function wyrNext(s) {
  const revealed = s.votes.a !== null && s.votes.b !== null;
  const untouched = s.votes.a === null && s.votes.b === null;
  if (!revealed && !untouched) return { error: 'in_progress' };
  let next = Math.floor(Math.random() * WYR_QUESTIONS.length);
  if (WYR_QUESTIONS.length > 1 && next === s.index) next = (next + 1) % WYR_QUESTIONS.length;
  s.index = next;
  s.votes = { a: null, b: null };
  s.round++;
  return { ok: true };
}

function wyrView(s, side) {
  const o = other(side);
  const [x, y] = WYR_QUESTIONS[s.index];
  const revealed = s.votes.a !== null && s.votes.b !== null;
  return {
    game: 'wyr',
    round: s.round,
    question: [x, y],
    mine: s.votes[side],
    // اختيار الخصم مبيتبعتش غير لما الاتنين يصوّتوا
    theirs: revealed ? s.votes[o] : null,
    picked: { me: s.votes[side] !== null, them: s.votes[o] !== null },
    revealed,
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
    create: newWyr,
    view: wyrView,
    act: (s, side, action, msg) => {
      if (action === 'vote') return wyrVote(s, side, msg.option);
      if (action === 'next') return wyrNext(s);
      return { error: 'action' };
    },
  },
};

function isGame(name) {
  return Object.prototype.hasOwnProperty.call(GAMES, name);
}

module.exports = { GAMES, isGame, SIDES, other, WYR_QUESTIONS };
