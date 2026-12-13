// LUCIFERO'S LABYRINTH — Liebe and the Last Lantern: game state,
// input and the main loop.
// You are Liebe, the lantern keeper, descending five sealed sectors
// of a royal palace. Walk the halls and an amber trail marks your
// route while the round map fills in; take the seal key, gather star
// gems, dodge Lucifero and reach the golden portal — timed, counted,
// and lit by particle bursts on every prize.

import { SECTORS, generateSector, findPath, isFloor, distanceField } from "./maze.js";
import { LabyrinthAudio } from "./audio.js";
import {
  VIEW, MAZE_BOX, cellSize, formatTime,
  drawMenu, drawHowTo, drawPlay, drawOverlay,
} from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new LabyrinthAudio();

const assets = {};
for (const name of ["palace", "marble", "ivory", "portal", "hero", "sentinel"]) {
  const img = new Image();
  img.src = `assets/${name}.jpg`;
  assets[name] = img;
}

const SAVE_KEY = "luciferos-labyrinth-v2";
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, bestTotal: null, volume: 0.8, muted: false, ...JSON.parse(raw) };
  } catch (err) { /* storage may be unavailable; play on without it */ }
  return { unlocked: 1, bestTotal: null, volume: 0.8, muted: false };
}
function storeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch (err) { /* ignore */ }
}

const params = new URLSearchParams(location.search);
const state = {
  screen: "menu", // menu | howto | play | paused | sectorwin | victory | gameover
  save: loadSave(),
  seed: Number(params.get("seed")) || 20261212,
  sectorIndex: 0,
  sector: null,
  explored: [],
  player: { x: 1, y: 1, px: 1, py: 1 },
  moveQueue: [],
  bufferedDir: null,
  moveT: 0,
  fromCell: null,
  toCell: null,
  sentinels: [],
  trail: [],
  particles: [],
  gemsLeft: [],
  gemsGot: 0,
  hasKey: false,
  portalOpen: false,
  hearts: 3,
  steps: 0,
  elapsed: 0,
  totalTime: 0,
  totalSteps: 0,
  totalGems: 0,
  invulnUntil: 0,
  objective: "",
  bannerUntil: 0,
  buttons: [],
  hoverId: null,
  overlayTitle: "",
  overlayLines: [],
  overlayStars: null,
  lastTick: performance.now(),
};
audio.setVolume(state.save.volume);
audio.muted = state.save.muted;

// Brisk cell step; chained with leftover frame time and linear
// easing so held-key walking is continuous, never stop-start.
const MOVE_MS = 115;

function objectiveText() {
  if (!state.sector) return "";
  if (state.sector.sealKey && !state.hasKey) return "Find the seal key, then reach the golden portal";
  if (state.portalOpen) return "The portal is open — step through, Liebe";
  return "Reach the golden portal";
}

function startSector(index) {
  state.sectorIndex = index;
  state.sector = generateSector(index, state.seed);
  const s = state.sector;
  state.explored = Array.from({ length: s.size }, () => new Array(s.size).fill(false));
  state.player = { x: s.start.x, y: s.start.y, px: s.start.x, py: s.start.y };
  state.moveQueue = [];
  state.bufferedDir = null;
  state.fromCell = null;
  state.toCell = null;
  state.gemsLeft = s.gems.map((g) => ({ ...g }));
  state.gemsGot = 0;
  state.hasKey = false;
  state.portalOpen = !s.sealKey;
  state.hearts = 3;
  state.steps = 0;
  state.elapsed = 0;
  state.invulnUntil = 0;
  state.sentinels = s.sentinelHomes.map((home, i) => ({
    x: home.x, y: home.y, px: home.x, py: home.y,
    home, phase: i * 1.7, moveTimer: 0.4 + i * 0.23, from: null, to: null, t: 0,
  }));
  state.objective = objectiveText();
  state.bannerUntil = performance.now() + 4200;
  state.trail = [{ x: s.start.x, y: s.start.y }];
  state.particles = [];
  revealAround(state.player.x, state.player.y);
  state.screen = "play";
  setButtons();
  audio.setMode("explore");
}

function revealAround(cx, cy) {
  const s = state.sector;
  for (let y = cy - 2; y <= cy + 2; y++) {
    for (let x = cx - 2; x <= cx + 2; x++) {
      if (x >= 0 && y >= 0 && x < s.size && y < s.size) state.explored[y][x] = true;
    }
  }
}

