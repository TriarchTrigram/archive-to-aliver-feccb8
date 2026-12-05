// Primary's ability effects, drawn by hand for each arsenal. Red Obliteration burns and cracks, Yellow Dominion
// rules with crowns, chains and sigils, Blue Torment tears space and pulls inward. In the Threefold Ascendancy every
// effect keeps its arsenal's shape but is drawn in red, yellow and blue together, braided through by all three.
import type { Move } from "./fighters";
import type { BeamShape, Fx, Painter, Shot } from "./move-looks";

export type Arsenal = "red" | "yellow" | "blue";
/** The colours an effect cycles through, its hot centre and its dark depth. */
export type Pal = { cols: string[]; core: string; deep: string; tri: boolean };

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const al = (c: string, a: number) => c.replace(")", ` / ${clamp(a, 0, 1)})`);
const noise = (seed: number, i: number) => { const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return v - Math.floor(v); };
const out3 = (k: number) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const col = (p: Pal, i: number) => p.cols[((i % p.cols.length) + p.cols.length) % p.cols.length]!;

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, a = 1) {
  if (r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, al(c, a));
  g.addColorStop(1, al(c, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, inner: number, rot: number) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i / (n * 2)) * TAU;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** A flame tongue standing on (x, y), pointing along `ang`. */
function tongue(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ang: number, t: number, seed: number, outer: string, inner: string) {
  if (h <= 0.5 || w <= 0.5) return;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2);
  const wob = Math.sin(t * 24 + seed * 3) * w * 0.5;
  for (const [sc, c] of [[1, outer], [0.5, inner]] as const) {
    ctx.beginPath();
    ctx.moveTo(-w * sc, 0);
    ctx.quadraticCurveTo(-w * sc * 1.1, -h * sc * 0.55 + wob, wob * 0.6, -h * sc);
    ctx.quadraticCurveTo(w * sc * 1.1, -h * sc * 0.55 - wob, w * sc, 0);
    ctx.arc(0, 0, w * sc, 0, Math.PI);
    ctx.fillStyle = c; ctx.fill();
  }
  ctx.restore();
}

/** A jagged crack from (x1, y1) to (x2, y2); stable per seed. */
function crack(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, amp: number, seed: number, n = 6) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const k = i / n, off = (noise(seed, i) - 0.5) * 2 * amp;
    ctx.lineTo(x1 + (x2 - x1) * k - Math.sin(ang) * off, y1 + (y2 - y1) * k + Math.cos(ang) * off);
  }
  ctx.lineTo(x2, y2);
}

/** A small crown, base centred on (0, 0) pointing up. */
function crownPath(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.55); ctx.lineTo(-w * 0.5, -h * 0.2); ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.5, -h * 0.2); ctx.lineTo(w, -h * 0.55); ctx.lineTo(w, 0); ctx.closePath();
}

function crown(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, fill: string, edge: string, gem: string) {
  ctx.save();
  ctx.translate(x, y);
  crownPath(ctx, w, w * 1.1);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1.2, w * 0.14); ctx.stroke();
  ctx.fillStyle = gem;
  ctx.beginPath(); ctx.arc(0, -w * 0.3, w * 0.2, 0, TAU); ctx.fill();
  ctx.restore();
}

/** A faceted crystal shard pointing along +x. */
function shardAt(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rot: number, fill: string, edge: string) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(len, 0); ctx.lineTo(len * 0.1, len * 0.32); ctx.lineTo(-len * 0.6, len * 0.12); ctx.lineTo(-len * 0.6, -len * 0.12); ctx.lineTo(len * 0.1, -len * 0.32); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1, len * 0.08); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len * 0.95, 0); ctx.lineTo(-len * 0.5, 0); ctx.strokeStyle = al("hsl(0 0% 100%)", 0.55); ctx.stroke();
  ctx.restore();
}

/** The Ascendancy's mark: three motes, red, yellow and blue, turning round a point. */
function triMotes(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, t: number, p: Pal) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const a = t * 7 + (i * TAU) / 3;
    const mx = x + Math.cos(a) * R, my = y + Math.sin(a) * R * 0.8;
    glow(ctx, mx, my, r * 2.4, col(p, i), 0.7);
    ctx.fillStyle = col(p, i);
    ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** The Ascendancy's sigil: a triangle with a red, a yellow and a blue corner, inside three rings. */
function triSigil(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, rot: number, p: Pal, lw: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = lw;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = col(p, i);
    ctx.beginPath(); ctx.arc(0, 0, R * (1 - i * 0.14), rot * (i % 2 ? -1 : 1) + i, rot * (i % 2 ? -1 : 1) + i + TAU * 0.8); ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const a0 = rot + (i * TAU) / 3 - Math.PI / 2, a1 = a0 + TAU / 3;
    ctx.strokeStyle = col(p, i);
    ctx.beginPath(); ctx.moveTo(Math.cos(a0) * R * 0.7, Math.sin(a0) * R * 0.7); ctx.lineTo(Math.cos(a1) * R * 0.7, Math.sin(a1) * R * 0.7); ctx.stroke();
  }
  ctx.restore();
}

/** Three strands braided along +x from 0 to len, in the palette's three colours. */
function braid(ctx: CanvasRenderingContext2D, len: number, amp: number, w: number, t: number, p: Pal, fadeOut: boolean) {
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = col(p, i);
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let j = 0; j <= 24; j++) {
      const u = j / 24, x = len * u;
      const a = amp * (fadeOut ? 1 - u * 0.7 : 1);
      ctx.lineTo(x, Math.sin(u * 10 - t * 26 + (i * TAU) / 3) * a);
    }
    ctx.stroke();
  }
}

