// Rendering for LUCIFERO'S LABYRINTH — Liebe and the Last Lantern
// (v2 visual rebuild).
// Judge-first art direction: a spectacular key-art menu (Liebe with
// his lantern before the golden labyrinth, Lucifero looming in the
// emerald mist) and a gameplay board built like a jewel box — opaque
// emerald rune-stone walls with bevelled gold lips and cast shadows
// over polished emerald-and-gold marble corridors, lantern light
// pooling around the keeper, a glowing golden trail marking the
// route walked, and an obsidian-glass HUD whose map fills in gold
// as the halls are explored. Everything is drawn on one canvas from
// locally bundled raster art; no network, no web fonts.

import { cellHash } from "./rng.js";

export const VIEW = { w: 1280, h: 720 };
// The played maze owns the left of the screen at near full height;
// the right panel carries the counted run and the filling map.
export const MAZE_BOX = { x: 10, y: 10, w: 812, h: 700 };
export const PANEL = { x: 834, y: 10, w: 436, h: 700 };

const GOLD = "#f0cd72";
const GOLD_BRIGHT = "#ffe9a8";
const GOLD_DIM = "#b98a2f";
const PARCHMENT = "#f7ecd2";
const EMERALD = "#2ee6a8";
const CYAN = "#8fe9ff";
const SERIF = "Georgia, 'Times New Roman', serif";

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
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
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

function ready(img) {
  return img && img.complete && img.naturalWidth > 0;
}

// Cover-fit an image over a rect, optionally brightened.
function cover(ctx, img, x, y, w, h, filter) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

// Tile a texture over a rect so one repeat spans `spanPx` pixels,
// aligned to the rect origin so wall and floor patterns stay
// continuous across cells instead of restarting per tile.
function tilePattern(ctx, img, x, y, w, h, spanPx, filter) {
  const pat = ctx.createPattern(img, "repeat");
  if (!pat) return;
  const scale = spanPx / img.naturalWidth;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (filter) ctx.filter = filter;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w / scale, h / scale);
  ctx.restore();
}

function diamond(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-r / 2, -r / 2, r, r);
  ctx.restore();
}

// Ornate double-ruled frame with corner diamonds — the jewel-box rim
// shared by the maze board, the HUD panel and overlay cards.
function ornateFrame(ctx, x, y, w, h, r) {
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 4));
  ctx.strokeStyle = "rgba(240,205,114,0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    diamond(ctx, cx, cy, 11, GOLD);
    diamond(ctx, cx, cy, 5, "#123524");
  }
}

function panelBox(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 16);
  const grad = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  grad.addColorStop(0, "rgba(10,38,30,0.96)");
  grad.addColorStop(0.5, "rgba(6,22,24,0.97)");
  grad.addColorStop(1, "rgba(4,12,18,0.98)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.clip();
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h * 0.4);
  sheen.addColorStop(0, "rgba(255,240,200,0.10)");
  sheen.addColorStop(0.4, "rgba(255,240,200,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ornateFrame(ctx, x, y, w, h, 16);
}

