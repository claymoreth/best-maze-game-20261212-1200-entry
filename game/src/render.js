// Rendering for AURELIA — The Gilded Labyrinth.
// One canvas, painterly generated art: a marble floor and carved
// obsidian walls under lantern light, portrait medallions for the
// lantern keeper and the sentinels, and the golden exit portal.
// The right panel carries the timed, counted run and the map that
// fills in as the labyrinth is explored.

import { cellHash } from "./rng.js";

export const VIEW = { w: 1280, h: 720 };
// The played maze owns the left of the screen at near full height
// and stretches wider than tall; the right panel is narrowed to
// make room for the bigger board.
export const MAZE_BOX = { x: 6, y: 6, w: 772, h: 708 };
export const PANEL = { x: 790, y: 6, w: 484, h: 708 };

const GOLD = "#e8c268";
const GOLD_DIM = "#b98a2f";
const PARCHMENT = "#f3e5c0";
const CYAN = "#7fe7ff";

export function cellSize(sector) {
  return MAZE_BOX.h / sector.size;
}

export function cellW(sector) {
  return MAZE_BOX.w / sector.size;
}

export function cellCenter(sector, cx, cy) {
  return {
    x: MAZE_BOX.x + (cx + 0.5) * cellW(sector),
    y: MAZE_BOX.y + (cy + 0.5) * cellSize(sector),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "rgba(8,44,30,0.94)");
  grad.addColorStop(1, "rgba(4,22,15,0.96)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = "rgba(232,194,104,0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawButton(ctx, rect, label, hover, primary) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (primary) {
    grad.addColorStop(0, hover ? "#ffd98a" : "#e8c268");
    grad.addColorStop(1, hover ? "#c99b3a" : "#a87c28");
  } else {
    grad.addColorStop(0, hover ? "rgba(30,96,66,0.95)" : "rgba(10,52,36,0.92)");
    grad.addColorStop(1, "rgba(10,18,36,0.95)");
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = primary ? "#ffe9b0" : GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = primary ? "#2a1c05" : PARCHMENT;
  ctx.font = "600 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function drawBackdrop(ctx, assets, dim) {
  const img = assets.backdrop;
  if (img && img.complete && img.naturalWidth > 0) {
    const scale = Math.max(VIEW.w / img.naturalWidth, VIEW.h / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (VIEW.w - w) / 2, (VIEW.h - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#041a12";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  ctx.fillStyle = `rgba(2,14,9,${dim})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function titleText(ctx, y, scale) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255,190,70,0.55)";
  ctx.shadowBlur = 26;
  ctx.fillStyle = GOLD;
  ctx.font = `700 ${Math.round(84 * scale)}px Georgia, serif`;
  ctx.fillText("A U R E L I A", VIEW.w / 2, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PARCHMENT;
  ctx.font = `italic 400 ${Math.round(27 * scale)}px Georgia, serif`;
  ctx.fillText("The Gilded Labyrinth", VIEW.w / 2, y + 62 * scale);
  // Ornamental rule with a centre diamond.
  const cy = y + 98 * scale;
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(VIEW.w / 2 - 240 * scale, cy);
  ctx.lineTo(VIEW.w / 2 - 22 * scale, cy);
  ctx.moveTo(VIEW.w / 2 + 22 * scale, cy);
  ctx.lineTo(VIEW.w / 2 + 240 * scale, cy);
  ctx.stroke();
  ctx.save();
  ctx.translate(VIEW.w / 2, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = GOLD;
  const d = 8 * scale;
  ctx.fillRect(-d / 2, -d / 2, d, d);
  ctx.restore();
}

export function drawMenu(ctx, state, assets, t) {
  drawBackdrop(ctx, assets, 0.34);
  titleText(ctx, 128, 1);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(243,229,192,0.92)";
  ctx.font = "400 19px Georgia, serif";
  ctx.fillText("Five sealed sectors. One lantern. Find the golden portal before Lucifero finds you.", VIEW.w / 2, 292);
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary);
  ctx.fillStyle = "rgba(243,229,192,0.75)";
  ctx.font = "400 16px Georgia, serif";
  const best = state.save.bestTotal;
  ctx.fillText(
    best ? `Best full descent: ${formatTime(best.time)} · ${best.steps} steps · ${best.gems} star gems` : "WASD / arrows to walk · click a corridor to pathfind · Esc pauses",
    VIEW.w / 2, 672);
  drawMotes(ctx, t, 40);
}

export function drawHowTo(ctx, state, assets, t) {
  drawBackdrop(ctx, assets, 0.55);
  panelBox(ctx, 290, 84, 700, 552);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText("How to descend", VIEW.w / 2, 138);
  const lines = [
    ["Walk", "WASD or arrow keys. Click any corridor and Liebe pathfinds there."],
    ["The map", "The panel map fills in as you explore. Unexplored halls stay dark."],
    ["The portal", "Reach the golden portal. From Sector II it is sealed: find the seal key first."],
    ["Star gems", "Optional treasure in the dead ends. Every gem raises your score."],
    ["Lucifero", "The four-horned devil patrols the halls. A touch costs a heart and 10 seconds."],
    ["The run", "Every sector is timed and counted. Beat par, waste no steps, earn three stars."],
    ["Keys", "Esc / P pause · R restart sector · M mute · Enter confirms."],
  ];
  ctx.textAlign = "left";
  let y = 196;
  for (const [head, body] of lines) {
    ctx.fillStyle = GOLD;
    ctx.font = "700 19px Georgia, serif";
    ctx.fillText(head, 348, y);
    ctx.fillStyle = PARCHMENT;
    ctx.font = "400 17.5px Georgia, serif";
    ctx.fillText(body, 470, y);
    y += 52;
  }
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary);
  drawMotes(ctx, t, 24);
}

function drawMotes(ctx, t, count) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = ((i * 173.3 + Math.sin(t * 0.0004 + i) * 30) % VIEW.w + VIEW.w) % VIEW.w;
    const y = ((i * 97.7 - t * 0.012 * (1 + (i % 5) * 0.2)) % VIEW.h + VIEW.h) % VIEW.h;
    const r = 1 + (i % 3);
    ctx.fillStyle = `rgba(255,214,130,${0.16 + 0.14 * Math.sin(t * 0.002 + i * 1.7)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMaze(ctx, state, assets, t) {
  const { sector, explored } = state;
  const cs = cellSize(sector);
  const cw = cellW(sector);
  const box = MAZE_BOX;
  ctx.save();
  roundRect(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, 12);
  ctx.fillStyle = "#04091a";
  ctx.fill();
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // Black Clover scenery behind the played maze, drawn bright and
  // saturated so the glowing clover emblem, floating grimoires and
  // castle spires are unmistakable through the corridors.
  const mazeBg = assets.mapbg;
  if (mazeBg && mazeBg.complete && mazeBg.naturalWidth > 0) {
    ctx.save();
    ctx.filter = "brightness(1.5) contrast(1.12) saturate(1.35)";
    ctx.drawImage(mazeBg, box.x, box.y, box.w, box.h);
    ctx.restore();
  } else {
    ctx.fillStyle = "#081226";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  // Marble floor across the whole sector, translucent so the Black
  // Clover background stays visible in the corridors.
  if (assets.floor && assets.floor.complete && assets.floor.naturalWidth > 0) {
    const pat = ctx.createPattern(assets.floor, "repeat");
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.scale(cw * 4 / 768, cs * 4 / 768);
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, 768 * sector.size / 4, 768 * sector.size / 4);
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = "rgba(255,224,160,0.07)";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  } else {
    ctx.fillStyle = "#101d38";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  // Walls: carved obsidian crops, varied per cell, gold lip toward floor.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      if (sector.grid[y][x] === 1) {
        if (assets.wall && assets.wall.complete && assets.wall.naturalWidth > 0) {
          const h1 = cellHash(x, y, state.seed);
          const h2 = cellHash(y, x, state.seed + 7);
          const crop = 300;
          ctx.globalAlpha = 0.60;
          ctx.drawImage(assets.wall, h1 * (768 - crop), h2 * (768 - crop), crop, crop, px, py, cs + 0.6, cs + 0.6);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = "#1a2440";
          ctx.fillRect(px, py, cs + 0.6, cs + 0.6);
        }
        ctx.fillStyle = "rgba(2,5,20,0.22)";
        ctx.fillRect(px, py, cs + 0.6, cs + 0.6);
      }
    }
  }
  // Gold lips and contact shadows where wall meets floor.
  ctx.lineWidth = Math.max(1.8, cs * 0.09);
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      ctx.strokeStyle = "rgba(255,220,140,1)";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 3;
      ctx.beginPath();
      if (y + 1 < sector.size && sector.grid[y + 1][x] === 0) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cw, py + cs); }
      if (y - 1 >= 0 && sector.grid[y - 1][x] === 0) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
      if (x + 1 < sector.size && sector.grid[y][x + 1] === 0) { ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + cs); }
      if (x - 1 >= 0 && sector.grid[y][x - 1] === 0) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  // Darkness over the unexplored: the maze reads, the route is earned.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (!explored[y][x]) {
        ctx.fillStyle = "rgba(2,5,16,0.10)";
        ctx.fillRect(box.x + x * cs, box.y + y * cs, cs + 0.6, cs + 0.6);
      }
    }
  }

  drawPortal(ctx, state, assets, t);
  if (sector.sealKey && !state.hasKey) drawSealKey(ctx, state, t);
  for (const gem of state.gemsLeft) drawGem(ctx, sector, gem, t);
  for (const s of state.sentinels) drawSentinel(ctx, state, assets, s, t);
  drawHero(ctx, state, assets, t);

  // Lantern light around the keeper.
  const hero = cellCenter(sector, state.player.px, state.player.py);
  const flicker = 1 + Math.sin(t * 0.011) * 0.03 + Math.sin(t * 0.037) * 0.02;
  const light = ctx.createRadialGradient(hero.x, hero.y, cs * 0.4, hero.x, hero.y, cs * 5.2 * flicker);
  light.addColorStop(0, "rgba(255,196,92,0.30)");
  light.addColorStop(0.55, "rgba(255,170,70,0.10)");
  light.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = light;
  ctx.fillRect(box.x, box.y, box.w, box.h);

  drawMotes(ctx, t, 26);
  ctx.restore();
}

function medallion(ctx, img, cx, cy, r, ring, glow) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = r * 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#06231a";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = ring;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.stroke();
}

function drawHero(ctx, state, assets, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.player.px, state.player.py);
  const bob = Math.sin(t * 0.006) * cs * 0.03;
  const blink = state.invulnUntil > performance.now() && Math.floor(t / 110) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  medallion(ctx, assets.hero, c.x, c.y + bob, cs * 0.54, "#ffe9b0", "rgba(255,190,70,0.8)");
  ctx.restore();
}

function drawSentinel(ctx, state, assets, s, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, s.px, s.py);
  const bob = Math.sin(t * 0.004 + s.phase) * cs * 0.06;
  medallion(ctx, assets.sentinel, c.x, c.y + bob, cs * 0.5, "#ff5a4e", "rgba(255,70,50,0.8)");
}

function drawPortal(ctx, state, assets, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.sector.exit.x, state.sector.exit.y);
  const pulse = 1 + Math.sin(t * 0.004) * 0.05;
  const r = cs * 0.95 * pulse;
  ctx.save();
  ctx.shadowColor = state.portalOpen ? "rgba(255,196,92,0.95)" : "rgba(120,140,190,0.6)";
  ctx.shadowBlur = cs * 1.1;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.clip();
  if (assets.portal && assets.portal.complete && assets.portal.naturalWidth > 0) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(t * 0.00012);
    ctx.drawImage(assets.portal, -r, -r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = "#e8c268";
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  }
  if (!state.portalOpen) {
    ctx.fillStyle = "rgba(4,26,18,0.55)";
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = state.portalOpen ? GOLD : "#7d8db3";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = state.portalOpen ? GOLD : "#aab8d8";
  ctx.font = `700 ${Math.max(11, cs * 0.42)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 6;
  ctx.fillText(state.portalOpen ? "EXIT" : "SEALED", c.x, c.y - r - cs * 0.34);
  ctx.shadowBlur = 0;
}

function drawSealKey(ctx, state, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.sector.sealKey.x, state.sector.sealKey.y);
  const bob = Math.sin(t * 0.005) * cs * 0.08;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.shadowColor = "rgba(255,210,110,0.95)";
  ctx.shadowBlur = cs * 0.7;
  ctx.strokeStyle = GOLD;
  ctx.fillStyle = GOLD;
  ctx.lineWidth = Math.max(2.4, cs * 0.13);
  ctx.beginPath();
  ctx.arc(-cs * 0.16, 0, cs * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cs * 0.02, 0);
  ctx.lineTo(cs * 0.42, 0);
  ctx.moveTo(cs * 0.3, 0);
  ctx.lineTo(cs * 0.3, cs * 0.2);
  ctx.moveTo(cs * 0.42, 0);
  ctx.lineTo(cs * 0.42, cs * 0.26);
  ctx.stroke();
  ctx.restore();
}

function drawGem(ctx, sector, gem, t) {
  const cs = cellSize(sector);
  const c = cellCenter(sector, gem.x, gem.y);
  const bob = Math.sin(t * 0.005 + gem.x * 1.3 + gem.y) * cs * 0.06;
  const r = cs * 0.26;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.shadowColor = "rgba(127,231,255,0.9)";
  ctx.shadowBlur = cs * 0.55;
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, "#d8fbff");
  grad.addColorStop(0.5, "#57c8f2");
  grad.addColorStop(1, "#1c6fb8");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(230,252,255,0.9)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

function drawMinimap(ctx, state, assets, x, y, size) {
  const { sector, explored } = state;
  const cs = size / sector.size;
  // Black Clover scenery behind the map: clover grimoires and castle
  // spires frame a dark centre, dimmed so explored paths stay readable.
  ctx.save();
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 10);
  ctx.clip();
  const bg = assets && assets.mapbg;
  if (bg && bg.complete && bg.naturalWidth > 0) {
    ctx.drawImage(bg, x - 6, y - 6, size + 12, size + 12);
  } else {
    ctx.fillStyle = "rgba(3,18,12,0.9)";
    ctx.fillRect(x - 6, y - 6, size + 12, size + 12);
  }
  ctx.fillStyle = "rgba(2,14,9,0.42)";
  ctx.fillRect(x - 6, y - 6, size + 12, size + 12);
  ctx.globalAlpha = 0.94;
  for (let cy = 0; cy < sector.size; cy++) {
    for (let cx = 0; cx < sector.size; cx++) {
      if (!explored[cy][cx]) continue;
      ctx.fillStyle = sector.grid[cy][cx] === 1 ? "#1e6b4a" : "#c8a24d";
      ctx.fillRect(x + cx * cs, y + cy * cs, cs + 0.4, cs + 0.4);
    }
  }
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cs, y + (cy + 0.5) * cs, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (explored[sector.exit.y][sector.exit.x] || state.portalOpen) dot(sector.exit.x, sector.exit.y, "#ffd76a", Math.max(3, cs * 0.55));
  if (sector.sealKey && !state.hasKey && explored[sector.sealKey.y][sector.sealKey.x]) dot(sector.sealKey.x, sector.sealKey.y, "#ffe9a8", Math.max(2.4, cs * 0.4));
  for (const s of state.sentinels) dot(s.px, s.py, "#ff5a4e", Math.max(2.4, cs * 0.42));
  dot(state.player.px, state.player.py, "#ffffff", Math.max(3, cs * 0.55));
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x + (state.player.px + 0.5) * cs, y + (state.player.py + 0.5) * cs, Math.max(4.4, cs * 0.8), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 10);
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function hudRow(ctx, x, y, label, value, color, w) {
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(243,229,192,0.72)";
  ctx.font = "600 15px Georgia, serif";
  ctx.fillText(label, x, y);
  ctx.textAlign = "right";
  ctx.fillStyle = color || PARCHMENT;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(value, x + (w || 252), y);
}

export function drawPlay(ctx, state, assets, t) {
  drawBackdrop(ctx, assets, 0.78);
  drawMaze(ctx, state, assets, t);

  // Right panel: title, objective, the counted run and the filling map.
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  const px = PANEL.x + 22;
  const px2 = px + 228;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD;
  ctx.font = "700 28px Georgia, serif";
  ctx.fillText("AURELIA", px, PANEL.y + 36);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(243,229,192,0.8)";
  ctx.font = "italic 400 16px Georgia, serif";
  ctx.fillText(state.sector.spec.name, PANEL.x + PANEL.w - 22, PANEL.y + 38);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(243,229,192,0.75)";
  ctx.font = "400 14.5px Georgia, serif";
  ctx.fillText(state.objective, px, PANEL.y + 66);
  ctx.strokeStyle = "rgba(232,194,104,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, PANEL.y + 84);
  ctx.lineTo(PANEL.x + PANEL.w - 22, PANEL.y + 84);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText("THE RUN", px, PANEL.y + 108);
  // Compact two-column run stats so the map below can be much larger.
  hudRow(ctx, px, PANEL.y + 142, "TIME", formatTime(state.elapsed), state.elapsed > state.sector.spec.par ? "#ffb27a" : PARCHMENT, 212);
  hudRow(ctx, px2, PANEL.y + 142, "PAR", formatTime(state.sector.spec.par), null, 192);
  hudRow(ctx, px, PANEL.y + 176, "STEPS", String(state.steps), null, 212);
  hudRow(ctx, px2, PANEL.y + 176, "STAR GEMS", `${state.gemsGot} / ${state.sector.gems.length}`, CYAN, 192);
  hudRow(ctx, px, PANEL.y + 210, "SEAL KEY", state.sector.sealKey ? (state.hasKey ? "HELD" : "HIDDEN") : "—", state.hasKey ? GOLD : PARCHMENT, 212);
  // Hearts.
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(243,229,192,0.72)";
  ctx.font = "600 15px Georgia, serif";
  ctx.fillText("HEARTS", px2, PANEL.y + 210);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, px2 + 112 + i * 26, PANEL.y + 210, 11, i < state.hearts ? "#ff7a8a" : "rgba(120,130,160,0.4)");
  }
  ctx.fillStyle = GOLD;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText("MAP OF THE HALLS", px, PANEL.y + 248);
  drawMinimap(ctx, state, assets, px + 2, PANEL.y + 268, 300);
  // Legend + controls beside the map.
  const lx = px + 316;
  ctx.font = "400 14px Georgia, serif";
  const legend = [
    ["#ffffff", "You, Liebe"],
    ["#ffd76a", "Golden portal"],
    ["#ffe9a8", "Seal key"],
    ["#ff5a4e", "Lucifero"],
    ["#c8a24d", "Explored floor"],
  ];
  let ly = PANEL.y + 292;
  for (const [color, label] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx + 7, ly, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PARCHMENT;
    ctx.textAlign = "left";
    ctx.fillText(label, lx + 24, ly);
    ly += 30;
  }
  ctx.fillStyle = "rgba(243,229,192,0.72)";
  ctx.font = "400 13.5px Georgia, serif";
  ctx.fillText("WASD / arrows", lx, ly + 10);
  ctx.fillText("click to pathfind", lx, ly + 34);
  ctx.fillText("Esc pause", lx, ly + 58);
  ctx.fillText("R restart · M mute", lx, ly + 82);
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary);
}

function drawHeart(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, -r * 0.1, -r * 0.62, -r * 1.05, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.62, -r * 1.05, r * 1.25, -r * 0.1, 0, r * 0.85);
  ctx.fill();
  ctx.restore();
}

export function drawOverlay(ctx, state, assets, t) {
  drawPlay(ctx, state, assets, t);
  ctx.fillStyle = "rgba(2,14,9,0.66)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panelBox(ctx, 390, 150, 500, 420);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD;
  ctx.font = "700 40px Georgia, serif";
  ctx.fillText(state.overlayTitle, VIEW.w / 2, 222);
  ctx.fillStyle = PARCHMENT;
  ctx.font = "400 19px Georgia, serif";
  let y = 282;
  for (const line of state.overlayLines) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 34;
  }
  if (state.overlayStars !== null && state.overlayStars !== undefined) {
    for (let i = 0; i < 3; i++) {
      drawStar(ctx, VIEW.w / 2 + (i - 1) * 64, y + 16, 24, i < state.overlayStars ? GOLD : "rgba(120,130,160,0.45)");
    }
  }
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary);
}

function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255,200,90,0.8)";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