// ---------- shots ----------
function drawShot(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, m: Move, s: Shot, t: number) {
  const ang = Math.atan2(s.vy, s.vx), r = s.r;
  const shape = m.shape ?? "orb";
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ang);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // what it leaves behind
  ctx.globalCompositeOperation = "lighter";
  if (p.tri) {
    ctx.save(); ctx.scale(-1, 1);
    braid(ctx, r * 7, r * 0.7, Math.max(1.5, r * 0.28), t, p, true);
    ctx.restore();
  }
  if (st === "red") {
    for (let i = 0; i < 5; i++) {
      tongue(ctx, -r * (0.2 + i * 0.75), (noise(i, Math.floor(t * 20)) - 0.5) * r * 0.6, r * (0.55 - i * 0.07), r * (2.6 - i * 0.3), Math.PI, t, i, al(col(p, i), 0.8), al(p.core, 0.8));
    }
    for (let i = 0; i < 4; i++) {
      const u = (t * 3 + i * 0.27) % 1;
      ctx.fillStyle = al(col(p, i + 1), 1 - u);
      ctx.beginPath(); ctx.arc(-r * (1.5 + u * 5), (noise(i, 3) - 0.5) * r * 2 - u * r, r * 0.18, 0, TAU); ctx.fill();
    }
  } else if (st === "yellow") {
    for (let i = -1; i <= 1; i++) {
      const L = r * (i ? 5 : 7.5);
      const gr = ctx.createLinearGradient(0, 0, -L, 0);
      gr.addColorStop(0, al(col(p, i + 1), 0.85)); gr.addColorStop(1, al(col(p, i + 1), 0));
      ctx.strokeStyle = gr; ctx.lineWidth = Math.max(1.5, r * (i ? 0.22 : 0.45));
      ctx.beginPath(); ctx.moveTo(0, i * r * 0.55); ctx.lineTo(-L, i * r * 0.85); ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const x = -r * (2 + i * 1.7);
      ctx.fillStyle = al(col(p, i), 0.9 - i * 0.22);
      starPath(ctx, x, 0, r * (0.55 - i * 0.1), 4, 0.25, t * 5 + i); ctx.fill();
    }
  } else {
    // a tear in space trailing behind: a dark slit with bright edges
    ctx.globalCompositeOperation = "source-over";
    const L = r * 6.5;
    ctx.beginPath();
    crack(ctx, 0, 0, -L, 0, r * 0.45, Math.floor(s.rot * 10 + 3), 7);
    ctx.strokeStyle = al(col(p, 0), 0.75); ctx.lineWidth = Math.max(2, r * 0.6); ctx.stroke();
    ctx.strokeStyle = al(p.deep, 0.95); ctx.lineWidth = Math.max(1, r * 0.25); ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const u = (t * 2.4 + i / 3) % 1;
      shardAt(ctx, -r * (1.6 + u * 5), (noise(i, 9) - 0.5) * r * 2.2, r * 0.45 * (1 - u * 0.5), t * 6 + i, al(col(p, i + 1), 0.8 * (1 - u)), al(p.core, 0.7 * (1 - u)));
    }
  }
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, 0, 0, r * 2.6, col(p, 1), 0.5);
  ctx.globalCompositeOperation = "source-over";
  // the head
  if (shape === "blade") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, r * 0.4, 0, r * 1.8, col(p, 0), 0.6);
    ctx.restore();
    ctx.beginPath();
    if (st === "red") { ctx.moveTo(r * 1.8, 0); ctx.lineTo(r * 0.2, -r * 0.7); ctx.lineTo(-r * 0.2, -r * 0.25); ctx.lineTo(-r * 1.5, -r * 0.35); ctx.lineTo(-r * 1.1, 0); ctx.lineTo(-r * 1.5, r * 0.35); ctx.lineTo(-r * 0.2, r * 0.25); ctx.lineTo(r * 0.2, r * 0.7); }
    else if (st === "yellow") { ctx.moveTo(r * 2, 0); ctx.lineTo(r * 0.7, -r * 0.5); ctx.lineTo(r * 0.5, -r * 0.18); ctx.lineTo(-r * 1.8, -r * 0.12); ctx.lineTo(-r * 1.8, r * 0.12); ctx.lineTo(r * 0.5, r * 0.18); ctx.lineTo(r * 0.7, r * 0.5); }
    else { ctx.moveTo(r * 2, 0); ctx.lineTo(r * 0.3, -r * 0.45); ctx.lineTo(-r * 1.4, -r * 0.15); ctx.lineTo(-r * 1.4, r * 0.15); ctx.lineTo(r * 0.3, r * 0.45); }
    ctx.closePath();
    const gr = ctx.createLinearGradient(-r * 1.6, 0, r * 2, 0);
    gr.addColorStop(0, col(p, 2)); gr.addColorStop(0.5, col(p, 0)); gr.addColorStop(1, p.core);
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = p.deep; ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.stroke();
    if (st === "yellow") { ctx.strokeStyle = col(p, 1); ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.7); ctx.lineTo(r * 0.45, r * 0.7); ctx.stroke(); }
  } else if (shape === "disc") {
    const spin = t * 14;
    ctx.save();
    ctx.rotate(spin - ang);
    ctx.fillStyle = al(col(p, 0), 0.9);
    if (st === "yellow") { starPath(ctx, 0, 0, r * 1.25, 8, 0.72, 0); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = p.deep; ctx.lineWidth = Math.max(1.2, r * 0.1); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = col(p, i + 1);
      ctx.beginPath();
      if (st === "blue") { for (let q = 0; q <= 10; q++) { const a = (i * TAU) / 3 + q * 0.22; const rr = r * (0.15 + q * 0.08); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
      else { const a = (i * TAU) / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); }
      ctx.stroke();
    }
    ctx.fillStyle = p.core; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, TAU); ctx.fill();
    ctx.restore();
  } else if (shape === "wave") {
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? p.core : al(col(p, i - 1), 0.85 - i * 0.15);
      ctx.lineWidth = Math.max(2, r * (0.5 - i * 0.12));
      ctx.beginPath(); ctx.arc(-r * (0.3 + i * 0.55), 0, r * (1.3 - i * 0.08), -1.15, 1.15); ctx.stroke();
    }
    if (st === "red") for (let i = 0; i < 4; i++) tongue(ctx, r * 0.6, (i - 1.5) * r * 0.55, r * 0.22, r * 0.9, -0.2 + i * 0.13, t, i, al(col(p, i), 0.8), p.core);
    if (st === "yellow") for (let i = 0; i < 3; i++) { ctx.fillStyle = col(p, i); starPath(ctx, r * 0.9, (i - 1) * r * 0.8, r * 0.25, 4, 0.3, t * 6 + i); ctx.fill(); }
    if (st === "blue") for (let i = 0; i < 3; i++) shardAt(ctx, r * 0.4, (i - 1) * r * 0.8, r * 0.5, (i - 1) * 0.4, col(p, i), p.deep);
  } else if (shape === "shard") {
    shardAt(ctx, 0, 0, r * 1.6, 0, col(p, 0), p.deep);
    shardAt(ctx, -r * 0.4, r * 0.5, r * 0.8, 0.5, al(col(p, 1), 0.9), p.deep);
    shardAt(ctx, -r * 0.4, -r * 0.5, r * 0.8, -0.5, al(col(p, 2), 0.9), p.deep);
  } else {
    // orb: a molten core, a sun with a crown of rays, or a rift ringed by bent light
    if (st === "red") {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) tongue(ctx, 0, 0, r * 0.32, r * (1.35 + 0.25 * Math.sin(t * 20 + i)), (i / 7) * TAU + t * 3, t, i, al(col(p, i), 0.7), al(p.core, 0.6));
      ctx.globalCompositeOperation = "source-over";
    } else if (st === "yellow") {
      ctx.strokeStyle = col(p, 1); ctx.lineWidth = Math.max(1.2, r * 0.12);
      ctx.beginPath();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - ang + t * 2; const r1 = r * (i % 2 ? 1.45 : 1.85); ctx.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
      ctx.stroke();
    } else {
      ctx.strokeStyle = al(col(p, 1), 0.7); ctx.lineWidth = Math.max(1, r * 0.1);
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(0, 0, r * (1.6 + i * 0.45), r * (0.5 + i * 0.15), t * (2 + i) * (i ? -1 : 1), 0, TAU); ctx.stroke(); }
    }
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r);
    if (st === "blue") { g.addColorStop(0, p.deep); g.addColorStop(0.65, p.deep); g.addColorStop(0.85, col(p, 0)); g.addColorStop(1, p.core); }
    else { g.addColorStop(0, p.core); g.addColorStop(0.45, col(p, 1)); g.addColorStop(1, col(p, 0)); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    if (p.tri) {
      // the three colours split the orb's face like the emblem on Primary's head
      for (let i = 0; i < 3; i++) {
        const a0 = t * 4 + (i * TAU) / 3;
        ctx.fillStyle = al(col(p, i), 0.75);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.62, a0, a0 + TAU / 3); ctx.closePath(); ctx.fill();
      }
    }
  }
  if (p.tri) triMotes(ctx, 0, 0, r * 1.7, Math.max(2, r * 0.22), t, p);
  ctx.restore();
}