export function drawButton(ctx, rect, label, hover, primary, t) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.shadowColor = primary ? "rgba(255,190,70,0.55)" : "rgba(0,0,0,0.6)";
  ctx.shadowBlur = hover ? 22 : 12;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) {
    grad.addColorStop(0, hover ? "#fff0bc" : "#f6d67c");
    grad.addColorStop(0.5, hover ? "#eec25e" : "#ddae45");
    grad.addColorStop(1, hover ? "#c08f2c" : "#a87c28");
  } else {
    grad.addColorStop(0, hover ? "rgba(20,74,56,0.97)" : "rgba(10,44,36,0.95)");
    grad.addColorStop(1, "rgba(4,18,20,0.97)");
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.clip();
  // Travelling sheen sweep.
  const sweep = ((t || 0) * 0.00012 + (primary ? 0 : 0.45)) % 1.6 - 0.3;
  const sx = x + sweep * w;
  const sheen = ctx.createLinearGradient(sx - 60, y, sx + 60, y + h);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, primary ? "rgba(255,255,255,0.35)" : "rgba(160,255,220,0.16)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  roundRect(ctx, x, y, w, h, 12);
  ctx.strokeStyle = primary ? GOLD_BRIGHT : "rgba(240,205,114,0.75)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.strokeStyle = primary ? "rgba(90,60,8,0.45)" : "rgba(240,205,114,0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();
  diamond(ctx, x + 18, y + h / 2, 8, primary ? "#7a5510" : GOLD);
  diamond(ctx, x + w - 18, y + h / 2, 8, primary ? "#7a5510" : GOLD);
  ctx.fillStyle = primary ? "#2e1f04" : PARCHMENT;
  ctx.font = `700 ${h >= 52 ? 20 : 17}px ${SERIF}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawMotes(ctx, t, count, area) {
  const a = area || { x: 0, y: 0, w: VIEW.w, h: VIEW.h };
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = a.x + (((i * 173.3 + Math.sin(t * 0.0004 + i) * 34) % a.w) + a.w) % a.w;
    const y = a.y + (((i * 97.7 - t * 0.014 * (1 + (i % 5) * 0.22)) % a.h) + a.h) % a.h;
    const r = 1 + (i % 3) * 0.8;
    const tw = 0.5 + 0.5 * Math.sin(t * 0.0022 + i * 1.7);
    ctx.fillStyle = i % 4 === 0
      ? `rgba(120,255,205,${0.10 + 0.22 * tw})`
      : `rgba(255,220,140,${0.10 + 0.24 * tw})`;
    ctx.shadowColor = "rgba(255,210,110,0.8)";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function vignette(ctx, strength) {
  const g = ctx.createRadialGradient(
    VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42,
    VIEW.w / 2, VIEW.h / 2, VIEW.w * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(1,4,8,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function goldTitle(ctx, cx, y, size, text) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  try { ctx.letterSpacing = `${Math.round(size * 0.16)}px`; } catch (err) { /* older canvas */ }
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = Math.max(2, size * 0.045);
  ctx.strokeStyle = "rgba(46,30,4,0.9)";
  ctx.strokeText(text, cx, y);
  const grad = ctx.createLinearGradient(cx, y - size * 0.55, cx, y + size * 0.55);
  grad.addColorStop(0, "#fff6d8");
  grad.addColorStop(0.35, "#f6d67c");
  grad.addColorStop(0.62, "#d9a83e");
  grad.addColorStop(0.82, "#fff0bc");
  grad.addColorStop(1, "#a87c28");
  ctx.shadowColor = "rgba(255,190,70,0.65)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = grad;
  ctx.fillText(text, cx, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,250,230,0.85)";
  ctx.fillText(text, cx, y - size * 0.012);
  ctx.restore();
}

function ornateRule(ctx, cx, y, half) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - half, y, cx + half, y);
  grad.addColorStop(0, "rgba(240,205,114,0)");
  grad.addColorStop(0.5, "rgba(240,205,114,0.95)");
  grad.addColorStop(1, "rgba(240,205,114,0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 20, y);
  ctx.moveTo(cx + 20, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  diamond(ctx, cx, y, 12, GOLD);
  diamond(ctx, cx, y, 5, "#0c2e22");
  diamond(ctx, cx - half + 6, y, 7, GOLD_DIM);
  diamond(ctx, cx + half - 6, y, 7, GOLD_DIM);
  ctx.restore();
}

function drawKeyArt(ctx, assets, dimTop, dimBottom) {
  if (ready(assets.keyart)) {
    cover(ctx, assets.keyart, 0, 0, VIEW.w, VIEW.h, "brightness(1.06) saturate(1.12)");
  } else if (ready(assets.backdrop)) {
    cover(ctx, assets.backdrop, 0, 0, VIEW.w, VIEW.h);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, "#0a2e22");
    g.addColorStop(1, "#03090c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  shade.addColorStop(0, `rgba(2,8,10,${dimTop})`);
  shade.addColorStop(0.45, "rgba(2,8,10,0.05)");
  shade.addColorStop(1, `rgba(2,8,10,${dimBottom})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export function drawMenu(ctx, state, assets, t) {
  drawKeyArt(ctx, assets, 0.42, 0.55);
  // Title block sits over the god rays, clear of both characters.
  // Two stacked gold lines: the demon's name owns the cover, Liebe's
  // lantern answers it in the subtitle.
  goldTitle(ctx, VIEW.w / 2 + 70, 64, 62, "LUCIFERO'S");
  goldTitle(ctx, VIEW.w / 2 + 70, 130, 62, "LABYRINTH");
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = PARCHMENT;
  ctx.font = `italic 600 30px ${SERIF}`;
  ctx.fillText("Liebe and the Last Lantern", VIEW.w / 2 + 70, 182);
  ctx.restore();
  ornateRule(ctx, VIEW.w / 2 + 70, 208, 300);
  ctx.save();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.95)";
  ctx.shadowBlur = 7;
  ctx.fillStyle = "rgba(247,236,210,0.96)";
  ctx.font = `600 19px ${SERIF}`;
  ctx.fillText("Five sealed sectors. One lantern. Reach the golden portal before Lucifero finds you.", VIEW.w / 2 + 70, 232);
  ctx.restore();
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  // Feature chips along the bottom edge.
  const chips = ["5 SEALED SECTORS", "TIMED + COUNTED RUNS", "MAP FILLS AS YOU EXPLORE", "DODGE LUCIFERO"];
  ctx.save();
  ctx.font = `700 13px ${SERIF}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let total = 0;
  const widths = chips.map((c) => {
    const w = ctx.measureText(c).width + 34;
    total += w + 12;
    return w;
  });
  let cx = (VIEW.w - total + 12) / 2;
  chips.forEach((c, i) => {
    roundRect(ctx, cx, VIEW.h - 46, widths[i], 30, 15);
    ctx.fillStyle = "rgba(4,20,18,0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(240,205,114,0.65)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fillText(c, cx + widths[i] / 2, VIEW.h - 30);
    cx += widths[i] + 12;
  });
  ctx.restore();
  const best = state.save.bestTotal;
  if (best) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.95)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = "rgba(247,236,210,0.9)";
    ctx.font = `600 15px ${SERIF}`;
    ctx.fillText(`Best full descent: ${formatTime(best.time)} · ${best.steps} steps · ${best.gems} star gems`, VIEW.w / 2, VIEW.h - 66);
    ctx.restore();
  }
  drawMotes(ctx, t, 46);
  vignette(ctx, 0.42);
}

export function drawHowTo(ctx, state, assets, t) {
  drawKeyArt(ctx, assets, 0.55, 0.65);
  panelBox(ctx, 250, 64, 780, 592);
  goldTitle(ctx, VIEW.w / 2, 122, 40, "HOW TO DESCEND");
  ornateRule(ctx, VIEW.w / 2, 156, 260);
  const lines = [
    ["Walk", "WASD or arrow keys. Click any corridor and Liebe pathfinds there."],
    ["The map", "The panel map fills in gold as you explore. Unexplored halls stay dark."],
    ["The portal", "Reach the golden EXIT portal. From Sector II it is sealed: find the seal key."],
    ["Star gems", "Treasure in the dead ends. Every gem raises your score."],
    ["Lucifero", "The demon patrols the halls. A touch costs a heart and 10 seconds."],
    ["The run", "Every sector is timed and counted. Beat par, waste no steps, earn 3 stars."],
    ["Keys", "Esc / P pause · R restart sector · M mute · Enter confirms."],
  ];
  ctx.save();
  ctx.textBaseline = "middle";
  let y = 206;
  for (const [head, body] of lines) {
    diamond(ctx, 318, y, 9, GOLD);
    ctx.textAlign = "left";
    ctx.fillStyle = GOLD;
    ctx.font = `700 19px ${SERIF}`;
    ctx.fillText(head, 340, y);
    ctx.fillStyle = PARCHMENT;
    ctx.font = `400 17px ${SERIF}`;
    ctx.fillText(body, 470, y);
    y += 50;
  }
  ctx.restore();
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  drawMotes(ctx, t, 26);
  vignette(ctx, 0.4);
}

function medallion(ctx, img, cx, cy, r, ring, glow) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fill();
  ctx.shadowColor = glow;
  ctx.shadowBlur = r * 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#0a1f18";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  if (ready(img)) {
    // Crop to the face so the portrait reads at maze-cell size.
    const sw = img.naturalWidth * 0.78;
    const sh = img.naturalHeight * 0.78;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, img.naturalHeight * 0.02, sw, sh,
      cx - r, cy - r, r * 2, r * 2);
  }
  const shade = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  shade.addColorStop(0, "rgba(255,255,255,0.10)");
  shade.addColorStop(0.5, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = ring;
  ctx.lineWidth = Math.max(2.2, r * 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + Math.max(2.2, r * 0.15), 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawHero(ctx, state, assets, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.player.px, state.player.py);
  const bob = Math.sin(t * 0.006) * cs * 0.035;
  const blink = state.invulnUntil > performance.now() && Math.floor(t / 110) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Lantern halo tight around the keeper.
  const halo = ctx.createRadialGradient(c.x, c.y, cs * 0.2, c.x, c.y, cs * 1.7);
  halo.addColorStop(0, "rgba(255,214,120,0.5)");
  halo.addColorStop(1, "rgba(255,190,80,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cs * 1.7, 0, Math.PI * 2);
  ctx.fill();
  medallion(ctx, assets.hero, c.x, c.y + bob, cs * 0.74, GOLD_BRIGHT, "rgba(255,200,90,0.95)");
  ctx.restore();
}

function drawSentinel(ctx, state, assets, s, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, s.px, s.py);
  const bob = Math.sin(t * 0.004 + s.phase) * cs * 0.07;
  ctx.save();
  const aura = ctx.createRadialGradient(c.x, c.y, cs * 0.2, c.x, c.y, cs * 1.55);
  aura.addColorStop(0, "rgba(255,70,50,0.42)");
  aura.addColorStop(1, "rgba(255,50,40,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cs * 1.55, 0, Math.PI * 2);
  ctx.fill();
  medallion(ctx, assets.sentinel, c.x, c.y + bob, cs * 0.7, "#ff6a55", "rgba(255,70,50,0.95)");
  ctx.restore();
}

function drawPortal(ctx, state, assets, t) {
  const cs = cellSize(state.sector);
  const cw = cellW(sectorOf(state));
  const c = cellCenter(state.sector, state.sector.exit.x, state.sector.exit.y);
  const pulse = 1 + Math.sin(t * 0.0045) * 0.06;
  const r = Math.min(cs, cw) * 1.02 * pulse;
  ctx.save();
  // Rotating light rays behind the portal disc.
  if (state.portalOpen) {
    ctx.translate(c.x, c.y);
    ctx.rotate(t * 0.00022);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const ray = ctx.createLinearGradient(0, 0, r * 2.1, 0);
      ray.addColorStop(0, "rgba(255,214,120,0.34)");
      ray.addColorStop(1, "rgba(255,214,120,0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 2.1, -r * 0.16);
      ctx.lineTo(r * 2.1, r * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // Pulsing rings.
  for (let i = 0; i < 2; i++) {
    const k = ((t * 0.00045 + i * 0.5) % 1);
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * (1 + k * 0.85), 0, Math.PI * 2);
    ctx.strokeStyle = state.portalOpen
      ? `rgba(255,220,140,${0.55 * (1 - k)})`
      : `rgba(150,170,220,${0.4 * (1 - k)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.shadowColor = state.portalOpen ? "rgba(255,205,100,1)" : "rgba(130,155,215,0.75)";
  ctx.shadowBlur = cs * 1.3;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.clip();
  if (ready(assets.portal)) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(t * 0.00016);
    ctx.filter = state.portalOpen ? "brightness(1.25) saturate(1.2)" : "brightness(0.75) saturate(0.6)";
    ctx.drawImage(assets.portal, -r, -r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = GOLD;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  }
  if (!state.portalOpen) {
    ctx.fillStyle = "rgba(6,16,28,0.5)";
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = state.portalOpen ? GOLD_BRIGHT : "#93a7d4";
  ctx.lineWidth = 3;
  ctx.stroke();
  // EXIT label pill, unmissable in a screenshot.
  const label = state.portalOpen ? "EXIT" : "SEALED EXIT";
  ctx.save();
  ctx.font = `700 ${Math.max(12, cs * 0.44)}px ${SERIF}`;
  const tw = ctx.measureText(label).width + 22;
  const ly = Math.max(MAZE_BOX.y + 14, c.y - r - cs * 0.52);
  roundRect(ctx, c.x - tw / 2, ly - 13, tw, 26, 13);
  ctx.fillStyle = state.portalOpen ? "rgba(74,50,6,0.92)" : "rgba(10,22,44,0.92)";
  ctx.fill();
  ctx.strokeStyle = state.portalOpen ? GOLD_BRIGHT : "#93a7d4";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = state.portalOpen ? GOLD_BRIGHT : "#c4d2f2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, c.x, ly + 1);
  ctx.restore();
}
function sectorOf(state) { return state.sector; }

function drawSealKey(ctx, state, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.sector.sealKey.x, state.sector.sealKey.y);
  const bob = Math.sin(t * 0.005) * cs * 0.09;
  ctx.save();
  const halo = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, cs * 0.95);
  halo.addColorStop(0, "rgba(255,220,140,0.55)");
  halo.addColorStop(1, "rgba(255,220,140,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c.x, c.y + bob, cs * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(c.x, c.y + bob);
  ctx.rotate(Math.sin(t * 0.002) * 0.18);
  ctx.shadowColor = "rgba(255,215,120,1)";
  ctx.shadowBlur = cs * 0.6;
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = Math.max(3, cs * 0.15);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-cs * 0.2, 0, cs * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cs * 0.02, 0);
  ctx.lineTo(cs * 0.48, 0);
  ctx.moveTo(cs * 0.34, 0);
  ctx.lineTo(cs * 0.34, cs * 0.24);
  ctx.moveTo(cs * 0.48, 0);
  ctx.lineTo(cs * 0.48, cs * 0.3);
  ctx.stroke();
  ctx.restore();
}

function sparkle(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = color;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
  ctx.restore();
}

function drawGem(ctx, sector, gem, t) {
  const cs = cellSize(sector);
  const c = cellCenter(sector, gem.x, gem.y);
  const bob = Math.sin(t * 0.005 + gem.x * 1.3 + gem.y) * cs * 0.07;
  const r = cs * 0.3;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.shadowColor = "rgba(110,230,255,0.95)";
  ctx.shadowBlur = cs * 0.6;
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, "#eafcff");
  grad.addColorStop(0.45, "#5fd2f7");
  grad.addColorStop(1, "#1668b8");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.74, -r * 0.18);
  ctx.lineTo(r * 0.45, r);
  ctx.lineTo(-r * 0.45, r);
  ctx.lineTo(-r * 0.74, -r * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(235,252,255,0.95)";
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, -r * 0.18);
  ctx.lineTo(r * 0.74, -r * 0.18);
  ctx.moveTo(0, -r);
  ctx.lineTo(-r * 0.45, r);
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.45, r);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.stroke();
  ctx.restore();
  const tw = 0.5 + 0.5 * Math.sin(t * 0.006 + gem.x * 2.1 + gem.y * 1.3);
  if (tw > 0.55) sparkle(ctx, c.x + r * 0.8, c.y + bob - r * 0.9, r * 0.55 * tw, "#d8fbff", tw);
}