function queueStep(dx, dy) {
  const s = state.sector;
  const tail = state.moveQueue.length > 0
    ? state.moveQueue[state.moveQueue.length - 1]
    : (state.toCell || state.player);
  const nx = tail.x + dx;
  const ny = tail.y + dy;
  if (!isFloor(s.grid, s.size, nx, ny)) {
    if (state.moveQueue.length === 0 && !state.toCell) audio.bump();
    return;
  }
  if (state.moveQueue.length < 24) state.moveQueue.push({ x: nx, y: ny });
}

function startStep(cell) {
  state.fromCell = { x: state.player.x, y: state.player.y };
  state.toCell = cell;
  state.moveT = 0;
}

// Manual direction press: cancels any click-pathfind route, starts
// immediately when idle, reverses instantly mid-step, otherwise
// buffers the turn so a quick tap at an intersection registers on
// arrival instead of queueing behind stale steps.
function pressDir(dx, dy) {
  const s = state.sector;
  state.moveQueue = [];
  if (state.toCell) {
    const curDx = state.toCell.x - state.fromCell.x;
    const curDy = state.toCell.y - state.fromCell.y;
    if (dx === -curDx && dy === -curDy) {
      const back = state.fromCell;
      state.fromCell = state.toCell;
      state.toCell = back;
      state.moveT = 1 - state.moveT;
      state.bufferedDir = null;
      return;
    }
    state.bufferedDir = { dx, dy };
    return;
  }
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (isFloor(s.grid, s.size, nx, ny)) startStep({ x: nx, y: ny });
  else audio.bump();
}

function pathTo(tx, ty) {
  const s = state.sector;
  if (!isFloor(s.grid, s.size, tx, ty)) return;
  const from = state.toCell || state.player;
  const path = findPath(s.grid, s.size, from, { x: tx, y: ty });
  if (path) state.moveQueue = path;
}

