/* Шахматы дуэльного клуба: правила, отмена хода, партия с клубом и вдвоём. */
(function (root) {
  const START = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";
  const FILES = "abcdefgh";

  function starter() {
    return {
      board: START,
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
    };
  }

  const white = (p) => p !== "." && p === p.toUpperCase();
  const black = (p) => p !== "." && p === p.toLowerCase();
  const sideOf = (p) => (white(p) ? "w" : "b");
  const fileOf = (sq) => sq & 7;
  const rankOf = (sq) => sq >> 3;
  const alg = (sq) => FILES[fileOf(sq)] + (8 - rankOf(sq));

  function wraps(from, to) {
    const df = Math.abs(fileOf(to) - fileOf(from));
    const dr = Math.abs(rankOf(to) - rankOf(from));
    return { df, dr };
  }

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

  function pseudo(board, color, castle, ep) {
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
        const rights = castle;
        if (color === "w" && from === 60 && !inCheck(board, "w")) {
          if (rights.includes("K") && board[61] === "." && board[62] === "." && board[63] === "R" && !attacked(board, 61, "b") && !attacked(board, 62, "b")) {
            moves.push({ from, to: 62, castle: "K" });
          }
          if (rights.includes("Q") && board[59] === "." && board[58] === "." && board[57] === "." && board[56] === "R" && !attacked(board, 59, "b") && !attacked(board, 58, "b")) {
            moves.push({ from, to: 58, castle: "Q" });
          }
        }
        if (color === "b" && from === 4 && !inCheck(board, "b")) {
          if (rights.includes("k") && board[5] === "." && board[6] === "." && board[7] === "r" && !attacked(board, 5, "w") && !attacked(board, 6, "w")) {
            moves.push({ from, to: 6, castle: "k" });
          }
          if (rights.includes("q") && board[3] === "." && board[2] === "." && board[1] === "." && board[0] === "r" && !attacked(board, 3, "w") && !attacked(board, 2, "w")) {
            moves.push({ from, to: 2, castle: "q" });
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

  function apply(board, move) {
    const next = board.split("");
    const p = next[move.from];
    const color = sideOf(p);
    next[move.to] = move.promo ? (color === "w" ? move.promo.toUpperCase() : move.promo) : p;
    next[move.from] = ".";
    if (move.ep) {
      const cap = move.to + (color === "w" ? 8 : -8);
      next[cap] = ".";
    }
    if (move.castle === "K") {
      next[63] = ".";
      next[61] = "R";
    } else if (move.castle === "Q") {
      next[56] = ".";
      next[59] = "R";
    } else if (move.castle === "k") {
      next[7] = ".";
      next[5] = "r";
    } else if (move.castle === "q") {
      next[0] = ".";
      next[3] = "r";
    }
    return next.join("");
  }

  function castleAfter(castle, board, move) {
    let c = castle;
    const p = board[move.from];
    const drop = (ch) => {
      c = c.replace(ch, "");
    };
    if (p === "K") {
      drop("K");
      drop("Q");
    }
    if (p === "k") {
      drop("k");
      drop("q");
    }
    if (move.from === 63 || move.to === 63) drop("K");
    if (move.from === 56 || move.to === 56) drop("Q");
    if (move.from === 7 || move.to === 7) drop("k");
    if (move.from === 0 || move.to === 0) drop("q");
    return c;
  }

  function legal(gs) {
    const raw = pseudo(gs.board, gs.turn, gs.castle, gs.ep);
    const out = [];
    for (const mv of raw) {
      const board = apply(gs.board, mv);
      if (!inCheck(board, gs.turn)) out.push(mv);
    }
    return out;
  }

  function san(board, move) {
    const p = board[move.from];
    const kind = p.toLowerCase();
    const cap = board[move.to] !== "." || move.ep;
    if (move.castle === "K" || move.castle === "k") return "O-O";
    if (move.castle === "Q" || move.castle === "q") return "O-O-O";
    const letter = kind === "p" ? "" : kind.toUpperCase();
    const fromBit = kind === "p" && cap ? FILES[fileOf(move.from)] : "";
    const promo = move.promo ? "=" + move.promo.toUpperCase() : "";
    return letter + fromBit + (cap ? "x" : "") + alg(move.to) + promo;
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
    const moves = legal(gs);
    const hit = moves.find((m) => m.from === move.from && m.to === move.to && (m.promo || "") === (move.promo || "") && (m.castle || "") === (move.castle || ""));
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
    const cap = gs.board[hit.to] !== "." || hit.ep;
    const nextBoard = apply(gs.board, hit);
    const nextCastle = castleAfter(gs.castle, gs.board, hit);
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
      const ca = gs.board[a.to] !== "." ? VAL[gs.board[a.to].toLowerCase()] : 0;
      const cb = gs.board[b.to] !== "." ? VAL[gs.board[b.to].toLowerCase()] : 0;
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
      const ca = gs.board[a.to] !== "." ? VAL[gs.board[a.to].toLowerCase()] : 0;
      const cb = gs.board[b.to] !== "." ? VAL[gs.board[b.to].toLowerCase()] : 0;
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

  function mount(mountEl, opts) {
    const { isOnline, isAi, myRole, room, oppNick, $, Sound, DB, State, escapeHtml, showToast } = opts;
    let gs = isOnline && room && room.stateJson ? normalize(JSON.parse(room.stateJson)) : starter();
    let selected = null;
    let pending = null;
    let aiTimer = null;
    const human = isAi ? "w" : null;

    function normalize(raw) {
      const base = starter();
      return { ...base, ...raw, hist: raw.hist || [], sans: raw.sans || [] };
    }

    function myColor() {
      if (isAi || !isOnline) return "w";
      return myRole === "host" ? "w" : "b";
    }

    function canMove() {
      if (gs.winner || pending) return false;
      if (isOnline && room && !room.guestUid && State.activeRoom && !State.activeRoom.guestUid) return false;
      if (isAi) return gs.turn === "w";
      if (!isOnline) return true;
      return (gs.turn === "w" && myRole === "host") || (gs.turn === "b" && myRole === "guest");
    }

    async function save() {
      if (isOnline && State.activeRoomCode) {
        await DB.updateDocData("rooms", State.activeRoomCode, {
          stateJson: JSON.stringify(gs),
          updatedAt: Date.now(),
        });
      } else render();
    }

    function scheduleAi() {
      if (!isAi || gs.winner || gs.turn !== "b") return;
      if (aiTimer) clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        if (gs.winner || gs.turn !== "b") return;
        const mv = aiMove(gs);
        if (!mv) return;
        play(gs, mv);
        Sound.drop();
        if (gs.winner === "b") Sound.loseLife();
        if (gs.winner === "w") Sound.win();
        render();
      }, 280);
    }

    async function tryMove(mv) {
      if (!canMove()) return;
      const isCapture = gs.board[mv.to] !== "." || !!mv.ep;
      if (!play(gs, mv)) return;
      selected = null;
      pending = null;
      if (gs.winner === myColor() || (isAi && gs.winner === "w") || (!isOnline && !isAi && gs.winner)) Sound.win();
      else if (isCapture) Sound.hit();
      else if (inCheck(gs.board, gs.turn)) Sound.drop();
      else Sound.click();
      await save();
      scheduleAi();
    }

    function doUndo() {
      if (isAi) {
        if (aiTimer) clearTimeout(aiTimer);
        if (!undoTurn(gs, "w")) {
          showToast("Отменять пока нечего", "info");
          return;
        }
      } else if (isOnline) {
        const mine = myColor();
        const lastWasMine = gs.turn !== mine;
        if (!gs.hist.length || (!gs.winner && !lastWasMine)) {
          showToast(gs.hist.length ? "Сейчас ход ваш — отмена чужого хода недоступна" : "Отменять пока нечего", "info");
          return;
        }
        undo(gs);
      } else if (!undo(gs)) {
        showToast("Отменять пока нечего", "info");
        return;
      }
      selected = null;
      pending = null;
      Sound.rotate();
      save();
    }

    function reset() {
      if (aiTimer) clearTimeout(aiTimer);
      gs = starter();
      selected = null;
      pending = null;
      Sound.click();
      save();
    }

    function render() {
      const moves = !gs.winner ? legal(gs) : [];
      const targets = selected == null ? [] : moves.filter((m) => m.from === selected);
      const flip = isOnline && myRole === "guest";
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
          const isTgt = targets.some((m) => m.to === sq);
          const isChk = checkSq === sq;
          cells += `<button type="button" data-sq="${sq}" class="relative aspect-square text-[clamp(1.35rem,6vw,2rem)] leading-none flex items-center justify-center ${dark ? "bg-[#8A5A32]" : "bg-[#F3E6C8]"} ${isSel ? "outline outline-2 outline-[#D4AF37] z-[1]" : ""} ${isChk ? "bg-[#E11D48]/70" : ""}" style="${isLast && !isChk ? "box-shadow:inset 0 0 0 3px rgba(212,175,55,.85)" : ""}">
            ${vf === 0 ? `<span class="absolute left-0.5 top-0.5 text-[9px] font-semibold ${dark ? "text-[#F3E6C8]/80" : "text-[#6B3A1F]/70"}">${8 - rank}</span>` : ""}
            ${vr === 7 ? `<span class="absolute right-0.5 bottom-0 text-[9px] font-semibold ${dark ? "text-[#F3E6C8]/80" : "text-[#6B3A1F]/70"}">${FILES[file]}</span>` : ""}
            <span class="${p && white(p) ? "text-[#FFF8EA] drop-shadow-[0_1px_0_#3b2412]" : "text-[#1A120C]"}">${p && p !== "." ? GLYPH[p] : ""}</span>
            ${isTgt ? `<span class="absolute w-3 h-3 rounded-full ${p !== "." ? "ring-2 ring-[#F8E7B0] bg-transparent w-5 h-5" : "bg-[#1A120C]/35"}"></span>` : ""}
          </button>`;
        }
        rows.push(`<div class="grid grid-cols-8">${cells}</div>`);
      }
      const turnName = gs.turn === "w" ? "Белые" : "Чёрные";
      let status = `${turnName} ходят`;
      if (isOnline && State.activeRoom && !State.activeRoom.guestUid) status = "Ждём второго игрока в комнате";
      else if (gs.winner === "draw") status = `Ничья · ${gs.reason}`;
      else if (gs.winner === "w") status = "Победа белых · мат";
      else if (gs.winner === "b") status = "Победа чёрных · мат";
      else if (checkSq >= 0) status = `Шах · ${turnName.toLowerCase()} ходят`;
      const you = isOnline ? (myRole === "host" ? room.hostNick : room.guestNick) : State.user ? State.user.nickname : "Вы";
      const foe = isAi ? "Клуб" : isOnline ? oppNick : "Соперник за этим экраном";
      const undoOk = gs.hist.length > 0 && (!isOnline || gs.winner || gs.turn !== myColor());
      const list = gs.sans.map((s, i) => (i % 2 === 0 ? `${(i >> 1) + 1}. ${s}` : s)).join("  ");

      mountEl.innerHTML = `
        <div class="max-w-xl mx-auto space-y-3">
          <div class="luxury-card rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <div class="text-[11px] uppercase tracking-[0.18em] text-gold">Шахматы</div>
              <div class="font-serif text-xl text-ivory">${escapeHtml(you)} <span class="text-muted text-sm">против</span> ${escapeHtml(foe)}</div>
            </div>
            <div class="text-right text-sm text-ivory">${escapeHtml(status)}</div>
          </div>
          <div class="mx-auto w-full max-w-[min(100%,440px)] rounded-xl overflow-hidden border-4 border-[#5C3614] shadow-2xl">${rows.join("")}</div>
          ${pending ? `<div class="flex flex-wrap gap-2 justify-center">
            ${["q", "r", "b", "n"].map((p) => `<button type="button" data-promo="${p}" class="gold-btn px-3 py-2 rounded-xl text-sm">${GLYPH[gs.turn === "w" ? p.toUpperCase() : p]} ${{ q: "Ферзь", r: "Ладья", b: "Слон", n: "Конь" }[p]}</button>`).join("")}
          </div>` : ""}
          <div class="flex flex-wrap gap-2">
            <button type="button" id="ch-undo" ${undoOk ? "" : "disabled"} class="gold-btn px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider disabled:opacity-40">Отменить ход</button>
            <button type="button" id="ch-new" class="outline-gold-btn px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider">Новая партия</button>
          </div>
          <p class="text-[11px] text-muted leading-relaxed">Отмена забирает последний ход. Против клуба возвращает и ваш ход, и ответ. В комнате свой ход можно забрать, пока соперник ещё не ответил. Клавиша Z тоже отменяет.</p>
          <div class="luxury-card rounded-2xl p-3 text-xs text-ivory/90 min-h-10 leading-relaxed">${list || "Партия ещё не началась."}</div>
        </div>`;

      mountEl.querySelectorAll("[data-sq]").forEach((btn) => {
        btn.onclick = () => onSquare(Number(btn.dataset.sq), moves);
      });
      const promoBtns = mountEl.querySelectorAll("[data-promo]");
      promoBtns.forEach((btn) => {
        btn.onclick = () => {
          if (!pending) return;
          Sound.click();
          tryMove({ ...pending, promo: btn.dataset.promo });
        };
      });
      const undoBtn = $("ch-undo");
      if (undoBtn) undoBtn.onclick = () => doUndo();
      const neu = $("ch-new");
      if (neu) neu.onclick = () => reset();
    }

    function onSquare(sq, moves) {
      if (gs.winner) return;
      if (!canMove()) {
        if (isOnline) showToast("Сейчас ход соперника", "info");
        return;
      }
      const mine = (p) => p !== "." && sideOf(p) === gs.turn;
      if (selected != null) {
        const choices = moves.filter((m) => m.from === selected && m.to === sq);
        if (choices.length) {
          if (choices.some((m) => m.promo)) {
            pending = { from: selected, to: sq };
            Sound.click();
            render();
            return;
          }
          const mv = choices[0];
          tryMove(mv);
          return;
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
      if (e.key === "z" || e.key === "Z" || e.key === "я" || e.key === "Я" || e.key === "Backspace") {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        e.preventDefault();
        doUndo();
      }
    }
    window.addEventListener("keydown", onKey);

    if (isOnline) {
      State.onRoomUpdate = (r) => {
        try {
          gs = normalize(JSON.parse(r.stateJson));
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
      window.removeEventListener("keydown", onKey);
    };
  }

  const api = { starter, legal, play, undo, undoTurn, aiMove, inCheck, attacked, alg, mount };
  root.DuelChess = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