// ---------- beams and chains ----------
function drawBeam(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, m: Move, bm: BeamShape, alpha: number, t: number) {
  const len = bm.len;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(bm.x, bm.y);
  ctx.rotate(bm.ang);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (m.kind === "pull") {
    // a chain thrown to the target: links that alternate flat and edge-on
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = al(col(p, 1), 0.3); ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    const step = 15, off = (t * 90) % step;
    let i = 0;
    for (let x = off; x < len - 6; x += step, i++) {
      const sag = Math.sin((x / len) * Math.PI) * (st === "blue" ? Math.sin(t * 16 + x * 0.05) * 6 : 4);
      ctx.strokeStyle = st === "blue" ? p.deep : col(p, i);
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (i % 2) ctx.ellipse(x, sag, 9, 5, 0, 0, TAU); else { ctx.moveTo(x - 8, sag); ctx.lineTo(x + 8, sag); }
      ctx.stroke();
      ctx.strokeStyle = st === "blue" ? col(p, i) : p.core; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // the shackle at the end and the seal at the hand
    ctx.save();
    ctx.translate(len, 0);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, 0, 0, 30, col(p, 0), 0.7);
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 14, t * 6, t * 6 + TAU * 0.82); ctx.stroke();
    if (st === "yellow") crown(ctx, 0, -18, 9, col(p, 0), p.deep, p.core);
    if (st === "red") for (let k = 0; k < 5; k++) tongue(ctx, 0, 0, 4, 18, (k / 5) * TAU + t * 4, t, k, al(col(p, k), 0.8), p.core);
    if (st === "blue") for (let k = 0; k < 4; k++) shardAt(ctx, Math.cos(k * 1.57 + t * 3) * 20, Math.sin(k * 1.57 + t * 3) * 20, 8, k * 1.57 + t * 3 + Math.PI, col(p, k), p.deep);
    ctx.restore();
    if (p.tri) { triSigil(ctx, 0, 0, 20, t * 3, p, 2.5); triMotes(ctx, len, 0, 22, 3.5, t, p); }
    ctx.restore();
    return;
  }
  const w = Math.max(10, bm.width);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = al(col(p, 1), 0.28); ctx.lineWidth = w * 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  if (st === "red") {
    // a molten core with lightning crawling down both edges and rings of heat sliding along it
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = w * 0.9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    for (const sd of [-1, 1]) {
      ctx.strokeStyle = col(p, sd > 0 ? 1 : 2); ctx.lineWidth = Math.max(1.5, w * 0.14);
      ctx.beginPath(); crack(ctx, 0, sd * w * 0.55, len, sd * w * 0.55, w * 0.35, Math.floor(t * 18) + (sd > 0 ? 0 : 50), Math.max(6, Math.floor(len / 28))); ctx.stroke();
    }
    const gap = w * 3, off = (t * w * 16) % gap;
    for (let x = off; x < len; x += gap) {
      ctx.strokeStyle = al(col(p, Math.floor(x / gap)), 0.8); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, 0, w * 0.25, w * 0.85, 0, 0, TAU); ctx.stroke();
    }
  } else if (st === "yellow") {
    // a straight column of light, crowned bands marching down it and runes ticked along its edges
    const gr = ctx.createLinearGradient(0, -w * 0.6, 0, w * 0.6);
    gr.addColorStop(0, al(col(p, 1), 0)); gr.addColorStop(0.5, col(p, 0)); gr.addColorStop(1, al(col(p, 1), 0));
    ctx.fillStyle = gr; ctx.fillRect(0, -w * 0.6, len, w * 1.2);
    ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -w * 0.62); ctx.lineTo(len, -w * 0.62); ctx.moveTo(0, w * 0.62); ctx.lineTo(len, w * 0.62); ctx.stroke();
    const gap = w * 2.6, off = (t * w * 12) % gap;
    let i = 0;
    for (let x = off; x < len - w; x += gap, i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, 0, w * 0.18, w * 0.95, 0, 0, TAU); ctx.stroke();
      ctx.save(); ctx.translate(x, -w * 0.95); ctx.scale(0.6, 0.6); crownPath(ctx, w * 0.4, w * 0.45); ctx.fillStyle = col(p, i); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = al(p.core, 0.8); ctx.lineWidth = 1.5; ctx.setLineDash([3, 7]); ctx.lineDashOffset = -t * 60;
    ctx.beginPath(); ctx.moveTo(0, -w * 0.35); ctx.lineTo(len, -w * 0.35); ctx.moveTo(0, w * 0.35); ctx.lineTo(len, w * 0.35); ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // a strip of torn space: dark inside, blue rims that ripple, splinters pulled toward the hand
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = al(p.deep, 0.92);
    ctx.beginPath();
    for (let x = 0; x <= len; x += 10) ctx.lineTo(x, -w * 0.45 - Math.sin(x * 0.06 - t * 20) * w * 0.15);
    for (let x = len; x >= 0; x -= 10) ctx.lineTo(x, w * 0.45 + Math.sin(x * 0.06 + t * 20) * w * 0.15);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = Math.max(2, w * 0.18); ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = al(col(p, 1), 0.7); ctx.lineWidth = 2;
    const gap = w * 2.2, off = gap - ((t * w * 14) % gap);
    for (let x = off; x < len; x += gap) { ctx.beginPath(); ctx.moveTo(x + w * 0.5, -w * 0.3); ctx.lineTo(x, 0); ctx.lineTo(x + w * 0.5, w * 0.3); ctx.stroke(); }
    for (let i = 0; i < 6; i++) {
      const u = (noise(i, 4) + t * 0.8) % 1;
      shardAt(ctx, len * (1 - u), (noise(i, 8) - 0.5) * w * 2.6, w * 0.35, Math.PI, al(col(p, i), 0.85), p.core);
    }
  }
  ctx.globalCompositeOperation = "lighter";
  if (p.tri) braid(ctx, len, w * 0.55, Math.max(2, w * 0.18), t, p, false);
  ctx.strokeStyle = p.core; ctx.lineWidth = Math.max(1.5, w * 0.16);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  glow(ctx, 0, 0, w * 2.4, col(p, 0), 0.8);
  glow(ctx, len, 0, w * 2.2, col(p, 1), 0.8);
  if (p.tri) { triSigil(ctx, 0, 0, w * 1.6, t * 4, p, 2.5); triMotes(ctx, len, 0, w * 1.3, 4, t, p); }
  ctx.restore();
}

