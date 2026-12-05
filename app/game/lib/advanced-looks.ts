// Visual designs, move charge-ups, hit marks, and arrival flourishes for the 7 Advanced Generation fighters:
// Blaze, Rime, Volt, Tide, Quake, Gale, Eclipse.
// Uses the exact same ink-outlined + glowing elemental primitives exported by roster-looks.ts so the art style matches.
import { FIGHTERS, type Power } from "./fighters";
import type { BossRig } from "./boss-designs";
import type { Fx } from "./move-looks";
import type { IntroDraw } from "./spawn-intros";
import {
  glowDot, flame, crystal as crystalBase, zig as zigBase, rock as rockBase, star4, floorRing, sigilK, flare, spokes, fp,
  al, hsla, clamp, seg, easeOut, mid, type Arrival, type RosterPaint,
} from "./roster-looks";
import "./advanced-moves";

type Pt = { x: number; y: number };
const TAU = Math.PI * 2;
const HEAD = 11;
const INK = "hsl(250 32% 14%)";

function crystal(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, w: number, fill: string, edge: string, lw = 1.4) {
  crystalBase(ctx, x, y, ang, len, w, fill, edge, lw);
}
function zig(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, parts: number, amp: number, color: string, lw: number, seed: number) {
  ctx.save();
  zigBase(ctx, { x: x1, y: y1 }, { x: x2, y: y2 }, parts, amp, seed);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}
function rock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, edge: string, seed: number) {
  rockBase(ctx, x, y, r, seed);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export const ADVANCED_LOOK = new Set<Power>(["blaze", "rime", "volt", "tide", "quake", "gale", "eclipse"]);

// ---------- 7 unique fighter designs (back behind limbs, front over limbs) ----------

function drawBlaze(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  const sway = Math.sin(t * 7) * 2.5 * s - vx * 0.025 * s;
  if (layer === "back") {
    // Twin-flame obsidian mantle with jagged hellfire-crimson trim
    ctx.beginPath();
    ctx.moveTo(r.neck.x, r.neck.y + 1 * s);
    ctx.quadraticCurveTo(r.neck.x - face * 20 * s + sway * 0.5, r.hip.y - 6 * s, r.hip.x - face * 30 * s + sway, r.hip.y + 14 * s);
    ctx.lineTo(r.hip.x - face * 16 * s + sway * 0.7, r.hip.y + 7 * s);
    ctx.lineTo(r.hip.x - face * 20 * s + sway * 0.8, r.hip.y + 20 * s);
    ctx.lineTo(r.hip.x - face * 5 * s, r.hip.y + 6 * s);
    ctx.closePath();
    ctx.fillStyle = "hsl(352 45% 11%)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2 * s;
    ctx.fill();
    ctx.stroke();
    if (alive) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // Dual-tone hellfire + emerald flame plumes licking off the shoulders
      flame(ctx, r.neck.x - face * 10 * s, r.neck.y + 3 * s, -Math.PI / 2 - face * 0.45, 22 * s, 6 * s, t, 1, p.a);
      flame(ctx, r.neck.x - face * 14 * s, r.neck.y + 6 * s, -Math.PI / 2 - face * 0.65, 16 * s, 4.5 * s, t, 2, p.glow);
      ctx.restore();
    }
    return;
  }
  // Front: twin emerald flame horns on the brow + smouldering chain cuffs on both wrists
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    flame(ctx, r.head.x + face * 3 * s, r.head.y - HEAD * s + 1 * s, -Math.PI / 2 + face * 0.28, 15 * s, 3.6 * s, t, 3, p.glow);
    flame(ctx, r.head.x - face * 4 * s, r.head.y - HEAD * s + 2 * s, -Math.PI / 2 - face * 0.35, 13 * s, 3.4 * s, t, 4, p.a);
    for (const [h, e, seed] of [[r.hF, r.eF, 5], [r.hB, r.eB, 6]] as const) {
      const w = mid(e, h, 0.78);
      glowDot(ctx, w.x, w.y, 7 * s, p.glow, 0.55);
      flame(ctx, h.x, h.y, Math.atan2(h.y - e.y, h.x - e.x), 11 * s, 3 * s, t, seed, seed === 5 ? p.glow : p.a);
    }
    ctx.restore();
  }
  for (const [h, e] of [[r.hF, r.eF], [r.hB, r.eB]] as const) {
    const w = mid(e, h, 0.76);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 4.2 * s, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = p.a;
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
  }
}

