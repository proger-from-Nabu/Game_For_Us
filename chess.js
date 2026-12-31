/* Шахматы дуэльного клуба: классика, Шахматы Фишера (960), контроль времени с добавлением,
   запросы возврата хода и времени, добровольное добавление времени сопернику, темы доски и фигур. */
(function (root) {
  const START = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";
  const FILES = "abcdefgh";

  function generate960() {
    const row = Array(8).fill(null);
    const evenFiles = [0, 2, 4, 6];
    const oddFiles = [1, 3, 5, 7];
    row[evenFiles[Math.floor(Math.random() * 4)]] = "b";
    row[oddFiles[Math.floor(Math.random() * 4)]] = "b";

    const empty = () => row.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);

    let avail = empty();
    row[avail[Math.floor(Math.random() * avail.length)]] = "q";

    avail = empty();
    row[avail[Math.floor(Math.random() * avail.length)]] = "n";
    avail = empty();
    row[avail[Math.floor(Math.random() * avail.length)]] = "n";

    avail = empty(); // 3 оставшиеся клетки по возрастанию: Ладья (ферзевая), Король, Ладья (королевская)
    row[avail[0]] = "r";
    row[avail[1]] = "k";
    row[avail[2]] = "r";

    const blackBack = row.join("");
    const whiteBack = blackBack.toUpperCase();
    return {
      board: blackBack + "pppppppp" + ".".repeat(32) + "PPPPPPPP" + whiteBack,
      castleFiles: { q: avail[0], k: avail[2] },
    };
  }

  function makeClock(baseMin = 0, incSec = 0) {
    const bMin = Math.max(0, Math.min(180, Number(baseMin) || 0));
    const iSec = Math.max(0, Math.min(60, Number(incSec) || 0));
    const baseMs = Math.round(bMin * 60 * 1000);
    const incMs = Math.round(iSec * 1000);
    return {
      enabled: baseMs > 0,
      baseMs,
      incMs,
      wMs: baseMs,
      bMs: baseMs,
      running: false,
      lastTickAt: null,
    };
  }

  function starter(cfg = {}) {
    const variant = cfg.variant === "chess960" ? "chess960" : "standard";
    let board = START;
    let castleFiles = { k: 7, q: 0 };
    if (variant === "chess960") {
      const gen = generate960();
      board = gen.board;
      castleFiles = gen.castleFiles;
    }
    return {
      board,
      variant,
      castleFiles,
      turn: "w",
      castle: "KQkq",
      ep: -1,
      half: 0,
      full: 1,
      from: null,
      to: null,
      winner: null,
      reason: "",
      hist: [],
      sans: [],
      clock: makeClock(cfg.baseMin || 0, cfg.incSec || 0),
      req: null,
      reqNotice: null,
    };
  }

  const white = (p) => p !== "." && p === p.toUpperCase();
  const black = (p) => p !== "." && p === p.toLowerCase();
  const sideOf = (p) => (white(p) ? "w" : "b");
  const fileOf = (sq) => sq & 7;
  const rankOf = (sq) => sq >> 3;
  const alg = (sq) => FILES[fileOf(sq)] + (8 - rankOf(sq));

  function attacked(board, sq, by) {
    const enemy = (p) => p !== "." && sideOf(p) === by;
    const pawnDir = by === "w" ? 8 : -8;
    for (const df of [-1, 1]) {
      const s = sq + pawnDir + df;
      if (s >= 0 && s < 64 && Math.abs(fileOf(s) - fileOf(sq)) === 1 && board[s] === (by === "w" ? "P" : "p")) return true;
    }
    const knight = [-17, -15, -10, -6, 6, 10, 15, 17];
    for (const d of knight) {
      const s = sq + d;
      if (s < 0 || s >= 64) continue;
      const df = Math.abs(fileOf(s) - fileOf(sq));
      if (df !== 1 && df !== 2) continue;
      const p = board[s];
      if (enemy(p) && p.toLowerCase() === "n") return true;
    }
    const king = [-9, -8, -7, -1, 1, 7, 8, 9];
    for (const d of king) {
      const s = sq + d;
      if (s < 0 || s >= 64) continue;
      if (Math.abs(fileOf(s) - fileOf(sq)) > 1) continue;
      const p = board[s];
      if (enemy(p) && p.toLowerCase() === "k") return true;
    }
    const rays = [
      [-8, "rq"],
      [8, "rq"],
      [-1, "rq"],
      [1, "rq"],
      [-9, "bq"],
      [9, "bq"],
      [-7, "bq"],
      [7, "bq"],
    ];
    for (const [d, kinds] of rays) {
      let s = sq;
      while (true) {
        const n = s + d;
        if (n < 0 || n >= 64) break;
        if (d === 1 && fileOf(s) === 7) break;
        if (d === -1 && fileOf(s) === 0) break;
        if ((d === 9 || d === -7) && fileOf(s) === 7) break;
        if ((d === -9 || d === 7) && fileOf(s) === 0) break;
        s = n;
        const p = board[s];
        if (p === ".") continue;
        if (enemy(p) && kinds.includes(p.toLowerCase())) return true;
        break;
      }
    }
    return false;
  }

  function kingSq(board, color) {
    const k = color === "w" ? "K" : "k";
    return board.indexOf(k);
  }

  function inCheck(board, color) {
    const k = kingSq(board, color);
    return k >= 0 && attacked(board, k, color === "w" ? "b" : "w");
  }

  function canCastleSide(board, color, kingFrom, rookFrom, kingTo, rookTo) {
    const enemy = color === "w" ? "b" : "w";
    const rookChar = color === "w" ? "R" : "r";
    if (board[rookFrom] !== rookChar) return false;
    if (inCheck(board, color)) return false;

    const kMin = Math.min(kingFrom, kingTo);
    const kMax = Math.max(kingFrom, kingTo);
    const rMin = Math.min(rookFrom, rookTo);
    const rMax = Math.max(rookFrom, rookTo);

    for (let s = Math.min(kMin, rMin); s <= Math.max(kMax, rMax); s++) {
      const inK = s >= kMin && s <= kMax;
      const inR = s >= rMin && s <= rMax;
      if (!inK && !inR) continue;
      if (s !== kingFrom && s !== rookFrom && board[s] !== ".") return false;
    }
    for (let s = kMin; s <= kMax; s++) {
      if (attacked(board, s, enemy)) return false;
    }
    return true;
  }

  function pseudo(board, color, castle, ep, castleFiles) {
    const cf = castleFiles || { k: 7, q: 0 };
    const moves = [];
    const mine = color === "w" ? white : black;
    const dir = color === "w" ? -8 : 8;
    const home = color === "w" ? 6 : 1;
    const promo = color === "w" ? 0 : 7;
    for (let from = 0; from < 64; from++) {
      const p = board[from];
      if (!mine(p)) continue;
      const kind = p.toLowerCase();
      if (kind === "p") {
        const one = from + dir;
        if (one >= 0 && one < 64 && board[one] === ".") {
          pushPawn(moves, from, one, rankOf(one) === promo);
          if (rankOf(from) === home) {
            const two = from + dir * 2;
            if (board[two] === ".") moves.push({ from, to: two });
          }
        }
        for (const df of [-1, 1]) {
          const to = from + dir + df;
          if (to < 0 || to >= 64 || Math.abs(fileOf(to) - fileOf(from)) !== 1) continue;
          const tgt = board[to];
          if (tgt !== "." && sideOf(tgt) !== color) pushPawn(moves, from, to, rankOf(to) === promo);
          else if (to === ep) moves.push({ from, to, ep: true });
        }
      } else if (kind === "n") {
        for (const d of [-17, -15, -10, -6, 6, 10, 15, 17]) {
          const to = from + d;
          if (to < 0 || to >= 64) continue;
          const df = Math.abs(fileOf(to) - fileOf(from));
          if (df !== 1 && df !== 2) continue;
          const tgt = board[to];
          if (tgt === "." || sideOf(tgt) !== color) moves.push({ from, to });
        }
      } else if (kind === "k") {
        for (const d of [-9, -8, -7, -1, 1, 7, 8, 9]) {
          const to = from + d;
          if (to < 0 || to >= 64 || Math.abs(fileOf(to) - fileOf(from)) > 1) continue;
          const tgt = board[to];
          if (tgt === "." || sideOf(tgt) !== color) moves.push({ from, to });
        }
        const backRank = color === "w" ? 7 : 0;
        if (rankOf(from) === backRank && castle) {
          const base = backRank * 8;
          const kRight = color === "w" ? "K" : "k";
          const qRight = color === "w" ? "Q" : "q";
          if (castle.includes(kRight)) {
            const rookFrom = base + cf.k;
            const kingTo = base + 6;
            const rookTo = base + 5;
            if (canCastleSide(board, color, from, rookFrom, kingTo, rookTo)) {
              moves.push({ from, to: kingTo, castle: kRight, rookFrom });
            }
          }
          if (castle.includes(qRight)) {
            const rookFrom = base + cf.q;
            const kingTo = base + 2;
            const rookTo = base + 3;
            if (canCastleSide(board, color, from, rookFrom, kingTo, rookTo)) {
              moves.push({ from, to: kingTo, castle: qRight, rookFrom });
            }
          }
        }
      } else {
        const dirs = kind === "r" ? [-8, 8, -1, 1] : kind === "b" ? [-9, 9, -7, 7] : [-8, 8, -1, 1, -9, 9, -7, 7];
        for (const d of dirs) {
          let s = from;
          while (true) {
            const n = s + d;
            if (n < 0 || n >= 64) break;
            if (d === 1 && fileOf(s) === 7) break;
            if (d === -1 && fileOf(s) === 0) break;
            if ((d === 9 || d === -7) && fileOf(s) === 7) break;
            if ((d === -9 || d === 7) && fileOf(s) === 0) break;
            s = n;
            const tgt = board[s];
            if (tgt === ".") moves.push({ from, to: s });
            else {
              if (sideOf(tgt) !== color) moves.push({ from, to: s });
              break;
            }
          }
        }
      }
    }
    return moves;
  }

  function pushPawn(moves, from, to, promo) {
    if (!promo) moves.push({ from, to });
    else for (const piece of ["q", "r", "b", "n"]) moves.push({ from, to, promo: piece });
  }

  function apply(board, move, castleFiles) {
    const next = board.split("");
    if (move.castle) {
      const cf = castleFiles || { k: 7, q: 0 };
      const isW = move.castle === "K" || move.castle === "Q";
      const isK = move.castle === "K" || move.castle === "k";
      const base = isW ? 56 : 0;
      const rookFrom = move.rookFrom != null ? move.rookFrom : base + (isK ? cf.k : cf.q);
      const kingTo = base + (isK ? 6 : 2);
      const rookTo = base + (isK ? 5 : 3);
      next[move.from] = ".";
      next[rookFrom] = ".";
      next[kingTo] = isW ? "K" : "k";
      next[rookTo] = isW ? "R" : "r";
      return next.join("");
    }
    const p = next[move.from];
    const color = sideOf(p);
    next[move.to] = move.promo ? (color === "w" ? move.promo.toUpperCase() : move.promo) : p;
    next[move.from] = ".";
    if (move.ep) {
      const cap = move.to + (color === "w" ? 8 : -8);
      next[cap] = ".";
    }
    return next.join("");
  }

  function castleAfter(castle, board, move, castleFiles) {
    let c = castle;
    const cf = castleFiles || { k: 7, q: 0 };
    const p = board[move.from];
    const drop = (ch) => {
      c = c.replace(ch, "");
    };
    if (p === "K" || move.castle === "K" || move.castle === "Q") {
      drop("K");
      drop("Q");
    }
    if (p === "k" || move.castle === "k" || move.castle === "q") {
      drop("k");
      drop("q");
    }
    const wK = 56 + cf.k;
    const wQ = 56 + cf.q;
    const bK = cf.k;
    const bQ = cf.q;
    if (move.from === wK || move.to === wK) drop("K");
    if (move.from === wQ || move.to === wQ) drop("Q");
    if (move.from === bK || move.to === bK) drop("k");
    if (move.from === bQ || move.to === bQ) drop("q");
    return c;
  }

  function legal(gs) {
    const cf = gs.castleFiles || { k: 7, q: 0 };
    const raw = pseudo(gs.board, gs.turn, gs.castle, gs.ep, cf);
    const out = [];
    for (const mv of raw) {
      const board = apply(gs.board, mv, cf);
      if (!inCheck(board, gs.turn)) out.push(mv);
    }
    return out;
  }

  function san(board, move) {
    if (move.castle === "K" || move.castle === "k") return "O-O";
    if (move.castle === "Q" || move.castle === "q") return "O-O-O";
    const p = board[move.from];
    const kind = p.toLowerCase();
    const cap = board[move.to] !== "." || move.ep;
    const letter = kind === "p" ? "" : kind.toUpperCase();
    const fromBit = kind === "p" && cap ? FILES[fileOf(move.from)] : "";
    const promo = move.promo ? "=" + move.promo.toUpperCase() : "";
    return letter + fromBit + (cap ? "x" : "") + alg(move.to) + promo;
  }

  function hasMatingMaterial(board, color) {
    let minor = 0;
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p === "." || sideOf(p) !== color) continue;
      const k = p.toLowerCase();
      if (k === "p" || k === "q" || k === "r") return true;
      if (k === "b" || k === "n") minor++;
    }
    return minor >= 2;
  }

  function materialDraw(board) {
    const rest = board.replace(/\./g, "").replace(/k/gi, "");
    if (!rest) return true;
    if (rest.length === 1 && (rest === "b" || rest === "B" || rest === "n" || rest === "N")) return true;
    return false;
  }

  function finish(gs, moves) {
    if (!moves.length) {
      if (inCheck(gs.board, gs.turn)) {
        gs.winner = gs.turn === "w" ? "b" : "w";
        gs.reason = "мат";
      } else {
        gs.winner = "draw";
        gs.reason = "пат";
      }
      return;
    }
    if (gs.half >= 100) {
      gs.winner = "draw";
      gs.reason = "правило 50 ходов";
      return;
    }
    if (materialDraw(gs.board)) {
      gs.winner = "draw";
      gs.reason = "нечем матовать";
      return;
    }
    const key = (s) => `${s.board}|${s.turn}|${s.castle}|${s.ep}`;
    const curKey = key(gs);
    let reps = 1;
    for (let i = 0; i < (gs.hist || []).length; i++) {
      if (key(gs.hist[i]) === curKey) reps++;
    }
    if (reps >= 3) {
      gs.winner = "draw";
      gs.reason = "троекратное повторение";
    }
  }

  function play(gs, move) {
    const cf = gs.castleFiles || { k: 7, q: 0 };
    const moves = legal(gs);
    const hit = moves.find(
      (m) =>
        m.from === move.from &&
        m.to === move.to &&
        (m.promo || "") === (move.promo || "") &&
        (m.castle || "") === (move.castle || "")
    );
    if (!hit || gs.winner) return false;
    gs.hist.push({
      board: gs.board,
      turn: gs.turn,
      castle: gs.castle,
      ep: gs.ep,
      half: gs.half,
      full: gs.full,
      from: gs.from,
      to: gs.to,
      winner: gs.winner,
      reason: gs.reason,
    });
    const note = san(gs.board, hit);
    const pawn = gs.board[hit.from].toLowerCase() === "p";
    const cap = !hit.castle && (gs.board[hit.to] !== "." || hit.ep);
    const nextBoard = apply(gs.board, hit, cf);
    const nextCastle = castleAfter(gs.castle, gs.board, hit, cf);
    let ep = -1;
    if (pawn && Math.abs(hit.to - hit.from) === 16) ep = (hit.from + hit.to) >> 1;
    gs.board = nextBoard;
    gs.castle = nextCastle;
    gs.ep = ep;
    gs.half = pawn || cap ? 0 : gs.half + 1;
    if (gs.turn === "b") gs.full += 1;
    gs.turn = gs.turn === "w" ? "b" : "w";
    gs.from = hit.from;
    gs.to = hit.to;
    gs.winner = null;
    gs.reason = "";
    gs.sans.push(note + (inCheck(gs.board, gs.turn) ? "+" : ""));
    finish(gs, legal(gs));
    if (gs.winner === "w" || gs.winner === "b") {
      const last = gs.sans[gs.sans.length - 1];
      if (last.endsWith("+")) gs.sans[gs.sans.length - 1] = last.slice(0, -1) + "#";
    }
    return true;
  }

  function undo(gs) {
    const prev = gs.hist.pop();
    if (!prev) return false;
    gs.sans.pop();
    gs.board = prev.board;
    gs.turn = prev.turn;
    gs.castle = prev.castle;
    gs.ep = prev.ep;
    gs.half = prev.half;
    gs.full = prev.full;
    gs.from = prev.from;
    gs.to = prev.to;
    gs.winner = prev.winner;
    gs.reason = prev.reason;
    return true;
  }

  function undoTurn(gs, human) {
    if (!gs.hist.length) return false;
    if (human && gs.turn === human) {
      if (gs.hist.length >= 2 && gs.sans.length >= 2) {
        undo(gs);
        undo(gs);
        return true;
      }
    }
    return undo(gs);
  }

  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  function evaluate(board) {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p === ".") continue;
      const v = VAL[p.toLowerCase()];
      const center = 4 - (Math.abs(fileOf(i) - 3.5) + Math.abs(rankOf(i) - 3.5));
      const bonus = p.toLowerCase() === "p" || p.toLowerCase() === "n" ? center * 4 : center;
      score += white(p) ? v + bonus : -(v + bonus);
    }
    return score;
  }

  function aiMove(gs) {
    const moves = legal(gs);
    if (!moves.length || gs.winner) return null;
    const recentBoards = new Set((gs.hist || []).slice(-6).map((h) => h.board));
    let best = null;
    let bestVal = gs.turn === "w" ? -Infinity : Infinity;
    const ordered = moves.slice().sort((a, b) => {
      const ca = !a.castle && gs.board[a.to] !== "." ? VAL[gs.board[a.to].toLowerCase()] : 0;
      const cb = !b.castle && gs.board[b.to] !== "." ? VAL[gs.board[b.to].toLowerCase()] : 0;
      return cb - ca;
    });
    for (const mv of ordered) {
      const copy = clone(gs);
      play(copy, mv);
      let val = search(copy, 2, -Infinity, Infinity);
      if (recentBoards.has(copy.board)) val += gs.turn === "w" ? -35 : 35;
      if (gs.turn === "w" ? val > bestVal : val < bestVal) {
        bestVal = val;
        best = mv;
      }
    }
    return best;
  }

  function clone(gs) {
    return {
      board: gs.board,
      variant: gs.variant || "standard",
      castleFiles: gs.castleFiles || { k: 7, q: 0 },
      turn: gs.turn,
      castle: gs.castle,
      ep: gs.ep,
      half: gs.half,
      full: gs.full,
      from: gs.from,
      to: gs.to,
      winner: gs.winner,
      reason: gs.reason,
      hist: [],
      sans: gs.sans.slice(),
    };
  }

  function search(gs, depth, alpha, beta) {
    if (gs.winner === "w") return 100000 + depth;
    if (gs.winner === "b") return -100000 - depth;
    if (gs.winner === "draw") return 0;
    if (depth === 0) return evaluate(gs.board);
    const moves = legal(gs);
    if (!moves.length) return evaluate(gs.board);
    moves.sort((a, b) => {
      const ca = !a.castle && gs.board[a.to] !== "." ? VAL[gs.board[a.to].toLowerCase()] : 0;
      const cb = !b.castle && gs.board[b.to] !== "." ? VAL[gs.board[b.to].toLowerCase()] : 0;
      return cb - ca;
    });
    if (gs.turn === "w") {
      let best = -Infinity;
      for (const mv of moves) {
        const copy = clone(gs);
        play(copy, mv);
        const val = search(copy, depth - 1, alpha, beta);
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (alpha >= beta) break;
      }
      return best;
    }
    let best = Infinity;
    for (const mv of moves) {
      const copy = clone(gs);
      play(copy, mv);
      const val = search(copy, depth - 1, alpha, beta);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  const GLYPH = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
  };

  const TIME_PRESETS = [
    { id: "0+0", label: "Без часов", baseMin: 0, incSec: 0 },
    { id: "1+0", label: "1 мин", baseMin: 1, incSec: 0 },
    { id: "2+0", label: "2 мин", baseMin: 2, incSec: 0 },
    { id: "3+0", label: "3 мин", baseMin: 3, incSec: 0 },
    { id: "3+2", label: "3+2", baseMin: 3, incSec: 2 },
    { id: "5+0", label: "5 мин", baseMin: 5, incSec: 0 },
    { id: "5+3", label: "5+3", baseMin: 5, incSec: 3 },
    { id: "10+0", label: "10 мин", baseMin: 10, incSec: 0 },
    { id: "10+5", label: "10+5", baseMin: 10, incSec: 5 },
  ];

  const BOARD_THEMES = {
    classic: {
      name: "Классика",
      light: "#F0D9B5",
      dark: "#B58863",
      border: "#5C3614",
      coordLight: "#7A4B26",
      coordDark: "#F6E7CE",
      lastLight: "rgba(212, 175, 55, 0.55)",
      lastDark: "rgba(212, 175, 55, 0.55)",
      selRing: "#D4AF37",
    },
    emerald: {
      name: "Изумруд",
      light: "#EEEED2",
      dark: "#769656",
      border: "#364A27",
      coordLight: "#4B6334",
      coordDark: "#F4F6E4",
      lastLight: "rgba(246, 246, 105, 0.65)",
      lastDark: "rgba(186, 202, 43, 0.72)",
      selRing: "#FACC15",
    },
    obsidian: {
      name: "Обсидиан",
      light: "#D7C9AA",
      dark: "#3C354C",
      border: "#B8942E",
      coordLight: "#4A3F5C",
      coordDark: "#E9D282",
      lastLight: "rgba(212, 175, 55, 0.50)",
      lastDark: "rgba(212, 175, 55, 0.45)",
      selRing: "#E9D282",
    },
    ocean: {
      name: "Океан",
      light: "#DEE3E6",
      dark: "#7695B0",
      border: "#2B4157",
      coordLight: "#3B566E",
      coordDark: "#EEF4F8",
      lastLight: "rgba(56, 189, 248, 0.45)",
      lastDark: "rgba(56, 189, 248, 0.48)",
      selRing: "#38BDF8",
    },
  };

  const PIECE_STYLES = {
    staunton: {
      name: "Стаунтон",
      wFill: "#FFFDF7", wStroke: "#1E1B24", wDetail: "#C8B89A",
      bFill: "#23202A", bStroke: "#0B0A0F", bDetail: "#D8D0C0",
    },
    royal: {
      name: "Золото",
      wFill: "#F6DF93", wStroke: "#4A3310", wDetail: "#9A7320",
      bFill: "#1A1826", bStroke: "#D4AF37", bDetail: "#E9D282",
    },
    unicode: {
      name: "Символы",
    },
  };

  function pieceSvg(p, styleKey) {
    const st = PIECE_STYLES[styleKey] || PIECE_STYLES.staunton;
    const isW = white(p);
    const fill = isW ? st.wFill : st.bFill;
    const stroke = isW ? st.wStroke : st.bStroke;
    const detail = isW ? st.wDetail : st.bDetail;
    const k = p.toLowerCase();
    let body = "";
    if (k === "p") {
      body = `
        <circle cx="22.5" cy="14" r="5.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M16 21.5c0-3 2.9-5 6.5-5s6.5 2 6.5 5c0 2-1.2 3.3-2.5 4.2 2.4 2.4 4.2 6.2 4.5 11.3H14c.3-5.1 2.1-8.9 4.5-11.3-1.3-.9-2.5-2.2-2.5-4.2z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="11.5" y="36.5" width="22" height="3.5" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
    } else if (k === "r") {
      body = `
        <path d="M12 10h4.5v3.5h3.5V10h5v3.5h3.5V10H33v7l-3 2.5v12.5l3 3.5v4.5H12v-4.5l3-3.5V19.5L12 17v-7z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="15" y1="19.5" x2="30" y2="19.5" stroke="${detail}" stroke-width="1.5"/>
        <line x1="15" y1="32" x2="30" y2="32" stroke="${detail}" stroke-width="1.5"/>`;
    } else if (k === "n") {
      body = `
        <path d="M13 38.5h20.5v-3.5c-.5-6.5-2-13.5-5.5-18.5-2.2-3.2-5.2-5-8.5-5.5l-1.5-2.5-2 3c-2.8 1.5-6.2 5.2-7.5 8.5-.5 1.3.3 2.8 1.8 2.8 1.8 0 3.7-1.2 5.7-2.2 1.2-.6 2.3.4 1.6 1.8-1.4 2.8-4.8 5.2-4.6 12.6v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="17.2" cy="16.2" r="1.35" fill="${detail}"/>
        <path d="M23.5 15.5c2.6 2.8 4.4 8.2 5 15.5" fill="none" stroke="${detail}" stroke-width="1.4" stroke-linecap="round"/>`;
    } else if (k === "b") {
      body = `
        <circle cx="22.5" cy="9" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <path d="M22.5 12c-5.5 3.2-8.2 8.2-6.8 14.2.5 2.1 1.6 3.5 2.8 4.6h8c1.2-1.1 2.3-2.5 2.8-4.6 1.4-6-1.3-11-6.8-14.2z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M19.5 19.5l6 6M25.5 19.5l-6 6" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M15 31h15l2 5.5H13l2-5.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M10.5 39.5c4-2 8.5-2.5 12-1 3.5-1.5 8-1 12 1" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (k === "q") {
      body = `
        <circle cx="9.5" cy="14" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="16" cy="10.5" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="22.5" cy="9" r="2.4" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="29" cy="10.5" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="35.5" cy="14" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <path d="M10.5 16.5L15 29h15l4.5-12.5-6.5 6-2-9.5-3.5 8.5-3.5-8.5-2 9.5-6.5-6z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M14 29h17l1.5 5.5h-20L14 29z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="11.5" y="34.5" width="22" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <line x1="15" y1="32" x2="30" y2="32" stroke="${detail}" stroke-width="1.4"/>`;
    } else if (k === "k") {
      body = `
        <path d="M22.5 6.5v7M19 10h7" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M22.5 14c-3.5-1.5-8-1-10 2.5-2.2 3.8-.5 10.5 3.5 14h13c4-3.5 5.7-10.2 3.5-14-2-3.5-6.5-4-10-2.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M22.5 15v15" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M15 30.5h15l1.5 4.5h-18l1.5-4.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="12" y="35" width="21" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
    }
    return `<svg viewBox="0 0 45 45" class="w-[84%] h-[84%] pointer-events-none select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" aria-hidden="true">${body}</svg>`;
  }

  function renderPieceHtml(p, styleKey) {
    if (!p || p === ".") return "";
    if (styleKey === "unicode") {
      return `<span class="text-[clamp(1.45rem,6vw,2.15rem)] leading-none pointer-events-none select-none ${white(p) ? "text-[#FFFDF5] drop-shadow-[0_1px_1px_#26170b]" : "text-[#141016] drop-shadow-[0_1px_0_rgba(255,255,255,0.28)]"}">${GLYPH[p]}</span>`;
    }
    return pieceSvg(p, styleKey);
  }

  function formatClock(ms) {
    const clamped = Math.max(0, ms || 0);
    if (clamped < 20000) {
      const sec = Math.floor(clamped / 1000);
      const tenths = Math.floor((clamped % 1000) / 100);
      return `0:${String(sec).padStart(2, "0")}.${tenths}`;
    }
    const totalSec = Math.ceil(clamped / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function formatControlLabel(clock) {
    if (!clock || !clock.enabled || !clock.baseMs) return "Без часов";
    const m = Math.round(clock.baseMs / 60000);
    const inc = Math.round((clock.incMs || 0) / 1000);
    return inc > 0 ? `${m}+${inc}` : `${m} мин`;
  }

  function loadPref(key, fallback, validObj) {
    try {
      const v = localStorage.getItem(key);
      if (v && (!validObj || Object.prototype.hasOwnProperty.call(validObj, v))) return v;
    } catch (_) {}
    return fallback;
  }

  function savePref(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }

  function loadSavedSetup() {
    let baseMin = 5;
    let incSec = 0;
    let variant = "standard";
    try {
      const raw = localStorage.getItem("dv_chess_setup");
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p.baseMin === "number") baseMin = Math.max(0, Math.min(180, p.baseMin));
        if (p && typeof p.incSec === "number") incSec = Math.max(0, Math.min(60, p.incSec));
        if (p && (p.variant === "standard" || p.variant === "chess960")) variant = p.variant;
      }
    } catch (_) {}
    return { baseMin, incSec, variant };
  }

  function saveSetup(cfg) {
    try { localStorage.setItem("dv_chess_setup", JSON.stringify(cfg)); } catch (_) {}
  }

  function mount(mountEl, opts) {
    const { isOnline, isAi, myRole, room, oppNick, $, Sound, DB, State, escapeHtml, showToast } = opts;

    function normalize(raw) {
      const base = starter();
      const merged = {
        ...base,
        ...(raw || {}),
        hist: (raw && raw.hist) || [],
        sans: (raw && raw.sans) || [],
        castleFiles: (raw && raw.castleFiles) || { k: 7, q: 0 },
        variant: raw && raw.variant === "chess960" ? "chess960" : "standard",
        req: (raw && raw.req) || null,
        reqNotice: (raw && raw.reqNotice) || null,
      };
      merged.clock = {
        ...makeClock(0, 0),
        ...((raw && raw.clock) || {}),
      };
      return merged;
    }

    const savedCfg = loadSavedSetup();
    let gs = isOnline && room && room.stateJson
      ? normalize(JSON.parse(room.stateJson))
      : starter(savedCfg);

    let selected = null;
    let pending = null;
    let aiTimer = null;
    let clockInterval = null;
    let boardThemeKey = loadPref("dv_chess_theme", "classic", BOARD_THEMES);
    let pieceStyleKey = loadPref("dv_chess_pieces", "staunton", PIECE_STYLES);
    let manualFlip = false;
    let settingsOpen = gs.sans.length === 0;
    let draftVariant = gs.variant;
    let draftBaseMin = gs.clock.enabled ? Math.round(gs.clock.baseMs / 60000) : 0;
    let draftIncSec = gs.clock.enabled ? Math.round((gs.clock.incMs || 0) / 1000) : 0;
    let lastNoticeId = gs.reqNotice ? gs.reqNotice.id : 0;
    let localClockAnchor = Date.now();
    let lastClockStamp = gs.clock.lastTickAt || 0;
    let timeoutHandling = false;

    function syncClockAnchor(nextGs) {
      const stamp = nextGs.clock && nextGs.clock.lastTickAt ? nextGs.clock.lastTickAt : 0;
      if (!nextGs.clock || !nextGs.clock.enabled || !nextGs.clock.running || nextGs.winner) {
        localClockAnchor = Date.now();
        lastClockStamp = stamp;
        return;
      }
      if (stamp !== lastClockStamp) {
        lastClockStamp = stamp;
        const diff = Date.now() - stamp;
        // Компенсация разницы системных часов между устройствами при живой игре
        localClockAnchor = Math.abs(diff) < 12000 ? Date.now() : stamp;
      }
    }
    syncClockAnchor(gs);

    function liveClocks() {
      const c = gs.clock || makeClock(0, 0);
      let wMs = c.wMs || 0;
      let bMs = c.bMs || 0;
      if (c.enabled && c.running && !gs.winner) {
        const elapsed = Math.max(0, Date.now() - localClockAnchor);
        if (gs.turn === "w") wMs = Math.max(0, wMs - elapsed);
        else bMs = Math.max(0, bMs - elapsed);
      }
      return { wMs, bMs };
    }

    function commitElapsedClock() {
      const c = gs.clock;
      if (!c || !c.enabled) return;
      if (c.running && !gs.winner) {
        const { wMs, bMs } = liveClocks();
        c.wMs = wMs;
        c.bMs = bMs;
      }
      const now = Date.now();
      c.lastTickAt = now;
      localClockAnchor = now;
      lastClockStamp = now;
    }

    function myColor() {
      if (isAi || !isOnline) return "w";
      return myRole === "host" ? "w" : "b";
    }

    function canMove(allowPending = false) {
      if (gs.winner || (!allowPending && pending)) return false;
      if (isOnline && room && !room.guestUid && State.activeRoom && !State.activeRoom.guestUid) return false;
      if (isAi) return gs.turn === "w";
      if (!isOnline) return true;
      return (gs.turn === "w" && myRole === "host") || (gs.turn === "b" && myRole === "guest");
    }

    async function save() {
      if (isOnline && State.activeRoomCode) {
        if (typeof DB.transact === "function") {
          await DB.transact("rooms", State.activeRoomCode, (cur) => {
            if (!cur) return {};
            return { write: { stateJson: JSON.stringify(gs), updatedAt: Date.now() } };
          });
        } else {
          await DB.updateDocData("rooms", State.activeRoomCode, {
            stateJson: JSON.stringify(gs),
            updatedAt: Date.now(),
          });
        }
      } else render();
    }

    async function handleTimeout(flaggedColor) {
      if (timeoutHandling || gs.winner || !gs.clock.enabled || !gs.clock.running) return;
      timeoutHandling = true;
      try {
        const curLive = liveClocks();
        gs.clock.wMs = flaggedColor === "w" ? 0 : curLive.wMs;
        gs.clock.bMs = flaggedColor === "b" ? 0 : curLive.bMs;
        gs.clock.running = false;
        gs.req = null;
        pending = null;
        selected = null;
        const other = flaggedColor === "w" ? "b" : "w";
        if (!hasMatingMaterial(gs.board, other)) {
          gs.winner = "draw";
          gs.reason = "время вышло · нечем матовать";
        } else {
          gs.winner = other;
          gs.reason = "время вышло";
        }
        if (gs.winner === myColor() || (isAi && gs.winner === "w")) Sound.win();
        else Sound.loseLife();
        await save();
      } finally {
        timeoutHandling = false;
      }
    }

    function scheduleAi() {
      if (!isAi || gs.winner || gs.turn !== "b") return;
      if (aiTimer) clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        if (gs.winner || gs.turn !== "b") return;
        const mv = aiMove(gs);
        if (!mv) return;
        commitElapsedClock();
        if (gs.clock.enabled && gs.clock.running && gs.clock.bMs <= 0) {
          handleTimeout("b");
          return;
        }
        const isCap = !mv.castle && (gs.board[mv.to] !== "." || !!mv.ep);
        play(gs, mv);
        if (gs.clock.enabled) {
          if (gs.winner) {
            gs.clock.running = false;
          } else {
            if (gs.clock.running) gs.clock.bMs += gs.clock.incMs || 0;
            gs.clock.running = true;
            const now = Date.now();
            gs.clock.lastTickAt = now;
            localClockAnchor = now;
            lastClockStamp = now;
          }
        }
        if (gs.winner === "b") Sound.loseLife();
        else if (gs.winner === "w") Sound.win();
        else if (isCap) Sound.hit();
        else Sound.drop();
        render();
      }, 320);
    }

    async function tryMove(mv, isPromoCommit = false) {
      if (!canMove(isPromoCommit)) return;
      const mover = gs.turn;
      if (gs.clock.enabled && gs.clock.running) {
        commitElapsedClock();
        if ((mover === "w" ? gs.clock.wMs : gs.clock.bMs) <= 0) {
          await handleTimeout(mover);
          return;
        }
      }
      const isCapture = !mv.castle && (gs.board[mv.to] !== "." || !!mv.ep);
      if (!play(gs, mv)) return;
      selected = null;
      pending = null;
      gs.req = null;
      if (gs.sans.length === 1) settingsOpen = false;

      if (gs.clock.enabled) {
        if (gs.winner) {
          gs.clock.running = false;
        } else {
          if (gs.clock.running) {
            if (mover === "w") gs.clock.wMs += gs.clock.incMs || 0;
            else gs.clock.bMs += gs.clock.incMs || 0;
          }
          gs.clock.running = true;
          const now = Date.now();
          gs.clock.lastTickAt = now;
          localClockAnchor = now;
          lastClockStamp = now;
        }
      }

      if (gs.winner === myColor() || (isAi && gs.winner === "w") || (!isOnline && !isAi && gs.winner)) Sound.win();
      else if (isCapture) Sound.hit();
      else if (inCheck(gs.board, gs.turn)) Sound.drop();
      else Sound.click();
      await save();
      scheduleAi();
    }

    async function giveTimeTo(targetColor, addSec) {
      if (!gs.clock.enabled || gs.winner) return;
      const sec = Math.max(5, Math.min(300, Number(addSec) || 15));
      if (isOnline && targetColor === myColor()) return; // В онлайне себе напрямую время добавлять нельзя — только через запрос
      commitElapsedClock();
      if (targetColor === "w") gs.clock.wMs += sec * 1000;
      else gs.clock.bMs += sec * 1000;
      if (gs.req && gs.req.type === "time" && gs.req.from === targetColor) {
        gs.req = null;
      }
      gs.reqNotice = {
        id: Date.now(),
        forColor: targetColor,
        text: `Соперник добавил вам +${sec} сек`,
      };
      Sound.invite();
      showToast(`Вы добавили +${sec} сек ${targetColor === "w" ? "белым" : "чёрным"}`, "gold");
      await save();
    }

    async function sendRequest(type, seconds = 15) {
      if (!isOnline || gs.winner) return;
      if (type === "takeback" && !gs.hist.length) {
        showToast("Пока нет ходов для возврата", "info");
        return;
      }
      if (type === "time" && !gs.clock.enabled) {
        showToast("Партия идёт без часов", "info");
        return;
      }
      const mine = myColor();
      gs.req = {
        id: Date.now(),
        type,
        from: mine,
        seconds: type === "time" ? seconds : undefined,
        at: Date.now(),
      };
      Sound.click();
      showToast(
        type === "takeback"
          ? "Запрос на возврат хода отправлен сопернику"
          : `Запрос на +${seconds} сек отправлен сопернику`,
        "info"
      );
      await save();
    }

    async function cancelOwnRequest() {
      if (!gs.req || gs.req.from !== myColor()) return;
      gs.req = null;
      Sound.click();
      await save();
    }

    async function respondToRequest(accept, customSeconds = null) {
      if (!gs.req || gs.req.from === myColor()) return;
      const req = gs.req;
      gs.req = null;
      if (!accept) {
        gs.reqNotice = {
          id: Date.now(),
          forColor: req.from,
          text: req.type === "takeback" ? "Соперник отклонил возврат хода" : "Соперник отклонил запрос времени",
        };
        Sound.click();
        await save();
        return;
      }
      if (req.type === "takeback") {
        commitElapsedClock();
        undoTurn(gs, req.from);
        if (gs.sans.length === 0 && gs.clock.enabled) gs.clock.running = false;
        selected = null;
        pending = null;
        gs.reqNotice = {
          id: Date.now(),
          forColor: req.from,
          text: "Соперник согласился вернуть ход",
        };
        Sound.rotate();
        await save();
      } else if (req.type === "time") {
        const sec = customSeconds || req.seconds || 15;
        commitElapsedClock();
        if (req.from === "w") gs.clock.wMs += sec * 1000;
        else gs.clock.bMs += sec * 1000;
        gs.reqNotice = {
          id: Date.now(),
          forColor: req.from,
          text: `Соперник добавил вам +${sec} сек`,
        };
        Sound.invite();
        await save();
      }
    }

    function doUndo() {
      if (pending) {
        pending = null;
        Sound.click();
        render();
        return;
      }
      if (isOnline) {
        if (gs.winner) {
          showToast("Партия уже завершена", "info");
          return;
        }
        sendRequest("takeback");
        return;
      }
      if (isAi) {
        if (aiTimer) clearTimeout(aiTimer);
        if (!undoTurn(gs, "w")) {
          showToast("Отменять пока нечего", "info");
          return;
        }
      } else if (!undo(gs)) {
        showToast("Отменять пока нечего", "info");
        return;
      }
      if (gs.clock.enabled) {
        if (gs.sans.length === 0) gs.clock.running = false;
        const now = Date.now();
        gs.clock.lastTickAt = now;
        localClockAnchor = now;
        lastClockStamp = now;
      }
      selected = null;
      pending = null;
      Sound.rotate();
      save();
    }

    async function startNewGame(cfg) {
      if (aiTimer) clearTimeout(aiTimer);
      const nextCfg = {
        variant: cfg && cfg.variant === "chess960" ? "chess960" : draftVariant,
        baseMin: cfg && cfg.baseMin != null ? cfg.baseMin : draftBaseMin,
        incSec: cfg && cfg.incSec != null ? cfg.incSec : draftIncSec,
      };
      draftVariant = nextCfg.variant;
      draftBaseMin = nextCfg.baseMin;
      draftIncSec = nextCfg.incSec;
      saveSetup(nextCfg);
      gs = starter(nextCfg);
      selected = null;
      pending = null;
      syncClockAnchor(gs);
      Sound.click();
      await save();
      scheduleAi();
    }

    function renderClockCard(color, label, isMe, isOpp) {
      const { wMs, bMs } = liveClocks();
      const ms = color === "w" ? wMs : bMs;
      const active = gs.clock.enabled && !gs.winner && gs.turn === color && gs.clock.running;
      const low = gs.clock.enabled && ms < 20000;
      const dot = color === "w"
        ? `<span class="w-3 h-3 rounded-full bg-[#FFFDF5] border border-[#3E2209] shrink-0"></span>`
        : `<span class="w-3 h-3 rounded-full bg-[#18151F] border border-gold/60 shrink-0"></span>`;

      const canGive = gs.clock.enabled && !gs.winner && (!isOnline || isOpp);
      const canAsk = isOnline && gs.clock.enabled && !gs.winner && isMe && (!gs.req || gs.req.from !== myColor());

      return `
        <div class="luxury-card rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${active ? "border-gold/70 bg-gold/10" : "border-gold/20"}">
          <div class="flex items-center gap-2 min-w-0">
            ${dot}
            <div class="min-w-0">
              <div class="text-xs font-semibold text-ivory truncate">${escapeHtml(label)}</div>
              <div class="text-[10px] text-muted">${color === "w" ? "Белые" : "Чёрные"}${active ? " · ход" : ""}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${canGive ? `
              <button type="button" data-give-time="${color}" data-sec="15" title="Добавить +15 сек этому игроку" class="px-2 py-1 rounded-lg text-[11px] font-bold border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25">+15с</button>
              <button type="button" data-give-time="${color}" data-sec="30" title="Добавить +30 сек этому игроку" class="px-2 py-1 rounded-lg text-[11px] font-bold border border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/25">+30с</button>
            ` : ""}
            ${canAsk ? `
              <button type="button" id="ch-ask-time" title="Попросить соперника добавить +15 сек" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-gold/35 text-gold hover:bg-gold/15">Попросить +15с</button>
            ` : ""}
            ${gs.clock.enabled ? `
              <div data-clock-color="${color}" class="font-mono text-base sm:text-lg font-extrabold px-2.5 py-1 rounded-lg border min-w-[74px] text-center ${low ? "bg-rose-950/80 border-rose-400/70 text-rose-200" : active ? "bg-obsidian border-gold text-gold" : "bg-obsidian/80 border-gold/20 text-ivory/85"}">
                ${formatClock(ms)}
              </div>
            ` : `<span class="text-[11px] text-muted px-2">∞</span>`}
          </div>
        </div>`;
    }

    function updateClockDomOnly() {
      if (!gs.clock || !gs.clock.enabled || gs.winner) return;
      const { wMs, bMs } = liveClocks();
      mountEl.querySelectorAll("[data-clock-color]").forEach((el) => {
        const col = el.dataset.clockColor;
        const ms = col === "w" ? wMs : bMs;
        el.textContent = formatClock(ms);
        const low = ms < 20000;
        const active = gs.clock.running && gs.turn === col;
        el.className = `font-mono text-base sm:text-lg font-extrabold px-2.5 py-1 rounded-lg border min-w-[74px] text-center ${low ? "bg-rose-950/80 border-rose-400/70 text-rose-200" : active ? "bg-obsidian border-gold text-gold" : "bg-obsidian/80 border-gold/20 text-ivory/85"}`;
      });
      if (gs.clock.running) {
        if (gs.turn === "w" && wMs <= 0) handleTimeout("w");
        else if (gs.turn === "b" && bMs <= 0) handleTimeout("b");
      }
    }

    function render() {
      const theme = BOARD_THEMES[boardThemeKey] || BOARD_THEMES.classic;
      const moves = !gs.winner ? legal(gs) : [];
      const targets = selected == null ? [] : moves.filter((m) => m.from === selected);
      const castleMoves = targets.filter((m) => !!m.castle);
      const flip = (isOnline && myRole === "guest") ? !manualFlip : manualFlip;
      const checkSq = inCheck(gs.board, gs.turn) ? kingSq(gs.board, gs.turn) : -1;

      const rows = [];
      for (let vr = 0; vr < 8; vr++) {
        const rank = flip ? 7 - vr : vr;
        let cells = "";
        for (let vf = 0; vf < 8; vf++) {
          const file = flip ? 7 - vf : vf;
          const sq = rank * 8 + file;
          const p = gs.board[sq];
          const dark = (rank + file) % 2 === 1;
          const isSel = selected === sq;
          const isLast = gs.from === sq || gs.to === sq;
          const isCastleRookTgt = castleMoves.some((m) => m.rookFrom === sq);
          const isNormalTgt = sq !== selected && targets.some(
            (m) => m.to === sq && (!m.castle || gs.variant === "standard" || !targets.some((o) => !o.castle && o.to === sq))
          );
          const isChk = checkSq === sq;
          const isPromoSq = pending && pending.to === sq;
          const bg = isChk ? "#E11D48" : (dark ? theme.dark : theme.light);
          const coordCol = isChk ? "#FFF1F2" : (dark ? theme.coordDark : theme.coordLight);
          const overlayStyle = isLast && !isChk ? `box-shadow:inset 0 0 0 3px ${theme.selRing};background-image:linear-gradient(${dark ? theme.lastDark : theme.lastLight},${dark ? theme.lastDark : theme.lastLight})` : "";
          const selStyle = isSel || isPromoSq ? `outline:2.5px solid ${theme.selRing};outline-offset:-2.5px;z-index:2;` : "";
          cells += `<button type="button" data-sq="${sq}" class="relative aspect-square flex items-center justify-center transition-colors" style="background-color:${bg};${overlayStyle};${selStyle}">
            ${vf === 0 ? `<span class="absolute left-0.5 top-0.5 text-[9px] font-bold pointer-events-none select-none opacity-85" style="color:${coordCol}">${8 - rank}</span>` : ""}
            ${vr === 7 ? `<span class="absolute right-0.5 bottom-0 text-[9px] font-bold pointer-events-none select-none opacity-85" style="color:${coordCol}">${FILES[file]}</span>` : ""}
            ${renderPieceHtml(p, pieceStyleKey)}
            ${isCastleRookTgt ? `<span class="absolute inset-1 rounded-lg border-2 border-dashed border-[#38BDF8] pointer-events-none" title="Рокировка"></span>` : ""}
            ${!isCastleRookTgt && isNormalTgt ? `<span class="absolute rounded-full pointer-events-none ${p !== "." ? "w-[82%] h-[82%] border-[3px] border-[#1A120C]/45 bg-transparent" : "w-3 h-3 bg-[#1A120C]/32"}"></span>` : ""}
          </button>`;
        }
        rows.push(`<div class="grid grid-cols-8">${cells}</div>`);
      }

      const turnName = gs.turn === "w" ? "Белые" : "Чёрные";
      let status = `${turnName} ходят`;
      if (isOnline && State.activeRoom && !State.activeRoom.guestUid) status = "Ждём второго игрока в комнате";
      else if (gs.winner === "draw") status = `Ничья · ${gs.reason}`;
      else if (gs.winner === "w") status = `Победа белых · ${gs.reason || "мат"}`;
      else if (gs.winner === "b") status = `Победа чёрных · ${gs.reason || "мат"}`;
      else if (pending) status = "Выберите фигуру для превращения";
      else if (checkSq >= 0) status = `Шах · ${turnName.toLowerCase()} ходят`;

      const activeR = (isOnline && State.activeRoom) || room || {};
      const youName = isOnline
        ? (myRole === "host" ? (activeR.hostNick || "Белые") : (activeR.guestNick || "Чёрные"))
        : (State.user ? State.user.nickname : "Вы");
      const foeName = isAi ? "Клуб (ИИ)" : isOnline ? (oppNick || "Соперник") : "Игрок 2 (Чёрные)";
      const whiteLabel = isOnline ? (myRole === "host" ? youName : foeName) : (isAi ? youName : `${youName} (Белые)`);
      const blackLabel = isOnline ? (myRole === "guest" ? youName : foeName) : foeName;
      const topColor = flip ? "w" : "b";
      const botColor = flip ? "b" : "w";
      const mine = myColor();

      const undoOk = pending || (gs.hist.length > 0 && !gs.winner);
      const list = gs.sans.map((s, i) => (i % 2 === 0 ? `${(i >> 1) + 1}. ${s}` : s)).join("  ");

      let reqBanner = "";
      if (isOnline && gs.req && !gs.winner) {
        if (gs.req.from === mine) {
          const what = gs.req.type === "takeback" ? "возврат хода" : `добавление +${gs.req.seconds || 15} сек`;
          reqBanner = `
            <div class="luxury-card rounded-2xl p-3 border-gold/40 flex items-center justify-between gap-2 text-xs">
              <span class="text-ivory">⏳ Запрос на <strong>${escapeHtml(what)}</strong> отправлен сопернику…</span>
              <button type="button" id="ch-req-cancel" class="px-2.5 py-1 rounded-lg border border-gold/30 text-muted hover:text-ivory shrink-0">Отменить</button>
            </div>`;
        } else if (gs.req.type === "takeback") {
          reqBanner = `
            <div class="luxury-card rounded-2xl p-3.5 border-gold/70 bg-gold/10 flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs sm:text-sm font-semibold text-ivory">↩️ ${escapeHtml(foeName)} просит вернуть ход</div>
              <div class="flex gap-2">
                <button type="button" id="ch-req-accept" class="gold-btn px-3 py-1.5 rounded-lg text-xs">Вернуть ход</button>
                <button type="button" id="ch-req-decline" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs">Отклонить</button>
              </div>
            </div>`;
        } else {
          const sec = gs.req.seconds || 15;
          reqBanner = `
            <div class="luxury-card rounded-2xl p-3.5 border-emerald-400/60 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs sm:text-sm font-semibold text-ivory">⏱ ${escapeHtml(foeName)} просит добавить время (+${sec}с)</div>
              <div class="flex flex-wrap gap-1.5">
                <button type="button" id="ch-req-accept" data-sec="15" class="gold-btn px-3 py-1.5 rounded-lg text-xs">+15 сек</button>
                <button type="button" id="ch-req-accept-30" data-sec="30" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs">+30 сек</button>
                <button type="button" id="ch-req-decline" class="px-3 py-1.5 rounded-lg text-xs border border-gold/25 text-muted hover:text-ivory">Отклонить</button>
              </div>
            </div>`;
        }
      }

      const promoChoices = pending ? `
        <div class="luxury-card rounded-2xl p-3.5 border-gold/60 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-gold">Превращение пешки — выберите фигуру:</span>
            <button type="button" id="ch-promo-cancel" class="text-xs text-muted hover:text-ivory px-2 py-0.5 rounded-lg border border-gold/20">Отмена</button>
          </div>
          <div class="grid grid-cols-4 gap-2">
            ${["q", "r", "b", "n"].map((p) => {
              const sym = gs.turn === "w" ? p.toUpperCase() : p;
              const label = { q: "Ферзь", r: "Ладья", b: "Слон", n: "Конь" }[p];
              return `<button type="button" data-promo="${p}" class="outline-gold-btn hover:border-gold hover:bg-gold/15 p-2 rounded-xl flex flex-col items-center gap-1">
                <span class="w-10 h-10 flex items-center justify-center">${renderPieceHtml(sym, pieceStyleKey)}</span>
                <span class="text-[11px] font-semibold text-ivory">${label}</span>
              </button>`;
            }).join("")}
          </div>
        </div>` : "";

      const castle960Bar = (gs.variant === "chess960" && castleMoves.length > 0 && !pending) ? `
        <div class="luxury-card rounded-xl px-3 py-2 border-sky-400/45 flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] text-sky-200">Фишер 960: нажмите на ладью или кнопку рокировки</span>
          <div class="flex gap-2">
            ${castleMoves.map((m) => `
              <button type="button" data-castle960="${m.castle}" class="gold-btn px-3 py-1 rounded-lg text-xs font-bold">
                ${m.castle === "K" || m.castle === "k" ? "Рокировка O-O" : "Рокировка O-O-O"}
              </button>`).join("")}
          </div>
        </div>` : "";

      const curTcKey = `${draftBaseMin}+${draftIncSec}`;
      const settingsPanel = settingsOpen ? `
        <div class="luxury-card rounded-2xl p-3.5 border-gold/40 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-gold">Режим и контроль времени</span>
            ${gs.sans.length > 0 ? `<button type="button" id="ch-settings-close" class="text-xs text-muted hover:text-ivory">Свернуть</button>` : ""}
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-variant="standard" class="px-3 py-1.5 rounded-lg text-xs border transition-colors ${draftVariant === "standard" ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">Классические</button>
            <button type="button" data-variant="chess960" class="px-3 py-1.5 rounded-lg text-xs border transition-colors ${draftVariant === "chess960" ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">🎲 Шахматы Фишера (960)</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${TIME_PRESETS.map((tp) => `
              <button type="button" data-tc="${tp.id}" class="px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${curTcKey === tp.id ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">${tp.label}</button>
            `).join("")}
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-gold/15 text-xs">
            <label class="flex items-center gap-1.5 text-muted">
              Мин:
              <input id="ch-custom-min" type="number" min="0" max="180" value="${draftBaseMin}" class="w-16 px-2 py-1 rounded-lg bg-obsidian border border-gold/25 text-ivory font-mono text-xs"/>
            </label>
            <label class="flex items-center gap-1.5 text-muted">
              + сек/ход:
              <input id="ch-custom-inc" type="number" min="0" max="60" value="${draftIncSec}" class="w-16 px-2 py-1 rounded-lg bg-obsidian border border-gold/25 text-ivory font-mono text-xs"/>
            </label>
            <button type="button" id="ch-apply-setup" class="gold-btn ml-auto px-3.5 py-1.5 rounded-lg text-xs font-semibold">
              ${gs.sans.length === 0 ? "Применить" : "Начать новую партию"}
            </button>
          </div>
          <p class="text-[10px] text-muted leading-snug">Часы запускаются автоматически после первого хода. В Фишер 960 для рокировки нажмите на свою ладью (или кнопку рокировки при выборе короля).</p>
        </div>` : "";

      const themeBtns = Object.entries(BOARD_THEMES).map(([k, t]) => `
        <button type="button" data-ch-theme="${k}" class="px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1.5 border transition-colors ${boardThemeKey === k ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">
          <span class="inline-flex w-3.5 h-3.5 rounded-sm overflow-hidden border border-black/30"><span class="w-1/2 h-full" style="background:${t.light}"></span><span class="w-1/2 h-full" style="background:${t.dark}"></span></span>
          ${escapeHtml(t.name)}
        </button>`).join("");

      const pieceBtns = Object.entries(PIECE_STYLES).map(([k, s]) => `
        <button type="button" data-ch-piece="${k}" class="px-2.5 py-1 rounded-lg text-[11px] border transition-colors ${pieceStyleKey === k ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">
          ${escapeHtml(s.name)}
        </button>`).join("");

      mountEl.innerHTML = `
        <div class="max-w-xl mx-auto space-y-2.5">
          <div class="luxury-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-gold">
                <span>Шахматы</span>
                <span class="px-1.5 py-0.5 rounded bg-gold/15 text-goldlight">${gs.variant === "chess960" ? "Фишер 960" : "Классика"}</span>
                <span class="px-1.5 py-0.5 rounded bg-obsidian border border-gold/20 text-ivory">${formatControlLabel(gs.clock)}</span>
              </div>
              <div class="font-serif text-lg sm:text-xl text-ivory truncate mt-0.5">${escapeHtml(youName)} <span class="text-muted text-sm">против</span> ${escapeHtml(foeName)}</div>
            </div>
            <div class="text-right text-xs sm:text-sm font-medium text-ivory shrink-0">${escapeHtml(status)}</div>
          </div>

          ${settingsPanel}
          ${reqBanner}
          ${promoChoices}
          ${castle960Bar}

          ${renderClockCard(topColor, topColor === "w" ? whiteLabel : blackLabel, isOnline && topColor === mine, isOnline ? topColor !== mine : true)}

          <div class="mx-auto w-full max-w-[min(100%,460px)] rounded-xl overflow-hidden shadow-2xl" style="border:4px solid ${theme.border}">${rows.join("")}</div>

          ${renderClockCard(botColor, botColor === "w" ? whiteLabel : blackLabel, isOnline && botColor === mine, isOnline ? botColor !== mine : true)}

          <div class="flex flex-wrap gap-2">
            <button type="button" id="ch-undo" ${undoOk ? "" : "disabled"} class="gold-btn px-3.5 py-2 rounded-xl text-xs uppercase tracking-wider disabled:opacity-40">
              ${isOnline ? "↩ Запросить возврат хода" : "↩ Отменить ход"}
            </button>
            <button type="button" id="ch-toggle-settings" class="outline-gold-btn px-3.5 py-2 rounded-xl text-xs uppercase tracking-wider">⚙ Время / Фишер 960</button>
            <button type="button" id="ch-new" class="outline-gold-btn px-3.5 py-2 rounded-xl text-xs uppercase tracking-wider">Новая партия</button>
          </div>

          <div class="luxury-card rounded-2xl p-3 space-y-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] uppercase tracking-wider text-muted mr-1">Доска:</span>
              ${themeBtns}
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] uppercase tracking-wider text-muted mr-1">Фигуры:</span>
              ${pieceBtns}
              <button type="button" id="ch-flip" class="ml-auto px-2.5 py-1 rounded-lg text-[11px] border border-gold/25 text-muted hover:text-gold" title="Перевернуть доску">⇅ Перевернуть</button>
            </div>
          </div>

          <div class="luxury-card rounded-2xl p-3 text-xs text-ivory/90 min-h-10 leading-relaxed">${list || "Партия ещё не началась."}</div>
        </div>`;

      mountEl.querySelectorAll("[data-sq]").forEach((btn) => {
        btn.onclick = () => onSquare(Number(btn.dataset.sq), moves);
      });

      mountEl.querySelectorAll("[data-promo]").forEach((btn) => {
        btn.onclick = () => {
          if (!pending) return;
          const mv = { from: pending.from, to: pending.to, promo: btn.dataset.promo };
          tryMove(mv, true);
        };
      });
      const promoCancel = $("ch-promo-cancel");
      if (promoCancel) {
        promoCancel.onclick = () => {
          Sound.click();
          pending = null;
          render();
        };
      }

      mountEl.querySelectorAll("[data-castle960]").forEach((btn) => {
        btn.onclick = () => {
          const mv = castleMoves.find((m) => m.castle === btn.dataset.castle960);
          if (mv) tryMove(mv);
        };
      });

      mountEl.querySelectorAll("[data-give-time]").forEach((btn) => {
        btn.onclick = () => giveTimeTo(btn.dataset.giveTime, Number(btn.dataset.sec || 15));
      });

      const askTimeBtn = $("ch-ask-time");
      if (askTimeBtn) askTimeBtn.onclick = () => sendRequest("time", 15);

      const reqCancel = $("ch-req-cancel");
      if (reqCancel) reqCancel.onclick = () => cancelOwnRequest();
      const reqAccept = $("ch-req-accept");
      if (reqAccept) reqAccept.onclick = () => respondToRequest(true, Number(reqAccept.dataset.sec || 0) || null);
      const reqAccept30 = $("ch-req-accept-30");
      if (reqAccept30) reqAccept30.onclick = () => respondToRequest(true, 30);
      const reqDecline = $("ch-req-decline");
      if (reqDecline) reqDecline.onclick = () => respondToRequest(false);

      const toggleSet = $("ch-toggle-settings");
      if (toggleSet) {
        toggleSet.onclick = () => {
          Sound.click();
          settingsOpen = !settingsOpen;
          render();
        };
      }
      const closeSet = $("ch-settings-close");
      if (closeSet) {
        closeSet.onclick = () => {
          Sound.click();
          settingsOpen = false;
          render();
        };
      }
      mountEl.querySelectorAll("[data-variant]").forEach((btn) => {
        btn.onclick = () => {
          draftVariant = btn.dataset.variant;
          if (gs.sans.length === 0) startNewGame({ variant: draftVariant, baseMin: draftBaseMin, incSec: draftIncSec });
          else { Sound.click(); render(); }
        };
      });
      mountEl.querySelectorAll("[data-tc]").forEach((btn) => {
        btn.onclick = () => {
          const tp = TIME_PRESETS.find((x) => x.id === btn.dataset.tc);
          if (!tp) return;
          draftBaseMin = tp.baseMin;
          draftIncSec = tp.incSec;
          if (gs.sans.length === 0) startNewGame({ variant: draftVariant, baseMin: draftBaseMin, incSec: draftIncSec });
          else { Sound.click(); render(); }
        };
      });
      const applySetup = $("ch-apply-setup");
      if (applySetup) {
        applySetup.onclick = () => {
          const minInput = $("ch-custom-min");
          const incInput = $("ch-custom-inc");
          const m = Math.max(0, Math.min(180, Number(minInput ? minInput.value : draftBaseMin) || 0));
          const inc = Math.max(0, Math.min(60, Number(incInput ? incInput.value : draftIncSec) || 0));
          draftBaseMin = m;
          draftIncSec = inc;
          settingsOpen = false;
          startNewGame({ variant: draftVariant, baseMin: m, incSec: inc });
        };
      }

      mountEl.querySelectorAll("[data-ch-theme]").forEach((btn) => {
        btn.onclick = () => {
          Sound.click();
          boardThemeKey = btn.dataset.chTheme;
          savePref("dv_chess_theme", boardThemeKey);
          render();
        };
      });
      mountEl.querySelectorAll("[data-ch-piece]").forEach((btn) => {
        btn.onclick = () => {
          Sound.click();
          pieceStyleKey = btn.dataset.chPiece;
          savePref("dv_chess_pieces", pieceStyleKey);
          render();
        };
      });
      const flipBtn = $("ch-flip");
      if (flipBtn) {
        flipBtn.onclick = () => {
          Sound.click();
          manualFlip = !manualFlip;
          render();
        };
      }
      const undoBtn = $("ch-undo");
      if (undoBtn) undoBtn.onclick = () => doUndo();
      const neu = $("ch-new");
      if (neu) neu.onclick = () => startNewGame({ variant: draftVariant, baseMin: draftBaseMin, incSec: draftIncSec });
    }

    function onSquare(sq, moves) {
      if (gs.winner) return;
      if (pending) {
        pending = null;
        render();
        return;
      }
      if (!canMove()) {
        if (isOnline) showToast("Сейчас ход соперника", "info");
        return;
      }
      const mine = (p) => p !== "." && sideOf(p) === gs.turn;
      if (selected != null) {
        // 1. В Фишер 960 (и классике) клик по своей ладье при выбранном короле — рокировка
        const byRook = moves.find((m) => m.from === selected && m.castle && m.rookFrom === sq);
        if (byRook) {
          tryMove(byRook);
          return;
        }
        // 2. Обычный ход / превращение / классическая рокировка по клетке назначения короля
        if (sq !== selected) {
          const choices = moves.filter((m) => m.from === selected && m.to === sq);
          if (choices.length) {
            if (choices.some((m) => m.promo)) {
              pending = { from: selected, to: sq };
              Sound.click();
              render();
              return;
            }
            const nonCastle = choices.find((m) => !m.castle);
            const mv = nonCastle || choices[0];
            tryMove(mv);
            return;
          }
        }
      }
      if (mine(gs.board[sq])) {
        selected = selected === sq ? null : sq;
        pending = null;
        Sound.click();
        render();
        return;
      }
      selected = null;
      pending = null;
      render();
    }

    function onKey(e) {
      if (State.currentView !== "game" || !mountEl.isConnected) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && pending) {
        e.preventDefault();
        pending = null;
        render();
        return;
      }
      if (e.key === "z" || e.key === "Z" || e.key === "я" || e.key === "Я" || e.key === "Backspace") {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        e.preventDefault();
        doUndo();
      }
    }
    window.addEventListener("keydown", onKey);

    clockInterval = setInterval(updateClockDomOnly, 100);

    if (isOnline) {
      State.onRoomUpdate = (r) => {
        try {
          if (!r || !r.stateJson) return;
          const next = normalize(JSON.parse(r.stateJson));
          gs = next;
          draftVariant = gs.variant;
          draftBaseMin = gs.clock.enabled ? Math.round(gs.clock.baseMs / 60000) : 0;
          draftIncSec = gs.clock.enabled ? Math.round((gs.clock.incMs || 0) / 1000) : 0;
          if (gs.sans.length > 0) settingsOpen = false;
          syncClockAnchor(gs);
          if (gs.reqNotice && gs.reqNotice.id && gs.reqNotice.id !== lastNoticeId) {
            lastNoticeId = gs.reqNotice.id;
            if (!gs.reqNotice.forColor || gs.reqNotice.forColor === myColor()) {
              showToast(gs.reqNotice.text, "gold");
            }
          }
          selected = null;
          pending = null;
          render();
        } catch (_) {}
      };
    }

    render();
    scheduleAi();
    State.activeGameCleanup = () => {
      if (aiTimer) clearTimeout(aiTimer);
      if (clockInterval) clearInterval(clockInterval);
      window.removeEventListener("keydown", onKey);
    };
  }

  const api = { starter, generate960, legal, play, undo, undoTurn, aiMove, inCheck, attacked, alg, mount };
  root.DuelChess = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
