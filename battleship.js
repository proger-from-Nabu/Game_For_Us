/* Морской бой — модуль Дуэльного клуба (Pointer Events + Drag & Drop) */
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
  const buildInitialGameState = (...a) => ctxRef.buildInitialGameState(...a);

    /* =====================================================================
       GAME 2: МОРСКОЙ БОЙ (UPGRADED SETUP: ROTATE, REPOSITION, DRAG & DROP)
       ===================================================================== */
    function mountBattleshipGame(mount, { isOnline, myRole, room, oppNick }) {
      const FLEET_TEMPLATE = [
        { id: 0, len: 4, name: 'Линкор (4)' },
        { id: 1, len: 3, name: 'Крейсер (3)' },
        { id: 2, len: 3, name: 'Крейсер (3)' },
        { id: 3, len: 2, name: 'Эсминец (2)' },
        { id: 4, len: 2, name: 'Эсминец (2)' },
        { id: 5, len: 2, name: 'Эсминец (2)' },
        { id: 6, len: 1, name: 'Катер (1)' },
        { id: 7, len: 1, name: 'Катер (1)' },
        { id: 8, len: 1, name: 'Катер (1)' },
        { id: 9, len: 1, name: 'Катер (1)' },
      ];
      const COLS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];

      let gs = isOnline ? JSON.parse(room.stateJson) : buildInitialGameState('battleship');

      // Ensure ships always have id/r/c/dir metadata
      function normalizeShips(raw) {
        return (raw || []).map((s, idx) => {
          const r = s.r ?? s.cells[0][0];
          const c = s.c ?? s.cells[0][1];
          const dir = s.dir ?? (s.cells.length > 1 && s.cells[1][0] !== s.cells[0][0] ? 'V' : 'H');
          return { id: s.id ?? idx, len: s.len ?? s.cells.length, r, c, dir, cells: s.cells };
        });
      }

      let myShips = normalizeShips(myRole === 'host' ? gs.hostShips : gs.guestShips);
      let dockDir = 'H'; // Orientation for ships taken from dock
      let selectedDockId = null; // Currently chosen unplaced ship id
      let picked = null; // { id, len, dir, origShip } when an already-placed ship is selected/lifted
      let dragCandidate = null; // { ship, startR, startC } before pointer leaves start cell
      let isDragging = false;
      let hoverCell = null; // [r, c] | null
      let flashErrorCells = new Set();
      let flashTimer = null;
      let aiTimer = null;
      let aiTargets = [];

      function getUnplacedShips() {
        const placedIds = new Set(myShips.map((s) => s.id));
        if (picked) placedIds.add(picked.id);
        return FLEET_TEMPLATE.filter((t) => !placedIds.has(t.id));
      }

      function getActiveDockShip() {
        const unplaced = getUnplacedShips();
        if (unplaced.length === 0) return null;
        const found = unplaced.find((s) => s.id === selectedDockId);
        if (found) return found;
        selectedDockId = unplaced[0].id;
        return unplaced[0];
      }

      function canPlaceShip(ships, r, c, len, dir) {
        const occupied = new Set();
        ships.forEach((s) => {
          s.cells.forEach(([sr, sc]) => {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                occupied.add(`${sr + dr},${sc + dc}`);
              }
            }
          });
        });
        const newCells = [];
        for (let i = 0; i < len; i++) {
          const nr = dir === 'V' ? r + i : r;
          const nc = dir === 'H' ? c + i : c;
          if (nr < 0 || nr >= 10 || nc < 0 || nc >= 10) return null;
          if (occupied.has(`${nr},${nc}`)) return null;
          newCells.push([nr, nc]);
        }
        return newCells;
      }

      // Smart in-place 90-degree rotation with 1-3 cell wall-kick near borders
      function tryRotateInPlace(ship, otherShips) {
        const nd = ship.dir === 'H' ? 'V' : 'H';
        const offsets = [0, -1, 1, -2, 2, -3, 3];
        for (const off of offsets) {
          const tr = nd === 'V' ? ship.r + off : ship.r;
          const tc = nd === 'H' ? ship.c + off : ship.c;
          const cells = canPlaceShip(otherShips, tr, tc, ship.len, nd);
          if (cells) {
            return { ...ship, r: tr, c: tc, dir: nd, cells };
          }
        }
        // Secondary diagonal nudges if corner-tight
        for (const dr of [-1, 1]) {
          for (const dc of [-1, 1]) {
            const cells = canPlaceShip(otherShips, ship.r + dr, ship.c + dc, ship.len, nd);
            if (cells) {
              return { ...ship, r: ship.r + dr, c: ship.c + dc, dir: nd, cells };
            }
          }
        }
        return null;
      }

      function triggerErrorFlash(cells) {
        flashErrorCells = new Set(cells.map(([r, c]) => `${r},${c}`));
        updateSetupGridVisuals();
        if (flashTimer) clearTimeout(flashTimer);
        flashTimer = setTimeout(() => {
          flashErrorCells.clear();
          updateSetupGridVisuals();
        }, 720);
      }

      function autoPlaceFleet() {
        for (let attempt = 0; attempt < 60; attempt++) {
          const ships = [];
          let ok = true;
          for (const tpl of FLEET_TEMPLATE) {
            let placed = false;
            for (let tries = 0; tries < 120; tries++) {
              const dir = Math.random() < 0.5 ? 'H' : 'V';
              const r = Math.floor(Math.random() * 10);
              const c = Math.floor(Math.random() * 10);
              const cells = canPlaceShip(ships, r, c, tpl.len, dir);
              if (cells) {
                ships.push({ id: tpl.id, len: tpl.len, r, c, dir, cells });
                placed = true;
                break;
              }
            }
            if (!placed) { ok = false; break; }
          }
          if (ok) return ships;
        }
        return [];
      }

      function computeBoardView(ships, shots) {
        const shotSet = new Set(shots.map(([r, c]) => `${r},${c}`));
        const shipCellMap = new Map();
        ships.forEach((s, idx) => s.cells.forEach(([r, c]) => shipCellMap.set(`${r},${c}`, idx)));

        const sunkShipIds = new Set();
        const haloSet = new Set();

        ships.forEach((s, idx) => {
          const allHit = s.cells.every(([r, c]) => shotSet.has(`${r},${c}`));
          if (allHit) {
            sunkShipIds.add(idx);
            s.cells.forEach(([r, c]) => {
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  const nr = r + dr, nc = c + dc;
                  if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10 && !shipCellMap.has(`${nr},${nc}`)) {
                    haloSet.add(`${nr},${nc}`);
                  }
                }
              }
            });
          }
        });
        return { shotSet, shipCellMap, sunkShipIds, haloSet };
      }

      async function pushBattleshipState() {
        if (isOnline && State.activeRoomCode) {
          await DB.updateDocData('rooms', State.activeRoomCode, {
            stateJson: JSON.stringify(gs),
            updatedAt: Date.now()
          });
        } else {
          render();
        }
      }

      // Fast in-place visual update of setup 10x10 cells (keeps Drag & Drop buttery smooth!)
      function updateSetupGridVisuals() {
        const grid = $('bs-setup-grid');
        if (!grid) return;

        const shipByCell = new Map();
        myShips.forEach((s) => s.cells.forEach(([r, c]) => shipByCell.set(`${r},${c}`, s)));

        const origGhostSet = new Set();
        if (picked && picked.origShip) {
          picked.origShip.cells.forEach(([r, c]) => origGhostSet.add(`${r},${c}`));
        }

        // Compute live preview for either lifted ship or active dock ship
        const previewSet = new Set();
        let previewValid = false;
        const activeTarget = picked || (!isDragging ? getActiveDockShip() : null);
        const activeDir = picked ? picked.dir : dockDir;

        if (activeTarget && hoverCell) {
          const validCells = canPlaceShip(myShips, hoverCell[0], hoverCell[1], activeTarget.len, activeDir);
          if (validCells) {
            previewValid = true;
            validCells.forEach(([r, c]) => previewSet.add(`${r},${c}`));
          } else {
            for (let i = 0; i < activeTarget.len; i++) {
              const nr = activeDir === 'V' ? hoverCell[0] + i : hoverCell[0];
              const nc = activeDir === 'H' ? hoverCell[1] + i : hoverCell[1];
              if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10) previewSet.add(`${nr},${nc}`);
            }
          }
        }

        grid.querySelectorAll('[data-bs-setup-cell]').forEach((cell) => {
          const key = cell.dataset.bsSetupCell;
          const placedShip = shipByCell.get(key);
          const isGhost = origGhostSet.has(key);
          const isPrev = previewSet.has(key);
          const isFlash = flashErrorCells.has(key);

          let cls = 'bs-cell flex items-center justify-center ';
          let inner = '';

          if (isFlash) {
            cls += 'bs-flash-err border-2';
            inner = `<span class="text-white text-[10px] font-bold">!</span>`;
          } else if (isPrev) {
            cls += previewValid
              ? 'bg-emerald-500/50 border-2 border-emerald-300 shadow-inner cursor-pointer'
              : 'bg-red-600/55 border-2 border-red-400 cursor-not-allowed';
          } else if (placedShip) {
            cls += 'bg-gold/35 border border-gold/80 hover:bg-gold/50 cursor-grab active:cursor-grabbing';
            inner = `<span class="w-2 h-2 rounded-sm bg-gold/90"></span>`;
          } else if (isGhost) {
            cls += 'bg-gold/15 border-2 border-dashed border-gold animate-pulse cursor-pointer';
          } else {
            cls += 'bg-obsidian/80 border border-gold/15 hover:border-gold/45 cursor-pointer';
          }
          cell.className = cls;
          cell.innerHTML = inner;
        });

        // Update Orientation & Selected Controls without rebuilding grid
        const orientBadge = $('bs-orient-badge');
        if (orientBadge) {
          const d = picked ? picked.dir : dockDir;
          orientBadge.textContent = d === 'H' ? 'Горизонтально →' : 'Вертикально ↓';
        }
        const statusHeading = $('bs-setup-heading');
        if (statusHeading) {
          if (picked) {
            const name = FLEET_TEMPLATE.find((t) => t.id === picked.id)?.name || `Корабль (${picked.len})`;
            statusHeading.innerHTML = `<span class="text-gold">Взят корабль:</span> ${escapeHtml(name)} — кликните по полю или нажмите R`;
          } else {
            const nxt = getActiveDockShip();
            statusHeading.textContent = nxt ? `Разместите: ${nxt.name}` : 'Все 10 кораблей расставлены — можно поправить или начать бой!';
          }
        }
        const btnRotSel = $('bs-rotate-selected');
        if (btnRotSel) btnRotSel.disabled = !picked;
        const btnRemoveDock = $('bs-remove-dock');
        if (btnRemoveDock) btnRemoveDock.disabled = !picked;
        const btnReady = $('bs-ready');
        if (btnReady) btnReady.disabled = myShips.length < 10 || !!picked;
        const countEl = $('bs-placed-count');
        if (countEl) countEl.textContent = `${myShips.length} / 10 кораблей`;
      }

      function rotateCurrentOrientation() {
        Sound.rotate();
        if (picked) {
          picked.dir = picked.dir === 'H' ? 'V' : 'H';
        } else {
          dockDir = dockDir === 'H' ? 'V' : 'H';
        }
        updateSetupGridVisuals();
      }

      function rotateSelectedInPlace() {
        if (!picked || !picked.origShip) return;
        const rotated = tryRotateInPlace(picked.origShip, myShips);
        if (rotated) {
          Sound.rotate();
          picked.dir = rotated.dir;
          picked.origShip = rotated;
          // Place it rotated right back in place so user immediately sees it rotated on the field!
          myShips.push(rotated);
          picked = null;
          isDragging = false;
          renderSetupView();
          showToast('Корабль повёрнут на месте!', 'gold');
        } else {
          Sound.miss();
          // Keep picked rotated in hand so user can place it elsewhere, and flash origin
          picked.dir = picked.dir === 'H' ? 'V' : 'H';
          triggerErrorFlash(picked.origShip.cells);
          showToast('На старом месте тесно — выберите свободную клетку для повёрнутого корабля!', 'error');
        }
      }

      function returnSelectedToDock() {
        if (!picked) return;
        Sound.click();
        selectedDockId = picked.id;
        picked = null;
        isDragging = false;
        renderSetupView();
      }

      function cancelPickedShip() {
        if (!picked) return;
        Sound.click();
        if (picked.origShip) myShips.push(picked.origShip);
        picked = null;
        isDragging = false;
        renderSetupView();
      }

      function renderSetupView() {
        const myReady = myRole === 'host' ? gs.hostReady : gs.guestReady;
        const oppReady = myRole === 'host' ? gs.guestReady : gs.hostReady;
        const unplaced = getUnplacedShips();
        const activeDock = getActiveDockShip();
        const curDir = picked ? picked.dir : dockDir;

        let gridCellsHtml = `<div id="bs-setup-grid" class="bs-grid"><div></div>`;
        COLS.forEach((ch) => {
          gridCellsHtml += `<div class="text-[10px] text-muted text-center font-mono pb-0.5">${ch}</div>`;
        });
        for (let r = 0; r < 10; r++) {
          gridCellsHtml += `<div class="text-[10px] text-muted flex items-center justify-center font-mono">${r + 1}</div>`;
          for (let c = 0; c < 10; c++) {
            gridCellsHtml += `<button type="button" data-bs-setup-cell="${r},${c}" data-r="${r}" data-c="${c}" class="bs-cell"></button>`;
          }
        }
        gridCellsHtml += `</div>`;

        mount.innerHTML = `
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Left: 10x10 Board & Unplaced Dock -->
            <div class="lg:col-span-7 luxury-card rounded-2xl p-4 sm:p-6 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="font-serif text-2xl font-bold text-ivory">Расстановка флота</h3>
                  <p id="bs-setup-heading" class="text-xs text-muted mt-0.5"></p>
                </div>
                <span id="bs-placed-count" class="text-xs text-gold font-mono bg-obsidian/80 border border-gold/25 rounded-lg px-2.5 py-1">${myShips.length} / 10 кораблей</span>
              </div>

              <div class="max-w-md mx-auto">
                ${gridCellsHtml}
              </div>

              <!-- Unplaced Ships Dock -->
              ${!myReady ? `
              <div class="bg-obsidian/65 border border-gold/20 rounded-xl p-3.5">
                <div class="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted mb-2">
                  <span>Док кораблей (выберите корабль для установки)</span>
                  <span class="text-gold">${unplaced.length} осталось</span>
                </div>
                ${unplaced.length === 0
                  ? `<div class="text-xs text-emerald-300">Все корабли на поле! Кликните ЛКМ по любому кораблю на поле, чтобы переставить его, или ПКМ — чтобы повернуть на месте.</div>`
                  : `<div class="flex flex-wrap gap-2">
                      ${unplaced.map((s) => {
                        const sel = !picked && activeDock && activeDock.id === s.id;
                        return `
                          <button type="button" data-bs-dock="${s.id}" class="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all ${sel ? 'bg-gold/25 border border-gold text-goldlight font-semibold' : 'bg-slatecard border border-gold/20 text-muted hover:text-ivory'}">
                            <span>${escapeHtml(s.name)}</span>
                            <span class="flex gap-0.5">${Array(s.len).fill('<span class="w-2 h-2 rounded-[2px] bg-gold"></span>').join('')}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>`
                }
              </div>
              ` : ''}
            </div>

            <!-- Right: Explicit Control Panel & Hotkey Cheat-Sheet -->
            <div class="lg:col-span-5 luxury-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] uppercase tracking-[0.2em] text-gold font-semibold">Управление расстановкой</span>
                <span id="bs-orient-badge" class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-gold/15 border border-gold/35 text-goldlight">
                  ${curDir === 'H' ? 'Горизонтально →' : 'Вертикально ↓'}
                </span>
              </div>

              ${!myReady ? `
              <div class="space-y-2.5">
                <button id="bs-rotate" type="button" class="outline-gold-btn w-full py-3 px-4 rounded-xl text-xs font-semibold flex items-center justify-between">
                  <span>↻ Повернуть корабль</span>
                  <span class="font-mono text-[11px] text-gold bg-obsidian/80 px-2 py-0.5 rounded">R / Пробел</span>
                </button>

                <button id="bs-rotate-selected" type="button" ${!picked ? 'disabled' : ''} class="outline-gold-btn w-full py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-between disabled:opacity-40 disabled:cursor-not-allowed">
                  <span>⟳ Повернуть выбранный на месте</span>
                  <span class="font-mono text-[11px] text-gold bg-obsidian/80 px-2 py-0.5 rounded">R</span>
                </button>

                <button id="bs-remove-dock" type="button" ${!picked ? 'disabled' : ''} class="outline-gold-btn w-full py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-between disabled:opacity-40 disabled:cursor-not-allowed">
                  <span>↩ Убрать выбранный в док</span>
                  <span class="font-mono text-[11px] text-gold bg-obsidian/80 px-2 py-0.5 rounded">Del</span>
                </button>

                <div class="grid grid-cols-2 gap-2 pt-1">
                  <button id="bs-auto" type="button" class="outline-gold-btn py-2.5 px-3 rounded-xl text-xs">
                    ✦ Авторасстановка
                  </button>
                  <button id="bs-clear" type="button" class="outline-gold-btn py-2.5 px-3 rounded-xl text-xs">
                    ✕ Очистить поле
                  </button>
                </div>

                <button id="bs-ready" type="button" ${myShips.length < 10 || !!picked ? 'disabled' : ''} class="gold-btn w-full py-3.5 rounded-xl text-xs uppercase tracking-wider mt-1">
                  Готов к бою!
                </button>
              </div>

              <!-- Hotkey & Gesture Legend -->
              <div class="bg-obsidian/75 border border-gold/20 rounded-xl p-3.5 space-y-1.5 text-[11px] text-muted leading-relaxed">
                <div class="text-gold font-semibold uppercase tracking-wider text-[10px] mb-1">Памятка управления</div>
                <div>• <strong class="text-ivory">R или Пробел</strong> — повернуть корабль на 90°</div>
                <div>• <strong class="text-ivory">ПКМ (правый клик)</strong> — мгновенно повернуть корабль прямо на поле или в руках</div>
                <div>• <strong class="text-ivory">ЛКМ по стоящему кораблю</strong> — выбрать / взять его для переноса или поворота</div>
                <div>• <strong class="text-ivory">Drag &amp; Drop</strong> — зажмите ЛКМ на корабле и перетащите на новое место (R вращает в полёте!)</div>
                <div>• <strong class="text-ivory">Del / Backspace</strong> — убрать выбранный в док • <strong class="text-ivory">Esc</strong> — отменить перенос</div>
              </div>
              ` : `
              <div class="bg-obsidian/70 border border-gold/25 rounded-xl p-4 text-sm text-ivory text-center">
                ${oppReady ? 'Запуск сражения...' : `Флот готов! Ожидание готовности игрока ${escapeHtml(oppNick)}...`}
              </div>
              `}
            </div>
          </div>
        `;

        if (myReady) {
          updateSetupGridVisuals();
          return;
        }

        // Wire control buttons
        $('bs-rotate').onclick = rotateCurrentOrientation;
        $('bs-rotate-selected').onclick = rotateSelectedInPlace;
        $('bs-remove-dock').onclick = returnSelectedToDock;
        $('bs-auto').onclick = () => {
          Sound.click();
          picked = null;
          isDragging = false;
          myShips = autoPlaceFleet();
          renderSetupView();
        };
        $('bs-clear').onclick = () => {
          Sound.click();
          picked = null;
          isDragging = false;
          myShips = [];
          selectedDockId = 0;
          renderSetupView();
        };
        $('bs-ready').onclick = async () => {
          if (myShips.length < 10 || picked) return;
          Sound.click();
          if (myRole === 'host') {
            gs.hostShips = myShips;
            gs.hostReady = true;
          } else {
            gs.guestShips = myShips;
            gs.guestReady = true;
          }
          if (!isOnline) {
            gs.guestShips = autoPlaceFleet();
            gs.guestReady = true;
            gs.phase = 'battle';
            gs.turn = 'host';
          } else if (gs.hostReady && gs.guestReady) {
            gs.phase = 'battle';
            gs.turn = 'host';
          }
          await pushBattleshipState();
        };

        // Dock ship buttons
        mount.querySelectorAll('[data-bs-dock]').forEach((b) => {
          b.onclick = () => {
            Sound.click();
            if (picked && picked.origShip) myShips.push(picked.origShip);
            picked = null;
            selectedDockId = Number(b.dataset.bsDock);
            renderSetupView();
          };
        });

        // Unified Pointer Events on Grid (works on mobile touch + desktop mouse!)
        const gridEl = $('bs-setup-grid');
        let activePointerId = null;

        function cellAtPoint(clientX, clientY) {
          const el = document.elementFromPoint(clientX, clientY);
          const cell = el && el.closest ? el.closest('[data-bs-setup-cell]') : null;
          if (!cell || !gridEl.contains(cell)) return null;
          return [Number(cell.dataset.r), Number(cell.dataset.c)];
        }

        gridEl.addEventListener('pointerleave', (e) => {
          if (activePointerId !== null || e.pointerType === 'touch') return;
          hoverCell = null;
          updateSetupGridVisuals();
        });

        gridEl.addEventListener('pointerdown', (e) => {
          if (e.isPrimary === false) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const pos = cellAtPoint(e.clientX, e.clientY);
          if (!pos) return;
          e.preventDefault();
          const [r, c] = pos;
          hoverCell = [r, c];

          // If a lifted ship is already selected, tap/click places it
          if (picked) {
            const cells = canPlaceShip(myShips, r, c, picked.len, picked.dir);
            if (cells) {
              Sound.click();
              myShips.push({ id: picked.id, len: picked.len, r, c, dir: picked.dir, cells });
              picked = null;
              isDragging = false;
              renderSetupView();
            } else {
              Sound.miss();
              showToast('Нельзя поставить сюда — корабли не должны касаться друг друга', 'error');
            }
            return;
          }

          // Touching/clicking an already-placed ship starts potential select or drag
          const hitShip = myShips.find((s) => s.cells.some(([sr, sc]) => sr === r && sc === c));
          if (hitShip) {
            activePointerId = e.pointerId;
            try { gridEl.setPointerCapture(e.pointerId); } catch (_) {}
            dragCandidate = { ship: hitShip, startR: r, startC: c };
            updateSetupGridVisuals();
            return;
          }

          // Otherwise place active dock ship
          const dockShip = getActiveDockShip();
          if (!dockShip) return;
          const cells = canPlaceShip(myShips, r, c, dockShip.len, dockDir);
          if (cells) {
            Sound.click();
            myShips.push({ id: dockShip.id, len: dockShip.len, r, c, dir: dockDir, cells });
            renderSetupView();
          } else {
            Sound.miss();
            showToast('Здесь нельзя разместить корабль', 'error');
          }
        });

        gridEl.addEventListener('pointermove', (e) => {
          if (activePointerId !== null && e.pointerId !== activePointerId) return;
          const pos = cellAtPoint(e.clientX, e.clientY);
          if (!pos) {
            if (hoverCell !== null) {
              hoverCell = null;
              updateSetupGridVisuals();
            }
            return;
          }
          const [r, c] = pos;
          if (hoverCell && hoverCell[0] === r && hoverCell[1] === c && !dragCandidate) return;
          hoverCell = [r, c];
          if (dragCandidate && (r !== dragCandidate.startR || c !== dragCandidate.startC)) {
            const s = dragCandidate.ship;
            myShips = myShips.filter((x) => x.id !== s.id);
            picked = { id: s.id, len: s.len, dir: s.dir, origShip: s };
            isDragging = true;
            dragCandidate = null;
          }
          updateSetupGridVisuals();
        });

        const completePointer = (e) => {
          if (activePointerId === null || e.pointerId !== activePointerId) return;
          activePointerId = null;
          try { gridEl.releasePointerCapture(e.pointerId); } catch (_) {}

          if (isDragging && picked) {
            const dropPos = cellAtPoint(e.clientX, e.clientY) || hoverCell;
            if (dropPos) {
              const cells = canPlaceShip(myShips, dropPos[0], dropPos[1], picked.len, picked.dir);
              if (cells) {
                Sound.click();
                myShips.push({ id: picked.id, len: picked.len, r: dropPos[0], c: dropPos[1], dir: picked.dir, cells });
                picked = null;
                isDragging = false;
                renderSetupView();
                return;
              }
            }
            Sound.miss();
            if (picked.origShip) myShips.push(picked.origShip);
            picked = null;
            isDragging = false;
            renderSetupView();
            return;
          }

          if (dragCandidate) {
            const s = dragCandidate.ship;
            dragCandidate = null;
            Sound.click();
            myShips = myShips.filter((x) => x.id !== s.id);
            picked = { id: s.id, len: s.len, dir: s.dir, origShip: s };
            renderSetupView();
          }
        };
        gridEl.addEventListener('pointerup', completePointer);
        gridEl.addEventListener('pointercancel', completePointer);

        // Right-click (RMB on desktop): rotate in place OR rotate ship in hand
        gridEl.addEventListener('contextmenu', (e) => {
          const pos = cellAtPoint(e.clientX, e.clientY);
          if (!pos) return;
          e.preventDefault();
          const [r, c] = pos;
          if (picked) {
            rotateCurrentOrientation();
            return;
          }
          const hitShip = myShips.find((s) => s.cells.some(([sr, sc]) => sr === r && sc === c));
          if (hitShip) {
            const others = myShips.filter((x) => x.id !== hitShip.id);
            const rotated = tryRotateInPlace(hitShip, others);
            if (rotated) {
              Sound.rotate();
              myShips = [...others, rotated];
              updateSetupGridVisuals();
            } else {
              Sound.miss();
              triggerErrorFlash(hitShip.cells);
              showToast('Нельзя повернуть здесь — мешает граница или соседний корабль', 'error');
            }
          } else {
            rotateCurrentOrientation();
          }
        });

        updateSetupGridVisuals();
      }

      function renderBattleGridHTML(type, ships, shots, interactive) {
        const { shotSet, shipCellMap, sunkShipIds, haloSet } = computeBoardView(ships, shots);
        let html = `<div class="bs-grid"><div></div>`;
        COLS.forEach((ch) => {
          html += `<div class="text-[10px] text-muted text-center font-mono pb-0.5">${ch}</div>`;
        });
        for (let r = 0; r < 10; r++) {
          html += `<div class="text-[10px] text-muted flex items-center justify-center font-mono">${r + 1}</div>`;
          for (let c = 0; c < 10; c++) {
            const key = `${r},${c}`;
            const hasShip = shipCellMap.has(key);
            const shipIdx = shipCellMap.get(key);
            const isShot = shotSet.has(key);
            const isHalo = haloSet.has(key);
            const isSunk = hasShip && sunkShipIds.has(shipIdx);

            let cls = 'bg-obsidian/80 border border-gold/15';
            let inner = '';
            if (type === 'my' && hasShip && !isShot) {
              cls = 'bg-gold/30 border border-gold/65';
            }
            if (isSunk) {
              cls = 'bg-red-950/90 border border-red-400/75';
              inner = `<span class="text-red-300 text-xs font-bold">✕</span>`;
            } else if (isShot && hasShip) {
              cls = 'bg-amber-900/75 border border-gold';
              inner = `<span class="text-gold text-xs font-bold">✦</span>`;
            } else if (isShot || isHalo) {
              cls = 'bg-slatecard2/80 border border-gold/10';
              inner = `<span class="w-1.5 h-1.5 rounded-full ${isShot ? 'bg-ivory/45' : 'bg-ivory/20'}"></span>`;
            } else if (interactive) {
              cls += ' hover:bg-gold/20 hover:border-gold/55 cursor-pointer';
            }
            const attrs = interactive ? `data-bs-grid="${type}" data-r="${r}" data-c="${c}"` : '';
            html += `<button type="button" ${attrs} class="bs-cell flex items-center justify-center ${cls}">${inner}</button>`;
          }
        }
        html += `</div>`;
        return html;
      }

      async function handleShot(r, c) {
        if (gs.phase !== 'battle' || gs.winner || gs.turn !== myRole) return;
        const myShotsKey = myRole === 'host' ? 'hostShots' : 'guestShots';
        const oppShips = myRole === 'host' ? gs.guestShips : gs.hostShips;
        const myShots = gs[myShotsKey];
        const view = computeBoardView(oppShips, myShots);
        const key = `${r},${c}`;
        if (view.shotSet.has(key) || view.haloSet.has(key)) return;

        myShots.push([r, c]);
        const isHit = view.shipCellMap.has(key);
        const afterView = computeBoardView(oppShips, myShots);
        const justSunk = isHit && afterView.sunkShipIds.size > view.sunkShipIds.size;

        if (afterView.sunkShipIds.size === oppShips.length) {
          gs.winner = myRole;
          Sound.win();
          showToast('Вражеский флот полностью уничтожен! Победа!', 'gold');
        } else if (justSunk) {
          Sound.sunk();
          showToast('Корабль потоплен! Ваш дополнительный выстрел.', 'gold');
        } else if (isHit) {
          Sound.hit();
        } else {
          Sound.miss();
          gs.turn = myRole === 'host' ? 'guest' : 'host';
        }

        await pushBattleshipState();
        if (!isOnline && !gs.winner && gs.turn === 'guest') scheduleAiShot();
      }

      function scheduleAiShot() {
        if (aiTimer) clearTimeout(aiTimer);
        aiTimer = setTimeout(() => {
          if (gs.phase !== 'battle' || gs.winner || gs.turn !== 'guest') return;
          const view = computeBoardView(gs.hostShips, gs.guestShots);
          let target = null;
          while (aiTargets.length > 0 && !target) {
            const cand = aiTargets.shift();
            const k = `${cand[0]},${cand[1]}`;
            if (cand[0] >= 0 && cand[0] < 10 && cand[1] >= 0 && cand[1] < 10 && !view.shotSet.has(k) && !view.haloSet.has(k)) {
              target = cand;
            }
          }
          if (!target) {
            const parity = [], others = [];
            for (let r = 0; r < 10; r++) {
              for (let c = 0; c < 10; c++) {
                const k = `${r},${c}`;
                if (!view.shotSet.has(k) && !view.haloSet.has(k)) {
                  if ((r + c) % 2 === 0) parity.push([r, c]); else others.push([r, c]);
                }
              }
            }
            const pool = parity.length > 0 ? parity : others;
            if (pool.length === 0) return;
            target = pool[Math.floor(Math.random() * pool.length)];
          }

          const [tr, tc] = target;
          gs.guestShots.push([tr, tc]);
          const isHit = view.shipCellMap.has(`${tr},${tc}`);
          const afterView = computeBoardView(gs.hostShips, gs.guestShots);
          const justSunk = isHit && afterView.sunkShipIds.size > view.sunkShipIds.size;

          if (afterView.sunkShipIds.size === gs.hostShips.length) {
            gs.winner = 'guest';
            Sound.loseLife();
          } else if (justSunk) {
            Sound.sunk();
            aiTargets = [];
            scheduleAiShot();
          } else if (isHit) {
            Sound.hit();
            [[tr - 1, tc], [tr + 1, tc], [tr, tc - 1], [tr, tc + 1]].forEach((n) => aiTargets.push(n));
            scheduleAiShot();
          } else {
            Sound.miss();
            gs.turn = 'host';
          }
          render();
        }, 620);
      }

      function render() {
        if (gs.phase === 'setup') {
          renderSetupView();
          return;
        }
        const myShots = myRole === 'host' ? gs.hostShots : gs.guestShots;
        const oppShots = myRole === 'host' ? gs.guestShots : gs.hostShots;
        const oppShips = myRole === 'host' ? gs.guestShips : gs.hostShips;
        const myView = computeBoardView(myShips, oppShots);
        const oppView = computeBoardView(oppShips, myShots);
        const myTurn = !gs.winner && gs.turn === myRole;

        mount.innerHTML = `
          <div class="space-y-4">
            <div class="luxury-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${myTurn ? 'border-gold/55' : ''}">
              <div class="flex items-center gap-3">
                <span class="w-2.5 h-2.5 rounded-full ${gs.winner ? 'bg-gold' : (myTurn ? 'bg-gold animate-pulse' : 'bg-zinc-600')}"></span>
                <span class="text-sm sm:text-base font-medium text-ivory">
                  ${gs.winner
                    ? (gs.winner === myRole ? 'Победа! Вражеская эскадра потоплена.' : `Поражение! Победил ${escapeHtml(oppNick)}.`)
                    : (myTurn ? 'Ваш ход — выберите клетку на поле соперника' : `Ход соперника (${escapeHtml(oppNick)})...`)}
                </span>
              </div>
              ${gs.winner ? `<button id="bs-rematch" class="gold-btn px-4 py-2 rounded-xl text-xs uppercase tracking-wider">Новый бой</button>` : ''}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div class="luxury-card rounded-2xl p-4 sm:p-5">
                <div class="flex items-center justify-between mb-3">
                  <h3 class="font-serif text-xl font-bold text-ivory">Ваше поле</h3>
                  <span class="text-xs text-muted">Уцелело: <strong class="text-gold">${10 - myView.sunkShipIds.size}</strong> / 10</span>
                </div>
                <div class="max-w-md mx-auto">
                  ${renderBattleGridHTML('my', myShips, oppShots, false)}
                </div>
              </div>

              <div class="luxury-card rounded-2xl p-4 sm:p-5 ${myTurn ? 'border-gold/45' : ''}">
                <div class="flex items-center justify-between mb-3">
                  <h3 class="font-serif text-xl font-bold text-gold">Поле соперника (${escapeHtml(oppNick)})</h3>
                  <span class="text-xs text-muted">Осталось: <strong class="text-ivory">${10 - oppView.sunkShipIds.size}</strong> / 10</span>
                </div>
                <div id="bs-opp-grid" class="max-w-md mx-auto">
                  ${renderBattleGridHTML('opp', oppShips, myShots, myTurn)}
                </div>
              </div>
            </div>
          </div>
        `;

        if (myTurn) {
          $('bs-opp-grid').querySelectorAll('[data-bs-grid="opp"]').forEach((cell) => {
            cell.onclick = () => handleShot(Number(cell.dataset.r), Number(cell.dataset.c));
          });
        }
        const rematchBtn = $('bs-rematch');
        if (rematchBtn) {
          rematchBtn.onclick = async () => {
            Sound.click();
            gs = buildInitialGameState('battleship');
            myShips = [];
            picked = null;
            isDragging = false;
            aiTargets = [];
            await pushBattleshipState();
          };
        }
      }

      // Keyboard Shortcuts for Battleship Setup (R, Space, Del/Backspace, Esc)
      const onKeyDown = (e) => {
        if (gs.phase !== 'setup') return;
        if (document.querySelector('dialog[open]')) return;
        const myReady = myRole === 'host' ? gs.hostReady : gs.guestReady;
        if (myReady) return;
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К' || e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          rotateCurrentOrientation();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          if (picked) {
            e.preventDefault();
            returnSelectedToDock();
          }
        } else if (e.key === 'Escape') {
          if (picked) {
            e.preventDefault();
            cancelPickedShip();
          }
        }
      };

      window.addEventListener('keydown', onKeyDown);

      if (isOnline) {
        State.onRoomUpdate = (r) => {
          try {
            gs = JSON.parse(r.stateJson);
            const serverMyShips = myRole === 'host' ? gs.hostShips : gs.guestShips;
            if (serverMyShips && serverMyShips.length > 0) myShips = normalizeShips(serverMyShips);
            if (gs.phase === 'setup' && gs.hostReady && gs.guestReady && myRole === 'host') {
              gs.phase = 'battle';
              pushBattleshipState();
              return;
            }
            render();
          } catch (_) {}
        };
      }

      render();
      State.activeGameCleanup = () => {
        window.removeEventListener('keydown', onKeyDown);
        if (aiTimer) clearTimeout(aiTimer);
        if (flashTimer) clearTimeout(flashTimer);
      };
    }


  root.DuelBattleship = {
    init(appCtx) { ctxRef = appCtx; },
    mount(mountEl, opts) { return mountBattleshipGame(mountEl, opts); },
  };
})(window);