function drawRime(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  const sway = Math.sin(t * 5) * 2 * s - vx * 0.02 * s;
  if (layer === "back") {
    // Swept glacier-crystal mantle shards behind the shoulders
    for (let i = 0; i < 3; i++) {
      const ang = Math.PI * (0.72 + i * 0.14) * face + (face < 0 ? Math.PI : 0);
      const bx = r.neck.x - face * (5 + i * 4) * s + sway * 0.3;
      const by = r.neck.y + (3 + i * 5) * s;
      crystal(ctx, bx, by, ang, (20 - i * 3) * s, (4.8 - i * 0.6) * s, i % 2 ? p.b : p.a, INK);
    }
    return;
  }
  // Front: sharp 3-peak royal ice diadem + twin floating frost-blade gauntlets
  const hx = r.head.x, hy = r.head.y - HEAD * s + 1 * s;
  crystal(ctx, hx, hy, -Math.PI / 2, 13 * s, 3.4 * s, p.b, INK);
  crystal(ctx, hx - 5.5 * s, hy + 1.5 * s, -Math.PI / 2 - 0.38, 10 * s, 2.8 * s, p.a, INK);
  crystal(ctx, hx + 5.5 * s, hy + 1.5 * s, -Math.PI / 2 + 0.38, 10 * s, 2.8 * s, p.a, INK);
  const ang = Math.atan2(r.hF.y - r.eF.y, r.hF.x - r.eF.x);
  crystal(ctx, r.hF.x, r.hF.y, ang, 16 * s, 3.6 * s, p.b, INK);
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, r.hF.x, r.hF.y, 9 * s, p.glow, 0.5);
    // Diamond-dust motes drifting around the boots
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.9 + i / 3) % 1;
      star4(ctx, r.fF.x + Math.sin(t * 4 + i * 2) * 14 * s, r.fF.y - ph * 20 * s, 3.2 * s * (1 - ph), al(p.glow, 0.85));
    }
    ctx.restore();
  }
}

function drawVolt(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, _vx: number, p: RosterPaint) {
  if (layer === "back") {
    // Swept lightning-conductor shoulder fins
    for (const dy of [-2, 4]) {
      ctx.beginPath();
      ctx.moveTo(r.neck.x - face * 2 * s, r.neck.y + dy * s);
      ctx.lineTo(r.neck.x - face * 22 * s, r.neck.y + (dy - 10) * s);
      ctx.lineTo(r.neck.x - face * 14 * s, r.neck.y + (dy + 3) * s);
      ctx.closePath();
      ctx.fillStyle = dy < 0 ? p.a : p.glow;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8 * s;
      ctx.fill();
      ctx.stroke();
    }
    if (alive) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      zig(ctx, r.neck.x - face * 18 * s, r.neck.y - 10 * s, r.hip.x - face * 14 * s, r.hip.y + 4 * s, 4, 5 * s, p.glow, 1.8 * s, t * 24);
      ctx.restore();
    }
    return;
  }
  // Front: glowing cyan-gold speed visor + orbiting high-voltage wrist rings
  const hx = r.head.x + face * 4 * s, hy = r.head.y - 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(hx - face * 5 * s, hy - 3.2 * s);
  ctx.lineTo(hx + face * 8 * s, hy - 1.5 * s);
  ctx.lineTo(hx + face * 6 * s, hy + 2.8 * s);
  ctx.lineTo(hx - face * 6 * s, hy + 2 * s);
  ctx.closePath();
  ctx.fillStyle = p.glow;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6 * s;
  ctx.fill();
  ctx.stroke();
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const h of [r.hF, r.hB]) {
      ctx.strokeStyle = al(p.a, 0.85);
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, 7 * s, 3 * s, t * 5, 0, TAU);
      ctx.stroke();
    }
    zig(ctx, r.hF.x, r.hF.y, r.eF.x, r.eF.y, 3, 4 * s, p.a, 1.6 * s, t * 30);
    ctx.restore();
  }
}