// ---------- eruptions ----------
function drawEruption(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, x: number, gy: number, r: number, h: number, t: number) {
  if (h <= 1) return;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, gy - h * 0.4, r * 1.7, col(p, 1), 0.35);
  if (st === "red") {
    // a column of magma: flame tongues stacked, rock thrown off, cracks glowing at the base
    for (let i = 0; i < 5; i++) tongue(ctx, x + (i - 2) * r * 0.28, gy, r * (0.38 - Math.abs(i - 2) * 0.07), h * (1 - Math.abs(i - 2) * 0.22), -Math.PI / 2, t, i, al(col(p, i), 0.85), al(p.core, 0.85));
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 5; i++) {
      const u = (t * 1.6 + noise(i, 2)) % 1;
      ctx.fillStyle = i % 2 ? p.deep : col(p, 2);
      ctx.beginPath(); ctx.arc(x + (noise(i, 5) - 0.5) * r * 2.4 * u, gy - h * (0.3 + u * 0.8), r * 0.12, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) crack(ctx, x, gy, x + (i < 2 ? -1 : 1) * r * (1 + (i % 2) * 0.6), gy + 4, 5, i + 1, 5);
    ctx.stroke();
  } else if (st === "yellow") {
    // a pillar of royal light: straight sides, rune bands rising through it, a crown at the top
    const w = r * 0.7;
    const gr = ctx.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, al(col(p, 1), 0)); gr.addColorStop(0.5, al(col(p, 0), 0.9)); gr.addColorStop(1, al(col(p, 1), 0));
    ctx.fillStyle = gr; ctx.fillRect(x - w, gy - h, w * 2, h);
    ctx.fillStyle = al(p.core, 0.8); ctx.fillRect(x - w * 0.12, gy - h, w * 0.24, h);
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.4 + i / 4) % 1;
      ctx.strokeStyle = al(col(p, i), 1 - u); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, gy - h * u, w * 0.9, 6, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    crown(ctx, x, gy - h - 4, Math.min(22, r * 0.5), col(p, 0), p.deep, p.core);
  } else {
    // shards of broken space thrust from a rift in the floor
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = al(p.deep, 0.9);
    ctx.beginPath(); ctx.ellipse(x, gy + 2, r * 1.1, 10, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2.5; ctx.stroke();
    const spikes: [number, number, number][] = [[-0.6, 0.62, -0.18], [0.55, 0.72, 0.16], [0, 1, 0], [-0.25, 0.45, -0.32], [0.3, 0.5, 0.3]];
    for (const [i, [dx, sc, lean]] of spikes.entries()) shardAt(ctx, x + dx * r, gy, h * sc, -Math.PI / 2 + lean, col(p, i), p.deep);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, x, gy, r, col(p, 1), 0.6);
  }
  if (p.tri) {
    ctx.globalCompositeOperation = "lighter";
    ctx.save(); ctx.translate(x, gy); ctx.rotate(-Math.PI / 2);
    braid(ctx, h, r * 0.6, 3, t, p, false);
    ctx.restore();
    triMotes(ctx, x, gy - h, r * 0.7, 4, t, p);
  }
  ctx.restore();
}