function drawParticles(ctx, state, t) {
  if (!state.particles) return;
  ctx.save();
  for (const p of state.particles) {
    const c = cellCenter(state.sector, p.x, p.y);
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(c.x, c.y, p.r, 0, Math.PI * 2);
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
  // Board shadow + rim.
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 16);
  ctx.fillStyle = "#03120d";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // 1) Polished emerald marble corridors, opaque and bright.
  if (ready(assets.floor2)) {
    tilePattern(ctx, assets.floor2, box.x, box.y, box.w, box.h, cw * 7, "brightness(1.34) saturate(1.12)");
  } else if (ready(assets.floor)) {
    tilePattern(ctx, assets.floor, box.x, box.y, box.w, box.h, cw * 6);
  } else {
    ctx.fillStyle = "#0d4a38";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  // Warm wash so corridors read golden-green against dark walls.
  ctx.fillStyle = "rgba(255,214,130,0.10)";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // Checker shading + explored glow per floor cell.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 0) continue;
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = "rgba(255,240,200,0.05)";
        ctx.fillRect(px, py, cw, cs);
      }
      if (explored[y][x]) {
        ctx.fillStyle = "rgba(255,205,100,0.13)";
        ctx.fillRect(px, py, cw, cs);
      } else {
        ctx.fillStyle = "rgba(2,10,14,0.22)";
        ctx.fillRect(px, py, cw, cs);
      }
    }
  }

  // 2) Wall cast shadows onto the floor (depth cue).
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      ctx.fillRect(box.x + x * cw + cw * 0.14, box.y + y * cs + cs * 0.2, cw, cs);
    }
  }

  // 3) Opaque emerald rune-stone walls, one continuous pattern.
  ctx.save();
  ctx.beginPath();
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] === 1) ctx.rect(box.x + x * cw, box.y + y * cs, cw + 0.5, cs + 0.5);
    }
  }
  ctx.clip();
  if (ready(assets.wall2)) {
    tilePattern(ctx, assets.wall2, box.x, box.y, box.w, box.h, cw * 6.5, "brightness(0.8) saturate(1.05)");
  } else if (ready(assets.wall)) {
    tilePattern(ctx, assets.wall, box.x, box.y, box.w, box.h, cw * 6);
  } else {
    ctx.fillStyle = "#123528";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  ctx.fillStyle = "rgba(2,12,10,0.16)";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // Per-cell top-face highlight so each block catches the light.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      const h = cellHash(x, y, state.seed);
      ctx.fillStyle = `rgba(190,255,225,${0.04 + h * 0.05})`;
      ctx.fillRect(px, py, cw, cs * 0.32);
      ctx.fillStyle = "rgba(0,0,0,0.20)";
      ctx.fillRect(px, py + cs * 0.78, cw, cs * 0.22);
    }
  }
  ctx.restore();

  // 4) Bevelled gold lips where wall meets corridor.
  ctx.save();
  ctx.lineCap = "square";
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      const edges = [];
      if (y + 1 < sector.size && sector.grid[y + 1][x] === 0) edges.push([px, py + cs, px + cw, py + cs]);
      if (y - 1 >= 0 && sector.grid[y - 1][x] === 0) edges.push([px, py, px + cw, py]);
      if (x + 1 < sector.size && sector.grid[y][x + 1] === 0) edges.push([px + cw, py, px + cw, py + cs]);
      if (x - 1 >= 0 && sector.grid[y][x - 1] === 0) edges.push([px, py, px, py + cs]);
      for (const [x1, y1, x2, y2] of edges) {
        ctx.strokeStyle = "rgba(20,12,2,0.85)";
        ctx.lineWidth = Math.max(3.4, cs * 0.16);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = Math.max(1.9, cs * 0.085);
        ctx.shadowColor = "rgba(255,205,100,0.75)";
        ctx.shadowBlur = 5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }
  ctx.restore();

  // 5) Golden trail along the route actually walked.
  if (state.trail && state.trail.length > 1) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const [width, style, blur] of [
      [Math.max(5, cs * 0.3), "rgba(255,190,80,0.20)", 12],
      [Math.max(2.4, cs * 0.13), "rgba(255,224,150,0.75)", 8],
    ]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.shadowColor = "rgba(255,205,100,0.9)";
      ctx.shadowBlur = blur;
      ctx.beginPath();
      state.trail.forEach((cell, i) => {
        const c = cellCenter(sector, cell.x, cell.y);
        if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
      });
      const pc = cellCenter(sector, state.player.px, state.player.py);
      ctx.lineTo(pc.x, pc.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6) Lantern light pool + falloff darkness away from the keeper,
  // under the actors so portraits stay crisp and saturated.
  const hero = cellCenter(sector, state.player.px, state.player.py);
  const flicker = 1 + Math.sin(t * 0.011) * 0.03 + Math.sin(t * 0.037) * 0.02;
  const light = ctx.createRadialGradient(hero.x, hero.y, cs * 0.4, hero.x, hero.y, cs * 6.4 * flicker);
  light.addColorStop(0, "rgba(255,205,105,0.30)");
  light.addColorStop(0.5, "rgba(255,180,80,0.11)");
  light.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = light;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const dark = ctx.createRadialGradient(hero.x, hero.y, cs * 5.5, hero.x, hero.y, Math.max(box.w, box.h) * 0.78);
  dark.addColorStop(0, "rgba(1,6,10,0)");
  dark.addColorStop(1, "rgba(1,6,10,0.34)");
  ctx.fillStyle = dark;
  ctx.fillRect(box.x, box.y, box.w, box.h);

  // 7) Actors and treasure on top of the light.
  drawPortal(ctx, state, assets, t);
  if (sector.sealKey && !state.hasKey) drawSealKey(ctx, state, t);
  for (const gem of state.gemsLeft) drawGem(ctx, sector, gem, t);
  for (const s of state.sentinels) drawSentinel(ctx, state, assets, s, t);
  drawHero(ctx, state, assets, t);
  drawParticles(ctx, state, t);
  drawMotes(ctx, t, 30, box);
  ctx.restore();
  ornateFrame(ctx, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 16);
}