function drawTide(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  const sway = Math.sin(t * 4.5) * 4 * s - vx * 0.02 * s;
  if (layer === "back") {
    // Twin living ocean-current ribbons coiling behind the shoulders
    for (const k of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(r.neck.x, r.neck.y + (2 + k * 4) * s);
      ctx.bezierCurveTo(
        r.neck.x - face * 18 * s, r.neck.y - 8 * s + sway * (k ? -1 : 1),
        r.hip.x - face * 30 * s, r.hip.y + 8 * s - sway,
        r.hip.x - face * (24 + k * 10) * s, r.hip.y + (16 - k * 10) * s + sway * 0.7,
      );
      ctx.strokeStyle = INK;
      ctx.lineWidth = (6 - k) * s;
      ctx.stroke();
      ctx.strokeStyle = k ? p.glow : p.a;
      ctx.lineWidth = (3.4 - k * 0.5) * s;
      ctx.stroke();
    }
    return;
  }
  // Front: sea-foam pearl tiara + swirling hydro-whip ring around front forearm
  const hx = r.head.x, hy = r.head.y - HEAD * s + 1.5 * s;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(hx, hy + 4 * s, 9 * s, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.strokeStyle = p.glow;
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();
  ctx.fillStyle = "hsl(180 100% 94%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(hx, hy - 3 * s, 2.8 * s, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const w = mid(r.eF, r.hF, 0.7);
    ctx.strokeStyle = al(p.glow, 0.85);
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, 8 * s, 3.2 * s, -face * 0.4 + Math.sin(t * 5) * 0.2, 0, TAU);
    ctx.stroke();
    glowDot(ctx, r.hF.x, r.hF.y, 7 * s, p.glow, 0.5);
    ctx.restore();
  }
}

function drawQuake(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, _vx: number, p: RosterPaint) {
  const bob = Math.sin(t * 3.2) * 2 * s;
  if (layer === "back") {
    // Floating tectonic stone-plate pauldrons rimmed with molten amber fissures
    const bx = r.neck.x - face * 11 * s, by = r.neck.y - 3 * s + bob;
    rock(ctx, bx, by, 10 * s, p.a, INK, 11);
    if (alive) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, bx, by, 10 * s, p.glow, 0.45);
      ctx.restore();
    }
    return;
  }
  // Front: horned granite war helm + heavy cracked-stone gauntlets with glowing magma seams
  const hx = r.head.x, hy = r.head.y;
  ctx.beginPath();
  ctx.arc(hx, hy - 1 * s, (HEAD + 1.5) * s, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(hx + (HEAD + 3) * s, hy - 6 * s);
  ctx.lineTo(hx + (HEAD + 1) * s, hy + 1 * s);
  ctx.lineTo(hx - (HEAD + 1) * s, hy + 1 * s);
  ctx.lineTo(hx - (HEAD + 3) * s, hy - 6 * s);
  ctx.closePath();
  ctx.fillStyle = p.a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9 * s;
  ctx.fill();
  ctx.stroke();
  // Molten amber seam across helm brow
  ctx.strokeStyle = p.glow;
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(hx - 6 * s, hy - 5 * s);
  ctx.lineTo(hx, hy - 3 * s);
  ctx.lineTo(hx + 6 * s, hy - 5 * s);
  ctx.stroke();
  // Heavy stone gauntlets on both fists
  for (const [h, seed] of [[r.hF, 3], [r.hB, 7]] as const) {
    rock(ctx, h.x, h.y, 7.2 * s, p.a, INK, seed);
    if (alive) {
      ctx.strokeStyle = p.glow;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(h.x - 3 * s, h.y - 2 * s);
      ctx.lineTo(h.x + 1 * s, h.y + 1 * s);
      ctx.lineTo(h.x + 3.5 * s, h.y - 1 * s);
      ctx.stroke();
    }
  }
}