// ---------- zones ----------
function drawZone(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, m: Move, x: number, gy: number, r: number, alpha: number, t: number) {
  const pulling = !!m.pullIn, prison = m.status === "freeze" || m.status === "stun";
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const ry = Math.max(14, r * 0.12);
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, gy - r * 0.3, r * 1.1, col(p, 0), 0.2);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = al(st === "blue" ? p.deep : col(p, 0), st === "blue" ? 0.6 : 0.28);
  ctx.beginPath(); ctx.ellipse(x, gy + 2, r, ry, 0, 0, TAU); ctx.fill();
  if (st === "red") {
    // scorched, cracking ground with fire licking up round the edge
    ctx.strokeStyle = col(p, 1); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, gy + 2, r, ry, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = al(p.core, 0.9); ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; crack(ctx, x, gy + 2, x + Math.cos(a) * r * 0.95, gy + 2 + Math.sin(a) * ry * 0.95, 4, i + 11, 4); }
    ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + t * (pulling ? 1.2 : 0.3);
      const hh = r * (0.32 + 0.14 * Math.sin(t * 7 + i * 1.3));
      tongue(ctx, x + Math.cos(a) * r * 0.9, gy + 2 + Math.sin(a) * ry * 0.9, r * 0.07, hh, -Math.PI / 2, t, i, al(col(p, i), 0.75), al(p.core, 0.7));
    }
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.7 + i / 6) % 1;
      const ex = x + (noise(i, 1) - 0.5) * r * 1.6 * (pulling ? 1 - u : 1);
      ctx.fillStyle = al(col(p, i), 1 - u);
      ctx.beginPath(); ctx.arc(ex, gy - u * r * 0.9, 3, 0, TAU); ctx.fill();
    }
    if (pulling) { glow(ctx, x, gy - r * 0.45, r * 0.35, col(p, 0), 0.9); ctx.fillStyle = p.deep; ctx.beginPath(); ctx.arc(x, gy - r * 0.45, r * 0.1, 0, TAU); ctx.fill(); }
  } else if (st === "yellow") {
    // a royal seal on the floor: two rings, twelve ticks turning, a crown hovering; prisons raise bars of light
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = i ? 2 : 3;
      ctx.beginPath(); ctx.ellipse(x, gy + 2, r * (1 - i * 0.22), ry * (1 - i * 0.22), 0, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle = col(p, 2); ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t * 0.8;
      ctx.moveTo(x + Math.cos(a) * r * 0.78, gy + 2 + Math.sin(a) * ry * 0.78);
      ctx.lineTo(x + Math.cos(a) * r * 0.92, gy + 2 + Math.sin(a) * ry * 0.92);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    if (prison) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + t * 0.25;
        if (Math.sin(a) < -0.2) continue;
        const bx = x + Math.cos(a) * r * 0.9;
        const gr = ctx.createLinearGradient(0, gy, 0, gy - r * 0.9);
        gr.addColorStop(0, al(col(p, i), 0.85)); gr.addColorStop(1, al(col(p, i), 0));
        ctx.fillStyle = gr; ctx.fillRect(bx - 3, gy - r * 0.9, 6, r * 0.9 + Math.sin(a) * ry);
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i - 3.5) * 0.28;
        ctx.strokeStyle = al(col(p, i), 0.45); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, gy - r * 0.15); ctx.lineTo(x + Math.cos(a) * r * 0.9, gy - r * 0.15 + Math.sin(a) * r * 0.9); ctx.stroke();
      }
    }
    if (pulling) {
      for (let i = 0; i < 3; i++) {
        const u = 1 - ((t * 0.9 + i / 3) % 1);
        ctx.strokeStyle = al(col(p, i), 1 - u * 0.6); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, gy + 2, r * u, ry * u, 0, 0, TAU); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over";
    crown(ctx, x, gy - r * 0.62 + Math.sin(t * 3) * 6, Math.max(12, r * 0.09), col(p, 0), p.deep, p.core);
  } else {
    // a gravity well: spiral arms wound inward, rings shrinking toward a dark heart, splinters dragged in
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, gy + 2, r, ry, 0, 0, TAU); ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    for (let arm = 0; arm < 4; arm++) {
      ctx.strokeStyle = al(col(p, arm), 0.75); ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let q = 0; q <= 26; q++) {
        const u = q / 26, a = (arm * TAU) / 4 - t * (pulling ? 2.4 : 1) + u * 4.2;
        ctx.lineTo(x + Math.cos(a) * r * (1 - u * 0.92), gy + 2 + Math.sin(a) * ry * (1 - u * 0.92));
      }
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const u = 1 - ((t * 0.8 + i / 3) % 1);
      ctx.strokeStyle = al(col(p, i + 1), 0.8 * (1 - u * 0.5)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, gy - r * 0.42, r * 0.45 * u, r * 0.45 * u * 0.85, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = p.deep;
    ctx.beginPath(); ctx.arc(x, gy - r * 0.42, Math.max(10, r * 0.08), 0, TAU); ctx.fill();
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.6 + noise(i, 6)) % 1, a = noise(i, 2) * TAU + u * 2;
      const d = r * 0.9 * (1 - u);
      shardAt(ctx, x + Math.cos(a) * d, gy - r * 0.42 + Math.sin(a) * d * 0.7, 9 * (1 - u * 0.6), a + Math.PI, al(col(p, i), 1 - u * 0.5), p.deep);
    }
    if (prison) {
      ctx.strokeStyle = al(p.core, 0.7); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, gy - r * 0.42, r * 0.55, 0, TAU); ctx.stroke();
    }
  }
  if (p.tri) {
    // three rings turning against each other and the sigil hanging over it all
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 3;
      const a0 = t * (1 + i * 0.6) * (i % 2 ? -1 : 1);
      ctx.beginPath(); ctx.ellipse(x, gy + 2, r * (1.06 + i * 0.06), ry * (1.06 + i * 0.06), 0, a0, a0 + TAU * 0.6); ctx.stroke();
    }
    triSigil(ctx, x, gy - r * 0.85, Math.max(16, r * 0.12), t * 1.5, p, 2.5);
  }
  ctx.restore();
}