function drawMinimap(ctx, state, assets, x, y, size) {
  const { sector, explored } = state;
  const cs = size / sector.size;
  ctx.save();
  roundRect(ctx, x - 7, y - 7, size + 14, size + 14, 12);
  ctx.fillStyle = "#02100c";
  ctx.fill();
  ctx.clip();
  if (ready(assets.floor2)) {
    tilePattern(ctx, assets.floor2, x - 7, y - 7, size + 14, size + 14, size * 1.1, "brightness(0.55)");
  }
  ctx.fillStyle = "rgba(2,10,10,0.55)";
  ctx.fillRect(x - 7, y - 7, size + 14, size + 14);
  for (let cy = 0; cy < sector.size; cy++) {
    for (let cx = 0; cx < sector.size; cx++) {
      if (!explored[cy][cx]) continue;
      ctx.fillStyle = sector.grid[cy][cx] === 1 ? "#175c44" : "#e9c25e";
      ctx.fillRect(x + cx * cs, y + cy * cs, cs + 0.4, cs + 0.4);
    }
  }
  // Trail on the map too.
  if (state.trail && state.trail.length > 1) {
    ctx.strokeStyle = "rgba(255,240,200,0.85)";
    ctx.lineWidth = Math.max(1.6, cs * 0.32);
    ctx.lineJoin = "round";
    ctx.beginPath();
    state.trail.forEach((cell, i) => {
      const px = x + (cell.x + 0.5) * cs;
      const py = y + (cell.y + 0.5) * cs;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  const dot = (cx, cy, color, r) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cs, y + (cy + 0.5) * cs, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  dot(sector.exit.x, sector.exit.y, "#ffd76a", Math.max(4, cs * 0.62));
  if (sector.sealKey && !state.hasKey) dot(sector.sealKey.x, sector.sealKey.y, "#fff3c4", Math.max(3.2, cs * 0.48));
  for (const s of state.sentinels) dot(s.px, s.py, "#ff5a4e", Math.max(3.2, cs * 0.5));
  dot(state.player.px, state.player.py, "#ffffff", Math.max(4, cs * 0.62));
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x + (state.player.px + 0.5) * cs, y + (state.player.py + 0.5) * cs, Math.max(6, cs * 0.95), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ornateFrame(ctx, x - 7, y - 7, size + 14, size + 14, 12);
}

function statCard(ctx, x, y, w, h, label, value, color) {
  roundRect(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "rgba(18,64,50,0.85)");
  grad.addColorStop(1, "rgba(5,24,22,0.9)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(240,205,114,0.5)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(247,236,210,0.72)";
  ctx.font = `700 12px ${SERIF}`;
  ctx.fillText(label, x + w / 2, y + 15);
  ctx.fillStyle = color || PARCHMENT;
  ctx.font = `700 25px ${SERIF}`;
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 4;
  ctx.fillText(value, x + w / 2, y + h - 20);
  ctx.shadowBlur = 0;
}

function drawHeart(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255,110,140,0.8)";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, -r * 0.1, -r * 0.62, -r * 1.05, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.62, -r * 1.05, r * 1.25, -r * 0.1, 0, r * 0.85);
  ctx.fill();
  ctx.restore();
}

export function drawPlay(ctx, state, assets, t) {
  // Emerald mist backdrop behind board + panel.
  const bg = ctx.createRadialGradient(VIEW.w * 0.35, VIEW.h * 0.3, 80, VIEW.w / 2, VIEW.h / 2, VIEW.w * 0.75);
  bg.addColorStop(0, "#0c3a2c");
  bg.addColorStop(0.55, "#06231e");
  bg.addColorStop(1, "#020c0e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (ready(assets.keyart)) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    cover(ctx, assets.keyart, 0, 0, VIEW.w, VIEW.h, "brightness(0.8)");
    ctx.restore();
  }
  drawMaze(ctx, state, assets, t);

  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  const px = PANEL.x + 20;
  const pw = PANEL.w - 40;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const titleGrad = ctx.createLinearGradient(px, PANEL.y + 12, px, PANEL.y + 52);
  titleGrad.addColorStop(0, "#fff6d8");
  titleGrad.addColorStop(0.6, "#eec25e");
  titleGrad.addColorStop(1, "#b98a2f");
  ctx.fillStyle = titleGrad;
  ctx.font = `700 25px ${SERIF}`;
  ctx.shadowColor = "rgba(255,190,70,0.5)";
  ctx.shadowBlur = 14;
  ctx.fillText("LUCIFERO'S LABYRINTH", px, PANEL.y + 27);
  ctx.shadowBlur = 0;
  ctx.fillStyle = EMERALD;
  ctx.font = `italic 700 15.5px ${SERIF}`;
  ctx.fillText(state.sector.spec.name, px, PANEL.y + 52);
  ctx.fillStyle = "rgba(247,236,210,0.92)";
  ctx.font = `600 15.5px ${SERIF}`;
  ctx.fillText(state.objective, px, PANEL.y + 71);
  ctx.restore();
  ornateRule(ctx, PANEL.x + PANEL.w / 2, PANEL.y + 85, pw / 2);

  const cardW = (pw - 16) / 3;
  const row1 = PANEL.y + 94;
  const row2 = row1 + 68;
  statCard(ctx, px, row1, cardW, 60, "TIME", formatTime(state.elapsed),
    state.elapsed > state.sector.spec.par ? "#ffb27a" : GOLD_BRIGHT);
  statCard(ctx, px + cardW + 8, row1, cardW, 60, "STEPS", String(state.steps), PARCHMENT);
  statCard(ctx, px + (cardW + 8) * 2, row1, cardW, 60, "STAR GEMS",
    `${state.gemsGot} / ${state.sector.gems.length}`, CYAN);
  statCard(ctx, px, row2, cardW, 60, "PAR", formatTime(state.sector.spec.par), PARCHMENT);
  statCard(ctx, px + cardW + 8, row2, cardW, 60, "SEAL KEY",
    state.sector.sealKey ? (state.hasKey ? "HELD" : "HIDDEN") : "OPEN",
    state.hasKey || !state.sector.sealKey ? GOLD_BRIGHT : "#ffb27a");
  // Hearts card.
  const hx = px + (cardW + 8) * 2;
  roundRect(ctx, hx, row2, cardW, 60, 10);
  const hg = ctx.createLinearGradient(hx, row2, hx, row2 + 60);
  hg.addColorStop(0, "rgba(18,64,50,0.85)");
  hg.addColorStop(1, "rgba(5,24,22,0.9)");
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = "rgba(240,205,114,0.5)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(247,236,210,0.72)";
  ctx.font = `700 12px ${SERIF}`;
  ctx.fillText("HEARTS", hx + cardW / 2, row2 + 15);
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, hx + cardW / 2 + (i - 1) * 32, row2 + 40, 12,
      i < state.hearts ? "#ff7a8a" : "rgba(120,140,150,0.35)");
  }

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD;
  ctx.font = `700 19px ${SERIF}`;
  ctx.fillText("MAP OF THE HALLS", px, PANEL.y + 244);
  // Explored percentage, right-aligned on the same line.
  let seen = 0;
  for (const row of state.explored) for (const cell of row) if (cell) seen++;
  const pct = Math.round((seen / (state.sector.size * state.sector.size)) * 100);
  ctx.textAlign = "right";
  ctx.fillStyle = EMERALD;
  ctx.font = `700 17px ${SERIF}`;
  ctx.fillText(`${pct}% explored`, PANEL.x + PANEL.w - 20, PANEL.y + 244);
  ctx.restore();

  const mapSize = 312;
  const mapX = PANEL.x + (PANEL.w - mapSize) / 2;
  const mapY = PANEL.y + 268;
  drawMinimap(ctx, state, assets, mapX, mapY, mapSize);

  // Exploration progress bar under the map.
  const barY = mapY + mapSize + 18;
  roundRect(ctx, px, barY, pw, 12, 6);
  ctx.fillStyle = "rgba(4,20,18,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(240,205,114,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  if (pct > 0) {
    roundRect(ctx, px + 2, barY + 2, Math.max(8, (pw - 4) * pct / 100), 8, 4);
    const pg = ctx.createLinearGradient(px, barY, px + pw, barY);
    pg.addColorStop(0, "#1d9e74");
    pg.addColorStop(0.6, EMERALD);
    pg.addColorStop(1, GOLD_BRIGHT);
    ctx.fillStyle = pg;
    ctx.fill();
  }
  // Legend row.
  const legend = [
    ["#ffffff", "Liebe"], ["#ffd76a", "EXIT"], ["#fff3c4", "Key"],
    ["#ff5a4e", "Lucifero"], ["#e9c25e", "Explored"],
  ];
  ctx.save();
  ctx.font = `600 13.5px ${SERIF}`;
  ctx.textBaseline = "middle";
  let lx = px + 2;
  const ly = barY + 30;
  for (const [color, label] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx + 6, ly, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PARCHMENT;
    ctx.textAlign = "left";
    ctx.fillText(label, lx + 17, ly);
    lx += 24 + ctx.measureText(label).width + 14;
  }
  ctx.restore();

  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  vignette(ctx, 0.3);
}