// Particle burst in cell coordinates; the renderer maps them onto
// the board. Purely celebratory — gems, the seal key, the portal.
function burst(cell, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 1.4 + Math.random() * 2.2;
    state.particles.push({
      x: cell.x, y: cell.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.7,
      life: 1, r: 2 + Math.random() * 3, color,
    });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

function arriveAt(cell) {
  state.player.x = cell.x;
  state.player.y = cell.y;
  state.steps++;
  state.trail.push({ x: cell.x, y: cell.y });
  audio.stepSound();
  revealAround(cell.x, cell.y);
  const s = state.sector;
  const gemIndex = state.gemsLeft.findIndex((g) => g.x === cell.x && g.y === cell.y);
  if (gemIndex >= 0) {
    state.gemsLeft.splice(gemIndex, 1);
    state.gemsGot++;
    burst(cell, "#8fe9ff", 16);
    audio.gem();
  }
  if (s.sealKey && !state.hasKey && s.sealKey.x === cell.x && s.sealKey.y === cell.y) {
    state.hasKey = true;
    state.portalOpen = true;
    state.objective = objectiveText();
    state.bannerUntil = performance.now() + 4200;
    burst(cell, "#ffe9a8", 26);
    burst(s.exit, "#ffd76a", 30);
    audio.keyPickup();
    setTimeout(() => audio.unseal(), 260);
  }
  if (cell.x === s.exit.x && cell.y === s.exit.y && state.portalOpen) {
    sectorWon();
  }
}

function starsFor() {
  const spec = state.sector.spec;
  let stars = 1;
  if (state.elapsed <= spec.par) stars++;
  if (state.gemsGot >= Math.ceil(state.sector.gems.length * 0.6) && state.hearts === 3) stars++;
  return stars;
}

function sectorWon() {
  state.totalTime += state.elapsed;
  state.totalSteps += state.steps;
  state.totalGems += state.gemsGot;
  const stars = starsFor();
  const last = state.sectorIndex >= SECTORS.length - 1;
  state.save.unlocked = Math.max(state.save.unlocked, Math.min(SECTORS.length, state.sectorIndex + 2));
  if (last) {
    const total = { time: state.totalTime, steps: state.totalSteps, gems: state.totalGems };
    if (!state.save.bestTotal || total.time < state.save.bestTotal.time) state.save.bestTotal = total;
    state.screen = "victory";
    state.overlayTitle = "THE LABYRINTH YIELDS";
    state.overlayLines = [
      "You stepped through the Heart of the Labyrinth, lantern still lit.",
      `Full descent: ${formatTime(state.totalTime)} · ${state.totalSteps} steps · ${state.totalGems} star gems`,
      "The gilded halls remember your route, Liebe.",
    ];
    state.overlayStars = stars;
    audio.setMode("victory");
  } else {
    state.screen = "sectorwin";
    state.overlayTitle = "SECTOR CLEARED";
    state.overlayLines = [
      `${state.sector.spec.name} — ${formatTime(state.elapsed)} against par ${formatTime(state.sector.spec.par)}`,
      `${state.steps} steps · ${state.gemsGot} of ${state.sector.gems.length} star gems · ${state.hearts} hearts left`,
      `Next: ${SECTORS[state.sectorIndex + 1].name}`,
    ];
    state.overlayStars = stars;
  }
  storeSave();
  audio.fanfare();
  setButtons();
}

function sentinelCaught() {
  state.hearts--;
  state.elapsed += 10;
  audio.sentinelHit();
  if (state.hearts <= 0) {
    state.screen = "gameover";
    state.overlayTitle = "THE LANTERN FAILS";
    state.overlayLines = [
      "Lucifero snuffed your light in " + state.sector.spec.name + ".",
      `You lasted ${formatTime(state.elapsed)} and ${state.steps} steps.`,
      "The labyrinth keeps its gold — this time.",
    ];
    state.overlayStars = null;
    audio.defeat();
    audio.setMode("menu");
  } else {
    state.player.x = state.sector.start.x;
    state.player.y = state.sector.start.y;
    state.player.px = state.player.x;
    state.player.py = state.player.y;
    state.moveQueue = [];
    state.bufferedDir = null;
    state.fromCell = null;
    state.toCell = null;
    state.trail = [{ x: state.player.x, y: state.player.y }];
    burst(state.player, "#ff8a7a", 20);
    state.invulnUntil = performance.now() + 2500;
    revealAround(state.player.x, state.player.y);
  }
  setButtons();
}

function updateSentinels(dt) {
  const s = state.sector;
  const distToPlayer = distanceField(s.grid, s.size, state.player);
  for (const sen of state.sentinels) {
    if (sen.to) {
      sen.t += dt / 0.42;
      const k = Math.min(1, sen.t);
      sen.px = sen.from.x + (sen.to.x - sen.from.x) * k;
      sen.py = sen.from.y + (sen.to.y - sen.from.y) * k;
      if (k >= 1) {
        sen.x = sen.to.x;
        sen.y = sen.to.y;
        sen.from = null;
        sen.to = null;
      }
    } else {
      sen.moveTimer -= dt;
      if (sen.moveTimer <= 0) {
        sen.moveTimer = 0.42;
        const here = distToPlayer[sen.y][sen.x];
        const options = [];
        for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
          const nx = sen.x + d.x;
          const ny = sen.y + d.y;
          if (isFloor(s.grid, s.size, nx, ny)) options.push({ x: nx, y: ny, d: distToPlayer[ny][nx] });
        }
        if (options.length > 0) {
          let pick;
          if (here >= 0 && here <= 7) {
            options.sort((a, b) => a.d - b.d);
            pick = options[0];
          } else {
            pick = options[Math.floor(Math.random() * options.length)];
          }
          sen.from = { x: sen.x, y: sen.y };
          sen.to = { x: pick.x, y: pick.y };
          sen.t = 0;
        }
      }
    }
    const dx = sen.px - state.player.px;
    const dy = sen.py - state.player.py;
    if (dx * dx + dy * dy < 0.32 && performance.now() > state.invulnUntil && state.screen === "play") {
      sentinelCaught();
      return;
    }
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.6 * dt;
    p.life -= dt * 1.15;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

// Next cell to walk into when idle: a buffered manual turn wins,
// then the currently held direction, then the pathfind queue.
function nextStepCell() {
  const s = state.sector;
  const tryDir = (dx, dy) => {
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    return isFloor(s.grid, s.size, nx, ny) ? { x: nx, y: ny } : null;
  };
  if (state.bufferedDir) {
    const cell = tryDir(state.bufferedDir.dx, state.bufferedDir.dy);
    state.bufferedDir = null;
    if (cell) return cell;
  }
  if (held.size > 0) {
    const code = [...held][held.size - 1];
    const cell = tryDir(KEY_DIRS[code][0], KEY_DIRS[code][1]);
    if (cell) return cell;
  }
  return state.moveQueue.length > 0 ? state.moveQueue.shift() : null;
}

function update(dt) {
  updateParticles(dt);
  if (state.screen !== "play") return;
  state.elapsed += dt;
  // Movement chains within the frame: leftover time after arriving
  // carries into the next step (buffered turn first, then the held
  // key, then the click-pathfind queue), so there is never a dead
  // frame or interval gap between cells. Linear easing keeps the
  // speed constant across cell boundaries — no stop-start feel.
  let budgetMs = dt * 1000;
  for (let guard = 0; guard < 8; guard++) {
    if (!state.toCell) {
      const next = nextStepCell();
      if (!next) break;
      startStep(next);
    }
    const remainMs = (1 - state.moveT) * MOVE_MS;
    if (budgetMs < remainMs) {
      state.moveT += budgetMs / MOVE_MS;
      budgetMs = 0;
    } else {
      budgetMs -= remainMs;
      state.moveT = 1;
    }
    state.player.px = state.fromCell.x + (state.toCell.x - state.fromCell.x) * state.moveT;
    state.player.py = state.fromCell.y + (state.toCell.y - state.fromCell.y) * state.moveT;
    if (state.moveT < 1) break;
    const arrived = state.toCell;
    state.fromCell = null;
    state.toCell = null;
    arriveAt(arrived);
    if (state.screen !== "play" || budgetMs <= 0) break;
  }
  if (state.screen === "play") updateSentinels(dt);
}

function button(id, label, x, y, w, h, primary, action) {
  return { id, label, rect: { x, y, w, h }, primary: !!primary, action };
}

function setButtons() {
  const cx = VIEW.w / 2;
  if (state.screen === "menu") {
    // v3 split screen: buttons fill the left editorial panel.
    const bx = 46;
    const bw = 394;
    state.buttons = [
      button("play", state.save.unlocked > 1 ? "Continue the Descent" : "Begin the Descent", bx, 322, bw, 54, true, () => {
        state.totalTime = 0; state.totalSteps = 0; state.totalGems = 0;
        startSector(Math.min(state.save.unlocked - 1, SECTORS.length - 1));
      }),
      button("restart-run", "New Descent from Sector I", bx, 386, bw, 48, false, () => {
        state.totalTime = 0; state.totalSteps = 0; state.totalGems = 0;
        startSector(0);
      }),
      button("howto", "How to Descend", bx, 444, bw, 48, false, () => { state.screen = "howto"; setButtons(); }),
      button("mute", audio.muted ? "Sound: Off" : "Sound: On", bx, 502, bw, 48, false, toggleMute),
    ];
  } else if (state.screen === "howto") {
    state.buttons = [
      button("back", "Back", 52, 612, 240, 50, true, () => { state.screen = "menu"; setButtons(); }),
    ];
  } else if (state.screen === "play") {
    // Floating HUD: pause top-right beside the hearts pill,
    // restart/menu as bottom-left pills over the dimmed art.
    state.buttons = [
      button("pause", "Pause", 1152, 14, 112, 46, false, pauseGame),
      button("restart", "Restart", 16, 668, 118, 42, false, () => startSector(state.sectorIndex)),
      button("menu", "Menu", 144, 668, 96, 42, false, toMenu),
    ];
  } else if (state.screen === "paused") {
    state.buttons = [
      button("resume", "Resume", cx - 150, 452, 300, 52, true, resumeGame),
      button("restart2", "Restart Sector", cx - 150, 516, 300, 48, false, () => startSector(state.sectorIndex)),
    ];
  } else if (state.screen === "sectorwin") {
    state.buttons = [
      button("next", "Descend Deeper", cx - 170, 478, 340, 54, true, () => startSector(state.sectorIndex + 1)),
      button("menu2", "Menu", cx - 170, 538, 340, 46, false, toMenu),
    ];
  } else if (state.screen === "victory" || state.screen === "gameover") {
    state.buttons = [
      button("again", "Descend Again", cx - 170, 478, 340, 54, true, () => {
        state.totalTime = 0; state.totalSteps = 0; state.totalGems = 0;
        startSector(0);
      }),
      button("menu3", "Menu", cx - 170, 538, 340, 46, false, toMenu),
    ];
  }
}

function pauseGame() {
  if (state.screen !== "play") return;
  state.screen = "paused";
  state.overlayTitle = "PAUSED";
  state.overlayLines = ["The lantern waits. The halls hold their breath."];
  state.overlayStars = null;
  setButtons();
}
function resumeGame() {
  if (state.screen !== "paused") return;
  state.screen = "play";
  setButtons();
}
function toMenu() {
  state.screen = "menu";
  audio.setMode("menu");
  setButtons();
}
function toggleMute() {
  audio.ensure();
  audio.toggleMute();
  state.save.muted = audio.muted;
  storeSave();
  setButtons();
}

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const held = new Set();
window.addEventListener("keydown", (ev) => {
  if (KEY_DIRS[ev.code]) {
    ev.preventDefault();
    audio.ensure();
    if (state.screen === "play" && !held.has(ev.code)) {
      held.add(ev.code);
      pressDir(KEY_DIRS[ev.code][0], KEY_DIRS[ev.code][1]);
    }
    return;
  }
  if (ev.code === "Escape" || ev.code === "KeyP") {
    if (state.screen === "play") pauseGame();
    else if (state.screen === "paused") resumeGame();
  } else if (ev.code === "KeyR" && (state.screen === "play" || state.screen === "paused")) {
    startSector(state.sectorIndex);
  } else if (ev.code === "KeyM") {
    toggleMute();
  } else if (ev.code === "Enter" || ev.code === "Space") {
    const primary = state.buttons.find((b) => b.primary);
    if (primary && state.screen !== "play") { audio.ensure(); primary.action(); }
  }
});
window.addEventListener("keyup", (ev) => held.delete(ev.code));

function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (VIEW.w / rect.width),
    y: (ev.clientY - rect.top) * (VIEW.h / rect.height),
  };
}
canvas.addEventListener("pointermove", (ev) => {
  const p = canvasPos(ev);
  const hit = state.buttons.find((b) =>
    p.x >= b.rect.x && p.x <= b.rect.x + b.rect.w && p.y >= b.rect.y && p.y <= b.rect.y + b.rect.h);
  state.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? "pointer" : "default";
});
canvas.addEventListener("pointerdown", (ev) => {
  audio.ensure();
  if (state.screen === "menu" || state.screen === "howto") audio.setMode("menu");
  const p = canvasPos(ev);
  const hit = state.buttons.find((b) =>
    p.x >= b.rect.x && p.x <= b.rect.x + b.rect.w && p.y >= b.rect.y && p.y <= b.rect.y + b.rect.h);
  if (hit) {
    audio.uiClick();
    hit.action();
    return;
  }
  if (state.screen === "play") {
    const tx = Math.floor((p.x - MAZE_BOX.x) / (MAZE_BOX.w / state.sector.size));
    const ty = Math.floor((p.y - MAZE_BOX.y) / (MAZE_BOX.h / state.sector.size));
    if (tx >= 0 && ty >= 0 && tx < state.sector.size && ty < state.sector.size) pathTo(tx, ty);
  }
});

