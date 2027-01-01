/* DUEL GRAND PRIX — аркадные гонки Дуэльного клуба (Соло с ИИ / Вдвоём / Онлайн) */
(function (root) {
  let ctxRef = null;
  const $ = (id) => document.getElementById(id);
  const Sound = new Proxy({}, { get: (_, k) => ctxRef.Sound[k] });
  const DB = new Proxy({}, { get: (_, k) => ctxRef.DB[k] });
  const State = new Proxy({}, {
    get: (_, k) => ctxRef.State[k],
    set: (_, k, v) => { ctxRef.State[k] = v; return true; }
  });
  const escapeHtml = (...a) => ctxRef.escapeHtml(...a);
  const showToast = (...a) => ctxRef.showToast(...a);

  const WORLD_W = 1600;
  const WORLD_H = 1000;
  const CANVAS_W = 820;
  const CANVAS_H = 520;

  const TRACKS = {
    oval: {
      id: 'oval',
      name: 'Золотой Спидвей',
      desc: 'Широкие скоростные виражи и длинные прямые',
      roadHalfW: 64,
      bg: '#131C17',
      asphalt: '#242530',
      curbA: '#D4AF37',
      curbB: '#F3EFE6',
      boostIndices: [14, 52, 98, 138],
      pts: [
        [480, 800], [800, 800], [1140, 790], [1380, 640],
        [1395, 380], [1240, 200], [940, 190], [770, 285],
        [550, 195], [270, 230], [185, 480], [260, 730]
      ]
    },
    monaco: {
      id: 'monaco',
      name: 'Ночное Монако',
      desc: 'Городские шиканы, шпильки и огни гавани',
      roadHalfW: 56,
      bg: '#0E1322',
      asphalt: '#1F2333',
      curbA: '#E11D48',
      curbB: '#F8FAFC',
      boostIndices: [12, 64, 118, 168],
      pts: [
        [440, 860], [860, 860], [1285, 830], [1455, 665],
        [1430, 500], [1120, 520], [1050, 355], [1380, 215],
        [1070, 115], [760, 150], [670, 405], [435, 175],
        [175, 270], [190, 575], [215, 790]
      ]
    },
    canyon: {
      id: 'canyon',
      name: 'Горный Серпантин',
      desc: 'Техничные заносы и резкие перекладки для дрифта',
      roadHalfW: 54,
      bg: '#231712',
      asphalt: '#29252C',
      curbA: '#F59E0B',
      curbB: '#18181B',
      boostIndices: [10, 48, 86, 128, 164],
      pts: [
        [460, 835], [900, 835], [1310, 790], [1435, 600],
        [1260, 440], [990, 520], [875, 345], [1220, 210],
        [920, 130], [580, 165], [560, 415], [340, 235],
        [175, 395], [225, 695]
      ]
    }
  };

  const CARS = {
    gt: { id: 'gt', name: 'Золотой GT', color: '#D4AF37', stripe: '#FFF8E7', maxSpeed: 345, accel: 300, turn: 3.15, driftGrip: 3.7, nitroBoost: 135, desc: 'Баланс и дрифт' },
    f1: { id: 'f1', name: 'Изумруд F1', color: '#10B981', stripe: '#D1FAE5', maxSpeed: 332, accel: 335, turn: 3.55, driftGrip: 4.9, nitroBoost: 125, desc: 'Цепкий в поворотах' },
    muscle: { id: 'muscle', name: 'Алый V8', color: '#E11D48', stripe: '#FDE047', maxSpeed: 362, accel: 285, turn: 2.95, driftGrip: 2.8, nitroBoost: 155, desc: 'Мощный нитро-рывок' }
  };

  function starter(cfg = {}) {
    return {
      round: 1,
      trackId: TRACKS[cfg.trackId] ? cfg.trackId : 'oval',
      laps: cfg.laps === 5 ? 5 : 3,
      phase: 'lobby', // 'lobby' | 'racing'
      hostCar: 'gt',
      guestCar: 'f1'
    };
  }

  function buildTrackGeometry(trackId) {
    const cfg = TRACKS[trackId] || TRACKS.oval;
    const pts = cfg.pts;
    const n = pts.length;
    const samplesPerSeg = 14;
    const poly = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      for (let s = 0; s < samplesPerSeg; s++) {
        const t = s / samplesPerSeg;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        poly.push({ x, y });
      }
    }
    const N = poly.length;
    for (let i = 0; i < N; i++) {
      const prev = poly[(i - 1 + N) % N];
      const next = poly[(i + 1) % N];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      poly[i].tx = dx / len;
      poly[i].ty = dy / len;
      poly[i].nx = -dy / len;
      poly[i].ny = dx / len;
      poly[i].angle = Math.atan2(dy, dx);
    }
    // Boost pads
    const pads = cfg.boostIndices.map((idx) => {
      const p = poly[idx % N];
      return { idx: idx % N, x: p.x, y: p.y, angle: p.angle };
    });
    // Decor props outside track
    const props = [];
    let seed = trackId.charCodeAt(0) * 97 + 13;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let k = 0; k < 58; k++) {
      const px = 60 + rnd() * (WORLD_W - 120);
      const py = 60 + rnd() * (WORLD_H - 120);
      let minD = 9999;
      for (let i = 0; i < N; i += 2) {
        const d = Math.hypot(px - poly[i].x, py - poly[i].y);
        if (d < minD) minD = d;
      }
      if (minD > cfg.roadHalfW + 58) {
        props.push({ x: px, y: py, r: 10 + rnd() * 14, kind: rnd() < 0.7 ? 'tree' : 'lamp' });
      }
    }
    return { cfg, poly, N, pads, props };
  }

  function findNearestSegment(track, x, y, hintIdx = -1) {
    const { poly, N } = track;
    let bestIdx = 0;
    let bestD2 = Infinity;
    if (hintIdx >= 0) {
      for (let off = -18; off <= 18; off++) {
        const i = (hintIdx + off + N) % N;
        const dx = x - poly[i].x;
        const dy = y - poly[i].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
      }
      if (bestD2 < 160 * 160) return { idx: bestIdx, dist: Math.sqrt(bestD2) };
    }
    for (let i = 0; i < N; i++) {
      const dx = x - poly[i].x;
      const dy = y - poly[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
    return { idx: bestIdx, dist: Math.sqrt(bestD2) };
  }

  function formatRaceMs(ms) {
    if (!ms || ms < 0) return '--:--.--';
    const totalSec = ms / 1000;
    const m = Math.floor(totalSec / 60);
    const s = Math.floor(totalSec % 60);
    const hun = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(hun).padStart(2, '0')}`;
  }

  function loadBestLap(trackId) {
    try {
      const v = Number(localStorage.getItem(`dv_race_best_${trackId}`));
      return v > 0 ? v : null;
    } catch (_) { return null; }
  }
  function saveBestLap(trackId, ms) {
    try {
      const prev = loadBestLap(trackId);
      if (!prev || ms < prev) localStorage.setItem(`dv_race_best_${trackId}`, String(Math.round(ms)));
    } catch (_) {}
  }

  function mount(mountEl, { isOnline, isLocal2P, myRole, room, oppNick }) {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    let autoGas = isTouch && !isLocal2P;
    let myCarId = 'gt';
    try {
      const savedCar = localStorage.getItem('dv_race_car');
      if (savedCar && CARS[savedCar]) myCarId = savedCar;
    } catch (_) {}

    let shared = isOnline && room && room.stateJson
      ? { ...starter(), ...JSON.parse(room.stateJson) }
      : starter();

    let track = buildTrackGeometry(shared.trackId);
    let destroyed = false;
    let rafId = null;
    let lastTime = performance.now();
    let lastSyncAt = 0;

    // Race Lifecycle
    let localPhase = isOnline ? (shared.phase === 'racing' ? 'countdown' : 'lobby') : 'countdown';
    let countdownSec = 3.2;
    let lastBeepSec = 4;
    let raceElapsedMs = 0;
    let activeRound = shared.round || 1;
    let cars = [];
    let skids = [];
    let particles = [];
    let camera = { x: track.poly[0].x, y: track.poly[0].y, zoom: 1 };

    // Inputs
    const keys = new Set();
    const touchCtrl = { left: false, right: false, gas: false, brake: false, nitro: false };

    const myNick = isOnline
      ? (myRole === 'host' ? (room.hostNick || 'Игрок 1') : (room.guestNick || 'Игрок 2'))
      : (State.user ? State.user.nickname : 'Вы');

    function createCar(opts) {
      const spec = CARS[opts.carId] || CARS.gt;
      const startPt = track.poly[(track.N - opts.gridBack) % track.N];
      return {
        id: opts.id,
        name: opts.name,
        isHuman: !!opts.isHuman,
        controlSet: opts.controlSet || 1,
        isRemote: !!opts.isRemote,
        isAi: !!opts.isAi,
        aiSkill: opts.aiSkill || 0.94,
        laneOffset: opts.laneOffset || 0,
        carId: spec.id,
        color: opts.overrideColor || spec.color,
        stripe: opts.overrideStripe || spec.stripe,
        spec,
        x: startPt.x + startPt.nx * opts.lateral,
        y: startPt.y + startPt.ny * opts.lateral,
        vx: 0,
        vy: 0,
        angle: startPt.angle,
        rx: startPt.x + startPt.nx * opts.lateral,
        ry: startPt.y + startPt.ny * opts.lateral,
        rAngle: startPt.angle,
        rvx: 0,
        rvy: 0,
        nitro: 55,
        lap: 1,
        checkpoint: 0,
        segIdx: (track.N - opts.gridBack) % track.N,
        totalProgress: 0,
        lapStartMs: 0,
        bestLapMs: null,
        finished: false,
        finishMs: null,
        boostPadTimer: 0,
        braking: false,
        boosting: false,
        drifting: false
      };
    }

    function buildCarsGrid() {
      track = buildTrackGeometry(shared.trackId);
      skids = [];
      particles = [];
      raceElapsedMs = 0;
      cars = [];

      if (isOnline) {
        const oppCarId = myRole === 'host' ? (shared.guestCar || 'f1') : (shared.hostCar || 'gt');
        const myIsHost = myRole === 'host';
        cars.push(createCar({
          id: 'host',
          name: myIsHost ? myNick : (oppNick || 'Организатор'),
          isHuman: myIsHost,
          isRemote: !myIsHost,
          carId: myIsHost ? myCarId : oppCarId,
          gridBack: 3,
          lateral: -20
        }));
        cars.push(createCar({
          id: 'guest',
          name: !myIsHost ? myNick : (oppNick || 'Соперник'),
          isHuman: !myIsHost,
          isRemote: myIsHost,
          carId: !myIsHost ? myCarId : oppCarId,
          overrideColor: myCarId === oppCarId && !myIsHost ? '#38BDF8' : undefined,
          gridBack: 3,
          lateral: 20
        }));
      } else if (isLocal2P) {
        cars.push(createCar({
          id: 'p1', name: `${myNick} (WASD)`, isHuman: true, controlSet: 1,
          carId: myCarId, gridBack: 3, lateral: -20
        }));
        cars.push(createCar({
          id: 'p2', name: 'Игрок 2 (←↑↓→)', isHuman: true, controlSet: 2,
          carId: myCarId === 'f1' ? 'muscle' : 'f1', gridBack: 3, lateral: 20
        }));
      } else {
        cars.push(createCar({
          id: 'me', name: myNick, isHuman: true, controlSet: 1,
          carId: myCarId, gridBack: 5, lateral: -18
        }));
        cars.push(createCar({
          id: 'ai1', name: 'Валькирия', isAi: true, aiSkill: 0.99, laneOffset: 16,
          carId: 'f1', overrideColor: '#38BDF8', overrideStripe: '#E0F2FE', gridBack: 3, lateral: 18
        }));
        cars.push(createCar({
          id: 'ai2', name: 'Барон', isAi: true, aiSkill: 0.93, laneOffset: -18,
          carId: 'muscle', overrideColor: '#A855F7', overrideStripe: '#F3E8FF', gridBack: 3, lateral: -18
        }));
        cars.push(createCar({
          id: 'ai3', name: 'Титан', isAi: true, aiSkill: 0.88, laneOffset: 8,
          carId: 'gt', overrideColor: '#F97316', overrideStripe: '#FFEDD5', gridBack: 5, lateral: 18
        }));
      }

      const focus = cars.find((c) => c.isHuman) || cars[0];
      camera.x = focus.x;
      camera.y = focus.y;
    }

    function getMyCar() {
      if (isOnline) return cars.find((c) => c.id === myRole) || cars[0];
      return cars.find((c) => c.isHuman) || cars[0];
    }

    function writeOnlineCar(force = false) {
      if (!isOnline || !State.activeRoomCode) return;
      const now = performance.now();
      if (!force && now - lastSyncAt < 140) return;
      lastSyncAt = now;
      const me = getMyCar();
      if (!me) return;
      const field = myRole === 'host' ? 'hostData' : 'guestData';
      const payload = JSON.stringify({
        round: activeRound,
        carId: me.carId,
        x: Math.round(me.x * 10) / 10,
        y: Math.round(me.y * 10) / 10,
        vx: Math.round(me.vx),
        vy: Math.round(me.vy),
        angle: Math.round(me.angle * 1000) / 1000,
        lap: me.lap,
        totalProgress: Math.round(me.totalProgress * 10) / 10,
        boosting: me.boosting,
        drifting: me.drifting,
        finished: me.finished,
        finishMs: me.finishMs,
        bestLapMs: me.bestLapMs,
        ts: Date.now()
      });
      DB.updateDocData('rooms', State.activeRoomCode, { [field]: payload, updatedAt: Date.now() }).catch(() => {});
    }

    function startLocalCountdown() {
      buildCarsGrid();
      localPhase = 'countdown';
      countdownSec = 3.2;
      lastBeepSec = 4;
      updateRacingUI();
      if (isOnline) writeOnlineCar(true);
    }

    async function pushRoomConfig(patch) {
      shared = { ...shared, ...patch };
      if (isOnline && State.activeRoomCode) {
        await DB.updateDocData('rooms', State.activeRoomCode, {
          stateJson: JSON.stringify(shared),
          updatedAt: Date.now()
        }).catch(() => {});
      } else {
        startLocalCountdown();
      }
    }

    mountEl.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-3">
        <!-- Top Setup & HUD Bar -->
        <div class="luxury-card rounded-2xl p-3 sm:p-4 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] uppercase tracking-wider text-gold font-bold mr-1">Трасса:</span>
              ${Object.values(TRACKS).map((t) => `
                <button type="button" data-rc-track="${t.id}" class="px-2.5 py-1 rounded-lg text-xs border border-gold/25 text-muted hover:text-ivory">${escapeHtml(t.name)}</button>
              `).join('')}
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-rc-laps="3" class="px-2.5 py-1 rounded-lg text-xs border border-gold/25 text-muted">3 круга</button>
              <button type="button" data-rc-laps="5" class="px-2.5 py-1 rounded-lg text-xs border border-gold/25 text-muted">5 кругов</button>
              ${!isLocal2P ? `<button type="button" id="rc-autogas-btn" class="px-2.5 py-1 rounded-lg text-xs border border-gold/25 text-muted">Автогаз</button>` : ''}
              <button type="button" id="rc-start-btn" class="gold-btn px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider">🚦 Старт</button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gold/15">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] uppercase tracking-wider text-muted mr-1">Болид:</span>
              ${Object.values(CARS).map((c) => `
                <button type="button" data-rc-car="${c.id}" class="px-2.5 py-1 rounded-lg text-[11px] border border-gold/20 text-muted flex items-center gap-1.5">
                  <span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>${escapeHtml(c.name)}
                </button>
              `).join('')}
            </div>
            <div id="rc-hud-stats" class="flex items-center gap-3 text-xs font-mono">
              <span class="text-gold font-bold" id="rc-hud-pos">1/4</span>
              <span class="text-ivory" id="rc-hud-lap">Круг 1/3</span>
              <span class="text-sky-300" id="rc-hud-speed">0 км/ч</span>
              <span class="text-muted hidden sm:inline" id="rc-hud-best">Рекорд: --:--.--</span>
            </div>
          </div>
        </div>

        <!-- Race Canvas + Finish Overlay -->
        <div class="relative rounded-2xl overflow-hidden border-2 border-gold/35 shadow-2xl bg-[#0D0B14]">
          <canvas id="rc-canvas" width="${CANVAS_W}" height="${CANVAS_H}" class="block w-full" style="aspect-ratio:${CANVAS_W}/${CANVAS_H};touch-action:none;"></canvas>

          <div id="rc-overlay" class="hidden absolute inset-0 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4 z-20">
            <div class="luxury-card rounded-2xl p-5 sm:p-6 w-full max-w-md text-center space-y-4 border-gold/55">
              <div id="rc-ov-badge" class="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-gold/20 text-gold border border-gold/40">Финиш</div>
              <h3 id="rc-ov-title" class="font-serif text-3xl font-bold text-ivory">Гонка завершена!</h3>
              <div id="rc-ov-table" class="space-y-1.5 text-left"></div>
              <button type="button" id="rc-ov-again" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold">🏁 Ещё заезд</button>
            </div>
          </div>
        </div>

        <!-- Touch & Quick Controls Bar -->
        ${!isLocal2P ? `
        <div class="grid grid-cols-5 gap-2 select-none" style="touch-action:none;">
          <button type="button" data-rc-touch="left" class="outline-gold-btn h-12 rounded-xl text-lg font-bold" style="touch-action:none;">◀</button>
          <button type="button" data-rc-touch="right" class="outline-gold-btn h-12 rounded-xl text-lg font-bold" style="touch-action:none;">▶</button>
          <button type="button" data-rc-touch="brake" class="outline-gold-btn h-12 rounded-xl text-xs font-bold text-rose-200" style="touch-action:none;">ТОРМОЗ</button>
          <button type="button" data-rc-touch="gas" class="outline-gold-btn h-12 rounded-xl text-xs font-bold text-emerald-200" style="touch-action:none;">ГАЗ</button>
          <button type="button" data-rc-touch="nitro" class="gold-btn h-12 rounded-xl text-xs font-extrabold" style="touch-action:none;">⚡ НИТРО</button>
        </div>
        ` : ''}

        <p class="text-[11px] text-muted text-center leading-relaxed">
          ${isLocal2P
            ? 'Игрок 1: <strong class="text-ivory">W A S D + Left Shift</strong> (нитро) • Игрок 2: <strong class="text-ivory">Стрелки + Enter</strong> (нитро). Дрифт в поворотах заряжает нитро!'
            : 'Управление: <strong class="text-ivory">W A S D / Стрелки</strong> • <strong class="text-gold">Пробел / Shift</strong> — нитро • <strong class="text-ivory">R</strong> — рестарт. Дрифт в поворотах заряжает нитро!'}
        </p>
      </div>
    `;

    const canvas = $('rc-canvas');
    const ctx = canvas.getContext('2d');

    function updateRacingUI() {
      const canEditRoom = !isOnline || myRole === 'host';
      mountEl.querySelectorAll('[data-rc-track]').forEach((b) => {
        const active = b.dataset.rcTrack === shared.trackId;
        b.className = `px-2.5 py-1 rounded-lg text-xs border transition-colors ${active ? 'border-gold bg-gold/20 text-gold font-semibold' : 'border-gold/20 text-muted hover:text-ivory'}`;
        b.disabled = !canEditRoom;
      });
      mountEl.querySelectorAll('[data-rc-laps]').forEach((b) => {
        const active = Number(b.dataset.rcLaps) === shared.laps;
        b.className = `px-2.5 py-1 rounded-lg text-xs border transition-colors ${active ? 'border-gold bg-gold/20 text-gold font-semibold' : 'border-gold/20 text-muted hover:text-ivory'}`;
        b.disabled = !canEditRoom;
      });
      mountEl.querySelectorAll('[data-rc-car]').forEach((b) => {
        const active = b.dataset.rcCar === myCarId;
        b.className = `px-2.5 py-1 rounded-lg text-[11px] border flex items-center gap-1.5 transition-colors ${active ? 'border-gold bg-gold/20 text-gold font-semibold' : 'border-gold/20 text-muted hover:text-ivory'}`;
      });
      const agBtn = $('rc-autogas-btn');
      if (agBtn) {
        agBtn.className = `px-2.5 py-1 rounded-lg text-xs border transition-colors ${autoGas ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 font-semibold' : 'border-gold/20 text-muted hover:text-ivory'}`;
        agBtn.textContent = autoGas ? 'Автогаз: ВКЛ' : 'Автогаз: ВЫКЛ';
      }
      const startBtn = $('rc-start-btn');
      if (startBtn) {
        startBtn.disabled = isOnline && myRole !== 'host';
        startBtn.textContent = isOnline
          ? (localPhase === 'lobby' ? '🚦 Старт гонки' : '🔄 Рестарт')
          : '🔄 Заново';
      }
      const best = loadBestLap(shared.trackId);
      const bestEl = $('rc-hud-best');
      if (bestEl) bestEl.textContent = `Рекорд: ${formatRaceMs(best)}`;
    }

    function stepCarPhysics(car, ctrl, dt) {
      const sp = car.spec;
      const fx = Math.cos(car.angle);
      const fy = Math.sin(car.angle);
      const rx = -fy;
      const ry = fx;

      let fwd = car.vx * fx + car.vy * fy;
      let lat = car.vx * rx + car.vy * ry;

      const near = findNearestSegment(track, car.x, car.y, car.segIdx);
      const onRoad = near.dist <= track.cfg.roadHalfW + 8;
      if (car.boostPadTimer > 0) car.boostPadTimer = Math.max(0, car.boostPadTimer - dt);

      car.boosting = !!(ctrl.nitro && car.nitro > 2 && ctrl.gas);
      car.braking = !!(ctrl.brake && fwd > 25);

      let maxSpd = sp.maxSpeed + (car.boosting ? sp.nitroBoost : 0) + (car.boostPadTimer > 0 ? 115 : 0);
      if (!onRoad) maxSpd *= 0.64;

      if (car.boosting) car.nitro = Math.max(0, car.nitro - 34 * dt);
      else car.nitro = Math.min(100, car.nitro + 4.5 * dt);

      if (ctrl.gas) {
        const boostAcc = (car.boosting ? 210 : 0) + (car.boostPadTimer > 0 ? 220 : 0);
        fwd += (sp.accel + boostAcc) * dt;
      } else if (ctrl.brake) {
        fwd -= (fwd > 0 ? 440 : 190) * dt;
      } else {
        fwd *= Math.exp(-1.45 * dt);
      }

      if (!onRoad) fwd *= Math.exp(-1.9 * dt);
      fwd = Math.max(-120, Math.min(maxSpd, fwd));

      const steerInput = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
      const steerFactor = Math.min(1, Math.abs(fwd) / 75);
      const dirSign = fwd >= -5 ? 1 : -1;
      car.angle += steerInput * sp.turn * steerFactor * dirSign * dt;

      const turningHard = Math.abs(steerInput) > 0 && Math.abs(fwd) > 155;
      const latGrip = onRoad ? (turningHard ? sp.driftGrip * 0.62 : sp.driftGrip * 1.45) : 3.2;
      lat *= Math.exp(-latGrip * dt);

      car.drifting = onRoad && Math.abs(lat) > 42 && Math.abs(fwd) > 135;
      if (car.drifting) {
        car.nitro = Math.min(100, car.nitro + 15 * dt);
        skids.push({ x: car.x - fx * 10 + rx * 7, y: car.y - fy * 10 + ry * 7, a: 0.42 });
        skids.push({ x: car.x - fx * 10 - rx * 7, y: car.y - fy * 10 - ry * 7, a: 0.42 });
        if (skids.length > 320) skids.splice(0, skids.length - 320);
        if (Math.random() < 0.45) {
          particles.push({ x: car.x - fx * 14, y: car.y - fy * 14, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28, life: 0.55, r: 4, col: 'rgba(226,232,240,0.65)' });
        }
      }
      if (car.boosting || car.boostPadTimer > 0) {
        particles.push({ x: car.x - fx * 16, y: car.y - fy * 16, vx: -fx * 70 + (Math.random() - 0.5) * 25, vy: -fy * 70 + (Math.random() - 0.5) * 25, life: 0.35, r: 4.5, col: car.boostPadTimer > 0 ? '#38BDF8' : '#FACC15' });
      }
      if (!onRoad && Math.abs(fwd) > 65 && Math.random() < 0.35) {
        particles.push({ x: car.x - fx * 12, y: car.y - fy * 12, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22, life: 0.5, r: 3.5, col: '#92400E' });
      }

      const nfx = Math.cos(car.angle);
      const nfy = Math.sin(car.angle);
      const nrx = -nfy;
      const nry = nfx;
      car.vx = nfx * fwd + nrx * lat;
      car.vy = nfy * fwd + nry * lat;
      car.x += car.vx * dt;
      car.y += car.vy * dt;

      // Мягкий отбойник за краем обочины (машина никогда не вылетит и не застрянет)
      const after = findNearestSegment(track, car.x, car.y, near.idx);
      const maxDist = track.cfg.roadHalfW + 42;
      if (after.dist > maxDist) {
        const pt = track.poly[after.idx];
        const dx = car.x - pt.x;
        const dy = car.y - pt.y;
        const d = after.dist || 1;
        car.x = pt.x + (dx / d) * maxDist;
        car.y = pt.y + (dy / d) * maxDist;
        car.vx *= 0.65;
        car.vy *= 0.65;
      }

      // Boost pads
      for (let i = 0; i < track.pads.length; i++) {
        const pad = track.pads[i];
        if (Math.hypot(car.x - pad.x, car.y - pad.y) < 34 && car.boostPadTimer <= 0.1) {
          car.boostPadTimer = 0.75;
          car.nitro = Math.min(100, car.nitro + 18);
          if (car.isHuman) Sound.invite();
        }
      }

      // Секторные чекпоинты и подсчёт кругов
      const N = track.N;
      const oldIdx = car.segIdx;
      const newIdx = after.idx;
      const frac = newIdx / N;
      if (car.checkpoint === 0 && frac >= 0.18 && frac < 0.45) car.checkpoint = 1;
      else if (car.checkpoint === 1 && frac >= 0.45 && frac < 0.72) car.checkpoint = 2;
      else if (car.checkpoint === 2 && frac >= 0.72) car.checkpoint = 3;

      if (oldIdx > N * 0.8 && newIdx < N * 0.2 && car.checkpoint >= 3 && !car.finished) {
        const lapMs = raceElapsedMs - car.lapStartMs;
        if (lapMs > 3000 && (!car.bestLapMs || lapMs < car.bestLapMs)) {
          car.bestLapMs = lapMs;
          if (car.isHuman && !isLocal2P) saveBestLap(shared.trackId, lapMs);
        }
        car.lapStartMs = raceElapsedMs;
        car.checkpoint = 0;
        if (car.lap >= shared.laps) {
          car.finished = true;
          car.finishMs = raceElapsedMs;
          if (car.isHuman) {
            Sound.win();
            if (isOnline) writeOnlineCar(true);
          }
        } else {
          car.lap += 1;
          if (car.isHuman) {
            Sound.rotate();
            showToast(`Круг ${car.lap} / ${shared.laps} • ${formatRaceMs(lapMs)}`, 'gold');
          }
        }
      }
      car.segIdx = newIdx;
      const progInLap = (newIdx > N * 0.85 && car.checkpoint === 0) ? 0 : newIdx;
      car.totalProgress = car.finished ? (shared.laps * N + (1000000 - (car.finishMs || 0)) * 0.001) : ((car.lap - 1) * N + progInLap);
    }

    function computeAiControl(car) {
      const N = track.N;
      const look = track.poly[(car.segIdx + 8) % N];
      const far = track.poly[(car.segIdx + 16) % N];
      const tx = look.x + look.nx * car.laneOffset;
      const ty = look.y + look.ny * car.laneOffset;
      const desired = Math.atan2(ty - car.y, tx - car.x);
      let diff = desired - car.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      // Лёгкий баланс сложности (rubber-banding)
      const human = getMyCar();
      const gap = human ? (car.totalProgress - human.totalProgress) : 0;
      const skill = Math.max(0.82, Math.min(1.06, car.aiSkill - gap * 0.0012));

      const curve = Math.abs(Math.atan2(far.ty, far.tx) - Math.atan2(look.ty, look.tx));
      const spd = Math.hypot(car.vx, car.vy);
      return {
        left: diff < -0.07,
        right: diff > 0.07,
        gas: !(curve > 0.65 && spd > car.spec.maxSpeed * 0.72 * skill),
        brake: curve > 0.85 && spd > car.spec.maxSpeed * 0.78 * skill,
        nitro: curve < 0.16 && car.nitro > 45 && spd < car.spec.maxSpeed * 1.1 * skill
      };
    }

    function readHumanControl(controlSet) {
      if (controlSet === 2) {
        return {
          left: keys.has('ArrowLeft'),
          right: keys.has('ArrowRight'),
          gas: keys.has('ArrowUp'),
          brake: keys.has('ArrowDown'),
          nitro: keys.has('Enter') || keys.has('ShiftRight') || keys.has('/')
        };
      }
      const kbLeft = keys.has('a') || keys.has('A') || keys.has('ф') || keys.has('Ф') || (!isLocal2P && keys.has('ArrowLeft'));
      const kbRight = keys.has('d') || keys.has('D') || keys.has('в') || keys.has('В') || (!isLocal2P && keys.has('ArrowRight'));
      const kbGas = keys.has('w') || keys.has('W') || keys.has('ц') || keys.has('Ц') || (!isLocal2P && keys.has('ArrowUp'));
      const kbBrake = keys.has('s') || keys.has('S') || keys.has('ы') || keys.has('Ы') || (!isLocal2P && keys.has('ArrowDown'));
      const kbNitro = keys.has('ShiftLeft') || (!isLocal2P && (keys.has(' ') || keys.has('ShiftRight')));
      return {
        left: kbLeft || touchCtrl.left,
        right: kbRight || touchCtrl.right,
        gas: kbGas || touchCtrl.gas || (autoGas && !kbBrake && !touchCtrl.brake),
        brake: kbBrake || touchCtrl.brake,
        nitro: kbNitro || touchCtrl.nitro
      };
    }

    function showFinishOverlay() {
      const sorted = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
      const winner = sorted[0];
      $('rc-ov-badge').textContent = winner && winner.isHuman ? 'Победа!' : 'Финиш';
      $('rc-ov-title').textContent = winner ? `Победитель: ${winner.name}` : 'Гонка завершена!';
      $('rc-ov-table').innerHTML = sorted.map((c, idx) => `
        <div class="flex items-center justify-between gap-2 bg-obsidian/80 border ${idx === 0 ? 'border-gold/60' : 'border-gold/15'} rounded-xl px-3 py-2 text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-mono font-bold text-gold w-5">${idx + 1}.</span>
            <span class="w-3 h-3 rounded-full shrink-0" style="background:${c.color}"></span>
            <span class="text-ivory font-semibold truncate">${escapeHtml(c.name)}</span>
          </div>
          <div class="font-mono text-muted shrink-0">${c.finished ? formatRaceMs(c.finishMs) : `Круг ${c.lap}/${shared.laps}`}</div>
        </div>
      `).join('');
      $('rc-overlay').classList.remove('hidden');
    }

    function step(dt) {
      const cDt = Math.min(dt, 0.033);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * cDt; p.y += p.vy * cDt; p.life -= cDt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      if (localPhase === 'countdown') {
        countdownSec -= cDt;
        const ceilS = Math.ceil(countdownSec);
        if (ceilS < lastBeepSec && ceilS >= 1) {
          lastBeepSec = ceilS;
          Sound.click();
        }
        if (countdownSec <= 0) {
          localPhase = 'racing';
          Sound.win();
          showToast('🚦 СТАРТ!', 'gold');
        }
      } else if (localPhase === 'racing') {
        raceElapsedMs += cDt * 1000;
        for (let i = 0; i < cars.length; i++) {
          const car = cars[i];
          if (car.isRemote) {
            // Плавная интерполяция онлайн-соперника
            car.x += (car.rx - car.x) * Math.min(1, cDt * 12);
            car.y += (car.ry - car.y) * Math.min(1, cDt * 12);
            let ad = car.rAngle - car.angle;
            while (ad > Math.PI) ad -= Math.PI * 2;
            while (ad < -Math.PI) ad += Math.PI * 2;
            car.angle += ad * Math.min(1, cDt * 14);
            continue;
          }
          const ctrl = car.finished
            ? { left: false, right: false, gas: false, brake: true, nitro: false }
            : (car.isAi ? computeAiControl(car) : readHumanControl(car.controlSet));
          stepCarPhysics(car, ctrl, cDt);
        }

        // Мягкие столкновения между локальными машинами (в соло и 2P)
        if (!isOnline) {
          for (let i = 0; i < cars.length; i++) {
            for (let j = i + 1; j < cars.length; j++) {
              const a = cars[i], b = cars[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 0.1 && dist < 24) {
                const nx = dx / dist, ny = dy / dist;
                const push = (24 - dist) * 0.5;
                a.x -= nx * push; a.y -= ny * push;
                b.x += nx * push; b.y += ny * push;
                const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                if (rel < 0) {
                  const imp = -rel * 0.55;
                  a.vx -= nx * imp; a.vy -= ny * imp;
                  b.vx += nx * imp; b.vy += ny * imp;
                }
              }
            }
          }
        }

        if (isOnline) writeOnlineCar(false);

        const allHumansDone = cars.filter((c) => c.isHuman || (isOnline && c.isRemote)).every((c) => c.finished);
        const soloHumanDone = !isOnline && !isLocal2P && getMyCar()?.finished;
        if (allHumansDone || soloHumanDone) {
          localPhase = 'finished';
          showFinishOverlay();
        }
      }

      // Камера: в 2P на одном экране показываем всю трассу, в 1P/онлайн — плавно следим за своей машиной
      if (isLocal2P) {
        camera.x = WORLD_W / 2;
        camera.y = WORLD_H / 2;
        camera.zoom = Math.min(CANVAS_W / WORLD_W, CANVAS_H / WORLD_H) * 0.98;
      } else {
        const me = getMyCar();
        if (me) {
          const lookX = me.x + me.vx * 0.28;
          const lookY = me.y + me.vy * 0.28;
          camera.x += (lookX - camera.x) * Math.min(1, cDt * 6);
          camera.y += (lookY - camera.y) * Math.min(1, cDt * 6);
          camera.zoom = 0.95;
        }
      }

      // Обновление HUD
      const me = getMyCar();
      if (me) {
        const ranked = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
        const pos = ranked.findIndex((c) => c.id === me.id) + 1;
        $('rc-hud-pos').textContent = `${pos}/${cars.length}`;
        $('rc-hud-lap').textContent = `Круг ${Math.min(shared.laps, me.lap)}/${shared.laps}`;
        $('rc-hud-speed').textContent = `${Math.round(Math.hypot(me.vx, me.vy) * 0.62)} км/ч`;
      }
    }

    function drawCar(car) {
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);
      // Тень
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.roundRect(-16, -9, 34, 21, 6); ctx.fill();
      // Свет фар
      const hl = ctx.createLinearGradient(14, 0, 68, 0);
      hl.addColorStop(0, 'rgba(254, 249, 195, 0.26)');
      hl.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = hl;
      ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(68, -22); ctx.lineTo(68, 22); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
      // Колёса
      ctx.fillStyle = '#09090B';
      [[-11, -11], [-11, 7], [7, -11], [7, 7]].forEach(([wx, wy]) => ctx.fillRect(wx, wy, 7, 4));
      // Кузов
      ctx.fillStyle = car.color;
      ctx.strokeStyle = '#0D0B14';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(-16, -9.5, 32, 19, 6); ctx.fill(); ctx.stroke();
      // Гоночная полоса
      ctx.fillStyle = car.stripe;
      ctx.fillRect(-14, -2.2, 28, 4.4);
      // Стекло кабины
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.roundRect(-4, -6.5, 11, 13, 3); ctx.fill();
      // Стоп-сигналы
      if (car.braking) {
        ctx.fillStyle = '#FB7185';
        ctx.fillRect(-17, -7, 2.5, 4);
        ctx.fillRect(-17, 3, 2.5, 4);
      }
      ctx.restore();

      // Подпись имени над машиной
      ctx.save();
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(13, 11, 20, 0.72)';
      ctx.fillRect(car.x - 36, car.y - 30, 72, 15);
      ctx.fillStyle = car.isHuman ? '#FEF08A' : '#E2E8F0';
      ctx.fillText(car.name.slice(0, 11), car.x, car.y - 19);
      ctx.restore();
    }

    function render() {
      const { cfg, poly, N, pads, props } = track;
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      // Декор вокруг трассы
      props.forEach((pr) => {
        ctx.fillStyle = pr.kind === 'tree' ? 'rgba(34, 85, 58, 0.65)' : 'rgba(250, 204, 21, 0.14)';
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
      });

      const strokeClosedTrack = (width, style, dash = []) => {
        ctx.save();
        ctx.strokeStyle = style;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < N; i++) ctx.lineTo(poly[i].x, poly[i].y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      };

      // Поребрик (красно-белый / золото-белый) + асфальт + осевая линия
      strokeClosedTrack(cfg.roadHalfW * 2 + 16, cfg.curbB);
      strokeClosedTrack(cfg.roadHalfW * 2 + 16, cfg.curbA, [22, 22]);
      strokeClosedTrack(cfg.roadHalfW * 2, cfg.asphalt);
      strokeClosedTrack(2.5, 'rgba(243, 239, 230, 0.22)', [18, 22]);

      // Стартовая клетчатая линия
      const sp0 = poly[0];
      ctx.save();
      ctx.translate(sp0.x, sp0.y);
      ctx.rotate(sp0.angle);
      const rows = 8;
      const cellH = (cfg.roadHalfW * 2) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#111827';
          ctx.fillRect(-8 + c * 8, -cfg.roadHalfW + r * cellH, 8, cellH);
        }
      }
      ctx.restore();

      // Ускорительные панели
      pads.forEach((pad) => {
        ctx.save();
        ctx.translate(pad.x, pad.y);
        ctx.rotate(pad.angle);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(-16, -18, 32, 36);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        for (let k = -8; k <= 8; k += 8) {
          ctx.beginPath(); ctx.moveTo(k - 5, -10); ctx.lineTo(k + 5, 0); ctx.lineTo(k - 5, 10); ctx.stroke();
        }
        ctx.restore();
      });

      // Следы дрифта
      ctx.fillStyle = 'rgba(10, 10, 14, 0.45)';
      skids.forEach((s) => { ctx.fillRect(s.x - 2, s.y - 2, 4, 4); });

      // Частицы дыма/нитро
      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Болиды
      cars.forEach(drawCar);
      ctx.restore();

      // Экранный HUD: шкала нитро + мини-карта + обратный отсчёт
      const me = getMyCar();
      if (me) {
        ctx.save();
        ctx.fillStyle = 'rgba(13, 11, 20, 0.78)';
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(14, CANVAS_H - 36, 154, 22, 8); ctx.fill(); ctx.stroke();
        const ng = ctx.createLinearGradient(18, 0, 164, 0);
        ng.addColorStop(0, '#D4AF37'); ng.addColorStop(1, '#38BDF8');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.roundRect(18, CANVAS_H - 32, Math.max(0, (me.nitro / 100) * 146), 14, 5); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText('⚡ НИТРО', 24, CANVAS_H - 21.5);
        ctx.restore();
      }

      // Мини-карта (справа вверху)
      const mmW = 148, mmH = 92, mmX = CANVAS_W - mmW - 14, mmY = 14;
      ctx.save();
      ctx.fillStyle = 'rgba(13, 11, 20, 0.78)';
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(mmX, mmY, mmW, mmH, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.45)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const mx = mmX + (poly[i].x / WORLD_W) * mmW;
        const my = mmY + (poly[i].y / WORLD_H) * mmH;
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      }
      ctx.closePath();
      ctx.stroke();
      cars.forEach((c) => {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(mmX + (c.x / WORLD_W) * mmW, mmY + (c.y / WORLD_H) * mmH, c.isHuman ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Обратный отсчёт или ожидание старта в онлайне
      if (localPhase === 'lobby') {
        ctx.save();
        ctx.fillStyle = 'rgba(13, 11, 20, 0.66)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 28px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(myRole === 'host' ? 'Выберите трассу и нажмите «🚦 Старт гонки»' : 'Ждём, пока организатор запустит заезд…', CANVAS_W / 2, CANVAS_H / 2);
        ctx.restore();
      } else if (localPhase === 'countdown') {
        const num = Math.max(1, Math.ceil(countdownSec));
        ctx.save();
        ctx.fillStyle = 'rgba(13, 11, 20, 0.45)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = num === 1 ? '#4ADE80' : '#FACC15';
        ctx.font = 'bold 92px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), CANVAS_W / 2, CANVAS_H / 2);
        ctx.restore();
      }
    }

    function loop(now) {
      if (destroyed) return;
      const dt = Math.max(0.001, (now - lastTime) / 1000);
      lastTime = now;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    // Привязка кнопок и событий
    mountEl.querySelectorAll('[data-rc-track]').forEach((b) => {
      b.onclick = () => {
        Sound.click();
        pushRoomConfig({ trackId: b.dataset.rcTrack, phase: isOnline ? 'lobby' : 'racing', round: (shared.round || 1) + 1 });
      };
    });
    mountEl.querySelectorAll('[data-rc-laps]').forEach((b) => {
      b.onclick = () => {
        Sound.click();
        pushRoomConfig({ laps: Number(b.dataset.rcLaps), phase: isOnline ? 'lobby' : 'racing', round: (shared.round || 1) + 1 });
      };
    });
    mountEl.querySelectorAll('[data-rc-car]').forEach((b) => {
      b.onclick = () => {
        Sound.click();
        myCarId = b.dataset.rcCar;
        try { localStorage.setItem('dv_race_car', myCarId); } catch (_) {}
        if (isOnline) {
          pushRoomConfig({ [myRole === 'host' ? 'hostCar' : 'guestCar']: myCarId });
        } else {
          startLocalCountdown();
        }
        updateRacingUI();
      };
    });
    const agBtn = $('rc-autogas-btn');
    if (agBtn) {
      agBtn.onclick = () => { Sound.click(); autoGas = !autoGas; updateRacingUI(); };
    }
    const triggerStart = () => {
      Sound.click();
      $('rc-overlay').classList.add('hidden');
      if (isOnline) {
        if (myRole !== 'host') return;
        pushRoomConfig({ phase: 'racing', round: (shared.round || 1) + 1 });
      } else {
        startLocalCountdown();
      }
    };
    $('rc-start-btn').onclick = triggerStart;
    $('rc-ov-again').onclick = triggerStart;

    // Touch controls
    mountEl.querySelectorAll('[data-rc-touch]').forEach((btn) => {
      const k = btn.dataset.rcTouch;
      const on = (e) => { e.preventDefault(); touchCtrl[k] = true; };
      const off = () => { touchCtrl[k] = false; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });

    const onKeyDown = (e) => {
      if (destroyed || State.currentView !== 'game') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      keys.add(e.key);
      keys.add(e.code);
      if ((e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') && !isOnline) {
        triggerStart();
      }
    };
    const onKeyUp = (e) => { keys.delete(e.key); keys.delete(e.code); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Онлайн-обновления комнаты
    if (isOnline) {
      State.onRoomUpdate = (r) => {
        if (!r) return;
        if (r.stateJson) {
          try {
            const ns = { ...starter(), ...JSON.parse(r.stateJson) };
            const changedSetup = ns.trackId !== shared.trackId || ns.laps !== shared.laps;
            const startedNew = ns.phase === 'racing' && (ns.round !== activeRound || localPhase === 'lobby');
            shared = ns;
            if (startedNew) {
              activeRound = ns.round || 1;
              $('rc-overlay').classList.add('hidden');
              startLocalCountdown();
            } else if (changedSetup && ns.phase === 'lobby') {
              localPhase = 'lobby';
              buildCarsGrid();
              updateRacingUI();
            }
          } catch (_) {}
        }
        const oppRaw = myRole === 'host' ? r.guestData : r.hostData;
        if (oppRaw) {
          try {
            const d = JSON.parse(oppRaw);
            const opp = cars.find((c) => c.isRemote);
            if (opp && d && d.round === activeRound && typeof d.x === 'number') {
              opp.rx = d.x; opp.ry = d.y; opp.rAngle = d.angle || opp.rAngle;
              opp.lap = d.lap || opp.lap;
              opp.totalProgress = d.totalProgress || opp.totalProgress;
              opp.boosting = !!d.boosting;
              opp.drifting = !!d.drifting;
              opp.finished = !!d.finished;
              opp.finishMs = d.finishMs || opp.finishMs;
              opp.bestLapMs = d.bestLapMs || opp.bestLapMs;
            }
          } catch (_) {}
        }
      };
    }

    buildCarsGrid();
    updateRacingUI();
    if (!isOnline) startLocalCountdown();
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);

    State.activeGameCleanup = () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  root.DuelRacing = {
    init(appCtx) { ctxRef = appCtx; },
    starter,
    mount
  };
})(window);