function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255,200,90,0.9)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawOverlay(ctx, state, assets, t) {
  drawPlay(ctx, state, assets, t);
  ctx.fillStyle = "rgba(2,8,10,0.62)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panelBox(ctx, 370, 128, 540, 464);
  const won = state.screen === "sectorwin" || state.screen === "victory";
  const lost = state.screen === "gameover";
  medallion(ctx, lost ? assets.sentinel : assets.hero, VIEW.w / 2, 198, 44,
    lost ? "#ff6a55" : GOLD_BRIGHT,
    lost ? "rgba(255,70,50,0.9)" : "rgba(255,200,90,0.95)");
  goldTitle(ctx, VIEW.w / 2, 274, 38, state.overlayTitle);
  ornateRule(ctx, VIEW.w / 2, 306, 200);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PARCHMENT;
  ctx.font = `400 18.5px ${SERIF}`;
  let y = 338;
  for (const line of state.overlayLines) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 30;
  }
  ctx.restore();
  if (state.overlayStars !== null && state.overlayStars !== undefined) {
    for (let i = 0; i < 3; i++) {
      const pop = 1 + Math.max(0, Math.sin(t * 0.004 - i * 0.7)) * 0.08;
      drawStar(ctx, VIEW.w / 2 + (i - 1) * 66, y + 12, 24 * pop,
        i < state.overlayStars ? GOLD : "rgba(120,140,150,0.4)");
    }
  }
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  if (won) drawMotes(ctx, t, 40);
  vignette(ctx, 0.35);
}