function frame(now) {
  // Cap only guards tab-switch jumps; a tighter cap would run the
  // game in slow motion whenever the frame rate dips.
  const dt = Math.min(0.12, (now - state.lastTick) / 1000);
  state.lastTick = now;
  update(dt);
  if (state.screen === "menu") drawMenu(ctx, state, assets, now);
  else if (state.screen === "howto") drawHowTo(ctx, state, assets, now);
  else if (state.screen === "play") drawPlay(ctx, state, assets, now);
  else drawOverlay(ctx, state, assets, now);
  requestAnimationFrame(frame);
}

// Screenshot states (?shot=menu|play|deep|win) pose the real game in
// deterministic, representative moments for the entry screenshots.
function applyShot(shot) {
  if (shot === "menu") {
    state.screen = "menu";
    setButtons();
  } else if (shot === "play" || shot === "deep" || shot === "win") {
    const index = shot === "play" ? 2 : 3;
    startSector(index);
    const s = state.sector;
    // Walk a real route partway so the map is honestly half-filled.
    const target = shot === "win" ? s.exit : (s.sealKey || s.exit);
    const route = findPath(s.grid, s.size, s.start, target) || [];
    const walk = shot === "win" ? route : route.slice(0, Math.floor(route.length * 0.72));
    for (const cell of walk) {
      state.player.x = cell.x;
      state.player.y = cell.y;
      state.steps++;
      state.trail.push({ x: cell.x, y: cell.y });
      revealAround(cell.x, cell.y);
      const gi = state.gemsLeft.findIndex((g) => g.x === cell.x && g.y === cell.y);
      if (gi >= 0) { state.gemsLeft.splice(gi, 1); state.gemsGot++; }
      if (s.sealKey && cell.x === s.sealKey.x && cell.y === s.sealKey.y) {
        state.hasKey = true;
        state.portalOpen = true;
      }
    }
    state.player.px = state.player.x;
    state.player.py = state.player.y;
    state.elapsed = shot === "play" ? 41 : 96;
    state.objective = objectiveText();
    state.bannerUntil = performance.now() + 60000;
    burst(state.player, "#ffe9a8", 14);
    if (shot === "win") {
      state.hasKey = true;
      state.portalOpen = true;
      sectorWon();
    }
    setButtons();
  }
}

setButtons();
const shot = params.get("shot");
if (shot) applyShot(shot);
requestAnimationFrame(frame);

// Test hook: lets the maker's own verification drive the real game.
window.__labyrinth = { state, startSector, pathTo, queueStep, SECTORS };
