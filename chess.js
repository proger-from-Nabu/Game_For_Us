/* Шахматы дуэльного клуба:
   - Классика и Шахматы Фишера (960)
   - Контроль времени с добавлением + добровольное добавление времени + онлайн-запросы
   - Предходы (Premoves) с проверкой легальности и отменой
   - Выбор звуков хода (Дерево, Мрамор, Клуб, Выкл) на Web Audio API
   - Экран победы / итога партии
   - 5 уровней шахматного движка (от Новичка до Гроссмейстера с квиесценцией, PST, TT и дебютной книгой)
   - 4 темы доски, 3 набора фигур, переворот доски */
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

  // Псевдо-ходы для предхода (premove): все потенциально возможные клетки фигуры после хода соперника
  function premoveCandidates(board, from, color, castle, castleFiles) {
    const cf = castleFiles || { k: 7, q: 0 };
    const p = board[from];
    if (!p || p === "." || sideOf(p) !== color) return [];
    const out = [];
    const kind = p.toLowerCase();
    const f = fileOf(from);
    const r = rankOf(from);
    if (kind === "p") {
      const dir = color === "w" ? -8 : 8;
      const home = color === "w" ? 6 : 1;
      const promoRank = color === "w" ? 0 : 7;
      const one = from + dir;
      if (one >= 0 && one < 64) {
        out.push({ from, to: one, promo: rankOf(one) === promoRank });
        if (r === home) {
          const two = from + dir * 2;
          if (two >= 0 && two < 64) out.push({ from, to: two });
        }
      }
      for (const df of [-1, 1]) {
        const to = from + dir + df;
        if (to >= 0 && to < 64 && Math.abs(fileOf(to) - f) === 1) {
          out.push({ from, to, promo: rankOf(to) === promoRank });
        }
      }
    } else if (kind === "n") {
      for (const d of [-17, -15, -10, -6, 6, 10, 15, 17]) {
        const to = from + d;
        if (to < 0 || to >= 64) continue;
        const df = Math.abs(fileOf(to) - f);
        if (df === 1 || df === 2) out.push({ from, to });
      }
    } else if (kind === "k") {
      for (const d of [-9, -8, -7, -1, 1, 7, 8, 9]) {
        const to = from + d;
        if (to < 0 || to >= 64 || Math.abs(fileOf(to) - f) > 1) continue;
        out.push({ from, to });
      }
      const backRank = color === "w" ? 7 : 0;
      if (r === backRank && castle) {
        const base = backRank * 8;
        const kRight = color === "w" ? "K" : "k";
        const qRight = color === "w" ? "Q" : "q";
        if (castle.includes(kRight)) out.push({ from, to: base + 6, castle: kRight, rookFrom: base + cf.k });
        if (castle.includes(qRight)) out.push({ from, to: base + 2, castle: qRight, rookFrom: base + cf.q });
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
          out.push({ from, to: s });
        }
      }
    }
    return out;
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

  /* =====================================================================
     FAST MULTI-LEVEL CHESS ENGINE (5 LEVELS: 800..2100+ ELO)
     In-place Int8Array board, Tapered PST, Quiescence, MVV-LVA, Killers,
     Transposition Table, Check Extensions, Opening Book
     ===================================================================== */
  const AI_LEVELS = {
    1: { id: 1, name: "Новичок", elo: "~800", maxDepth: 1, budgetMs: 80, qDepth: 0, noise: 110, book: false, desc: "Спокойная партия, иногда зевает фигуры" },
    2: { id: 2, name: "Любитель", elo: "~1200", maxDepth: 2, budgetMs: 140, qDepth: 2, noise: 32, book: false, desc: "Видит базовые вилки и взятия" },
    3: { id: 3, name: "Клубный", elo: "~1550", maxDepth: 3, budgetMs: 260, qDepth: 4, noise: 8, book: true, desc: "Тактический счёт с квиесценцией" },
    4: { id: 4, name: "Кандидат", elo: "~1850", maxDepth: 4, budgetMs: 520, qDepth: 6, noise: 0, book: true, desc: "Глубокий перебор, позиционная оценка" },
    5: { id: 5, name: "Гроссмейстер", elo: "~2100", maxDepth: 6, budgetMs: 1150, qDepth: 8, noise: 0, book: true, desc: "Максимальная сила, дебютная книга, форсированные линии" },
  };

  // Piece codes: 1=P, 2=N, 3=B, 4=R, 5=Q, 6=K (positive = White, negative = Black)
  const CHAR_TO_CODE = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6, p: -1, n: -2, b: -3, r: -4, q: -5, k: -6 };
  const PROMO_CHAR = { 2: "n", 3: "b", 4: "r", 5: "q" };
  const PVAL = [0, 100, 320, 335, 505, 925, 20000];
  const PHASE_W = [0, 0, 1, 1, 2, 4, 0];

  // Piece-Square Tables (from White's perspective: index 0 = a8, index 63 = h1)
  const PST_P_MG = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 55, 55, 50, 50, 50,
    14, 14, 24, 34, 34, 24, 14, 14,
     6,  6, 14, 28, 28, 14,  6,  6,
     0,  0,  6, 24, 24,  6,  0,  0,
     4, -4, -8,  4,  4, -8, -4,  4,
     6, 10, 10,-22,-22, 10, 10,  6,
     0,  0,  0,  0,  0,  0,  0,  0,
  ];
  const PST_P_EG = [
     0,  0,  0,  0,  0,  0,  0,  0,
    88, 88, 88, 88, 88, 88, 88, 88,
    55, 55, 55, 55, 55, 55, 55, 55,
    30, 30, 30, 32, 32, 30, 30, 30,
    14, 14, 16, 18, 18, 16, 14, 14,
     4,  4,  6,  8,  8,  6,  4,  4,
     0,  0,  0,  0,  0,  0,  0,  0,
     0,  0,  0,  0,  0,  0,  0,  0,
  ];
  const PST_N = [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  4,  4,  0,-20,-40,
   -30,  4, 14, 18, 18, 14,  4,-30,
   -30,  6, 18, 24, 24, 18,  6,-30,
   -30,  4, 18, 24, 24, 18,  4,-30,
   -30,  6, 12, 16, 16, 12,  6,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50,
  ];
  const PST_B = [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  2,  0,  0,  0,  0,  2,-10,
   -10,  4, 10, 12, 12, 10,  4,-10,
   -10,  6, 10, 14, 14, 10,  6,-10,
   -10,  2, 12, 14, 14, 12,  2,-10,
   -10, 10, 10, 10, 10, 10, 10,-10,
   -10,  8,  0,  0,  0,  0,  8,-10,
   -20,-10,-10,-10,-10,-10,-10,-20,
  ];
  const PST_R = [
     0,  0,  2,  6,  6,  2,  0,  0,
     8, 14, 14, 14, 14, 14, 14,  8,
    -4,  0,  0,  0,  0,  0,  0, -4,
    -4,  0,  0,  0,  0,  0,  0, -4,
    -4,  0,  0,  0,  0,  0,  0, -4,
    -4,  0,  0,  0,  0,  0,  0, -4,
    -4,  0,  0,  0,  0,  0,  0, -4,
     0,  0,  4, 10, 10,  4,  0,  0,
  ];
  const PST_Q = [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  6,  6,  6,  6,  0,-10,
    -5,  0,  6,  8,  8,  6,  0, -5,
     0,  0,  6,  8,  8,  6,  0, -5,
   -10,  4,  6,  6,  6,  6,  0,-10,
   -10,  0,  4,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20,
  ];
  const PST_K_MG = [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    18, 18,  0,  0,  0,  0, 18, 18,
    22, 32, 12,  0,  0, 12, 32, 22,
  ];
  const PST_K_EG = [
   -45,-30,-20,-15,-15,-20,-30,-45,
   -30,-10,  0,  6,  6,  0,-10,-30,
   -20,  0, 16, 22, 22, 16,  0,-20,
   -15,  6, 22, 30, 30, 22,  6,-15,
   -15,  6, 22, 30, 30, 22,  6,-15,
   -20,  0, 16, 22, 22, 16,  0,-20,
   -30,-15,  0,  6,  6,  0,-15,-30,
   -45,-30,-20,-15,-15,-20,-30,-45,
  ];

  // Небольшая дебютная книга для классических шахмат (чтобы старшие уровни играли остро с 1-го хода)
  const OPENING_BOOK = {
    "": ["e2e4", "d2d4", "g1f3", "c2c4"],
    "e4": ["c7c5", "e7e5", "e7e6", "c7c6"],
    "d4": ["d7d5", "g8f6", "e7e6"],
    "Nf3": ["d7d5", "g8f6", "c7c5"],
    "c4": ["e7e5", "g8f6", "c7c5"],
    "e4 e5 Nf3": ["b8c6", "g8f6"],
    "e4 e5 Nf3 Nc6 Bb5": ["a7a6", "g8f6"],
    "e4 e5 Nf3 Nc6 Bc4": ["f8c5", "g8f6"],
    "e4 c5 Nf3": ["d7d6", "b8c6", "e7e6"],
    "e4 c5 d4": ["c5d4"],
    "e4 e6 d4": ["d7d5"],
    "e4 c6 d4": ["d7d5"],
    "d4 d5 c4": ["e7e6", "c7c6"],
    "d4 Nf6 c4": ["e7e6", "g7g6"],
    "d4 Nf6 Nf3": ["d7d5", "e7e6", "g7g6"],
    "e4 e5 Bc4": ["g8f6", "b8c6"],
    "e4 e5 Qh5": ["b8c6"],
    "e4 e5 d4": ["e5d4"],
    "e4 e5 Nc3": ["g8f6", "b8c6"],
  };

  function fastAttacked(b, sq, bySide) {
    const f = sq & 7;
    const pCode = bySide;
    const pDir = bySide === 1 ? 8 : -8;
    const ps1 = sq + pDir - 1;
    if (f > 0 && ps1 >= 0 && ps1 < 64 && b[ps1] === pCode) return true;
    const ps2 = sq + pDir + 1;
    if (f < 7 && ps2 >= 0 && ps2 < 64 && b[ps2] === pCode) return true;

    const nCode = 2 * bySide;
    const nOffsets = [-17, -15, -10, -6, 6, 10, 15, 17];
    for (let i = 0; i < 8; i++) {
      const s = sq + nOffsets[i];
      if (s < 0 || s >= 64) continue;
      const df = (s & 7) - f;
      if (df < -2 || df > 2 || df === 0) continue;
      if (b[s] === nCode) return true;
    }

    const kCode = 6 * bySide;
    const kOffsets = [-9, -8, -7, -1, 1, 7, 8, 9];
    for (let i = 0; i < 8; i++) {
      const s = sq + kOffsets[i];
      if (s < 0 || s >= 64) continue;
      const df = (s & 7) - f;
      if (df < -1 || df > 1) continue;
      if (b[s] === kCode) return true;
    }

    const rCode = 4 * bySide;
    const qCode = 5 * bySide;
    const bCode = 3 * bySide;

    const ortho = [-8, 8, -1, 1];
    for (let i = 0; i < 4; i++) {
      const d = ortho[i];
      let s = sq;
      while (true) {
        if (d === 1 && (s & 7) === 7) break;
        if (d === -1 && (s & 7) === 0) break;
        s += d;
        if (s < 0 || s >= 64) break;
        const v = b[s];
        if (v === 0) continue;
        if (v === rCode || v === qCode) return true;
        break;
      }
    }

    const diag = [-9, 9, -7, 7];
    for (let i = 0; i < 4; i++) {
      const d = diag[i];
      let s = sq;
      while (true) {
        if ((d === 9 || d === -7) && (s & 7) === 7) break;
        if ((d === -9 || d === 7) && (s & 7) === 0) break;
        s += d;
        if (s < 0 || s >= 64) break;
        const v = b[s];
        if (v === 0) continue;
        if (v === bCode || v === qCode) return true;
        break;
      }
    }
    return false;
  }

  function fastInCheck(b, side) {
    const kCode = 6 * side;
    for (let i = 0; i < 64; i++) {
      if (b[i] === kCode) return fastAttacked(b, i, -side);
    }
    return false;
  }

  function fastEval(b) {
    let mg = 0;
    let eg = 0;
    let phase = 0;
    let wBishops = 0;
    let bBishops = 0;
    const wPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    const bPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    const wPawnMinR = [8, 8, 8, 8, 8, 8, 8, 8];
    const wPawnMaxR = [-1, -1, -1, -1, -1, -1, -1, -1];
    const bPawnMinR = [8, 8, 8, 8, 8, 8, 8, 8];
    const bPawnMaxR = [-1, -1, -1, -1, -1, -1, -1, -1];

    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v === 0) continue;
      const isW = v > 0;
      const type = isW ? v : -v;
      const idx = isW ? sq : ((7 - (sq >> 3)) << 3) | (sq & 7);
      const f = sq & 7;
      const r = sq >> 3;
      phase += PHASE_W[type];
      const base = PVAL[type];
      let pm = 0;
      let pe = 0;
      if (type === 1) {
        pm = PST_P_MG[idx];
        pe = PST_P_EG[idx];
        if (isW) {
          wPawnFiles[f]++;
          if (r < wPawnMinR[f]) wPawnMinR[f] = r;
          if (r > wPawnMaxR[f]) wPawnMaxR[f] = r;
        } else {
          bPawnFiles[f]++;
          if (r < bPawnMinR[f]) bPawnMinR[f] = r;
          if (r > bPawnMaxR[f]) bPawnMaxR[f] = r;
        }
      } else if (type === 2) {
        pm = pe = PST_N[idx];
      } else if (type === 3) {
        pm = pe = PST_B[idx];
        if (isW) wBishops++; else bBishops++;
      } else if (type === 4) {
        pm = pe = PST_R[idx];
      } else if (type === 5) {
        pm = pe = PST_Q[idx];
      } else if (type === 6) {
        pm = PST_K_MG[idx];
        pe = PST_K_EG[idx];
      }
      if (isW) {
        mg += base + pm;
        eg += base + pe;
      } else {
        mg -= base + pm;
        eg -= base + pe;
      }
    }

    // Пара слонов
    if (wBishops >= 2) { mg += 28; eg += 42; }
    if (bBishops >= 2) { mg -= 28; eg -= 42; }

    // Сдвоенные пешки и проходные пешки
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) { mg -= 12 * (wPawnFiles[f] - 1); eg -= 18 * (wPawnFiles[f] - 1); }
      if (bPawnFiles[f] > 1) { mg += 12 * (bPawnFiles[f] - 1); eg += 18 * (bPawnFiles[f] - 1); }
      if (wPawnFiles[f] > 0) {
        const wr = wPawnMinR[f];
        let blocked = false;
        for (let df = -1; df <= 1; df++) {
          const nf = f + df;
          if (nf >= 0 && nf < 8 && bPawnMinR[nf] < wr) { blocked = true; break; }
        }
        if (!blocked) {
          const adv = 6 - wr;
          mg += adv * 8;
          eg += adv * 20;
        }
      }
      if (bPawnFiles[f] > 0) {
        const br = bPawnMaxR[f];
        let blocked = false;
        for (let df = -1; df <= 1; df++) {
          const nf = f + df;
          if (nf >= 0 && nf < 8 && wPawnMaxR[nf] > br) { blocked = true; break; }
        }
        if (!blocked) {
          const adv = br - 1;
          mg -= adv * 8;
          eg -= adv * 20;
        }
      }
    }

    // Ладьи на открытых / полуоткрытых вертикалях
    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v === 4) {
        const f = sq & 7;
        if (wPawnFiles[f] === 0) { mg += bPawnFiles[f] === 0 ? 22 : 10; eg += 10; }
      } else if (v === -4) {
        const f = sq & 7;
        if (bPawnFiles[f] === 0) { mg -= wPawnFiles[f] === 0 ? 22 : 10; eg -= 10; }
      }
    }

    const mgPhase = phase > 24 ? 24 : phase;
    const egPhase = 24 - mgPhase;
    return Math.round((mg * mgPhase + eg * egPhase) / 24);
  }

  function fastGenMoves(b, side, castleMask, ep, cf, capturesOnly) {
    const moves = [];
    const pawnDir = side === 1 ? -8 : 8;
    const homeRank = side === 1 ? 6 : 1;
    const promoRank = side === 1 ? 0 : 7;

    for (let from = 0; from < 64; from++) {
      const v = b[from];
      if (v === 0 || (side === 1 ? v < 0 : v > 0)) continue;
      const type = side === 1 ? v : -v;
      const f = from & 7;
      const r = from >> 3;

      if (type === 1) {
        const one = from + pawnDir;
        if (one >= 0 && one < 64 && b[one] === 0) {
          if ((one >> 3) === promoRank) {
            moves.push({ from, to: one, promo: 5, cap: 0 });
            if (!capturesOnly) {
              moves.push({ from, to: one, promo: 4, cap: 0 });
              moves.push({ from, to: one, promo: 3, cap: 0 });
              moves.push({ from, to: one, promo: 2, cap: 0 });
            }
          } else if (!capturesOnly) {
            moves.push({ from, to: one, promo: 0, cap: 0 });
            if (r === homeRank) {
              const two = from + pawnDir * 2;
              if (b[two] === 0) moves.push({ from, to: two, promo: 0, cap: 0 });
            }
          }
        }
        for (let di = -1; di <= 1; di += 2) {
          const nf = f + di;
          if (nf < 0 || nf > 7) continue;
          const to = from + pawnDir + di;
          if (to < 0 || to >= 64) continue;
          const tgt = b[to];
          if (tgt !== 0 && (side === 1 ? tgt < 0 : tgt > 0)) {
            const capType = tgt > 0 ? tgt : -tgt;
            if ((to >> 3) === promoRank) {
              moves.push({ from, to, promo: 5, cap: capType });
              if (!capturesOnly) {
                moves.push({ from, to, promo: 4, cap: capType });
                moves.push({ from, to, promo: 3, cap: capType });
                moves.push({ from, to, promo: 2, cap: capType });
              }
            } else {
              moves.push({ from, to, promo: 0, cap: capType });
            }
          } else if (to === ep) {
            moves.push({ from, to, promo: 0, cap: 1, ep: true });
          }
        }
      } else if (type === 2) {
        const offsets = [-17, -15, -10, -6, 6, 10, 15, 17];
        for (let i = 0; i < 8; i++) {
          const to = from + offsets[i];
          if (to < 0 || to >= 64) continue;
          const df = (to & 7) - f;
          if (df < -2 || df > 2 || df === 0) continue;
          const tgt = b[to];
          if (tgt === 0) {
            if (!capturesOnly) moves.push({ from, to, promo: 0, cap: 0 });
          } else if (side === 1 ? tgt < 0 : tgt > 0) {
            moves.push({ from, to, promo: 0, cap: tgt > 0 ? tgt : -tgt });
          }
        }
      } else if (type === 6) {
        const offsets = [-9, -8, -7, -1, 1, 7, 8, 9];
        for (let i = 0; i < 8; i++) {
          const to = from + offsets[i];
          if (to < 0 || to >= 64) continue;
          const df = (to & 7) - f;
          if (df < -1 || df > 1) continue;
          const tgt = b[to];
          if (tgt === 0) {
            if (!capturesOnly) moves.push({ from, to, promo: 0, cap: 0 });
          } else if (side === 1 ? tgt < 0 : tgt > 0) {
            moves.push({ from, to, promo: 0, cap: tgt > 0 ? tgt : -tgt });
          }
        }
        if (!capturesOnly) {
          const backRank = side === 1 ? 7 : 0;
          if (r === backRank) {
            const base = backRank * 8;
            const kBit = side === 1 ? 1 : 4;
            const qBit = side === 1 ? 2 : 8;
            const rCode = 4 * side;
            if ((castleMask & kBit) && b[base + cf.k] === rCode && !fastAttacked(b, from, -side)) {
              const rf = base + cf.k;
              const kt = base + 6;
              const rt = base + 5;
              const lo = Math.min(from, kt, rf, rt);
              const hi = Math.max(from, kt, rf, rt);
              let ok = true;
              const kLo = Math.min(from, kt), kHi = Math.max(from, kt);
              const rLo = Math.min(rf, rt), rHi = Math.max(rf, rt);
              for (let s = lo; s <= hi; s++) {
                if ((s >= kLo && s <= kHi) || (s >= rLo && s <= rHi)) {
                  if (s !== from && s !== rf && b[s] !== 0) { ok = false; break; }
                }
              }
              if (ok) {
                for (let s = kLo; s <= kHi; s++) {
                  if (fastAttacked(b, s, -side)) { ok = false; break; }
                }
              }
              if (ok) moves.push({ from, to: kt, promo: 0, cap: 0, castle: side === 1 ? "K" : "k", rookFrom: rf, rookTo: rt });
            }
            if ((castleMask & qBit) && b[base + cf.q] === rCode && !fastAttacked(b, from, -side)) {
              const rf = base + cf.q;
              const kt = base + 2;
              const rt = base + 3;
              const lo = Math.min(from, kt, rf, rt);
              const hi = Math.max(from, kt, rf, rt);
              let ok = true;
              const kLo = Math.min(from, kt), kHi = Math.max(from, kt);
              const rLo = Math.min(rf, rt), rHi = Math.max(rf, rt);
              for (let s = lo; s <= hi; s++) {
                if ((s >= kLo && s <= kHi) || (s >= rLo && s <= rHi)) {
                  if (s !== from && s !== rf && b[s] !== 0) { ok = false; break; }
                }
              }
              if (ok) {
                for (let s = kLo; s <= kHi; s++) {
                  if (fastAttacked(b, s, -side)) { ok = false; break; }
                }
              }
              if (ok) moves.push({ from, to: kt, promo: 0, cap: 0, castle: side === 1 ? "Q" : "q", rookFrom: rf, rookTo: rt });
            }
          }
        }
      } else {
        const dirs = type === 4 ? [-8, 8, -1, 1] : type === 3 ? [-9, 9, -7, 7] : [-8, 8, -1, 1, -9, 9, -7, 7];
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i];
          let s = from;
          while (true) {
            if (d === 1 && (s & 7) === 7) break;
            if (d === -1 && (s & 7) === 0) break;
            if ((d === 9 || d === -7) && (s & 7) === 7) break;
            if ((d === -9 || d === 7) && (s & 7) === 0) break;
            s += d;
            if (s < 0 || s >= 64) break;
            const tgt = b[s];
            if (tgt === 0) {
              if (!capturesOnly) moves.push({ from, to: s, promo: 0, cap: 0 });
            } else {
              if (side === 1 ? tgt < 0 : tgt > 0) {
                moves.push({ from, to: s, promo: 0, cap: tgt > 0 ? tgt : -tgt });
              }
              break;
            }
          }
        }
      }
    }
    return moves;
  }

  function fastMake(b, mv, side, castleMask, cf) {
    const moved = b[mv.from];
    const captured = mv.castle ? 0 : b[mv.to];
    let epCapSq = -1;
    let epCapVal = 0;

    if (mv.castle) {
      b[mv.from] = 0;
      b[mv.rookFrom] = 0;
      b[mv.to] = 6 * side;
      b[mv.rookTo] = 4 * side;
    } else {
      b[mv.from] = 0;
      b[mv.to] = mv.promo ? mv.promo * side : moved;
      if (mv.ep) {
        epCapSq = mv.to + (side === 1 ? 8 : -8);
        epCapVal = b[epCapSq];
        b[epCapSq] = 0;
      }
    }

    let nc = castleMask;
    if (moved === 6 || mv.castle === "K" || mv.castle === "Q") nc &= ~3;
    if (moved === -6 || mv.castle === "k" || mv.castle === "q") nc &= ~12;
    const wK = 56 + cf.k, wQ = 56 + cf.q, bK = cf.k, bQ = cf.q;
    if (mv.from === wK || mv.to === wK) nc &= ~1;
    if (mv.from === wQ || mv.to === wQ) nc &= ~2;
    if (mv.from === bK || mv.to === bK) nc &= ~4;
    if (mv.from === bQ || mv.to === bQ) nc &= ~8;

    let nep = -1;
    if ((moved === 1 || moved === -1) && Math.abs(mv.to - mv.from) === 16) {
      nep = (mv.from + mv.to) >> 1;
    }
    return { moved, captured, epCapSq, epCapVal, nc, nep };
  }

  function fastUnmake(b, mv, side, undoInfo) {
    if (mv.castle) {
      b[mv.to] = 0;
      b[mv.rookTo] = 0;
      b[mv.from] = 6 * side;
      b[mv.rookFrom] = 4 * side;
    } else {
      b[mv.from] = undoInfo.moved;
      b[mv.to] = undoInfo.captured;
      if (undoInfo.epCapSq >= 0) b[undoInfo.epCapSq] = undoInfo.epCapVal;
    }
  }

  function boardKey(b, side, castleMask, ep) {
    let s = side === 1 ? "w" : "b";
    s += castleMask.toString(16) + "|" + ep + "|";
    for (let i = 0; i < 64; i++) s += String.fromCharCode(70 + b[i]);
    return s;
  }

  function moveCode(mv) {
    return (mv.from << 10) | (mv.to << 4) | (mv.promo || 0) | (mv.castle ? 1 << 16 : 0);
  }

  function scoreMove(b, mv, ttBestCode, killer1, killer2) {
    const code = moveCode(mv);
    if (code === ttBestCode) return 1000000;
    let s = 0;
    if (mv.cap) {
      const attacker = b[mv.from] > 0 ? b[mv.from] : -b[mv.from];
      s += 100000 + PVAL[mv.cap] * 10 - PVAL[attacker];
    }
    if (mv.promo) s += 90000 + PVAL[mv.promo];
    if (mv.castle) s += 4000;
    if (!mv.cap) {
      if (code === killer1) s += 50000;
      else if (code === killer2) s += 40000;
    }
    return s;
  }

  function parseUciToLegal(gs, uci) {
    const f1 = FILES.indexOf(uci[0]), r1 = 8 - Number(uci[1]);
    const f2 = FILES.indexOf(uci[2]), r2 = 8 - Number(uci[3]);
    const from = r1 * 8 + f1;
    const to = r2 * 8 + f2;
    const promo = uci[4] || "";
    const moves = legal(gs);
    return moves.find((m) => m.from === from && m.to === to && (m.promo || "") === promo) || null;
  }

  function aiMove(gs, levelId = 3) {
    const lv = AI_LEVELS[levelId] || AI_LEVELS[3];
    const rootLegal = legal(gs);
    if (!rootLegal.length || gs.winner) return null;
    if (rootLegal.length === 1) return rootLegal[0];

    // Дебютная книга для классических шахмат (уровни 3–5)
    if (lv.book && gs.variant !== "chess960" && gs.sans.length <= 6) {
      const bookKey = gs.sans.map((s) => s.replace(/[+#]/g, "")).join(" ");
      const bookChoices = OPENING_BOOK[bookKey];
      if (bookChoices && bookChoices.length) {
        const pick = bookChoices[Math.floor(Math.random() * bookChoices.length)];
        const hit = parseUciToLegal(gs, pick);
        if (hit) return hit;
      }
    }

    const cf = gs.castleFiles || { k: 7, q: 0 };
    const b = new Int8Array(64);
    for (let i = 0; i < 64; i++) b[i] = CHAR_TO_CODE[gs.board[i]] || 0;
    const rootSide = gs.turn === "w" ? 1 : -1;
    let rootCastle = 0;
    if (gs.castle.includes("K")) rootCastle |= 1;
    if (gs.castle.includes("Q")) rootCastle |= 2;
    if (gs.castle.includes("k")) rootCastle |= 4;
    if (gs.castle.includes("q")) rootCastle |= 8;
    const rootEp = gs.ep;

    const recentBoards = new Set((gs.hist || []).slice(-6).map((h) => h.board));
    const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    const deadline = startTime + lv.budgetMs;
    let nodes = 0;
    let aborted = false;

    const tt = new Map();
    const killers = Array.from({ length: 16 }, () => [0, 0]);

    function checkTime() {
      if ((++nodes & 1023) === 0) {
        const now = typeof performance !== "undefined" ? performance.now() : Date.now();
        if (now >= deadline) aborted = true;
      }
      return aborted;
    }

    function quiesce(side, castleMask, ep, alpha, beta, qLeft) {
      if (checkTime()) return 0;
      const stand = fastEval(b) * side;
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (qLeft <= 0) return alpha;

      const caps = fastGenMoves(b, side, castleMask, ep, cf, true);
      if (!caps.length) return alpha;
      caps.sort((a, m2) => scoreMove(b, m2, 0, 0, 0) - scoreMove(b, a, 0, 0, 0));

      for (let i = 0; i < caps.length; i++) {
        const mv = caps[i];
        if (stand + PVAL[mv.cap] + (mv.promo ? 800 : 0) + 180 < alpha) continue;
        const u = fastMake(b, mv, side, castleMask, cf);
        if (fastInCheck(b, side)) {
          fastUnmake(b, mv, side, u);
          continue;
        }
        const score = -quiesce(-side, u.nc, u.nep, -beta, -alpha, qLeft - 1);
        fastUnmake(b, mv, side, u);
        if (aborted) return 0;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    function negamax(side, castleMask, ep, depth, ply, alpha, beta, allowExt) {
      if (checkTime()) return 0;
      const inChk = fastInCheck(b, side);
      let d = depth;
      if (inChk && allowExt && ply < 10 && lv.id >= 4) d += 1;

      if (d <= 0) {
        return lv.qDepth > 0 ? quiesce(side, castleMask, ep, alpha, beta, lv.qDepth) : fastEval(b) * side;
      }

      const key = tt.size < 45000 ? boardKey(b, side, castleMask, ep) : null;
      const origAlpha = alpha;
      let ttBestCode = 0;
      if (key) {
        const entry = tt.get(key);
        if (entry) {
          ttBestCode = entry.bestCode;
          if (entry.depth >= d) {
            if (entry.flag === 0) return entry.score;
            if (entry.flag === 1 && entry.score > alpha) alpha = entry.score;
            else if (entry.flag === 2 && entry.score < beta) beta = entry.score;
            if (alpha >= beta) return entry.score;
          }
        }
      }

      const raw = fastGenMoves(b, side, castleMask, ep, cf, false);
      const k1 = killers[ply] ? killers[ply][0] : 0;
      const k2 = killers[ply] ? killers[ply][1] : 0;
      raw.sort((a, m2) => scoreMove(b, m2, ttBestCode, k1, k2) - scoreMove(b, a, ttBestCode, k1, k2));

      let legalCount = 0;
      let bestScore = -999999;
      let bestCode = 0;

      for (let i = 0; i < raw.length; i++) {
        const mv = raw[i];
        const u = fastMake(b, mv, side, castleMask, cf);
        if (fastInCheck(b, side)) {
          fastUnmake(b, mv, side, u);
          continue;
        }
        legalCount++;
        const score = -negamax(-side, u.nc, u.nep, d - 1, ply + 1, -beta, -alpha, allowExt);
        fastUnmake(b, mv, side, u);
        if (aborted) return 0;

        if (score > bestScore) {
          bestScore = score;
          bestCode = moveCode(mv);
          if (score > alpha) {
            alpha = score;
            if (alpha >= beta) {
              if (!mv.cap && killers[ply]) {
                killers[ply][1] = killers[ply][0];
                killers[ply][0] = bestCode;
              }
              break;
            }
          }
        }
      }

      if (legalCount === 0) {
        return inChk ? -(100000 - ply) : 0;
      }

      if (key && tt.size < 45000) {
        const flag = bestScore <= origAlpha ? 2 : bestScore >= beta ? 1 : 0;
        tt.set(key, { depth: d, score: bestScore, flag, bestCode });
      }
      return bestScore;
    }

    // Итеративное углубление с сохранением лучшего хода на каждой завершённой глубине
    const rootMoves = fastGenMoves(b, rootSide, rootCastle, rootEp, cf, false).filter((mv) => {
      const u = fastMake(b, mv, rootSide, rootCastle, cf);
      const ok = !fastInCheck(b, rootSide);
      fastUnmake(b, mv, rootSide, u);
      return ok;
    });

    if (!rootMoves.length) return rootLegal[0];

    let bestRootMove = rootMoves[0];
    let bestScores = new Map();

    for (let depth = 1; depth <= lv.maxDepth; depth++) {
      aborted = false;
      const prevBestCode = moveCode(bestRootMove);
      rootMoves.sort((a, m2) => {
        const ca = moveCode(a), cb = moveCode(m2);
        if (ca === prevBestCode) return -1;
        if (cb === prevBestCode) return 1;
        return (bestScores.get(cb) || scoreMove(b, m2, 0, 0, 0)) - (bestScores.get(ca) || scoreMove(b, a, 0, 0, 0));
      });

      let iterBest = rootMoves[0];
      let iterBestVal = -999999;
      let alpha = -999999;
      const beta = 999999;
      const iterMap = new Map();

      for (let i = 0; i < rootMoves.length; i++) {
        const mv = rootMoves[i];
        const u = fastMake(b, mv, rootSide, rootCastle, cf);
        let score = -negamax(-rootSide, u.nc, u.nep, depth - 1, 1, -beta, -alpha, depth >= 3);
        fastUnmake(b, mv, rootSide, u);
        if (aborted) break;

        if (score > -120) {
          const nextStr = apply(gs.board, {
            from: mv.from,
            to: mv.to,
            promo: mv.promo ? PROMO_CHAR[mv.promo] : undefined,
            castle: mv.castle,
            rookFrom: mv.rookFrom,
            ep: mv.ep,
          }, cf);
          if (recentBoards.has(nextStr)) score -= 42;
        }

        if (lv.noise > 0 && depth === lv.maxDepth) {
          score += Math.round((Math.random() - 0.5) * lv.noise);
        }

        iterMap.set(moveCode(mv), score);
        if (score > iterBestVal) {
          iterBestVal = score;
          iterBest = mv;
        }
        if (score > alpha) alpha = score;
      }

      if (!aborted) {
        bestRootMove = iterBest;
        bestScores = iterMap;
        if (iterBestVal > 90000) break;
      } else {
        break;
      }
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - startTime > lv.budgetMs * 0.55 && depth >= 2) break;
    }

    const promoStr = bestRootMove.promo ? PROMO_CHAR[bestRootMove.promo] : "";
    const matched = rootLegal.find(
      (m) =>
        m.from === bestRootMove.from &&
        m.to === bestRootMove.to &&
        (m.promo || "") === promoStr &&
        (m.castle || "") === (bestRootMove.castle || "")
    );
    return matched || rootLegal[0];
  }

  /* =====================================================================
     CHESS SOUND ENGINE (PROCEDURAL WEB AUDIO: WOOD, MARBLE, CLUB, OFF)
     ===================================================================== */
  const SOUND_PACKS = {
    wood: { name: "Дерево" },
    marble: { name: "Мрамор" },
    club: { name: "Клуб" },
    off: { name: "Выкл" },
  };

  function createChessAudio(globalSoundRef, getPackKey) {
    let ctx = null;
    let noiseBuf = null;

    function ensureCtx() {
      if (globalSoundRef && globalSoundRef.enabled === false) return null;
      if (getPackKey() === "off") return null;
      if (!ctx) {
        const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
        if (AC) ctx = new AC();
      }
      if (!ctx) return null;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      if (!noiseBuf) {
        const len = Math.floor(ctx.sampleRate * 0.14);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
        }
      }
      return ctx;
    }

    function thump(ac, t, freq, endFreq, dur, gainVal, type = "triangle") {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    function noiseHit(ac, t, filterFreq, q, dur, gainVal) {
      if (!noiseBuf) return;
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ac.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.setValueAtTime(filterFreq, t);
      flt.Q.setValueAtTime(q, t);
      const g = ac.createGain();
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(ac.destination);
      src.start(t);
      src.stop(t + dur + 0.01);
    }

    function playKind(kind) {
      try {
        const pack = getPackKey();
        const ac = ensureCtx();
        if (!ac || pack === "off") return;
        const t = ac.currentTime + 0.002;

        if (pack === "wood") {
          if (kind === "move") {
            noiseHit(ac, t, 820, 1.4, 0.048, 0.24);
            thump(ac, t, 210, 95, 0.065, 0.18, "triangle");
          } else if (kind === "capture") {
            noiseHit(ac, t, 1250, 1.2, 0.065, 0.32);
            thump(ac, t, 290, 90, 0.08, 0.22, "triangle");
            noiseHit(ac, t + 0.028, 700, 1.5, 0.05, 0.2);
          } else if (kind === "castle") {
            noiseHit(ac, t, 800, 1.4, 0.045, 0.22);
            thump(ac, t, 200, 95, 0.06, 0.16, "triangle");
            noiseHit(ac, t + 0.085, 920, 1.4, 0.05, 0.24);
            thump(ac, t + 0.085, 235, 105, 0.065, 0.18, "triangle");
          } else if (kind === "check") {
            noiseHit(ac, t, 1100, 1.4, 0.055, 0.26);
            thump(ac, t, 240, 100, 0.07, 0.18, "triangle");
            thump(ac, t + 0.02, 740, 520, 0.14, 0.11, "sine");
          } else if (kind === "promote") {
            noiseHit(ac, t, 1000, 1.3, 0.05, 0.22);
            thump(ac, t, 440, 660, 0.12, 0.12, "triangle");
            thump(ac, t + 0.09, 660, 880, 0.15, 0.12, "triangle");
          } else if (kind === "premove") {
            noiseHit(ac, t, 1400, 2.0, 0.028, 0.12);
            thump(ac, t, 360, 240, 0.04, 0.07, "sine");
          } else if (kind === "illegal") {
            thump(ac, t, 210, 140, 0.09, 0.1, "sawtooth");
          } else if (kind === "win") {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => thump(ac, t + i * 0.085, f, f * 0.99, 0.24, 0.11, "triangle"));
          } else if (kind === "lose") {
            [392, 349.23, 311.13, 261.63].forEach((f, i) => thump(ac, t + i * 0.1, f, f * 0.96, 0.22, 0.1, "triangle"));
          } else if (kind === "draw") {
            thump(ac, t, 440, 440, 0.16, 0.09, "triangle");
            thump(ac, t + 0.12, 392, 392, 0.22, 0.09, "triangle");
          }
        } else if (pack === "marble") {
          if (kind === "move") {
            noiseHit(ac, t, 2200, 3.2, 0.032, 0.22);
            thump(ac, t, 540, 260, 0.045, 0.14, "sine");
          } else if (kind === "capture") {
            noiseHit(ac, t, 2600, 2.5, 0.045, 0.28);
            thump(ac, t, 680, 220, 0.06, 0.17, "triangle");
            noiseHit(ac, t + 0.025, 1800, 3.0, 0.035, 0.18);
          } else if (kind === "castle") {
            noiseHit(ac, t, 2100, 3.2, 0.03, 0.2);
            thump(ac, t, 520, 250, 0.04, 0.12, "sine");
            noiseHit(ac, t + 0.08, 2400, 3.2, 0.035, 0.22);
            thump(ac, t + 0.08, 590, 280, 0.045, 0.14, "sine");
          } else if (kind === "check") {
            noiseHit(ac, t, 2500, 2.8, 0.04, 0.24);
            thump(ac, t, 980, 740, 0.16, 0.12, "sine");
          } else if (kind === "promote") {
            [587.3, 880, 1174.7].forEach((f, i) => thump(ac, t + i * 0.06, f, f, 0.14, 0.1, "sine"));
          } else if (kind === "premove") {
            thump(ac, t, 760, 520, 0.035, 0.08, "sine");
          } else if (kind === "illegal") {
            thump(ac, t, 260, 170, 0.09, 0.1, "triangle");
          } else if (kind === "win") {
            [587.3, 739.9, 880, 1174.7].forEach((f, i) => thump(ac, t + i * 0.08, f, f, 0.24, 0.1, "sine"));
          } else if (kind === "lose") {
            [440, 392, 329.6, 293.7].forEach((f, i) => thump(ac, t + i * 0.1, f, f, 0.22, 0.09, "sine"));
          } else if (kind === "draw") {
            thump(ac, t, 523.25, 523.25, 0.16, 0.09, "sine");
            thump(ac, t + 0.12, 440, 440, 0.22, 0.09, "sine");
          }
        } else {
          // club (мягкие тональные звуки)
          if (kind === "move") {
            thump(ac, t, 360, 260, 0.06, 0.13, "sine");
          } else if (kind === "capture") {
            thump(ac, t, 480, 190, 0.08, 0.16, "triangle");
          } else if (kind === "castle") {
            thump(ac, t, 340, 250, 0.055, 0.12, "sine");
            thump(ac, t + 0.08, 420, 310, 0.06, 0.13, "sine");
          } else if (kind === "check") {
            thump(ac, t, 660, 520, 0.14, 0.14, "triangle");
          } else if (kind === "promote") {
            thump(ac, t, 523, 784, 0.15, 0.12, "sine");
          } else if (kind === "premove") {
            thump(ac, t, 520, 440, 0.04, 0.07, "sine");
          } else if (kind === "illegal") {
            thump(ac, t, 220, 150, 0.1, 0.09, "sine");
          } else if (kind === "win") {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => thump(ac, t + i * 0.08, f, f, 0.22, 0.1, "sine"));
          } else if (kind === "lose") {
            [392, 349.2, 293.7].forEach((f, i) => thump(ac, t + i * 0.1, f, f, 0.22, 0.09, "sine"));
          } else if (kind === "draw") {
            thump(ac, t, 440, 440, 0.18, 0.09, "sine");
          }
        }
      } catch (_) {}
    }

    return { play: playKind };
  }

  /* =====================================================================
     VISUALS: THEMES, PIECE STYLES, TIME PRESETS
     ===================================================================== */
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
      lastLight: "rgba(212, 175, 55, 0.50)",
      lastDark: "rgba(212, 175, 55, 0.50)",
      selRing: "#D4AF37",
    },
    emerald: {
      name: "Изумруд",
      light: "#EEEED2",
      dark: "#769656",
      border: "#364A27",
      coordLight: "#4B6334",
      coordDark: "#F4F6E4",
      lastLight: "rgba(246, 246, 105, 0.60)",
      lastDark: "rgba(186, 202, 43, 0.68)",
      selRing: "#FACC15",
    },
    obsidian: {
      name: "Обсидиан",
      light: "#D7C9AA",
      dark: "#3C354C",
      border: "#B8942E",
      coordLight: "#4A3F5C",
      coordDark: "#E9D282",
      lastLight: "rgba(212, 175, 55, 0.48)",
      lastDark: "rgba(212, 175, 55, 0.42)",
      selRing: "#E9D282",
    },
    ocean: {
      name: "Океан",
      light: "#DEE3E6",
      dark: "#7695B0",
      border: "#2B4157",
      coordLight: "#3B566E",
      coordDark: "#EEF4F8",
      lastLight: "rgba(56, 189, 248, 0.42)",
      lastDark: "rgba(56, 189, 248, 0.46)",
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
    try { localStorage.setItem(key, String(val)); } catch (_) {}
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

  /* =====================================================================
     MOUNT UI
     ===================================================================== */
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
    let preSelect = null;
    let premove = null; // { from, to, promo?, castle? }
    let aiTimer = null;
    let premoveTimer = null;
    let aiThinking = false;
    let clockInterval = null;
    let boardThemeKey = loadPref("dv_chess_theme", "classic", BOARD_THEMES);
    let pieceStyleKey = loadPref("dv_chess_pieces", "staunton", PIECE_STYLES);
    let soundPackKey = loadPref("dv_chess_sound", "wood", SOUND_PACKS);
    let aiLevel = Number(loadPref("dv_chess_ai_level", "3", AI_LEVELS)) || 3;
    let manualFlip = false;
    let settingsOpen = gs.sans.length === 0;
    let resultDismissed = false;
    let draftVariant = gs.variant;
    let draftBaseMin = gs.clock.enabled ? Math.round(gs.clock.baseMs / 60000) : 0;
    let draftIncSec = gs.clock.enabled ? Math.round((gs.clock.incMs || 0) / 1000) : 0;
    let lastNoticeId = gs.reqNotice ? gs.reqNotice.id : 0;
    let lastKnownSansLen = gs.sans.length;
    let lastKnownWinner = gs.winner;
    let localClockAnchor = Date.now();
    let lastClockStamp = gs.clock.lastTickAt || 0;
    let timeoutHandling = false;

    const chessSfx = createChessAudio(Sound, () => soundPackKey);

    function playMoveSfx(mv, isCapture, winnerAfter, inChkAfter, mySideColor) {
      if (winnerAfter) {
        if (winnerAfter === "draw") chessSfx.play("draw");
        else if (!isOnline && !isAi) chessSfx.play("win");
        else chessSfx.play(winnerAfter === mySideColor ? "win" : "lose");
        return;
      }
      if (inChkAfter) chessSfx.play("check");
      else if (mv && mv.promo) chessSfx.play("promote");
      else if (mv && mv.castle) chessSfx.play("castle");
      else if (isCapture) chessSfx.play("capture");
      else chessSfx.play("move");
    }

    function playSfxFromSan(lastSan, winnerAfter, mySideColor) {
      if (winnerAfter) {
        if (winnerAfter === "draw") chessSfx.play("draw");
        else chessSfx.play(winnerAfter === mySideColor ? "win" : "lose");
        return;
      }
      const s = String(lastSan || "");
      if (s.endsWith("+") || s.endsWith("#")) chessSfx.play("check");
      else if (s.includes("=")) chessSfx.play("promote");
      else if (s.startsWith("O-O")) chessSfx.play("castle");
      else if (s.includes("x")) chessSfx.play("capture");
      else chessSfx.play("move");
    }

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

    function hasOpponentWaiting() {
      return !!(isOnline && room && !room.guestUid && State.activeRoom && !State.activeRoom.guestUid);
    }

    function canMove(allowPending = false) {
      if (gs.winner || (!allowPending && pending)) return false;
      if (hasOpponentWaiting()) return false;
      if (isAi) return gs.turn === "w";
      if (!isOnline) return true;
      return (gs.turn === "w" && myRole === "host") || (gs.turn === "b" && myRole === "guest");
    }

    function canPremove() {
      if (gs.winner || hasOpponentWaiting()) return false;
      if (isAi) return gs.turn === "b";
      if (isOnline) return gs.turn !== myColor();
      return false;
    }

    function clearPremove(playCancelSound = false) {
      const had = !!(premove || preSelect != null);
      premove = null;
      preSelect = null;
      if (premoveTimer) {
        clearTimeout(premoveTimer);
        premoveTimer = null;
      }
      if (had && playCancelSound) chessSfx.play("premove");
    }

    function tryConsumePremove() {
      if (!premove || gs.winner || !canMove()) return false;
      const pm = premove;
      premove = null;
      preSelect = null;
      const moves = legal(gs);
      let hit = null;
      if (pm.castle) {
        hit = moves.find((m) => m.from === pm.from && m.castle === pm.castle);
      }
      if (!hit) {
        const wantPromo = pm.promo || "q";
        hit = moves.find(
          (m) =>
            m.from === pm.from &&
            m.to === pm.to &&
            (!m.castle || gs.variant === "standard") &&
            (!m.promo || m.promo === wantPromo)
        );
      }
      if (!hit) {
        chessSfx.play("illegal");
        showToast("Предход отменён — ход больше невозможен", "info");
        render();
        return false;
      }
      if (premoveTimer) clearTimeout(premoveTimer);
      premoveTimer = setTimeout(() => {
        premoveTimer = null;
        if (!gs.winner && canMove()) tryMove(hit);
      }, 65);
      return true;
    }

    async function save() {
      lastKnownSansLen = gs.sans.length;
      lastKnownWinner = gs.winner;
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
        clearPremove(false);
        resultDismissed = false;
        const other = flaggedColor === "w" ? "b" : "w";
        if (!hasMatingMaterial(gs.board, other)) {
          gs.winner = "draw";
          gs.reason = "время вышло · нечем матовать";
        } else {
          gs.winner = other;
          gs.reason = "время вышло";
        }
        playMoveSfx(null, false, gs.winner, false, myColor());
        await save();
      } finally {
        timeoutHandling = false;
      }
    }

    function scheduleAi() {
      if (!isAi || gs.winner || gs.turn !== "b") return;
      if (aiTimer) clearTimeout(aiTimer);
      aiThinking = true;
      render();
      const leadDelay = aiLevel <= 2 ? 320 : 220;
      aiTimer = setTimeout(() => {
        if (gs.winner || gs.turn !== "b") {
          aiThinking = false;
          render();
          return;
        }
        const mv = aiMove(gs, aiLevel);
        aiThinking = false;
        if (!mv) {
          render();
          return;
        }
        commitElapsedClock();
        if (gs.clock.enabled && gs.clock.running && gs.clock.bMs <= 0) {
          handleTimeout("b");
          return;
        }
        const isCap = !mv.castle && (gs.board[mv.to] !== "." || !!mv.ep);
        play(gs, mv);
        if (gs.winner) {
          resultDismissed = false;
          clearPremove(false);
        }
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
        lastKnownSansLen = gs.sans.length;
        lastKnownWinner = gs.winner;
        playMoveSfx(mv, isCap, gs.winner, inCheck(gs.board, gs.turn), "w");
        render();
        if (!gs.winner && premove) {
          tryConsumePremove();
        }
      }, leadDelay);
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
      if (gs.winner) {
        resultDismissed = false;
        clearPremove(false);
      }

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

      playMoveSfx(mv, isCapture, gs.winner, inCheck(gs.board, gs.turn), myColor());
      await save();
      scheduleAi();
    }

    async function giveTimeTo(targetColor, addSec) {
      if (!gs.clock.enabled || gs.winner) return;
      const sec = Math.max(5, Math.min(300, Number(addSec) || 15));
      if (isOnline && targetColor === myColor()) return;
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
        clearPremove(false);
        resultDismissed = false;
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
      if (premove || preSelect != null) {
        clearPremove(true);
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
        aiThinking = false;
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
      resultDismissed = false;
      clearPremove(false);
      Sound.rotate();
      save();
    }

    async function startNewGame(cfg) {
      if (aiTimer) clearTimeout(aiTimer);
      aiThinking = false;
      clearPremove(false);
      resultDismissed = false;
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
      const thinkingBadge = isAi && color === "b" && aiThinking && !gs.winner
        ? `<span class="ml-1.5 text-[10px] text-gold animate-pulse">думает…</span>`
        : "";

      return `
        <div class="luxury-card rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${active ? "border-gold/70 bg-gold/10" : "border-gold/20"}">
          <div class="flex items-center gap-2 min-w-0">
            ${dot}
            <div class="min-w-0">
              <div class="text-xs font-semibold text-ivory truncate">${escapeHtml(label)}${thinkingBadge}</div>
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

    function buildVictoryOverlay(whiteLabel, blackLabel) {
      if (!gs.winner || resultDismissed) return "";
      const mine = myColor();
      let icon = "🤝";
      let headline = "Ничья";
      let subline = gs.reason ? gs.reason[0].toUpperCase() + gs.reason.slice(1) : "Равная партия";
      let accent = "border-gold/60";
      let badgeCls = "bg-gold/20 text-gold border-gold/40";

      if (gs.winner === "w" || gs.winner === "b") {
        const winnerColorName = gs.winner === "w" ? "белых" : "чёрных";
        const winnerNick = gs.winner === "w" ? whiteLabel : blackLabel;
        if (isOnline || isAi) {
          const iWon = gs.winner === mine;
          icon = iWon ? "🏆" : "♟️";
          headline = iWon ? "Вы победили!" : (isAi ? "Победа движка" : "Победа соперника");
          subline = `Победа ${winnerColorName} (${winnerNick}) · ${gs.reason || "мат"}`;
          accent = iWon ? "border-gold/80" : "border-rose-400/60";
          badgeCls = iWon ? "bg-gold/20 text-gold border-gold/45" : "bg-rose-500/20 text-rose-200 border-rose-400/40";
        } else {
          icon = "🏆";
          headline = gs.winner === "w" ? "Победа белых!" : "Победа чёрных!";
          subline = `${winnerNick} · ${gs.reason || "мат"}`;
          accent = "border-gold/80";
        }
      }

      const { wMs, bMs } = liveClocks();
      return `
        <div class="absolute inset-0 z-20 flex items-center justify-center p-4 bg-obsidian/78 backdrop-blur-[3px]">
          <div class="luxury-card rounded-2xl p-5 sm:p-6 w-full max-w-[330px] text-center space-y-3.5 shadow-2xl ${accent}">
            <div class="text-4xl leading-none">${icon}</div>
            <div>
              <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border ${badgeCls}">Партия завершена</span>
              <h3 class="font-serif text-3xl font-bold text-ivory mt-1.5">${escapeHtml(headline)}</h3>
              <p class="text-xs sm:text-sm text-goldlight mt-1 leading-snug">${escapeHtml(subline)}</p>
            </div>
            <div class="grid grid-cols-3 gap-1.5 bg-obsidian/75 border border-gold/20 rounded-xl p-2.5 text-[10px]">
              <div><div class="text-muted">Ходов</div><div class="font-mono text-xs font-bold text-ivory">${gs.full}</div></div>
              <div><div class="text-muted">Режим</div><div class="font-semibold text-xs text-ivory truncate">${gs.variant === "chess960" ? "960" : "Классика"}</div></div>
              <div><div class="text-muted">Время</div><div class="font-mono text-xs font-bold text-gold">${formatControlLabel(gs.clock)}</div></div>
            </div>
            ${gs.clock.enabled ? `
              <div class="flex items-center justify-between text-[11px] font-mono text-muted px-2">
                <span>⬜ ${formatClock(wMs)}</span>
                <span>⬛ ${formatClock(bMs)}</span>
              </div>` : ""}
            <div class="flex flex-col gap-2 pt-1">
              <button type="button" id="ch-res-rematch" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold">Реванш / Новая партия</button>
              <button type="button" id="ch-res-inspect" class="outline-gold-btn w-full py-2 rounded-xl text-xs">Посмотреть доску</button>
            </div>
          </div>
        </div>`;
    }

    function render() {
      const theme = BOARD_THEMES[boardThemeKey] || BOARD_THEMES.classic;
      const moves = !gs.winner ? legal(gs) : [];
      const targets = selected == null ? [] : moves.filter((m) => m.from === selected);
      const castleMoves = targets.filter((m) => !!m.castle);
      const preTargets = preSelect == null || !canPremove()
        ? []
        : premoveCandidates(gs.board, preSelect, myColor(), gs.castle, gs.castleFiles);
      const preCastleMoves = preTargets.filter((m) => !!m.castle);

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
          const isPreSel = preSelect === sq;
          const isPremovedSq = premove && (premove.from === sq || premove.to === sq);
          const isLast = gs.from === sq || gs.to === sq;
          const isCastleRookTgt = castleMoves.some((m) => m.rookFrom === sq);
          const isPreCastleRookTgt = preCastleMoves.some((m) => m.rookFrom === sq);
          const targetMoveHere = sq !== selected
            ? targets.find((m) => m.to === sq && (!m.castle || gs.variant === "standard" || !targets.some((o) => !o.castle && o.to === sq)))
            : null;
          const isNormalTgt = !!targetMoveHere;
          const isCaptureTgt = isNormalTgt && (p !== "." || !!targetMoveHere.ep);
          const isPreTgt = preSelect != null && sq !== preSelect && preTargets.some((m) => m.to === sq && !m.castle);
          const isChk = checkSq === sq;
          const isPromoSq = pending && pending.to === sq;

          const bg = isChk ? "#E11D48" : (dark ? theme.dark : theme.light);
          const coordCol = isChk ? "#FFF1F2" : (dark ? theme.coordDark : theme.coordLight);

          let overlayStyle = "";
          if (isPremovedSq) {
            overlayStyle = "box-shadow:inset 0 0 0 3px #A78BFA;background-image:linear-gradient(rgba(139,92,246,0.44),rgba(139,92,246,0.44));";
          } else if (isPreSel) {
            overlayStyle = "box-shadow:inset 0 0 0 3px #A78BFA;background-image:linear-gradient(rgba(139,92,246,0.34),rgba(139,92,246,0.34));";
          } else if (isLast && !isChk) {
            overlayStyle = `box-shadow:inset 0 0 0 3px ${theme.selRing};background-image:linear-gradient(${dark ? theme.lastDark : theme.lastLight},${dark ? theme.lastDark : theme.lastLight});`;
          }
          const selStyle = isSel || isPromoSq ? `outline:2.5px solid ${theme.selRing};outline-offset:-2.5px;z-index:2;` : "";

          // Индикатор возможного хода — явные inline-стили (гарантированно видны на всех темах и в Tailwind CDN)
          let markerHtml = "";
          if (isCastleRookTgt) {
            markerHtml = `<span class="pointer-events-none" style="position:absolute;inset:3px;border-radius:8px;border:2.5px dashed #38BDF8;box-shadow:inset 0 0 10px rgba(56,189,248,0.22);" title="Рокировка"></span>`;
          } else if (isNormalTgt) {
            if (isCaptureTgt) {
              markerHtml = `<span class="pointer-events-none" style="position:absolute;width:86%;height:86%;border-radius:9999px;border:3.5px solid rgba(15,15,18,0.52);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,0.42);"></span>`;
            } else {
              markerHtml = `<span class="pointer-events-none" style="position:absolute;width:30%;height:30%;border-radius:9999px;background:rgba(15,15,18,0.36);box-shadow:0 0 0 2px rgba(255,255,255,0.28);"></span>`;
            }
          } else if (isPreCastleRookTgt) {
            markerHtml = `<span class="pointer-events-none" style="position:absolute;inset:3px;border-radius:8px;border:2.5px dashed #A78BFA;" title="Предход: рокировка"></span>`;
          } else if (isPreTgt) {
            if (p !== ".") {
              markerHtml = `<span class="pointer-events-none" style="position:absolute;width:84%;height:84%;border-radius:9999px;border:2.5px dashed rgba(139,92,246,0.85);"></span>`;
            } else {
              markerHtml = `<span class="pointer-events-none" style="position:absolute;width:28%;height:28%;border-radius:9999px;background:rgba(139,92,246,0.58);box-shadow:0 0 0 2px rgba(255,255,255,0.3);"></span>`;
            }
          }

          cells += `<button type="button" data-sq="${sq}" class="relative aspect-square flex items-center justify-center transition-colors" style="background-color:${bg};${overlayStyle}${selStyle}">
            ${vf === 0 ? `<span class="absolute left-0.5 top-0.5 text-[9px] font-bold pointer-events-none select-none opacity-85" style="color:${coordCol}">${8 - rank}</span>` : ""}
            ${vr === 7 ? `<span class="absolute right-0.5 bottom-0 text-[9px] font-bold pointer-events-none select-none opacity-85" style="color:${coordCol}">${FILES[file]}</span>` : ""}
            ${renderPieceHtml(p, pieceStyleKey)}
            ${markerHtml}
          </button>`;
        }
        rows.push(`<div class="grid grid-cols-8">${cells}</div>`);
      }

      const turnName = gs.turn === "w" ? "Белые" : "Чёрные";
      let status = `${turnName} ходят`;
      if (hasOpponentWaiting()) status = "Ждём второго игрока в комнате";
      else if (gs.winner === "draw") status = `Ничья · ${gs.reason}`;
      else if (gs.winner === "w") status = `Победа белых · ${gs.reason || "мат"}`;
      else if (gs.winner === "b") status = `Победа чёрных · ${gs.reason || "мат"}`;
      else if (pending) status = "Выберите фигуру для превращения";
      else if (aiThinking) status = `ИИ (${AI_LEVELS[aiLevel].name}) думает…`;
      else if (checkSq >= 0) status = `Шах · ${turnName.toLowerCase()} ходят`;

      const activeR = (isOnline && State.activeRoom) || room || {};
      const youName = isOnline
        ? (myRole === "host" ? (activeR.hostNick || "Белые") : (activeR.guestNick || "Чёрные"))
        : (State.user ? State.user.nickname : "Вы");
      const foeName = isAi
        ? `${AI_LEVELS[aiLevel].name} (${AI_LEVELS[aiLevel].elo})`
        : isOnline ? (oppNick || "Соперник") : "Игрок 2 (Чёрные)";
      const whiteLabel = isOnline ? (myRole === "host" ? youName : foeName) : (isAi ? youName : `${youName} (Белые)`);
      const blackLabel = isOnline ? (myRole === "guest" ? youName : foeName) : foeName;
      const topColor = flip ? "w" : "b";
      const botColor = flip ? "b" : "w";
      const mine = myColor();

      const undoOk = pending || premove || preSelect != null || (gs.hist.length > 0 && !gs.winner);
      const list = gs.sans.map((s, i) => (i % 2 === 0 ? `${(i >> 1) + 1}. ${s}` : s)).join("  ");

      let premoveBanner = "";
      if (premove && !gs.winner) {
        const pmLabel = premove.castle
          ? (premove.castle === "K" || premove.castle === "k" ? "Рокировка O-O" : "Рокировка O-O-O")
          : `${alg(premove.from)} → ${alg(premove.to)}`;
        const promoPicker = premove.promo ? `
          <div class="flex items-center gap-1">
            ${["q", "r", "b", "n"].map((pk) => `
              <button type="button" data-pm-promo="${pk}" class="px-1.5 py-0.5 rounded text-xs border ${premove.promo === pk ? "border-purple-300 bg-purple-500/35 text-white font-bold" : "border-purple-400/30 text-purple-200"}">${GLYPH[mine === "w" ? pk.toUpperCase() : pk]}</button>
            `).join("")}
          </div>` : "";
        premoveBanner = `
          <div class="luxury-card rounded-xl px-3.5 py-2.5 border-purple-400/60 bg-purple-950/35 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2 text-purple-100">
              <span>⚡ Предход: <strong class="font-mono text-white">${escapeHtml(pmLabel)}</strong></span>
              ${promoPicker}
            </div>
            <button type="button" id="ch-cancel-premove" class="px-2.5 py-1 rounded-lg border border-purple-300/45 text-purple-100 hover:bg-purple-500/25 text-[11px] font-semibold">✕ Отменить</button>
          </div>`;
      }

      const reopenResultBanner = (gs.winner && resultDismissed) ? `
        <div class="luxury-card rounded-xl px-3.5 py-2.5 border-gold/50 bg-gold/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-semibold text-goldlight">🏁 ${escapeHtml(status)}</span>
          <div class="flex gap-2">
            <button type="button" id="ch-show-result" class="outline-gold-btn px-3 py-1 rounded-lg text-[11px]">Экран итога</button>
            <button type="button" id="ch-quick-rematch" class="gold-btn px-3 py-1 rounded-lg text-[11px] font-semibold">Реванш</button>
          </div>
        </div>` : "";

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

      const aiLevelBar = isAi ? `
        <div class="luxury-card rounded-2xl p-3 space-y-2 border-gold/25">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] uppercase tracking-wider text-gold font-semibold">Уровень движка: ${escapeHtml(AI_LEVELS[aiLevel].name)} (${AI_LEVELS[aiLevel].elo})</span>
            <span class="text-[10px] text-muted truncate">${escapeHtml(AI_LEVELS[aiLevel].desc)}</span>
          </div>
          <div class="grid grid-cols-5 gap-1">
            ${Object.values(AI_LEVELS).map((lv) => `
              <button type="button" data-ai-level="${lv.id}" class="py-1.5 px-1 rounded-lg text-[10px] sm:text-[11px] border text-center transition-colors ${aiLevel === lv.id ? "border-gold bg-gold/20 text-gold font-bold" : "border-gold/20 text-muted hover:text-ivory"}">
                <div>${lv.id}. ${escapeHtml(lv.name)}</div>
                <div class="text-[9px] opacity-75">${lv.elo}</div>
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
          <p class="text-[10px] text-muted leading-snug">Часы запускаются после первого хода. Во время хода соперника можно кликнуть свою фигуру и клетку, чтобы задать <strong>предход</strong> (ПКМ или Esc отменяет).</p>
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

      const soundBtns = Object.entries(SOUND_PACKS).map(([k, s]) => `
        <button type="button" data-ch-sound="${k}" class="px-2.5 py-1 rounded-lg text-[11px] border transition-colors ${soundPackKey === k ? "border-gold bg-gold/20 text-gold font-semibold" : "border-gold/20 text-muted hover:text-ivory"}">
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

          ${aiLevelBar}
          ${settingsPanel}
          ${reqBanner}
          ${reopenResultBanner}
          ${premoveBanner}
          ${promoChoices}
          ${castle960Bar}

          ${renderClockCard(topColor, topColor === "w" ? whiteLabel : blackLabel, isOnline && topColor === mine, isOnline ? topColor !== mine : true)}

          <div id="ch-board-wrap" class="relative mx-auto w-full max-w-[min(100%,460px)] rounded-xl overflow-hidden shadow-2xl" style="border:4px solid ${theme.border}">
            ${rows.join("")}
            ${buildVictoryOverlay(whiteLabel, blackLabel)}
          </div>

          ${renderClockCard(botColor, botColor === "w" ? whiteLabel : blackLabel, isOnline && botColor === mine, isOnline ? botColor !== mine : true)}

          <div class="flex flex-wrap gap-2">
            <button type="button" id="ch-undo" ${undoOk ? "" : "disabled"} class="gold-btn px-3.5 py-2 rounded-xl text-xs uppercase tracking-wider disabled:opacity-40">
              ${premove ? "✕ Отменить предход" : (isOnline ? "↩ Запросить возврат" : "↩ Отменить ход")}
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
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] uppercase tracking-wider text-muted mr-1">Звук:</span>
              ${soundBtns}
            </div>
          </div>

          <div class="luxury-card rounded-2xl p-3 text-xs text-ivory/90 min-h-10 leading-relaxed">${list || "Партия ещё не началась."}</div>
        </div>`;

      const boardWrap = $("ch-board-wrap");
      if (boardWrap) {
        boardWrap.oncontextmenu = (e) => {
          e.preventDefault();
          if (premove || preSelect != null || selected != null || pending) {
            selected = null;
            pending = null;
            clearPremove(true);
            render();
          }
        };
      }

      mountEl.querySelectorAll("[data-sq]").forEach((btn) => {
        btn.onclick = () => onSquare(Number(btn.dataset.sq), moves, preTargets);
      });

      const cancelPmBtn = $("ch-cancel-premove");
      if (cancelPmBtn) {
        cancelPmBtn.onclick = () => {
          clearPremove(true);
          render();
        };
      }
      mountEl.querySelectorAll("[data-pm-promo]").forEach((btn) => {
        btn.onclick = () => {
          if (!premove) return;
          premove.promo = btn.dataset.pmPromo;
          chessSfx.play("premove");
          render();
        };
      });

      const resRematch = $("ch-res-rematch");
      if (resRematch) resRematch.onclick = () => startNewGame({ variant: draftVariant, baseMin: draftBaseMin, incSec: draftIncSec });
      const resInspect = $("ch-res-inspect");
      if (resInspect) {
        resInspect.onclick = () => {
          Sound.click();
          resultDismissed = true;
          render();
        };
      }
      const showResBtn = $("ch-show-result");
      if (showResBtn) {
        showResBtn.onclick = () => {
          Sound.click();
          resultDismissed = false;
          render();
        };
      }
      const quickRematch = $("ch-quick-rematch");
      if (quickRematch) quickRematch.onclick = () => startNewGame({ variant: draftVariant, baseMin: draftBaseMin, incSec: draftIncSec });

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

      mountEl.querySelectorAll("[data-ai-level]").forEach((btn) => {
        btn.onclick = () => {
          const lv = Number(btn.dataset.aiLevel);
          if (!AI_LEVELS[lv]) return;
          aiLevel = lv;
          savePref("dv_chess_ai_level", lv);
          Sound.click();
          showToast(`Движок: ${AI_LEVELS[lv].name} (${AI_LEVELS[lv].elo})`, "gold");
          render();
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
      mountEl.querySelectorAll("[data-ch-sound]").forEach((btn) => {
        btn.onclick = () => {
          soundPackKey = btn.dataset.chSound;
          savePref("dv_chess_sound", soundPackKey);
          chessSfx.play("move");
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

    function onSquare(sq, moves, preTargets) {
      if (gs.winner) return;
      if (pending) {
        pending = null;
        render();
        return;
      }

      // Режим предхода (ход соперника)
      if (!canMove()) {
        if (!canPremove()) {
          if (hasOpponentWaiting()) showToast("Ждём подключения второго игрока", "info");
          return;
        }
        const mine = myColor();
        const piece = gs.board[sq];
        const isMinePiece = piece !== "." && sideOf(piece) === mine;

        if (preSelect != null) {
          const byRook = preTargets.find((m) => m.castle && m.rookFrom === sq);
          if (byRook) {
            premove = { from: preSelect, to: byRook.to, castle: byRook.castle };
            preSelect = null;
            chessSfx.play("premove");
            render();
            return;
          }
          if (sq !== preSelect) {
            const hit = preTargets.find((m) => m.to === sq && !m.castle) || preTargets.find((m) => m.to === sq);
            if (hit && (!isMinePiece || hit.castle)) {
              premove = {
                from: preSelect,
                to: sq,
                promo: hit.promo ? "q" : undefined,
                castle: hit.castle || undefined,
              };
              preSelect = null;
              chessSfx.play("premove");
              render();
              return;
            }
          }
        }

        if (isMinePiece) {
          if (preSelect === sq) {
            clearPremove(true);
          } else {
            premove = null;
            preSelect = sq;
            chessSfx.play("premove");
          }
          render();
          return;
        }

        if (premove || preSelect != null) {
          clearPremove(true);
          render();
        }
        return;
      }

      // Обычный ход (ваш ход)
      const mine = (p) => p !== "." && sideOf(p) === gs.turn;
      if (selected != null) {
        const byRook = moves.find((m) => m.from === selected && m.castle && m.rookFrom === sq);
        if (byRook) {
          tryMove(byRook);
          return;
        }
        if (sq !== selected) {
          const choices = moves.filter((m) => m.from === selected && m.to === sq);
          if (choices.length) {
            if (choices.some((m) => m.promo)) {
              pending = { from: selected, to: sq };
              chessSfx.play("premove");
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
      if (e.key === "Escape") {
        if (pending || premove || preSelect != null || selected != null) {
          e.preventDefault();
          pending = null;
          selected = null;
          clearPremove(true);
          render();
        }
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
          const prevLen = lastKnownSansLen;
          const prevWinner = lastKnownWinner;
          const next = normalize(JSON.parse(r.stateJson));
          gs = next;
          draftVariant = gs.variant;
          draftBaseMin = gs.clock.enabled ? Math.round(gs.clock.baseMs / 60000) : 0;
          draftIncSec = gs.clock.enabled ? Math.round((gs.clock.incMs || 0) / 1000) : 0;
          if (gs.sans.length > 0) settingsOpen = false;
          if (!gs.winner) resultDismissed = false;
          if (gs.winner && !prevWinner) resultDismissed = false;

          syncClockAnchor(gs);
          lastKnownSansLen = gs.sans.length;
          lastKnownWinner = gs.winner;

          if (gs.sans.length > prevLen) {
            playSfxFromSan(gs.sans[gs.sans.length - 1], gs.winner, myColor());
          } else if (gs.winner && !prevWinner) {
            playMoveSfx(null, false, gs.winner, false, myColor());
          } else if (gs.sans.length === 0 && prevLen > 0) {
            clearPremove(false);
          }

          if (gs.reqNotice && gs.reqNotice.id && gs.reqNotice.id !== lastNoticeId) {
            lastNoticeId = gs.reqNotice.id;
            if (!gs.reqNotice.forColor || gs.reqNotice.forColor === myColor()) {
              showToast(gs.reqNotice.text, "gold");
            }
          }
          selected = null;
          pending = null;
          if (gs.winner) clearPremove(false);
          render();

          if (!gs.winner && canMove() && premove) {
            tryConsumePremove();
          }
        } catch (_) {}
      };
    }

    render();
    scheduleAi();
    State.activeGameCleanup = () => {
      if (aiTimer) clearTimeout(aiTimer);
      if (premoveTimer) clearTimeout(premoveTimer);
      if (clockInterval) clearInterval(clockInterval);
      window.removeEventListener("keydown", onKey);
    };
  }

  const api = { starter, generate960, legal, play, undo, undoTurn, aiMove, inCheck, attacked, alg, AI_LEVELS, SOUND_PACKS, mount };
  root.DuelChess = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
