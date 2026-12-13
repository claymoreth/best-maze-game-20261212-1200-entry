// Rendering for LUCIFERO'S LABYRINTH — Liebe and the Last Lantern
// (v5 ROYAL PALACE GOLD: total contrast from the dark v1-v4. A
// bright palace ballroom — white marble floors with gold inlay,
// ivory marble walls with gold trim, crystal light, warm sunlight
// shafts, emerald accents used sparingly, elegant dark serif on
// ivory, negative space and restraint instead of ornament piled on
// darkness.) The menu stays split-screen editorial: an ivory
// title panel on the left, the palace vista letterboxed on the
// right. Gameplay keeps the full-height centre maze with floating
// ivory-glass HUD pills and the gold-ringed circular minimap.
// One canvas, bundled raster art, no network.

import { cellHash } from "./rng.js";

export const VIEW = { w: 1280, h: 720 };
// The played maze is a near-full-height square at centre stage
// (696px, enlarged per Mana 13 Dec — the 640px board read too
// small); HUD lives on both flanks so nothing covers the board
// except the slim timer pill at the top edge.
export const MAZE_BOX = { x: 292, y: 12, w: 696, h: 696 };

const GOLD = "#c99b3a";
const GOLD_BRIGHT = "#e8bc52";
const GOLD_DIM = "#9a741f";
const PARCHMENT = "#33261a"; // dark ink serif on ivory
const EMERALD = "#0a8a5f";
const CYAN = "#0b7ea8";
const IVORY = "#fdf8ec";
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

// Faceted jewel: gold setting, emerald (or given) stone, bright
// top facet + sparkle point. The luxury accent used everywhere.
function gemDiamond(ctx, cx, cy, r, stone) {
  ctx.save();
  ctx.shadowColor = "rgba(255,205,100,0.85)";
  ctx.shadowBlur = r * 0.9;
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const set = ctx.createLinearGradient(-r / 2, -r / 2, r / 2, r / 2);
  set.addColorStop(0, "#fff3c4");
  set.addColorStop(0.5, "#d9a83e");
  set.addColorStop(1, "#8a6414");
  ctx.fillStyle = set;
  ctx.fillRect(-r / 2, -r / 2, r, r);
  ctx.shadowBlur = 0;
  const s = r * 0.62;
  const gem = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  gem.addColorStop(0, "#baffdf");
  gem.addColorStop(0.45, stone || "#12c98a");
  gem.addColorStop(1, "#04503a");
  ctx.fillStyle = gem;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2);
  ctx.lineTo(s / 2, -s / 2);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Filigree corner flourish: twin scroll arcs running along both
// edges from a corner, ending in a gem. dx/dy point inward.
function cornerFlourish(ctx, x, y, dx, dy, len) {
  ctx.save();
  ctx.strokeStyle = "rgba(240,205,114,0.9)";
  ctx.lineWidth = 1.7;
  ctx.shadowColor = "rgba(255,205,100,0.6)";
  ctx.shadowBlur = 5;
  for (const off of [0, 7]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y + dy * off);
    ctx.quadraticCurveTo(x + dx * (off + 4), y + dy * off, x + dx * off, y + dy * (off + 4));
    ctx.lineTo(x + dx * off, y + dy * len);
    ctx.stroke();
  }
  // Scroll curls.
  for (const [cx, cy] of [[x + dx * (len - 14), y + dy * 14], [x + dx * 14, y + dy * (len - 14)]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  gemDiamond(ctx, x + dx * 3, y + dy * 3, 13);
}

// Thin double gold frame around the whole screen with gem corners.
function screenFrame(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(240,205,114,0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, VIEW.w - 8, VIEW.h - 8);
  ctx.strokeStyle = "rgba(240,205,114,0.32)";
  ctx.lineWidth = 1;
  ctx.strokeRect(10, 10, VIEW.w - 20, VIEW.h - 20);
  ctx.restore();
  for (const [cx, cy] of [[4, 4], [VIEW.w - 4, 4], [4, VIEW.h - 4], [VIEW.w - 4, VIEW.h - 4]]) {
    gemDiamond(ctx, cx, cy, 12);
  }
}

// Module-level marble so panelBox can use it without threading
// assets through every call; set by each top-level draw.
let MARBLE = null;
function noteAssets(assets) {
  if (assets && ready(assets.marble)) MARBLE = assets.marble;
}

// Static-layer cache: the palace backdrop, the marble board and
// the minimap disc/ring never change between frames, but painting
// them costs pattern fills with ctx.filter plus hundreds of
// shadowBlur strokes — enough to drag the whole game to single-
// digit FPS and make the keeper feel delayed. Paint each once to
// an offscreen canvas and blit it; only actors, light, trail and
// HUD text redraw per frame. Keys include asset readiness so a
// layer repaints once its art arrives.
const layerCache = new Map();
function cachedLayer(key, w, h, paint) {
  let layer = layerCache.get(key);
  if (!layer) {
    layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    paint(layer.getContext("2d"));
    if (layerCache.size > 8) layerCache.clear();
    layerCache.set(key, layer);
  }
  return layer;
}
function assetKey(assets, names) {
  return names.map((n) => (ready(assets[n]) ? "1" : "0")).join("");
}

// Polished white-marble wash over a panel rect, veiled in ivory so
// dark serif stays crisp while the stone shows through.
function marbleWash(ctx, x, y, w, h, strength) {
  if (!MARBLE) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha = strength;
  tilePattern(ctx, MARBLE, x, y, w, h, 520, "brightness(1.03)");
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  shade.addColorStop(0, "rgba(253,248,236,0.55)");
  shade.addColorStop(0.55, "rgba(250,240,220,0.68)");
  shade.addColorStop(1, "rgba(244,230,200,0.8)");
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  // Sunlight pooling from the top-left, like a ballroom window.
  const pool = ctx.createRadialGradient(x + w * 0.3, y + h * 0.12, 20, x + w * 0.3, y + h * 0.12, w * 0.95);
  pool.addColorStop(0, "rgba(255,226,160,0.35)");
  pool.addColorStop(1, "rgba(255,226,160,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Ornate double-ruled frame with corner diamonds — the jewel-box rim
// shared by the maze board, the HUD panel and overlay cards.
function ornateFrame(ctx, x, y, w, h, r) {
  // Triple-ruled gold frame: bright outer rule with glow, dim
  // middle rule, hairline inner rule, gem corners + flourishes.
  ctx.save();
  ctx.shadowColor = "rgba(255,205,100,0.55)";
  ctx.shadowBlur = 10;
  roundRect(ctx, x, y, w, h, r);
  const rim = ctx.createLinearGradient(x, y, x + w, y + h);
  rim.addColorStop(0, "#ffe9a8");
  rim.addColorStop(0.35, "#c99b3a");
  rim.addColorStop(0.65, "#f0cd72");
  rim.addColorStop(1, "#8a6414");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 4));
  ctx.strokeStyle = "rgba(240,205,114,0.45)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, Math.max(3, r - 7));
  ctx.strokeStyle = "rgba(240,205,114,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  const fl = Math.min(64, w * 0.16, h * 0.2);
  cornerFlourish(ctx, x + 2, y + 2, 1, 1, fl);
  cornerFlourish(ctx, x + w - 2, y + 2, -1, 1, fl);
  cornerFlourish(ctx, x + 2, y + h - 2, 1, -1, fl);
  cornerFlourish(ctx, x + w - 2, y + h - 2, -1, -1, fl);
}

function panelBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(140,105,50,0.45)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, 16);
  const grad = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  grad.addColorStop(0, "rgba(255,253,246,0.98)");
  grad.addColorStop(0.5, "rgba(253,246,230,0.98)");
  grad.addColorStop(1, "rgba(246,234,206,0.98)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.clip();
  marbleWash(ctx, x, y, w, h, 0.8);
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h * 0.4);
  sheen.addColorStop(0, "rgba(255,255,255,0.5)");
  sheen.addColorStop(0.4, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ornateFrame(ctx, x, y, w, h, 16);
}