// ---------- rushes ----------
function drawRush(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, x: number, y: number, s: number, dir: number, t: number) {
  const cy = y - 55 * s;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const yy = cy + (i - 2.5) * 16 * s;
    const l = (60 + noise(i, Math.floor(t * 30)) * 70) * s;
    ctx.strokeStyle = al(col(p, i), 0.7); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - dir * 20 * s, yy); ctx.lineTo(x - dir * (20 * s + l), yy); ctx.stroke();
  }
  if (st === "red") for (let i = 0; i < 6; i++) tongue(ctx, x - dir * (10 + i * 18) * s, cy + (noise(i, 7) - 0.5) * 70 * s, 7 * s, (40 - i * 4) * s, dir > 0 ? Math.PI : 0, t, i, al(col(p, i), 0.75), p.core);
  if (st === "yellow") for (let i = 0; i < 3; i++) { ctx.fillStyle = al(col(p, i), 0.85); starPath(ctx, x - dir * (30 + i * 34) * s, cy + (i - 1) * 24 * s, 9 * s, 4, 0.25, t * 6 + i); ctx.fill(); }
  if (st === "blue") {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = al(p.deep, 0.9); ctx.lineWidth = 6 * s;
    ctx.beginPath(); crack(ctx, x, cy, x - dir * 140 * s, cy, 14 * s, Math.floor(t * 12), 7); ctx.stroke();
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2; ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
  }
  glow(ctx, x + dir * 24 * s, cy, 44 * s, col(p, 0), 0.6);
  if (p.tri) triMotes(ctx, x + dir * 10 * s, cy, 40 * s, 5 * s, t, p);
  ctx.restore();
}