function drawGale(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  const flap = Math.sin(t * 9) * 4 * s;
  if (layer === "back") {
    // Swept feather-like twin wind-wings behind the shoulders
    for (let i = 0; i < 3; i++) {
      const len = (26 - i * 4) * s;
      const ang = -face * (2.3 + i * 0.25) + (face < 0 ? Math.PI : 0);
      const tx = r.neck.x + Math.cos(ang) * len;
      const ty = r.neck.y + Math.sin(ang) * len + flap * (1 - i * 0.2);
      ctx.beginPath();
      ctx.moveTo(r.neck.x, r.neck.y + i * 2.5 * s);
      ctx.quadraticCurveTo((r.neck.x + tx) * 0.5, (r.neck.y + ty) * 0.5 - 6 * s, tx, ty);
      ctx.quadraticCurveTo((r.neck.x + tx) * 0.5, (r.neck.y + ty) * 0.5 + 3 * s, r.neck.x, r.neck.y + (i * 2.5 + 4) * s);
      ctx.closePath();
      ctx.fillStyle = al(i === 0 ? p.glow : p.a, 0.72);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4 * s;
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  // Front: fluttering twin-tailed sky headband + spinning wind-blade bracer
  const hx = r.head.x, hy = r.head.y - 4.5 * s;
  const tailX = hx - face * (22 + Math.abs(vx) * 0.03) * s;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6 * s;
  ctx.beginPath();
  ctx.moveTo(hx - 10 * s, hy);
  ctx.lineTo(hx + 10 * s, hy);
  ctx.moveTo(hx - face * 9 * s, hy);
  ctx.quadraticCurveTo(hx - face * 16 * s, hy - 3 * s + flap * 0.5, tailX, hy + 4 * s - flap * 0.6);
  ctx.stroke();
  ctx.strokeStyle = p.glow;
  ctx.lineWidth = 2.4 * s;
  ctx.stroke();
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = al(p.glow, 0.85);
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.arc(r.hF.x, r.hF.y, 7.5 * s, t * 9, t * 9 + Math.PI * 1.2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEclipse(ctx: CanvasRenderingContext2D, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  const sway = Math.sin(t * 4) * 2.5 * s - vx * 0.02 * s;
  if (layer === "back") {
    // Floating solar-eclipse corona behind the head + split shadow-and-gold cloak
    const cx = r.head.x - face * 2 * s, cy = r.head.y - 3 * s;
    if (alive) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, cx, cy, 20 * s, p.glow, 0.6);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 15.5 * s, 0, TAU);
    ctx.fillStyle = "hsl(265 45% 8%)";
    ctx.strokeStyle = p.glow;
    ctx.lineWidth = 2.4 * s;
    ctx.fill();
    ctx.stroke();
    // Split cloak: deep void violet body with golden hem
    ctx.beginPath();
    ctx.moveTo(r.neck.x, r.neck.y + 2 * s);
    ctx.quadraticCurveTo(r.neck.x - face * 18 * s, r.hip.y, r.hip.x - face * 26 * s + sway, r.hip.y + 18 * s);
    ctx.lineTo(r.hip.x - face * 4 * s, r.hip.y + 10 * s);
    ctx.closePath();
    ctx.fillStyle = p.a;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8 * s;
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = p.glow;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(r.hip.x - face * 26 * s + sway, r.hip.y + 18 * s);
    ctx.lineTo(r.hip.x - face * 4 * s, r.hip.y + 10 * s);
    ctx.stroke();
    return;
  }
  // Front: golden sun eye + orbiting twin sun/moon motes
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, r.head.x + face * 5 * s, r.head.y - 1.5 * s, 3.6 * s, p.glow, 0.95);
    const ang = t * 2.8;
    const ox = r.neck.x + Math.cos(ang) * 20 * s, oy = r.neck.y + 4 * s + Math.sin(ang) * 7 * s;
    const mx = r.neck.x - Math.cos(ang) * 20 * s, my = r.neck.y + 4 * s - Math.sin(ang) * 7 * s;
    star4(ctx, ox, oy, 5 * s, p.glow);
    ctx.fillStyle = "hsl(268 70% 18%)";
    ctx.strokeStyle = p.glow;
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.arc(mx, my, 3.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawAdvancedLook(ctx: CanvasRenderingContext2D, id: Power, layer: "back" | "front", r: BossRig, s: number, face: number, t: number, alive: boolean, vx: number, p: RosterPaint) {
  if (!ADVANCED_LOOK.has(id)) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (id) {
    case "blaze": drawBlaze(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "rime": drawRime(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "volt": drawVolt(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "tide": drawTide(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "quake": drawQuake(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "gale": drawGale(ctx, layer, r, s, face, t, alive, vx, p); break;
    case "eclipse": drawEclipse(ctx, layer, r, s, face, t, alive, vx, p); break;
  }
  ctx.restore();
}

// ---------- unique move charge-ups ----------
export function drawAdvancedCharge(ctx: CanvasRenderingContext2D, power: Power, h: Pt, s: number, t: number, k: number, a: string, b: string, face: number, release: number): boolean {
  if (!ADVANCED_LOOK.has(power)) return false;
  const r = (9 + 11 * easeOut(clamp(k, 0, 1)) + release * 10) * s;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  glowDot(ctx, h.x, h.y, r * 1.6, b, 0.75 * clamp(k, 0.2, 1));
  switch (power) {
    case "blaze":
      flame(ctx, h.x, h.y, -Math.PI / 2, r * 1.4, r * 0.45, t, 1, b);
      flame(ctx, h.x, h.y, -Math.PI / 2 + face * 0.4, r * 1.1, r * 0.35, t, 2, a);
      break;
    case "rime":
      for (let i = 0; i < 6; i++) {
        const ang = t * 4 + (i / 6) * TAU;
        crystal(ctx, h.x, h.y, ang, r * 0.9, r * 0.22, b, a);
      }
      break;
    case "volt":
      for (let i = 0; i < 3; i++) {
        const ang = t * 14 + (i / 3) * TAU;
        zig(ctx, h.x, h.y, h.x + Math.cos(ang) * r * 1.3, h.y + Math.sin(ang) * r * 1.3, 3, 4 * s, i % 2 ? a : b, 2 * s, t * 25 + i);
      }
      break;
    case "tide":
      ctx.strokeStyle = b;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(h.x, h.y, r * 0.85, t * 7, t * 7 + Math.PI * 1.45);
      ctx.stroke();
      ctx.strokeStyle = a;
      ctx.beginPath();
      ctx.arc(h.x, h.y, r * 0.55, -t * 9, -t * 9 + Math.PI * 1.3);
      ctx.stroke();
      break;
    case "quake":
      for (let i = 0; i < 4; i++) {
        const ang = t * 3 + (i / 4) * TAU;
        rock(ctx, h.x + Math.cos(ang) * r * 0.75, h.y + Math.sin(ang) * r * 0.75, 4.5 * s, a, b, i + 1);
      }
      break;
    case "gale":
      ctx.strokeStyle = b;
      ctx.lineWidth = 2 * s;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(h.x, h.y, r * (0.55 + i * 0.35), t * 10 + i * 2, t * 10 + i * 2 + Math.PI * 1.1);
        ctx.stroke();
      }
      break;
    case "eclipse":
      ctx.fillStyle = "hsl(268 50% 6%)";
      ctx.strokeStyle = b;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(h.x, h.y, r * 0.62, 0, TAU);
      ctx.fill();
      ctx.stroke();
      star4(ctx, h.x, h.y, r * 1.1, al(b, 0.85));
      break;
  }
  ctx.restore();
  return true;
}

// ---------- unique hit impact marks ----------
let advMoveOwner: Map<string, { id: Power; a: string; b: string }> | null = null;
function advOwnerOf(moveId: string) {
  if (!advMoveOwner) {
    advMoveOwner = new Map();
    for (const f of FIGHTERS) if (ADVANCED_LOOK.has(f.id)) for (const m of f.moves) advMoveOwner.set(m.id, { id: f.id, a: f.color, b: f.glow });
  }
  return advMoveOwner.get(moveId);
}

export function drawAdvancedImpact(ctx: CanvasRenderingContext2D, fx: Fx) {
  if (!fx.hit) return;
  const o = advOwnerOf(fx.id);
  if (!o) return;
  const k = clamp(1 - fx.life / fx.max, 0, 1);
  const rr = 48 * fx.size * easeOut(k);
  const fade = 1 - k;
  const a = fx.tint?.a ?? o.a, b = fx.tint?.b ?? o.b;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  switch (o.id) {
    case "blaze":
      ctx.strokeStyle = al(a, fade);
      ctx.lineWidth = 3.5 * fade;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, rr * 0.85, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const ang = fx.seed + (i / 4) * TAU;
        flame(ctx, fx.x, fx.y, ang, rr * 0.9, 6 * fade, k * 10, i, i % 2 ? b : a);
      }
      break;
    case "rime":
      for (let i = 0; i < 6; i++) {
        const ang = fx.seed + (i / 6) * TAU;
        ctx.strokeStyle = al(b, fade);
        ctx.lineWidth = 2.6 * fade;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.x + Math.cos(ang) * rr, fx.y + Math.sin(ang) * rr);
        ctx.stroke();
      }
      break;
    case "volt":
      for (let i = 0; i < 4; i++) {
        const ang = fx.seed + (i / 4) * TAU + 0.4;
        zig(ctx, fx.x, fx.y, fx.x + Math.cos(ang) * rr * 1.1, fx.y + Math.sin(ang) * rr * 1.1, 3, 7, i % 2 ? a : b, 2.4 * fade, fx.seed + i);
      }
      break;
    case "tide":
      ctx.strokeStyle = al(b, fade);
      ctx.lineWidth = 3 * fade;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, rr * 0.9, fx.seed, fx.seed + Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = al(a, fade);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, rr * 0.55, fx.seed + 1.2, fx.seed + 1.2 + Math.PI * 1.4);
      ctx.stroke();
      break;
    case "quake":
      for (let i = 0; i < 5; i++) {
        const ang = fx.seed + (i / 5) * TAU;
        zig(ctx, fx.x, fx.y, fx.x + Math.cos(ang) * rr, fx.y + Math.sin(ang) * rr, 2, 6, b, 3 * fade, fx.seed + i * 3);
      }
      break;
    case "gale":
      ctx.strokeStyle = al(b, fade);
      ctx.lineWidth = 2.8 * fade;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, rr * (0.5 + i * 0.45), fx.seed + k * 5 + i * Math.PI, fx.seed + k * 5 + i * Math.PI + Math.PI * 0.85);
        ctx.stroke();
      }
      break;
    case "eclipse":
      ctx.fillStyle = al("hsl(268 55% 6%)", fade * 0.85);
      ctx.strokeStyle = al(b, fade);
      ctx.lineWidth = 3 * fade;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, rr * 0.65, 0, TAU);
      ctx.fill();
      ctx.stroke();
      star4(ctx, fx.x, fx.y, rr * 1.15, al(b, fade));
      break;
  }
  ctx.restore();
}

// ---------- unique arrival floor sigils & landing flourishes ----------
const ADV_ARRIVAL: Partial<Record<Power, Arrival>> = {
  blaze: {
    back: ({ ctx, x, ground, s, u, t }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 56 * s, hsla(352, 92, 52, 0.8 * k), 2.5 * s);
      floorRing(ctx, x, ground + 2 * s, 38 * s, hsla(132, 96, 58, 0.9 * k), 2 * s);
      spokes(ctx, x, ground + 2 * s, 20 * s, 60 * s, 6, t * 2.5, hsla(132, 100, 62, 0.7 * k), 1.8 * s, k);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, x, ground - 36 * s, 70 * s * f, "hsl(132 100% 58%)", 0.7 * f);
    },
  },
  rime: {
    back: ({ ctx, x, ground, s, u }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 54 * s, hsla(196, 90, 72, 0.85 * k), 2.2 * s);
      spokes(ctx, x, ground + 2 * s, 10 * s, 58 * s, 6, 0, hsla(184, 100, 92, 0.9 * k), 2 * s, k);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      star4(ctx, x, ground - 40 * s, 85 * s * f, hsla(186, 100, 94, 0.85 * f));
    },
  },
  volt: {
    back: ({ ctx, x, ground, s, u, t }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 52 * s, hsla(196, 100, 70, 0.85 * k), 2.2 * s);
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + (i / 3) * TAU;
        const q = fp(x, ground + 2 * s, 52 * s, a);
        zig(ctx, x, ground + 2 * s, q.x, q.y, 3, 5 * s, hsla(52, 100, 62, 0.9 * k), 2 * s, t * 20 + i);
      }
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, x, ground - 38 * s, 76 * s * f, "hsl(52 100% 68%)", 0.75 * f);
    },
  },
  tide: {
    back: ({ ctx, x, ground, s, u, t }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, (30 + 26 * k) * s, hsla(176, 94, 72, 0.85 * k), 2.4 * s, t * 4, t * 4 + Math.PI * 1.5);
      floorRing(ctx, x, ground + 2 * s, 56 * s, hsla(208, 88, 56, 0.75 * k), 2 * s);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, x, ground - 28 * s, 64 * s * f, "hsl(176 96% 74%)", 0.7 * f);
    },
  },
  quake: {
    back: ({ ctx, x, ground, s, u }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 60 * s, hsla(38, 100, 62, 0.85 * k), 2.8 * s);
      spokes(ctx, x, ground + 2 * s, 12 * s, 64 * s, 5, 0.3, hsla(28, 90, 52, 0.9 * k), 2.4 * s, k);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, x, ground, 72 * s * f, "hsl(38 100% 64%)", 0.7 * f);
    },
  },
  gale: {
    back: ({ ctx, x, ground, s, u, t }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 52 * s, hsla(164, 72, 72, 0.85 * k), 2 * s, t * 8, t * 8 + Math.PI * 1.4);
      floorRing(ctx, x, ground + 2 * s, 34 * s, hsla(174, 95, 88, 0.9 * k), 1.8 * s, -t * 10, -t * 10 + Math.PI * 1.3);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, x, ground - 45 * s, 68 * s * f, "hsl(172 95% 88%)", 0.7 * f);
    },
  },
  eclipse: {
    back: ({ ctx, x, ground, s, u }, hit) => {
      const k = sigilK(u, hit);
      if (k <= 0) return;
      ctx.fillStyle = hsla(268, 55, 6, 0.75 * k);
      ctx.beginPath();
      ctx.ellipse(x, ground + 2 * s, 48 * s * k, 12.5 * s * k, 0, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      floorRing(ctx, x, ground + 2 * s, 54 * s * k, hsla(48, 100, 72, 0.95 * k), 2.8 * s);
    },
    front: ({ ctx, x, ground, s, u }, hit) => {
      const f = flare(u, hit);
      if (f <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      star4(ctx, x, ground - 46 * s, 96 * s * f, hsla(48, 100, 78, 0.9 * f));
    },
  },
};

export function advancedArrivalOf(id: Power): Arrival | undefined {
  return ADV_ARRIVAL[id];
}