// ===== ECLIPSE: ESTADO GLOBAL, ENTRADA, LOOP PRINCIPAL E BOOT =====
const gameState = {
  phase: 'title', paused: false, modal: false, started: false,
  time: 0, walked: 0, lastSave: 0, victory: false,
  player: null,
  settings: { audio: true, damageNumbers: true, invertY: false, sensitivity: 1, quality: 'high' },
  tutorial: { move: false, attack: false, skill: false, talk: false, quest: false },
  tutorialDone: false,
};

const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

// ---------- INTERAÇÃO ----------
function interact() {
  const p = gameState.player;
  if (!p || p.dead || gameState.modal) return;
  const it = WORLD.nearestInteractable(p.pos);
  if (!it) { UI.toast('Nada para interagir por perto.', ''); return; }
  SFX.init();
  if (it.type === 'shrine') {
    p.hp = p.maxHp; p.mp = p.maxMp; p.poison = null; p.slowT = 0;
    p.lastShrine = it.pos.clone();
    FX.runeCircle(it.pos, '#ffcf6a', 4.5, 1.3);
    FX.pillar(it.pos, '#ffe6a8', 9, 1.1, .9);
    FX.burst(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffe6a8', 20, 3.5, .14, .9, -2);
    SFX.play('heal');
    UI.toast('O santuário restaura sua vida e mana.', 'good');
    return;
  }
  if (it.type === 'questboard') { UI.openBoard(it.village); return; }
  if (it.type === 'chest') { LIVING.openChest(it); return; }
  if (it.type === 'traveler') { UI.travelerDialog(it); return; }
  UI.npcDialog(it);
}

// ---------- TECLADO ----------
function onKeyDown(e) {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.code === 'Escape') e.target.blur();
    return;
  }
  SFX.init();
  if (e.code === 'Escape') {
    if (gameState.modal) { if (UI.modalKind !== 'death') UI.closeModal(); }
    else if (gameState.phase === 'play') UI.openMenu('settings');
    return;
  }
  if (gameState.phase !== 'play') return;
  if (gameState.modal) return;
  const p = gameState.player;
  if (!p) return;
  switch (e.code) {
    case 'Space': p.dodge(); break;
    case 'KeyE': interact(); break;
    case 'KeyQ': if (p.isFlyingMount()) p.dragonBreath(); else p.usePotion(); break;
    case 'KeyH': p.toggleMount(); break;
    case 'Digit1': case 'Numpad1': p.useSkill(0); break;
    case 'Digit2': case 'Numpad2': p.useSkill(1); break;
    case 'Digit3': case 'Numpad3': p.useSkill(2); break;
    case 'Digit4': case 'Numpad4': p.useSkill(3); break;
    case 'KeyC': if (p.isFlyingMount()) break; UI.openMenu('char'); break;
    case 'KeyI': UI.openMenu('inv'); break;
    case 'KeyJ': UI.openDiary(); break;
    case 'KeyK': UI.openMenu('quests'); break;
    case 'KeyM': UI.openMenu('map'); break;
    case 'KeyG': UI.openMenu('guild'); break;
    case 'F1': e.preventDefault(); UI.openHelp(); break;
    case 'Tab': e.preventDefault(); UI.openMenu('settings'); break;
    default: break;
  }
}

// ---------- VITÓRIA / PROGRESSO ----------
function checkVictory() {
  const p = gameState.player;
  if (!p || gameState.victory) return;
  if (MAIN_BOSS_KEYS.every(k => p.bossesDefeated[k])) {
    gameState.victory = true;
    UI.showVictory();
  }
}

// ---------- LOOP ----------
let loopLast = 0;
function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  if (!loopLast) loopLast = now;
  let dt = (now - loopLast) / 1000;
  loopLast = now;
  dt = Math.min(dt, .05);
  updateGame(dt);
  ENGINE.render();
}

function updateGame(dt) {
  if (typeof GAMEPAD !== 'undefined') GAMEPAD.update(dt);
  const active = gameState.phase === 'play' && !gameState.paused && !gameState.modal;
  if (active && gameState.player) {
    gameState.time += dt;
    const p = gameState.player;
    p.update(dt);
    if (p.moving) { gameState.walked += dt; if (!gameState.tutorialDone) SYS.flag('move'); }
    Enemies.update(dt);
    Projectiles.update(dt);
    Pickups.update(dt);
    FX.update(dt);
    Timers.update(dt);
    SYS.autosave(dt);
    UI.update(dt);
    WORLD.update(dt);
    LIVING.update(dt);
    checkVictory();
  } else if (gameState.phase === 'play') {
    // menus abertos: mantém a interface mínima e a câmera parada
    if (UI.hudReady) { UI.updateBars(); UI.updateHotbar(); }
  }
  if (gameState.phase === 'play' || gameState.phase === 'title') {
    ENGINE.updateAmbient(dt);
    if (!gameState.paused || gameState.phase === 'title') ENGINE.updateCamera(dt);
  }
}

// ---------- BOOT ----------
async function boot() {
  try {
    UI.init();
    UI.setLoading('Acendendo o renderizador…', 8);
    await nextFrame();
    ENGINE.init();
    UI.setLoading('Esculpindo o continente de Aurélia…', 24);
    await nextFrame();
    WORLD.init();
    UI.setLoading('Acordando monstros e mercadores…', 72);
    await nextFrame();
    LIVING.init();
    UI.worldMapCanvas();
    UI.setLoading('Tecendo o mapa do eclipse…', 92);
    await nextFrame();
    gameState.phase = 'title';
    gameState.paused = false;
    ENGINE.yaw = Math.PI; ENGINE.pitch = .34;
    ENGINE.updateCamera(0, true);
    UI.setLoading('Pronto.', 100);
    await nextFrame();
    UI.showTitle();
    requestAnimationFrame(frameLoop);
  } catch (err) {
    console.error('[ECLIPSE] Falha ao iniciar:', err);
    const t = document.getElementById('loading-text');
    if (t) t.innerHTML = 'Falha ao iniciar o mundo.<br><span style="font-size:11px;color:#ffb1a0">' + esc(err && err.message ? err.message : String(err)) + '</span>';
    const bar = document.getElementById('loading-bar');
    if (bar) bar.style.background = '#ff6158';
  }
}

// expõe para depuração e testes automatizados
window.ECLIPSE = {
  get gameState() { return gameState; },
  ENGINE, WORLD, Enemies, Projectiles, UI, SYS, FX, Timers, SFX, LIVING, GAMEPAD,
  get Player() { return gameState.player; },
  PlayerClass: Player, EnemyClass: Enemy,
  CLASSES, ITEMS, MONSTERS, BOSSES, GUILDS, MOUNTS, POIS, VILLAGES, REGIONS, RECIPES,
  makePlayerModel, makeEnemyModel, makeMountModel, drawSkillIcon,
  interact, onKeyDown,
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