// ---------- casting ----------
function drawCast(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, m: Move, fx: Fx, s: number, k: number, e: number, fade: number, t: number) {
  const dir = fx.dir;
  ctx.globalAlpha = fade;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const kind = m.kind;
  const at = kind === "rain" ? "sky" : kind === "zone" || kind === "eruption" ? "feet" : kind === "burst" || kind === "heal" || kind === "blink" || kind === "dash" ? "body" : "hand";
  if (at === "hand") {
    ctx.translate(dir * 10 * s, 0);
    const R = 30 * s * (0.35 + e * 0.65);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, 0, 0, R * 1.5, col(p, 0), 0.6);
    if (st === "red") {
      for (let i = 0; i < 7; i++) tongue(ctx, 0, 0, 5 * s, R * (0.8 + noise(fx.seed, i) * 0.6), (i / 7) * TAU + fx.seed, t, i, al(col(p, i), 0.8), p.core);
      ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2.5;
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = fx.seed + (i / 5) * TAU; crack(ctx, 0, 0, Math.cos(a) * R * 1.3, Math.sin(a) * R * 1.3, 4, fx.seed + i, 4); } ctx.stroke();
    } else if (st === "yellow") {
      ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 3; ctx.moveTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); ctx.lineTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2); }
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      crown(ctx, 0, -R * 0.1, 8 * s, col(p, 0), p.deep, p.core);
    } else {
      // space opening like an eye at the palm
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = p.deep; ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -R); ctx.quadraticCurveTo(R * 0.55 * e, 0, 0, R); ctx.quadraticCurveTo(-R * 0.55 * e, 0, 0, -R); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = al(col(p, 1), 0.7); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, R * 1.3 * (1 - k * 0.5), R * 0.5, 0, 0, TAU); ctx.stroke();
    }
    if (p.tri) triSigil(ctx, 0, 0, R * 1.1, t * 4, p, 2.5);
    return;
  }
  if (at === "sky") {
    const R = 66 * s * (0.5 + e * 0.5);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, 0, 0, R * 1.4, col(p, 0), 0.4);
    if (st === "red") {
      // a burning eye of ruin opening over the target
      ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) tongue(ctx, Math.cos((i / 12) * TAU) * R, Math.sin((i / 12) * TAU) * R, 5 * s, 18 * s, (i / 12) * TAU, t, i, al(col(p, i), 0.75), p.core);
      ctx.fillStyle = al(col(p, 1), 0.8);
      ctx.beginPath(); ctx.ellipse(0, 0, R * 0.6, R * 0.28 * e, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.deep; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.12, R * 0.24 * e, 0, 0, TAU); ctx.fill();
    } else if (st === "yellow") {
      ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.75, 0, TAU); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + t; ctx.moveTo(Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      crown(ctx, 0, R * 0.2, 22 * s, col(p, 0), p.deep, p.core);
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = al(p.deep, 0.9);
      ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.35 * e, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3; ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = al(col(p, i + 1), 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, R * (1.15 + i * 0.15), R * (0.42 + i * 0.06) * e, 0, 0, TAU); ctx.stroke(); }
    }
    if (p.tri) triSigil(ctx, 0, 0, R * 1.25, t * 2, p, 3);
    return;
  }
  if (at === "feet") {
    const R = 92 * s * e;
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < (p.tri ? 3 : 2); i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(0, 0, R * (1 - i * 0.2), (14 * s + 2) * e * (1 - i * 0.2), 0, 0, TAU); ctx.stroke();
    }
    if (st === "red") for (let i = 0; i < 6; i++) tongue(ctx, (i / 5 - 0.5) * R * 1.6, 0, 4 * s, 26 * s * e, -Math.PI / 2, t, i, al(col(p, i), 0.8), p.core);
    if (st === "yellow") for (let i = 0; i < 5; i++) { const gx = (i / 4 - 0.5) * R * 1.5; ctx.fillStyle = al(col(p, i), 0.6); ctx.fillRect(gx - 2, -40 * s * e, 4, 40 * s * e); }
    if (st === "blue") for (let i = 0; i < 5; i++) shardAt(ctx, (i / 4 - 0.5) * R * 1.5, -6 * s, 18 * s * e, -Math.PI / 2 + (i - 2) * 0.2, col(p, i), p.deep);
    return;
  }
  // from the body
  if (kind === "heal") {
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + t * 2;
      crown(ctx, Math.cos(a) * 40 * s, Math.sin(a) * 12 * s - e * 70 * s + 30 * s, 7 * s, col(p, i), p.deep, p.core);
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 60 * s * e, 0, TAU); ctx.stroke();
    if (p.tri) triSigil(ctx, 0, 0, 50 * s, t * 3, p, 3);
    return;
  }
  if (kind === "blink" || kind === "dash") {
    // a silhouette-sized tear left where Primary stood
    const R = 60 * s * (kind === "blink" ? 1 - e * 0.6 : e);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, 0, 0, R * 1.3, col(p, 0), 0.6);
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.45, R, 0, 0, TAU); ctx.stroke();
    if (st === "red") for (let i = 0; i < 8; i++) tongue(ctx, Math.cos((i / 8) * TAU) * R * 0.45, Math.sin((i / 8) * TAU) * R, 4 * s, 16 * s, (i / 8) * TAU, t, i, al(col(p, i), 0.8), p.core);
    if (st === "yellow") { ctx.globalCompositeOperation = "source-over"; crown(ctx, 0, -R - 6 * s, 10 * s, col(p, 0), p.deep, p.core); }
    if (st === "blue") { ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = al(p.deep, 0.85); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.3, R * 0.85, 0, 0, TAU); ctx.fill(); }
    if (p.tri) triMotes(ctx, 0, 0, R * 0.8, 5 * s, t, p);
    return;
  }
  // bursts: the big ones fill the arena
  const world = !!m.world;
  const reach = world ? Math.max(fx.reach, 900) : Math.min(fx.reach || 140 * s, 360 * s);
  const R = reach * e;
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, 0, 0, Math.min(R, 400) * 0.9, col(p, 1), 0.55 * (1 - k));
  if (st === "red") {
    // a jagged fracture ring blasting outward, flames on every spoke
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 8 * (1 - k) + 2;
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; const rr = R * (i % 2 ? 0.9 : 1.04); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.85); }
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = al(p.core, 0.9); ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = fx.seed + (i / 10) * TAU; crack(ctx, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.17, Math.cos(a) * R, Math.sin(a) * R * 0.85, 8, fx.seed + i, 6); }
    ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + fx.seed; tongue(ctx, Math.cos(a) * R, Math.sin(a) * R * 0.85, 7 * s, 30 * s * (1 - k), a, t, i, al(col(p, i), 0.8), p.core); }
  } else if (st === "yellow") {
    // a ring of crown spikes and rays of decree
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 6 * (1 - k) + 2;
    starPath(ctx, 0, 0, R, 24, 0.9, k * 0.5); ctx.stroke();
    ctx.strokeStyle = al(col(p, 1), 0.8); ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + k; ctx.moveTo(Math.cos(a) * R * 0.25, Math.sin(a) * R * 0.25); ctx.lineTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); }
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + k * 0.8; crown(ctx, Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.6, 8 * s * (1 - k * 0.4), col(p, i), p.deep, p.core); }
    crown(ctx, 0, -20 * s, 20 * s * (1 - k * 0.3), col(p, 0), p.deep, p.core);
  } else {
    // space pulls in for a breath, then bursts outward in rings and splinters
    const inR = k < 0.25 ? reach * 0.4 * (1 - k / 0.25) : R;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = al(col(p, i), 0.85 - i * 0.2); ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(0, 0, inR * (1 - i * 0.16), inR * (1 - i * 0.16) * 0.8, k * (i - 1), 0, TAU); ctx.stroke();
    }
    for (let i = 0; i < 14; i++) { const a = fx.seed + (i / 14) * TAU; shardAt(ctx, Math.cos(a) * inR, Math.sin(a) * inR * 0.8, 14 * s * (1 - k * 0.4), a, col(p, i), p.deep); }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = al(p.deep, 0.9 * (1 - k));
    ctx.beginPath(); ctx.arc(0, 0, 20 * s * (1 - k), 0, TAU); ctx.fill();
  }
  if (p.tri) {
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 5 * (1 - k) + 1.5;
      ctx.beginPath(); ctx.arc(0, 0, R * (0.72 + i * 0.13), 0, TAU); ctx.stroke();
    }
    triSigil(ctx, 0, 0, Math.max(40 * s, Math.min(R, 260) * 0.45), t * 2.5, p, 4);
  }
  if (world) {
    // the whole arena flashes the arsenal's colour as the total move lands
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = fade * 0.25 * (1 - k);
    ctx.fillStyle = col(p, 0);
    ctx.fillRect(-2000, -2000, 4000, 4000);
  }
}