export function drawButton(ctx, rect, label, hover, primary, t) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.shadowColor = primary ? "rgba(255,190,70,0.7)" : "rgba(140,105,50,0.45)";
  ctx.shadowBlur = hover ? 30 : 15;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) {
    grad.addColorStop(0, hover ? "#fff8dc" : "#fff0bc");
    grad.addColorStop(0.32, hover ? "#f6d67c" : "#eec25e");
    grad.addColorStop(0.58, hover ? "#ddae45" : "#c99b3a");
    grad.addColorStop(0.82, hover ? "#c08f2c" : "#a87c28");
    grad.addColorStop(1, hover ? "#966f1e" : "#7a5510");
  } else {
    grad.addColorStop(0, hover ? "rgba(255,255,252,0.99)" : "rgba(255,251,240,0.98)");
    grad.addColorStop(0.5, hover ? "rgba(253,244,222,0.99)" : "rgba(250,240,216,0.98)");
    grad.addColorStop(1, "rgba(240,224,188,0.98)");
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.clip();
  // Bevel: bright top edge, dark bottom edge, glass highlight.
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(x, y, w, 2.2);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(x, y + 2.2, w, h * 0.34);
  ctx.fillStyle = "rgba(140,105,50,0.28)";
  ctx.fillRect(x, y + h - 3, w, 3);
  // Travelling sheen sweep.
  const sweep = ((t || 0) * 0.00012 + (primary ? 0 : 0.45)) % 1.6 - 0.3;
  const sx = x + sweep * w;
  const sheen = ctx.createLinearGradient(sx - 60, y, sx + 60, y + h);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.4)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  if (hover) {
    ctx.save();
    ctx.shadowColor = "rgba(255,205,100,0.95)";
    ctx.shadowBlur = 18;
    roundRect(ctx, x - 2.5, y - 2.5, w + 5, h + 5, 14);
    ctx.strokeStyle = "rgba(201,155,58,0.95)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  roundRect(ctx, x, y, w, h, 12);
  ctx.strokeStyle = primary ? GOLD_DIM : "rgba(185,138,47,0.9)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.strokeStyle = "rgba(140,105,50,0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();
  gemDiamond(ctx, x + 19, y + h / 2, 11, primary ? "#0aa873" : undefined);
  gemDiamond(ctx, x + w - 19, y + h / 2, 11, primary ? "#0aa873" : undefined);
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
      ? `rgba(16,160,110,${0.2 + 0.35 * tw})`
      : `rgba(214,160,60,${0.28 + 0.45 * tw})`;
    // Soft halo disc instead of shadowBlur (far cheaper per mote).
    ctx.fillStyle = `rgba(255,210,110,${0.1 + 0.14 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 4 === 0
      ? `rgba(16,160,110,${0.2 + 0.35 * tw})`
      : `rgba(214,160,60,${0.28 + 0.45 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Every fifth mote blooms into a four-point sparkle star.
    if (i % 5 === 0 && tw > 0.45) {
      const sr = 7 * tw;
      ctx.strokeStyle = `rgba(214,160,60,${0.7 * tw})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x - sr, y); ctx.lineTo(x + sr, y);
      ctx.moveTo(x, y - sr); ctx.lineTo(x, y + sr);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function vignette(ctx, strength) {
  ctx.drawImage(cachedLayer(`vignette-${strength}`, VIEW.w, VIEW.h, (c) => {
    const g = c.createRadialGradient(
      VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42,
      VIEW.w / 2, VIEW.h / 2, VIEW.w * 0.72);
    g.addColorStop(0, "rgba(160,120,60,0)");
    g.addColorStop(1, `rgba(150,112,55,${strength * 0.55})`);
    c.fillStyle = g;
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    screenFrame(c);
  }), 0, 0);
}

function goldTitle(ctx, cx, y, size, text, t) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  try { ctx.letterSpacing = `${Math.round(size * 0.16)}px`; } catch (err) { /* older canvas */ }
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.shadowColor = "rgba(255,252,240,0.9)";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 2;
  ctx.lineWidth = Math.max(1.4, size * 0.03);
  ctx.strokeStyle = "rgba(90,62,18,0.85)";
  ctx.strokeText(text, cx, y);
  const grad = ctx.createLinearGradient(cx, y - size * 0.55, cx, y + size * 0.55);
  grad.addColorStop(0, "#8a6414");
  grad.addColorStop(0.3, "#c99b3a");
  grad.addColorStop(0.52, "#7a5510");
  grad.addColorStop(0.72, "#d9a83e");
  grad.addColorStop(1, "#5f420c");
  ctx.shadowColor = "rgba(201,155,58,0.45)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = grad;
  ctx.fillText(text, cx, y);
  // Animated sheen: a bright band travelling through the letters.
  const band = (((t || 0) * 0.00016) % 1.8) - 0.4;
  const sheen = ctx.createLinearGradient(cx - size * 4 + band * size * 8, y, cx - size * 3.2 + band * size * 8, y);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,252,235,0.55)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.shadowBlur = 0;
  ctx.fillStyle = sheen;
  ctx.fillText(text, cx, y);
  ctx.fillStyle = "rgba(255,250,230,0.5)";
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
  ctx.strokeStyle = "rgba(240,205,114,0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - half, y + 4);
  ctx.lineTo(cx - 20, y + 4);
  ctx.moveTo(cx + 20, y + 4);
  ctx.lineTo(cx + half, y + 4);
  ctx.stroke();
  ctx.restore();
  gemDiamond(ctx, cx, y, 17);
  gemDiamond(ctx, cx - half + 6, y, 9);
  gemDiamond(ctx, cx + half - 6, y, 9);
}

// Left-aligned gold display title for the editorial menu panel.
function goldTitleLeft(ctx, x, y, size, text, t) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  try { ctx.letterSpacing = `${Math.round(size * 0.1)}px`; } catch (err) { /* older canvas */ }
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.shadowColor = "rgba(255,252,240,0.9)";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 2;
  ctx.lineWidth = Math.max(1.4, size * 0.03);
  ctx.strokeStyle = "rgba(90,62,18,0.85)";
  ctx.strokeText(text, x, y);
  const grad = ctx.createLinearGradient(x, y - size * 0.55, x, y + size * 0.55);
  grad.addColorStop(0, "#8a6414");
  grad.addColorStop(0.3, "#c99b3a");
  grad.addColorStop(0.52, "#7a5510");
  grad.addColorStop(0.72, "#d9a83e");
  grad.addColorStop(1, "#5f420c");
  ctx.shadowColor = "rgba(201,155,58,0.45)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = grad;
  ctx.fillText(text, x, y);
  const band = (((t || 0) * 0.00016) % 1.8) - 0.4;
  const sheen = ctx.createLinearGradient(x - size * 2 + band * size * 9, y, x - size * 1.2 + band * size * 9, y);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,252,235,0.55)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.shadowBlur = 0;
  ctx.fillStyle = sheen;
  ctx.fillText(text, x, y);
  ctx.fillStyle = "rgba(255,250,230,0.45)";
  ctx.fillText(text, x, y - size * 0.012);
  ctx.restore();
}

// Translucent ivory-glass pill with a gold hairline — the floating
// HUD unit, light and restrained like palace porcelain.
function pill(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(140,105,50,0.4)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, h / 2);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "rgba(255,254,248,0.95)");
  grad.addColorStop(0.5, "rgba(253,246,230,0.94)");
  grad.addColorStop(1, "rgba(244,230,198,0.95)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(x, y, w, h * 0.42);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillRect(x + h * 0.4, y + 1.5, w - h * 0.8, 1.6);
  ctx.fillStyle = "rgba(160,120,60,0.22)";
  ctx.fillRect(x, y + h - 5, w, 5);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = "rgba(255,205,100,0.45)";
  ctx.shadowBlur = 8;
  roundRect(ctx, x, y, w, h, h / 2);
  const rim = ctx.createLinearGradient(x, y, x + w, y + h);
  rim.addColorStop(0, "#ffe9a8");
  rim.addColorStop(0.5, "#b98a2f");
  rim.addColorStop(1, "#f0cd72");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.shadowBlur = 0;
  roundRect(ctx, x + 3.5, y + 3.5, w - 7, h - 7, (h - 7) / 2);
  ctx.strokeStyle = "rgba(240,205,114,0.3)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

// Key art letterboxed into the right of the split screen: a blurred
// cover fills the flank, the sharp painting sits centred between
// gold rules so Liebe (left) and Lucifero (right) both stay in
// frame — a plain cover crop would cut one of them off.
function drawSplitArt(ctx, assets, x, w) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, w, VIEW.h);
  ctx.clip();
  const bg = ctx.createLinearGradient(x, 0, x, VIEW.h);
  bg.addColorStop(0, "#fdf6e3");
  bg.addColorStop(0.5, "#f7ecd2");
  bg.addColorStop(1, "#efdcb4");
  ctx.fillStyle = bg;
  ctx.fillRect(x, 0, w, VIEW.h);
  if (ready(assets.palace)) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    cover(ctx, assets.palace, x, 0, w, VIEW.h, "blur(18px) brightness(1.12) saturate(1.05)");
    ctx.restore();
    // Sharp band: crop the painting's middle 80% so both
    // characters survive, scaled uniformly to the flank width.
    const img = assets.palace;
    const sw = img.naturalWidth * 0.92;
    const sx = img.naturalWidth * 0.04;
    const dh = (w / sw) * img.naturalHeight;
    const dy = (VIEW.h - dh) / 2;
    ctx.save();
    ctx.shadowColor = "rgba(150,112,55,0.55)";
    ctx.shadowBlur = 40;
    // Bright palace grade: warm sunlight, clean whites, gold glow.
    ctx.filter = "brightness(1.05) saturate(1.12) contrast(1.04)";
    ctx.drawImage(img, sx, 0, sw, img.naturalHeight, x, dy, w, dh);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, dy, w, dh);
    ctx.clip();
    // God-ray warmth pooling from the top centre of the painting.
    const rays = ctx.createRadialGradient(x + w * 0.52, dy - dh * 0.12, 30, x + w * 0.52, dy - dh * 0.12, w * 0.85);
    rays.addColorStop(0, "rgba(255,226,150,0.34)");
    rays.addColorStop(0.5, "rgba(255,205,110,0.12)");
    rays.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = rays;
    ctx.fillRect(x, dy, w, dh);
    // Sunlit haze rising from the marble floor.
    const mist = ctx.createLinearGradient(x, dy + dh * 0.55, x, dy + dh);
    mist.addColorStop(0, "rgba(255,240,200,0)");
    mist.addColorStop(1, "rgba(255,232,180,0.22)");
    ctx.fillStyle = mist;
    ctx.fillRect(x, dy, w, dh);
    // Local vignette inside the painting band.
    const vg = ctx.createRadialGradient(x + w / 2, dy + dh / 2, dh * 0.34, x + w / 2, dy + dh / 2, w * 0.72);
    vg.addColorStop(0, "rgba(160,120,60,0)");
    vg.addColorStop(1, "rgba(150,112,55,0.2)");
    ctx.fillStyle = vg;
    ctx.fillRect(x, dy, w, dh);
    ctx.restore();
    for (const ry of [dy, dy + dh]) {
      const rule = ctx.createLinearGradient(x, ry, x + w, ry);
      rule.addColorStop(0, "rgba(240,205,114,0)");
      rule.addColorStop(0.18, "rgba(240,205,114,0.95)");
      rule.addColorStop(0.82, "rgba(240,205,114,0.95)");
      rule.addColorStop(1, "rgba(240,205,114,0)");
      ctx.fillStyle = rule;
      ctx.fillRect(x, ry - 1, w, 2);
      ctx.fillStyle = "rgba(240,205,114,0.3)";
      ctx.fillRect(x, ry + 4, w, 1);
      gemDiamond(ctx, x + w / 2, ry, 12);
    }
    // Letterspaced gold caption flanked by hairline rules.
    const capY = dy + dh + 36;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 12.5px ${SERIF}`;
    try { ctx.letterSpacing = "4px"; } catch (err) { /* older canvas */ }
    const cap = "LIEBE · LUCIFERO · THE GILDED LABYRINTH";
    const capW = ctx.measureText(cap).width + 60;
    for (const dir of [-1, 1]) {
      const rx = x + w / 2 + dir * (capW / 2 + 14);
      const rule = ctx.createLinearGradient(rx, capY, rx + dir * 110, capY);
      rule.addColorStop(0, "rgba(240,205,114,0.85)");
      rule.addColorStop(1, "rgba(240,205,114,0)");
      ctx.fillStyle = rule;
      ctx.fillRect(Math.min(rx, rx + dir * 110), capY - 0.75, 110, 1.5);
      gemDiamond(ctx, rx, capY, 8);
    }
    ctx.fillStyle = GOLD_DIM;
    ctx.shadowColor = "rgba(255,252,240,0.9)";
    ctx.shadowBlur = 6;
    ctx.fillText(cap, x + w / 2, capY);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  // Gold divider where panel meets painting.
  const div = ctx.createLinearGradient(x, 0, x, VIEW.h);
  div.addColorStop(0, "rgba(240,205,114,0.15)");
  div.addColorStop(0.5, "rgba(240,205,114,0.95)");
  div.addColorStop(1, "rgba(240,205,114,0.15)");
  ctx.fillStyle = div;
  ctx.fillRect(x - 1.5, 0, 3, VIEW.h);
  ctx.fillStyle = "rgba(240,205,114,0.3)";
  ctx.fillRect(x + 5, 0, 1, VIEW.h);
  ctx.fillStyle = "rgba(240,205,114,0.18)";
  ctx.fillRect(x - 7, 0, 1, VIEW.h);
  gemDiamond(ctx, x, VIEW.h / 2, 16);
  gemDiamond(ctx, x, 90, 10);
  gemDiamond(ctx, x, VIEW.h - 90, 10);
}

function drawKeyArt(ctx, assets, dimTop, dimBottom) {
  if (ready(assets.palace)) {
    cover(ctx, assets.palace, 0, 0, VIEW.w, VIEW.h, "brightness(1.05) saturate(1.1)");
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, "#fdf6e3");
    g.addColorStop(1, "#efdcb4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  shade.addColorStop(0, `rgba(253,248,236,${dimTop})`);
  shade.addColorStop(0.45, "rgba(253,248,236,0.05)");
  shade.addColorStop(1, `rgba(253,248,236,${dimBottom})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export function drawMenu(ctx, state, assets, t) {
  noteAssets(assets);
  // Split-screen editorial cover: title panel left (38%), painting
  // right (62%). Nothing centred, nothing stacked over the art.
  const panelW = 486;
  drawSplitArt(ctx, assets, panelW, VIEW.w - panelW);
  const grad = ctx.createLinearGradient(0, 0, panelW, VIEW.h);
  grad.addColorStop(0, "#fffdf6");
  grad.addColorStop(0.55, "#fdf6e3");
  grad.addColorStop(1, "#f3e5c3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, panelW, VIEW.h);
  // Polished marble under everything on the panel.
  marbleWash(ctx, 0, 0, panelW, VIEW.h, 0.75);
  // Layered gold frame: bright rule, hairline, filigree corners.
  ctx.save();
  ctx.shadowColor = "rgba(255,205,100,0.5)";
  ctx.shadowBlur = 8;
  ctx.strokeStyle = "rgba(240,205,114,0.8)";
  ctx.lineWidth = 1.8;
  ctx.strokeRect(15, 15, panelW - 30, VIEW.h - 30);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(240,205,114,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(21, 21, panelW - 42, VIEW.h - 42);
  ctx.restore();
  cornerFlourish(ctx, 17, 17, 1, 1, 74);
  cornerFlourish(ctx, panelW - 17, 17, -1, 1, 74);
  cornerFlourish(ctx, 17, VIEW.h - 17, 1, -1, 74);
  cornerFlourish(ctx, panelW - 17, VIEW.h - 17, -1, -1, 74);
  const x = 46;
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = EMERALD;
  ctx.font = `700 13px ${SERIF}`;
  try { ctx.letterSpacing = "3.5px"; } catch (err) { /* older canvas */ }
  ctx.fillText("FIVE SEALED SECTORS · ONE LANTERN", x, 56);
  ctx.restore();
  goldTitleLeft(ctx, x - 2, 108, 53, "LUCIFERO'S", t);
  goldTitleLeft(ctx, x - 2, 166, 53, "LABYRINTH", t + 900);
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PARCHMENT;
  ctx.font = `italic 600 25px ${SERIF}`;
  ctx.fillText("Liebe and the Last Lantern", x, 212);
  // Short gold rule under the subtitle, left-anchored.
  const rule = ctx.createLinearGradient(x, 240, x + 340, 240);
  rule.addColorStop(0, "rgba(240,205,114,0.95)");
  rule.addColorStop(0.7, "rgba(240,205,114,0.55)");
  rule.addColorStop(1, "rgba(240,205,114,0)");
  ctx.fillStyle = rule;
  ctx.fillRect(x, 239, 340, 2);
  ctx.fillStyle = "rgba(240,205,114,0.3)";
  ctx.fillRect(x, 244, 300, 1);
  ctx.restore();
  gemDiamond(ctx, x + 6, 240, 13);
  gemDiamond(ctx, x + 196, 240, 10);
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(51,38,26,0.85)";
  ctx.font = `400 16.5px ${SERIF}`;
  ctx.fillText("Reach the golden portal before Lucifero finds you.", x, 268);
  ctx.fillText("Every run is timed, counted, and mapped as you walk.", x, 292);
  ctx.restore();
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  // Feature rows: elegant vertical list, diamond bullets.
  const features = [
    "5 sealed palace sectors, brighter and grander",
    "Timed + step-counted runs, par to beat",
    "The map fills in gold as you explore",
    "Dodge Lucifero — a touch costs a heart",
  ];
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 14.5px ${SERIF}`;
  let fy = 584;
  for (const f of features) {
    ctx.restore();
    gemDiamond(ctx, x + 7, fy, 10);
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 14.5px ${SERIF}`;
    ctx.fillStyle = "rgba(51,38,26,0.9)";
    ctx.shadowColor = "rgba(255,252,240,0.9)";
    ctx.shadowBlur = 4;
    ctx.fillText(f, x + 26, fy);
    ctx.shadowBlur = 0;
    fy += 27;
  }
  const best = state.save.bestTotal;
  if (best) {
    ctx.fillStyle = "rgba(51,38,26,0.62)";
    ctx.font = `italic 600 13.5px ${SERIF}`;
    ctx.fillText(`Best descent: ${formatTime(best.time)} · ${best.steps} steps · ${best.gems} gems`, x, fy + 2);
  }
  ctx.restore();
  drawMotes(ctx, t, 78, { x: panelW, y: 0, w: VIEW.w - panelW, h: VIEW.h });
  drawMotes(ctx, t + 4000, 22, { x: 0, y: 0, w: panelW, h: VIEW.h });
  vignette(ctx, 0.34);
}

export function drawHowTo(ctx, state, assets, t) {
  noteAssets(assets);
  // Same split screen, panel widened so the rules read like a
  // printed page beside the painting.
  const panelW = 772;
  drawSplitArt(ctx, assets, panelW, VIEW.w - panelW);
  const grad = ctx.createLinearGradient(0, 0, panelW, VIEW.h);
  grad.addColorStop(0, "#fffdf6");
  grad.addColorStop(0.55, "#fdf6e3");
  grad.addColorStop(1, "#f3e5c3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, panelW, VIEW.h);
  marbleWash(ctx, 0, 0, panelW, VIEW.h, 0.7);
  ctx.save();
  ctx.shadowColor = "rgba(255,205,100,0.5)";
  ctx.shadowBlur = 8;
  ctx.strokeStyle = "rgba(240,205,114,0.8)";
  ctx.lineWidth = 1.8;
  ctx.strokeRect(15, 15, panelW - 30, VIEW.h - 30);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(240,205,114,0.3)";
  ctx.strokeRect(21, 21, panelW - 42, VIEW.h - 42);
  ctx.restore();
  cornerFlourish(ctx, 17, 17, 1, 1, 74);
  cornerFlourish(ctx, panelW - 17, 17, -1, 1, 74);
  cornerFlourish(ctx, 17, VIEW.h - 17, 1, -1, 74);
  cornerFlourish(ctx, panelW - 17, VIEW.h - 17, -1, -1, 74);
  const x = 52;
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = EMERALD;
  ctx.font = `700 12.5px ${SERIF}`;
  try { ctx.letterSpacing = "3.5px"; } catch (err) { /* older canvas */ }
  ctx.fillText("THE KEEPER'S RULES", x, 58);
  ctx.restore();
  goldTitleLeft(ctx, x - 2, 102, 42, "HOW TO DESCEND", t);
  const lines = [
    ["Walk", "WASD or arrow keys. Click any corridor and Liebe pathfinds there."],
    ["The map", "The round map fills in gold as you explore. Unwalked halls stay pale."],
    ["The portal", "Reach the golden EXIT. From Sector II it is sealed: find the key."],
    ["Star gems", "Treasure in the dead ends. Every gem raises your score."],
    ["Lucifero", "The demon patrols the halls. A touch costs a heart and 10 seconds."],
    ["The run", "Timed and counted. Beat par, waste no steps, earn 3 stars."],
    ["Keys", "Esc / P pause · R restart sector · M mute · Enter confirms."],
  ];
  ctx.save();
  ctx.textBaseline = "middle";
  let y = 168;
  for (const [head, body] of lines) {
    diamond(ctx, x + 6, y, 8, GOLD);
    ctx.textAlign = "left";
    ctx.fillStyle = GOLD;
    ctx.font = `700 18px ${SERIF}`;
    ctx.fillText(head, x + 26, y);
    ctx.fillStyle = PARCHMENT;
    ctx.font = `400 16px ${SERIF}`;
    ctx.fillText(body, x + 150, y);
    y += 52;
  }
  ctx.restore();
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  drawMotes(ctx, t, 48, { x: panelW, y: 0, w: VIEW.w - panelW, h: VIEW.h });
  vignette(ctx, 0.34);
}

function medallion(ctx, img, cx, cy, r, ring, glow) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(130,95,45,0.4)";
  ctx.fill();
  ctx.shadowColor = glow;
  ctx.shadowBlur = r * 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#fdf8ec";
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
  // Ornate jewelled ring: dark outer rim, gradient gold band,
  // hairline inner rule, gem accents at the cardinal points.
  const band = Math.max(2.6, r * 0.17);
  ctx.beginPath();
  ctx.arc(cx, cy, r + band * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = r * 0.55;
  const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ringGrad.addColorStop(0, "#fff3c4");
  ringGrad.addColorStop(0.45, ring);
  ringGrad.addColorStop(1, "#8a6414");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = band;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r - band * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,243,196,0.75)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Glass highlight arc over the top of the ring.
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.62);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1.2, band * 0.32);
  ctx.stroke();
  for (const a of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
    gemDiamond(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.max(7, r * 0.3));
  }
}

function drawHero(ctx, state, assets, t) {
  const cs = cellSize(state.sector);
  const c = cellCenter(state.sector, state.player.px, state.player.py);
  const bob = Math.sin(t * 0.006) * cs * 0.035;
  const blink = state.invulnUntil > performance.now() && Math.floor(t / 110) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Lantern halo tight around the keeper.
  const flick = 1 + Math.sin(t * 0.013) * 0.07 + Math.sin(t * 0.041) * 0.04;
  const halo = ctx.createRadialGradient(c.x, c.y, cs * 0.2, c.x, c.y, cs * 2.15 * flick);
  halo.addColorStop(0, "rgba(255,226,150,0.62)");
  halo.addColorStop(0.55, "rgba(255,195,90,0.28)");
  halo.addColorStop(1, "rgba(255,190,80,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cs * 2.15 * flick, 0, Math.PI * 2);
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
  // Light bloom spilling into the corridor around the portal.
  const bloom = ctx.createRadialGradient(c.x, c.y, r * 0.3, c.x, c.y, r * 3.1);
  bloom.addColorStop(0, state.portalOpen ? "rgba(255,220,140,0.5)" : "rgba(140,165,225,0.32)");
  bloom.addColorStop(0.55, state.portalOpen ? "rgba(255,200,100,0.18)" : "rgba(120,150,215,0.12)");
  bloom.addColorStop(1, "rgba(255,200,100,0)");
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 3.1, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // Rotating rune ring: dashed gold circle + tick runes + gems.
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(-t * 0.00035);
  ctx.strokeStyle = state.portalOpen ? "rgba(255,233,168,0.9)" : "rgba(160,180,230,0.7)";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([r * 0.22, r * 0.14]);
  ctx.shadowColor = state.portalOpen ? "rgba(255,205,100,0.9)" : "rgba(140,165,225,0.7)";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
    ctx.lineTo(Math.cos(a) * r * 1.44, Math.sin(a) * r * 1.44);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const a = -t * 0.00035 + (i / 4) * Math.PI * 2;
    gemDiamond(ctx, c.x + Math.cos(a) * r * 1.22, c.y + Math.sin(a) * r * 1.22, Math.max(7, r * 0.3));
  }
  // EXIT label pill, unmissable in a screenshot.
  const label = state.portalOpen ? "EXIT" : "SEALED EXIT";
  ctx.save();
  ctx.font = `700 ${Math.max(12, cs * 0.44)}px ${SERIF}`;
  const tw = ctx.measureText(label).width + 22;
  const ly = Math.max(MAZE_BOX.y + 14, c.y - r - cs * 0.52);
  roundRect(ctx, c.x - tw / 2, ly - 13, tw, 26, 13);
  ctx.fillStyle = state.portalOpen ? "rgba(255,248,224,0.96)" : "rgba(232,238,250,0.96)";
  ctx.fill();
  ctx.strokeStyle = state.portalOpen ? GOLD_DIM : "#7d92c4";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = state.portalOpen ? "#7a5510" : "#3c5288";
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
  ctx.strokeStyle = "#b98a2f";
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
  const r = cs * 0.32;
  ctx.save();
  const halo = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, cs * 0.95);
  halo.addColorStop(0, "rgba(140,235,255,0.45)");
  halo.addColorStop(1, "rgba(140,235,255,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c.x, c.y + bob, cs * 0.95, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.moveTo(-r * 0.74, -r * 0.18);
  ctx.lineTo(0, r);
  ctx.moveTo(r * 0.74, -r * 0.18);
  ctx.lineTo(0, r);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.stroke();
  // Bright crown facet catching the lantern light.
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.74, -r * 0.18);
  ctx.lineTo(0, -r * 0.18);
  ctx.closePath();
  ctx.fill();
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

// Static board: rim, marble floor, wall shadows, ivory walls and
// gold lips. Painted once per sector into the layer cache; the
// explored tint stays dynamic in drawMaze.
function drawMazeStatic(ctx, state, assets) {
  const { sector } = state;
  const cs = cellSize(sector);
  const cw = cellW(sector);
  const box = MAZE_BOX;
  ctx.save();
  // Board shadow + rim.
  ctx.shadowColor = "rgba(140,105,50,0.5)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 16);
  ctx.fillStyle = "#f7ecd2";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // 1) Polished white marble corridors with gold inlay, opaque.
  if (ready(assets.marble)) {
    tilePattern(ctx, assets.marble, box.x, box.y, box.w, box.h, cw * 8, "brightness(1.04) saturate(1.05)");
  } else {
    ctx.fillStyle = "#fdf8ec";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  // Sunlight wash over the ballroom floor.
  ctx.fillStyle = "rgba(255,226,160,0.12)";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // Checker shading per floor cell (explored tint is dynamic).
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 0) continue;
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = "rgba(201,155,58,0.06)";
        ctx.fillRect(box.x + x * cw, box.y + y * cs, cw, cs);
      }
    }
  }

  // 2) Wall cast shadows onto the marble (soft palace depth cue).
  ctx.fillStyle = "rgba(130,95,45,0.38)";
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      ctx.fillRect(box.x + x * cw + cw * 0.14, box.y + y * cs + cs * 0.2, cw, cs);
    }
  }

  // 3) Opaque ivory marble walls, one continuous pattern, tinted
  // deeper than the floor so corridors read instantly.
  ctx.save();
  ctx.beginPath();
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] === 1) ctx.rect(box.x + x * cw, box.y + y * cs, cw + 0.5, cs + 0.5);
    }
  }
  ctx.clip();
  if (ready(assets.ivory)) {
    tilePattern(ctx, assets.ivory, box.x, box.y, box.w, box.h, cw * 7, "brightness(0.92) saturate(1.12) contrast(1.05)");
  } else {
    ctx.fillStyle = "#e8d5a8";
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  ctx.fillStyle = "rgba(185,138,47,0.22)";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // Per-cell top-face highlight so each block catches the light.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 1) continue;
      const px = box.x + x * cw;
      const py = box.y + y * cs;
      const h = cellHash(x, y, state.seed);
      ctx.fillStyle = `rgba(255,255,255,${0.16 + h * 0.14})`;
      ctx.fillRect(px, py, cw, cs * 0.32);
      ctx.fillStyle = "rgba(140,105,50,0.22)";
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
        ctx.strokeStyle = "rgba(90,62,18,0.9)";
        ctx.lineWidth = Math.max(3.8, cs * 0.18);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = "#d9a83e";
        ctx.lineWidth = Math.max(2.2, cs * 0.1);
        ctx.shadowColor = "rgba(255,205,100,0.8)";
        ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // Bright core line down the centre of the gold trim.
        ctx.strokeStyle = "rgba(255,244,205,0.9)";
        ctx.lineWidth = Math.max(0.9, cs * 0.035);
        ctx.shadowBlur = 4;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawMaze(ctx, state, assets, t) {
  const { sector, explored } = state;
  const cs = cellSize(sector);
  const cw = cellW(sector);
  const box = MAZE_BOX;
  const board = cachedLayer(
    `board-${state.sectorIndex}-${state.seed}-${assetKey(assets, ["marble", "ivory"])}`,
    VIEW.w, VIEW.h, (c) => drawMazeStatic(c, state, assets));
  ctx.drawImage(board, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  // Explored glow / unexplored veil per floor cell.
  for (let y = 0; y < sector.size; y++) {
    for (let x = 0; x < sector.size; x++) {
      if (sector.grid[y][x] !== 0) continue;
      ctx.fillStyle = explored[y][x]
        ? "rgba(255,205,100,0.16)" : "rgba(110,130,160,0.10)";
      ctx.fillRect(box.x + x * cw, box.y + y * cs, cw, cs);
    }
  }

  // No walked-route line (Mana 13 Dec: "jangan ada garis ketika
  // player berjalan") — explored cells keep only their soft glow.

  // 6) Lantern sunlight pool + gentle warm falloff away from the
  // keeper, under the actors so portraits stay crisp.
  const hero = cellCenter(sector, state.player.px, state.player.py);
  const flicker = 1 + Math.sin(t * 0.011) * 0.045 + Math.sin(t * 0.037) * 0.03;
  const light = ctx.createRadialGradient(hero.x, hero.y, cs * 0.4, hero.x, hero.y, cs * 7.4 * flicker);
  light.addColorStop(0, "rgba(255,232,170,0.38)");
  light.addColorStop(0.45, "rgba(255,210,120,0.16)");
  light.addColorStop(1, "rgba(255,200,110,0)");
  ctx.fillStyle = light;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const dark = ctx.createRadialGradient(hero.x, hero.y, cs * 5.5, hero.x, hero.y, Math.max(box.w, box.h) * 0.78);
  dark.addColorStop(0, "rgba(150,115,60,0)");
  dark.addColorStop(1, "rgba(150,115,60,0.16)");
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

function drawCircularMinimap(ctx, state, assets, cx, cy, r) {
  const { sector, explored } = state;
  const size = r * 2;
  const cs = size / sector.size;
  const x = cx - r;
  const y = cy - r;
  // Soft shadow + ivory porcelain backing disc, cached: pattern
  // fill with filter every frame is needlessly expensive.
  const disc = cachedLayer(`mapdisc-${r}-${assetKey(assets, ["marble"])}`, 264, 264, (c) => {
    c.translate(132 - cx, 132 - cy);
    c.shadowColor = "rgba(140,105,50,0.5)";
    c.shadowBlur = 26;
    c.shadowOffsetY = 6;
    c.beginPath();
    c.arc(cx, cy, r + 9, 0, Math.PI * 2);
    c.fillStyle = "rgba(253,248,236,0.96)";
    c.fill();
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.save();
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = "#f3e8cf";
    c.fillRect(x, y, size, size);
    if (ready(assets.marble)) {
      tilePattern(c, assets.marble, x, y, size, size, size * 1.1, "brightness(1.02)");
    }
    c.fillStyle = "rgba(253,248,236,0.45)";
    c.fillRect(x, y, size, size);
    c.restore();
  });
  ctx.drawImage(disc, cx - 132, cy - 132);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  for (let gy = 0; gy < sector.size; gy++) {
    for (let gx = 0; gx < sector.size; gx++) {
      if (!explored[gy][gx]) continue;
      ctx.fillStyle = sector.grid[gy][gx] === 1 ? "#d9c49a" : "#b98a2f";
      ctx.fillRect(x + gx * cs, y + gy * cs, cs + 0.4, cs + 0.4);
    }
  }
  // No route line on the minimap either; the explored-area fill
  // (the map filling in) and the dots stay.
  const dot = (gx, gy, color, rr) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (gx + 0.5) * cs, y + (gy + 0.5) * cs, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  dot(sector.exit.x, sector.exit.y, "#d69628", Math.max(4, cs * 0.62));
  if (sector.sealKey && !state.hasKey) dot(sector.sealKey.x, sector.sealKey.y, "#8a6414", Math.max(3.2, cs * 0.48));
  for (const s of state.sentinels) dot(s.px, s.py, "#e03a2e", Math.max(3.2, cs * 0.5));
  dot(state.player.px, state.player.py, "#33261a", Math.max(4, cs * 0.62));
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x + (state.player.px + 0.5) * cs, y + (state.player.py + 0.5) * cs, Math.max(6, cs * 0.95), 0, Math.PI * 2);
  ctx.stroke();
  // Glass sheen across the disc.
  const sheen = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r);
  sheen.addColorStop(0, "rgba(255,240,200,0.13)");
  sheen.addColorStop(0.45, "rgba(255,240,200,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, size, size);
  ctx.restore();
  // Thick ornate ring: gradient gold band, tick marks like a
  // compass rose, inner glow, cardinal gem accents. Static, so
  // cached and blitted over the dynamic explored cells.
  const ring = cachedLayer(`mapring-${r}`, 264, 264, (c) => {
    c.translate(132 - cx, 132 - cy);
    drawMinimapRing(c, cx, cy, r);
  });
  ctx.drawImage(ring, cx - 132, cy - 132);
}

function drawMinimapRing(ctx, cx, cy, r) {
  ctx.save();
  const glowRing = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r + 22);
  glowRing.addColorStop(0, "rgba(255,205,100,0)");
  glowRing.addColorStop(0.82, "rgba(255,205,100,0.16)");
  glowRing.addColorStop(1, "rgba(255,205,100,0)");
  ctx.fillStyle = glowRing;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "rgba(255,205,100,0.6)";
  ctx.shadowBlur = 14;
  const band = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  band.addColorStop(0, "#ffe9a8");
  band.addColorStop(0.45, "#b98a2f");
  band.addColorStop(0.75, "#f0cd72");
  band.addColorStop(1, "#8a6414");
  ctx.beginPath();
  ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
  ctx.strokeStyle = band;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(240,205,114,0.55)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,243,196,0.8)";
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Compass ticks around the band.
  ctx.strokeStyle = "rgba(60,40,6,0.75)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 9 === 0 ? r + 2.5 : r + 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r + 10.5), cy + Math.sin(a) * (r + 10.5));
    ctx.stroke();
  }
  ctx.restore();
  for (const a of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
    gemDiamond(ctx, cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), 15);
  }
  for (const a of [-Math.PI / 4, Math.PI / 4, Math.PI * 0.75, -Math.PI * 0.75]) {
    gemDiamond(ctx, cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), 9);
  }
}

function pillStat(ctx, x, y, label, value, color) {
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(51,38,26,0.62)";
  ctx.font = `700 11.5px ${SERIF}`;
  try { ctx.letterSpacing = "1.5px"; } catch (err) { /* older canvas */ }
  ctx.fillText(label, x, y);
  const lw = ctx.measureText(label).width + 14;
  ctx.fillStyle = color || PARCHMENT;
  ctx.font = `700 19px ${SERIF}`;
  ctx.shadowColor = "rgba(255,252,240,0.9)";
  ctx.shadowBlur = 3;
  ctx.fillText(value, x + lw, y + 1);
  const vw = ctx.measureText(value).width;
  ctx.restore();
  return lw + vw;
}

function drawPlayBackdrop(ctx, assets) {
  // Sunlit palace vista full-bleed behind the centre-stage maze.
  const bg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h * 0.35, 80, VIEW.w / 2, VIEW.h / 2, VIEW.w * 0.72);
  bg.addColorStop(0, "#fffdf6");
  bg.addColorStop(0.55, "#fdf6e3");
  bg.addColorStop(1, "#efdcb4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (ready(assets.palace)) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    cover(ctx, assets.palace, 0, 0, VIEW.w, VIEW.h, "brightness(1.08) saturate(1.08)");
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, VIEW.w, 0);
    shade.addColorStop(0, "rgba(253,248,236,0.45)");
    shade.addColorStop(0.28, "rgba(253,248,236,0.08)");
    shade.addColorStop(0.72, "rgba(253,248,236,0.08)");
    shade.addColorStop(1, "rgba(253,248,236,0.45)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // Sunlit haze at the foot of both flanks + warm glow behind
    // the maze frame.
    const mist = ctx.createLinearGradient(0, VIEW.h * 0.55, 0, VIEW.h);
    mist.addColorStop(0, "rgba(255,240,200,0)");
    mist.addColorStop(1, "rgba(255,232,180,0.3)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const backGlow = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 200, VIEW.w / 2, VIEW.h / 2, 560);
    backGlow.addColorStop(0, "rgba(255,205,110,0.16)");
    backGlow.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = backGlow;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

export function drawPlay(ctx, state, assets, t) {
  noteAssets(assets);
  ctx.drawImage(cachedLayer(
    `backdrop-${assetKey(assets, ["palace"])}`, VIEW.w, VIEW.h,
    (c) => drawPlayBackdrop(c, assets)), 0, 0);
  drawMotes(ctx, t, 34, { x: 0, y: 0, w: 282, h: VIEW.h });
  drawMotes(ctx, t + 2600, 34, { x: 998, y: 0, w: 282, h: VIEW.h });
  drawMaze(ctx, state, assets, t);

  let seen = 0;
  for (const row of state.explored) for (const cell of row) if (cell) seen++;
  const pct = Math.round((seen / (state.sector.size * state.sector.size)) * 100);

  // ---- Top floating bar ----
  // Left flank: sector + objective (kept clear of the enlarged
  // board; objective wraps to two lines in the narrower pill).
  pill(ctx, 12, 12, 268, 78);
  gemDiamond(ctx, 34, 34, 13);
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD_DIM;
  ctx.font = `700 16.5px ${SERIF}`;
  ctx.fillText(state.sector.spec.name, 52, 33);
  ctx.fillStyle = "rgba(51,38,26,0.82)";
  ctx.font = `italic 600 13px ${SERIF}`;
  const objWords = state.objective.split(" ");
  let objLine = "";
  let objY = 56;
  for (const word of objWords) {
    if (ctx.measureText(`${objLine} ${word}`).width > 232 && objLine) {
      ctx.fillText(objLine, 28, objY);
      objLine = word;
      objY += 17;
    } else {
      objLine = objLine ? `${objLine} ${word}` : word;
    }
  }
  if (objLine) ctx.fillText(objLine, 28, objY);
  ctx.restore();
  // Centre: the big timer, slim pill over the board's top edge.
  pill(ctx, VIEW.w / 2 - 92, 6, 184, 50);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(51,38,26,0.6)";
  ctx.font = `700 10.5px ${SERIF}`;
  try { ctx.letterSpacing = "3px"; } catch (err) { /* older canvas */ }
  ctx.fillText("TIME", VIEW.w / 2, 19);
  ctx.font = `700 32px ${SERIF}`;
  if (state.elapsed > state.sector.spec.par) {
    ctx.fillStyle = "#c45a1e";
  } else {
    const tg = ctx.createLinearGradient(VIEW.w / 2, 30, VIEW.w / 2, 62);
    tg.addColorStop(0, "#8a6414");
    tg.addColorStop(0.5, "#c99b3a");
    tg.addColorStop(1, "#7a5510");
    ctx.fillStyle = tg;
  }
  ctx.shadowColor = "rgba(255,252,240,0.9)";
  ctx.shadowBlur = 6;
  ctx.fillText(formatTime(state.elapsed), VIEW.w / 2, 41);
  ctx.restore();
  gemDiamond(ctx, VIEW.w / 2 - 92, 31, 10);
  gemDiamond(ctx, VIEW.w / 2 + 92, 31, 10);
  // Right: hearts (pause button sits at the far right, drawn below).
  pill(ctx, 1008, 14, 132, 46);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 1040 + i * 38, 37, 13,
      i < state.hearts ? "#ff7a8a" : "rgba(120,140,150,0.35)");
  }

  // Objective banner under the top bar at sector start / key found.
  if (state.bannerUntil && performance.now() < state.bannerUntil) {
    ctx.save();
    ctx.font = `italic 700 17px ${SERIF}`;
    const bw = ctx.measureText(state.objective).width + 76;
    const bx = (VIEW.w - bw) / 2;
    pill(ctx, bx, 66, bw, 40);
    gemDiamond(ctx, bx + 26, 86, 11);
    gemDiamond(ctx, bx + bw - 26, 86, 11);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PARCHMENT;
    ctx.shadowColor = "rgba(255,252,240,0.9)";
    ctx.shadowBlur = 4;
    ctx.fillText(state.objective, VIEW.w / 2, 87);
    ctx.restore();
  }

  // Left flank: vertical sector numeral over the palace vista.
  ctx.save();
  ctx.translate(146, 322);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(122,85,16,0.9)";
  ctx.font = `700 13px ${SERIF}`;
  ctx.shadowColor = "rgba(255,252,240,0.95)";
  ctx.shadowBlur = 6;
  try { ctx.letterSpacing = "4px"; } catch (err) { /* older canvas */ }
  const vText = `SECTOR ${["I", "II", "III", "IV", "V"][state.sectorIndex] || ""} · LUCIFERO'S LABYRINTH`;
  ctx.fillText(vText, 0, 0);
  const vHalf = ctx.measureText(vText).width / 2 + 26;
  ctx.shadowBlur = 0;
  for (const dir of [-1, 1]) {
    const rx = dir * vHalf;
    const rule = ctx.createLinearGradient(rx, 0, rx + dir * 44, 0);
    rule.addColorStop(0, "rgba(240,205,114,0.8)");
    rule.addColorStop(1, "rgba(240,205,114,0)");
    ctx.fillStyle = rule;
    ctx.fillRect(Math.min(rx, rx + dir * 44), -0.75, 44, 1.5);
  }
  ctx.restore();
  gemDiamond(ctx, 146, 322 - 196, 10);
  gemDiamond(ctx, 146, 322 + 196, 10);

  // ---- Circular minimap, bottom-right flank ----
  const mapCx = 1140;
  const mapCy = 548;
  const mapR = 90;
  drawCircularMinimap(ctx, state, assets, mapCx, mapCy, mapR);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD_DIM;
  ctx.font = `700 13px ${SERIF}`;
  try { ctx.letterSpacing = "2.5px"; } catch (err) { /* older canvas */ }
  ctx.shadowColor = "rgba(255,252,240,0.95)";
  ctx.shadowBlur = 6;
  ctx.fillText("MAP OF THE HALLS", mapCx, mapCy - mapR - 26);
  ctx.fillStyle = EMERALD;
  ctx.font = `700 14px ${SERIF}`;
  ctx.fillText(`${pct}% explored`, mapCx, mapCy + mapR + 26);
  ctx.restore();

  // ---- Counted-run stats, left flank above Restart/Menu ----
  pill(ctx, 12, 538, 268, 118);
  pillStat(ctx, 32, 564, "STEPS", String(state.steps), PARCHMENT);
  pillStat(ctx, 158, 564, "GEMS", `${state.gemsGot} / ${state.sector.gems.length}`, CYAN);
  pillStat(ctx, 32, 602, "SEAL KEY",
    state.sector.sealKey ? (state.hasKey ? "HELD" : "HIDDEN") : "OPEN",
    state.hasKey || !state.sector.sealKey ? GOLD_DIM : "#c45a1e");
  pillStat(ctx, 32, 638, "PAR", formatTime(state.sector.spec.par), PARCHMENT);
  gemDiamond(ctx, 12, 597, 10);
  gemDiamond(ctx, 280, 597, 10);
  for (const b of state.buttons) drawButton(ctx, b.rect, b.label, state.hoverId === b.id, b.primary, t);
  vignette(ctx, 0.3);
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
  noteAssets(assets);
  drawPlay(ctx, state, assets, t);
  ctx.fillStyle = "rgba(250,242,222,0.55)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Wide cinematic card over the full-bleed board, matching the
  // v3 floating-HUD language instead of v2's narrow panel card.
  panelBox(ctx, 290, 96, 700, 528);
  const won = state.screen === "sectorwin" || state.screen === "victory";
  const lost = state.screen === "gameover";
  medallion(ctx, lost ? assets.sentinel : assets.hero, VIEW.w / 2, 172, 46,
    lost ? "#ff6a55" : GOLD_BRIGHT,
    lost ? "rgba(255,70,50,0.9)" : "rgba(255,200,90,0.95)");
  goldTitle(ctx, VIEW.w / 2, 252, 40, state.overlayTitle, t);
  ornateRule(ctx, VIEW.w / 2, 286, 240);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PARCHMENT;
  ctx.font = `400 18.5px ${SERIF}`;
  let y = 320;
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
  if (won) drawMotes(ctx, t, 80);
  vignette(ctx, 0.35);
}