// ---------- landing ----------
function drawHit(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, fx: Fx, s: number, k: number, e: number, fade: number) {
  const seed = fx.seed;
  ctx.globalAlpha = fade;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, 0, 0, 40 * s * (1 - k * 0.5), col(p, 1), 0.8);
  if (k < 0.3) glow(ctx, 0, 0, 22 * s, p.core, 1 - k / 0.3);
  if (st === "red") {
    // a fracture starburst with fire bursting out of every crack
    ctx.strokeStyle = col(p, 0); ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) { const a = seed + (i / 7) * TAU; crack(ctx, 0, 0, Math.cos(a) * 56 * s * e, Math.sin(a) * 56 * s * e, 5, seed + i, 4); }
    ctx.stroke();
    for (let i = 0; i < 7; i++) tongue(ctx, 0, 0, 6 * s, 34 * s * e, seed + (i / 7) * TAU, k * 10, i, al(col(p, i), 0.8), p.core);
  } else if (st === "yellow") {
    // a crown-shaped flash and broken links of chain thrown out
    ctx.fillStyle = al(col(p, 0), 0.85);
    starPath(ctx, 0, 0, 44 * s * e, 6, 0.38, seed); ctx.fill();
    ctx.strokeStyle = col(p, 1); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 54 * s * e, 0, TAU); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = seed + (i / 5) * TAU, d = 20 + 46 * s * e;
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d + k * k * 20, 7 * s, 4 * s, a + k * 6, 0, TAU); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    crown(ctx, 0, -30 * s * e, 9 * s, col(p, 0), p.deep, p.core);
  } else {
    // space collapses onto the struck point, then splinters
    const inward = 1 - e;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = al(col(p, i), 0.85); ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(0, 0, (14 + 50 * inward + i * 10) * s, 0, TAU); ctx.stroke();
    }
    for (let i = 0; i < 7; i++) { const a = seed + (i / 7) * TAU, d = (10 + 50 * e) * s; shardAt(ctx, Math.cos(a) * d, Math.sin(a) * d, 11 * s * (1 - k * 0.5), a, col(p, i), p.deep); }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = al(p.deep, 0.8 * (1 - k));
    ctx.beginPath(); ctx.arc(0, 0, 10 * s * (1 - k), 0, TAU); ctx.fill();
  }
  if (p.tri) {
    // three rings, red, yellow and blue, rippling out off-centre from each other
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const a = seed + (i * TAU) / 3;
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 8 * s * e, Math.sin(a) * 8 * s * e, (16 + 46 * e) * s, 0, TAU); ctx.stroke();
    }
    triSigil(ctx, 0, 0, 24 * s * (0.6 + e * 0.4), seed + k * 4, p, 2.5);
  }
}

// ---------- annihilation (Absolute Ruination, The Final Rift) ----------
function drawAnni(ctx: CanvasRenderingContext2D, st: Arsenal, p: Pal, x: number, y: number, r: number, k: number, t: number) {
  ctx.save();
  ctx.lineCap = "round";
  if (k < 1) {
    const e = out3(k);
    // the arsenal's colours gather from three sides and spiral into the target
    ctx.strokeStyle = al(col(p, 0), 0.4 + 0.3 * Math.sin(t * 30)); ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * TAU) / 3, d = r * 3 * (1 - e);
      const ox = x + Math.cos(a) * d, oy = y + Math.sin(a) * d * 0.7;
      glow(ctx, ox, oy, 26, col(p, i), 0.85);
      if (st === "red") tongue(ctx, ox, oy, 6, 26, a + Math.PI, t, i, al(col(p, i), 0.8), p.core);
      else if (st === "blue") shardAt(ctx, ox, oy, 16, a + Math.PI, col(p, i), p.deep);
      ctx.fillStyle = p.core; ctx.beginPath(); ctx.arc(ox, oy, 6, 0, TAU); ctx.fill();
    }
    if (st === "blue") {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = al(p.deep, 0.85 * e); ctx.beginPath(); ctx.arc(x, y, r * 0.35 * e, 0, TAU); ctx.fill();
      ctx.strokeStyle = col(p, 0); ctx.lineWidth = 2; ctx.stroke();
    }
    if (p.tri) triSigil(ctx, x, y, r * 0.8, t * 3, p, 3);
  } else {
    const u = Math.min(1, (k - 1) / 0.55), e = out3(u);
    ctx.globalAlpha = 1 - u;
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, x, y, r * (0.6 + e * 1.5), p.core, 1);
    glow(ctx, x, y, r * (0.8 + e * 1.8), col(p, 0), 0.8);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = col(p, i); ctx.lineWidth = 7 * (1 - u) + 1;
      ctx.beginPath(); ctx.arc(x, y, r * (0.3 + e * (1.2 + i * 0.25)), 0, TAU); ctx.stroke();
    }
    if (st === "red") for (let i = 0; i < 12; i++) tongue(ctx, x, y, 9, r * 1.4 * e, (i / 12) * TAU, t, i, al(col(p, i), 0.8), p.core);
    if (st === "blue") for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; shardAt(ctx, x + Math.cos(a) * r * e * 1.3, y + Math.sin(a) * r * e * 1.3, 18, a, col(p, i), p.deep); }
    if (p.tri) triSigil(ctx, x, y, r * (0.6 + e), t * 3, p, 4);
  }
  ctx.restore();
}

/** One painter for one move, in its arsenal's shapes and the colours given. */
export function primaryPainter(m: Move, st: Arsenal, p: Pal): Painter {
  return {
    shot: (ctx, s, t) => drawShot(ctx, st, p, m, s, t),
    beam: (ctx, bm, alpha, t) => drawBeam(ctx, st, p, m, bm, alpha, t),
    eruption: (ctx, x, gy, r, h, t) => drawEruption(ctx, st, p, x, gy, r, h, t),
    zone: (ctx, x, gy, r, alpha, t) => drawZone(ctx, st, p, m, x, gy, r, alpha, t),
    rush: (ctx, x, y, s, dir, t) => drawRush(ctx, st, p, x, y, s, dir, t),
    cast: (ctx, fx, s, k, e, fade, t) => drawCast(ctx, st, p, m, fx, s, k, e, fade, t),
    hit: (ctx, fx, s, k, e, fade) => drawHit(ctx, st, p, fx, s, k, e, fade),
    anni: (ctx, x, y, r, k, t) => drawAnni(ctx, st, p, x, y, r, k, t),
  };
}
