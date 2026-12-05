// Astra's second layer (see astra.ts): a crown of seven stars, a ring halo of starlight, a mantle that is silver on one
// side and night sky on the other, the cosmic half of her body, the weapon of her mode, plus the charge, mark, floor
// sign and landing flourish every boss look carries (boss-looks.ts). She mirrors Zenith (zenith-look.ts) in silver, and
// her dark side mirrors Nadir's: his lit half is at the back, her dark half is at the front.
import type { BossRig } from "./boss-designs";
import { COSMIC, ICE, NEBULA, SILVER, STARWHITE, type AstraStance } from "./astra";
import {
  TAU, HEAD, ring, dot, glowDot, star4, drift, hsla, seg, easeOut, mid, type BossLook, type Pt,
} from "./boss-looks-kit";

const DIM = "hsl(225 15% 55%)";

// The engine says which mode Astra is in just before she is drawn.
let stance: AstraStance = "light";
export function setAstraLookStance(st: AstraStance) {
  stance = st;
}

/** Seven small stars in an arc over her head, the middle one tallest. */
function crown(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, alive: boolean) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.3;
    const r = 20 * s;
    const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.9 - 3 * s + Math.sin(t * 2 + i) * 1 * s;
    const big = i === 3 ? 6 : i % 2 ? 3.6 : 4.4;
    if (alive) glowDot(ctx, sx, sy, (big + 5) * s, i % 2 ? ICE : STARWHITE, 0.45 + Math.sin(t * 3 + i * 1.3) * 0.15);
    star4(ctx, sx, sy, big * s, alive ? "hsl(0 0% 100%)" : DIM);
  }
}

function stroke(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
}

/** Points spaced along a limb, for the stars that twinkle inside the dark. */
function along(pts: Pt[], n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n * (pts.length - 1);
    const j = Math.min(pts.length - 2, Math.floor(k)), f = k - j;
    out.push({ x: pts[j].x + (pts[j + 1].x - pts[j].x) * f, y: pts[j].y + (pts[j + 1].y - pts[j].y) * f });
  }
  return out;
}

/** Her cosmic half: the limbs drawn over in night sky with stars inside, and half her face dark with one silver eye. */
function cosmicHalf(ctx: CanvasRenderingContext2D, r: BossRig, s: number, face: number, t: number, alive: boolean, whole: boolean) {
  const limbs: Pt[][] = [[r.shoulder, r.eF, r.hF], [r.hip, r.kF, r.fF]];
  if (whole) limbs.push([r.shoulder, r.eB, r.hB], [r.hip, r.kB, r.fB], [r.neck, r.hip]);
  ctx.save();
  if (alive) { ctx.shadowColor = NEBULA; ctx.shadowBlur = 6 * s; }
  ctx.strokeStyle = alive ? COSMIC : "hsl(250 14% 26%)";
  ctx.lineWidth = 5 * s;
  for (const l of limbs) stroke(ctx, l);
  ctx.shadowBlur = 0;
  // a faint violet edge where the dark meets the light
  ctx.strokeStyle = hsla(276, 72, 68, alive ? 0.55 : 0.15);
  ctx.lineWidth = 1 * s;
  for (const l of limbs) stroke(ctx, l);
  if (alive) {
    let n = 0;
    for (const l of limbs) for (const p of along(l, 5)) {
      n += 1;
      dot(ctx, p.x + Math.sin(n * 2.7) * 1.2 * s, p.y + Math.cos(n * 1.9) * 1.2 * s, (n % 3 ? 0.7 : 1.1) * s, hsla(210, 80, 97, 0.5 + Math.sin(t * 4 + n) * 0.4));
    }
  }
  // the front half of her face is night sky, with one silver eye
  const h = r.head;
  ctx.fillStyle = alive ? COSMIC : "hsl(250 14% 26%)";
  ctx.beginPath();
  ctx.arc(h.x, h.y, HEAD * s - 1 * s, -Math.PI / 2, Math.PI / 2, face < 0);
  ctx.closePath();
  ctx.fill();
  if (alive) {
    dot(ctx, h.x + face * 6 * s, h.y + 4 * s, 0.7 * s, hsla(210, 80, 97, 0.7));
    dot(ctx, h.x + face * 3 * s, h.y - 6 * s, 0.6 * s, hsla(210, 80, 97, 0.6));
    const ex = h.x + face * 4.5 * s, ey = h.y - 0.5 * s;
    glowDot(ctx, ex, ey, 5 * s, whole ? NEBULA : ICE, 0.7);
    ctx.fillStyle = "hsl(0 0% 100%)";
    ctx.beginPath(); ctx.ellipse(ex, ey, 1.9 * s, 1.2 * s, 0, 0, TAU); ctx.fill();
  }
  // the seam of light down the middle of her
  ctx.strokeStyle = hsla(205, 100, 86, alive ? 0.8 : 0.25);
  ctx.lineWidth = 1.2 * s;
  stroke(ctx, [r.neck, r.hip]);
  ctx.restore();
}

/** Light Mode: a small star of light cupped in each hand. */
function starHands(ctx: CanvasRenderingContext2D, hands: Pt[], s: number, t: number, alive: boolean) {
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, h.x, h.y, 14 * s, ICE, 0.45 + Math.sin(t * 4 + i * 2) * 0.12);
      ctx.globalCompositeOperation = "source-over";
    }
    star4(ctx, h.x, h.y, 5 * s, alive ? "hsl(0 0% 100%)" : DIM);
  }
}

/** Judgement Mode: a long sword of starlight in the front hand, small scales hanging from the back hand. */
function sword(ctx: CanvasRenderingContext2D, e: Pt, h: Pt, s: number, t: number, alive: boolean) {
  const fx = h.x - e.x, fy = h.y - e.y, fl = Math.hypot(fx, fy) || 1;
  let px = -fy / fl, py = fx / fl;
  if (py > 0) { px = -px; py = -py; }
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(Math.atan2(py, px) + Math.PI / 2); // local -y runs up the blade
  ctx.lineCap = "round";
  // the blade: a narrow diamond of white light with a steel edge
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.shadowColor = ICE; ctx.shadowBlur = 10 * s;
  }
  ctx.fillStyle = alive ? STARWHITE : DIM;
  ctx.beginPath();
  ctx.moveTo(0, -78 * s); ctx.lineTo(4 * s, -14 * s); ctx.lineTo(0, -10 * s); ctx.lineTo(-4 * s, -14 * s); ctx.closePath();
  ctx.fill();
  if (alive) ctx.restore();
  ctx.strokeStyle = alive ? "hsl(222 40% 62%)" : DIM;
  ctx.lineWidth = 1 * s;
  ctx.beginPath(); ctx.moveTo(0, -74 * s); ctx.lineTo(0, -14 * s); ctx.stroke();
  // the crossguard is a crescent, the pommel a star
  ctx.strokeStyle = alive ? SILVER : DIM;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath(); ctx.arc(0, -4 * s, 10 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = alive ? COSMIC : "hsl(250 14% 26%)";
  ctx.fillRect(-2 * s, -10 * s, 4 * s, 18 * s);
  star4(ctx, 0, 12 * s, 3.4 * s, alive ? "hsl(0 0% 100%)" : DIM);
  if (alive) dot(ctx, 0, -72 * s + Math.sin(t * 3) * 30 * s + 30 * s, 1.2 * s, "hsl(0 0% 100%)");
  ctx.restore();
}

function scales(ctx: CanvasRenderingContext2D, h: Pt, s: number, t: number, alive: boolean) {
  const tip = Math.sin(t * 1.3) * 0.18;
  const c = alive ? SILVER : DIM;
  ctx.save();
  ctx.strokeStyle = c;
  ctx.lineWidth = 1.4 * s;
  // a short chain down from the hand to the beam
  ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x, h.y + 10 * s); ctx.stroke();
  ctx.save();
  ctx.translate(h.x, h.y + 10 * s);
  ctx.rotate(tip);
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(12 * s, 0); ctx.stroke();
  ctx.restore();
  for (const side of [-1, 1]) {
    const bx = h.x + side * 12 * s * Math.cos(tip), by = h.y + 10 * s + side * 12 * s * Math.sin(tip);
    ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 4 * s, by + 8 * s); ctx.moveTo(bx, by); ctx.lineTo(bx + 4 * s, by + 8 * s); ctx.stroke();
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.arc(bx, by + 8 * s, 5 * s, 0, Math.PI); ctx.stroke();
    // one pan holds a feather of light, the other a small dark star
    if (side < 0) dot(ctx, bx, by + 10 * s, 1.8 * s, alive ? STARWHITE : DIM);
    else dot(ctx, bx, by + 10 * s, 1.8 * s, alive ? NEBULA : DIM);
  }
  ctx.restore();
}

/** Eclipse Mode: a black sun in each hand, rimmed in violet. */
function blackSuns(ctx: CanvasRenderingContext2D, hands: Pt[], s: number, t: number, alive: boolean) {
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, h.x, h.y, 16 * s, NEBULA, 0.5 + Math.sin(t * 5 + i) * 0.15);
      ctx.globalCompositeOperation = "source-over";
    }
    dot(ctx, h.x, h.y, 6 * s, alive ? "hsl(258 60% 6%)" : "hsl(250 14% 26%)");
    ring(ctx, h.x, h.y, 6.5 * s, alive ? NEBULA : DIM, 1.4 * s);
  }
}

export const ASTRA_LOOK: BossLook = {
  back: (ctx, r, s, face, t, alive) => {
    const c = mid(r.hip, r.neck);
    const eclipse = stance === "eclipse";
    ctx.save();
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, c.x, c.y - 10 * s, 62 * s, eclipse ? "hsl(276 60% 40%)" : "hsl(210 70% 70%)", 0.2);
      // a faint column of starlight from the top of the sky, the silver answer to Zenith's ray
      const g = ctx.createLinearGradient(0, r.head.y - 400 * s, 0, r.head.y);
      g.addColorStop(0, hsla(210, 80, 90, 0));
      g.addColorStop(1, eclipse ? hsla(276, 72, 68, 0.14) : hsla(210, 80, 90, 0.16 + Math.sin(t * 2) * 0.04));
      ctx.fillStyle = g;
      ctx.fillRect(r.head.x - 8 * s, r.head.y - 400 * s, 16 * s, 400 * s);
    }
    ctx.globalCompositeOperation = "source-over";
    // a round halo of starlight with seven points on it, turning slowly
    ring(ctx, r.head.x - face * 2 * s, r.head.y + 2 * s, 30 * s, alive ? (eclipse ? hsla(276, 72, 68, 0.8) : hsla(210, 80, 92, 0.8)) : hsla(225, 15, 55, 0.4), 1.8 * s);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU - t * 0.3;
      star4(ctx, r.head.x - face * 2 * s + Math.cos(a) * 30 * s, r.head.y + 2 * s + Math.sin(a) * 30 * s, 2.4 * s, alive ? STARWHITE : DIM);
    }
    // a long mantle from the shoulders: the back half silver, the front half night sky
    const top = r.neck.y + 2 * s;
    for (const side of [-1, 1]) {
      const front = side === face;
      ctx.fillStyle = alive ? (front || eclipse ? "hsl(258 52% 12% / 0.94)" : "hsl(215 28% 86% / 0.9)") : "hsl(232 20% 22% / 0.7)";
      ctx.beginPath();
      ctx.moveTo(r.neck.x, top);
      ctx.lineTo(r.neck.x + side * 8 * s, top);
      ctx.lineTo(r.hip.x + side * 24 * s, r.hip.y + 34 * s);
      ctx.quadraticCurveTo(r.hip.x + side * 10 * s, r.hip.y + 40 * s + Math.sin(t * 2 + side) * 2 * s, r.hip.x, r.hip.y + 38 * s);
      ctx.closePath();
      ctx.fill();
    }
    // stars in the dark half of the mantle
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) / 7;
      const sx = r.hip.x + face * (4 + Math.abs(Math.sin(i * 2.3)) * 14) * s, sy = r.neck.y + (r.hip.y + 30 * s - r.neck.y) * k;
      dot(ctx, sx, sy, 1.1 * s, alive ? hsla(210, 80, 97, 0.6 + Math.sin(t * 4 + i) * 0.3) : DIM);
    }
    ctx.restore();
  },
  front: (ctx, r, s, face, t, alive) => {
    ctx.save();
    cosmicHalf(ctx, r, s, face, t, alive, stance === "eclipse");
    crown(ctx, r.head.x, r.head.y - HEAD * s, s, t, alive);
    if (stance === "judgement") {
      sword(ctx, r.eF, r.hF, s, t, alive);
      scales(ctx, r.hB, s, t, alive);
    } else if (stance === "eclipse") blackSuns(ctx, [r.hF, r.hB], s, t, alive);
    else starHands(ctx, [r.hF, r.hB], s, t, alive);
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      drift(5, t, 0.5, 7, (i, k, r1) => {
        const x = r.hip.x + (r1 - 0.5) * 50 * s, y = r.hip.y + 30 * s - k * 120 * s;
        glowDot(ctx, x, y, 3 * s, stance === "eclipse" ? NEBULA : ICE, (1 - k) * 0.7);
      });
    }
    ctx.restore();
  },
  charge: (ctx, h, s, t, k) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, h.x, h.y, (8 + 12 * k) * s, stance === "eclipse" ? NEBULA : ICE, 0.4 + 0.5 * k);
    for (let i = 0; i < 7; i++) {
      const a = t * 3 + (i / 7) * TAU, d = (1 - k) * 26 * s + 6 * s;
      star4(ctx, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 2.8 * s, i % 2 ? STARWHITE : SILVER);
    }
    ctx.restore();
  },
  mark: (ctx, x, y, R, k, _face, seed) => {
    const fade = 1 - k;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ring(ctx, x, y, R * (0.5 + k * 0.7), hsla(210, 80, 92, fade), 2);
    for (let i = 0; i < 7; i++) {
      const a = seed + (i / 7) * TAU + k;
      star4(ctx, x + Math.cos(a) * R * (0.3 + k), y + Math.sin(a) * R * (0.3 + k), R * 0.16 * fade + 1, i % 3 ? STARWHITE : NEBULA);
    }
    ctx.restore();
  },
  sign: (ctx, x, g, s, k, t) => {
    ctx.save();
    const a = Math.min(1, k * 1.4) * (k > 0.85 ? (1 - k) / 0.15 : 1);
    ring(ctx, x, g, 70 * s * easeOut(Math.min(1, k * 1.3)), hsla(210, 80, 92, a), 2 * s, 0.25);
    ring(ctx, x, g, 46 * s * easeOut(Math.min(1, k * 1.3)), hsla(276, 72, 68, a * 0.8), 1.5 * s, 0.25);
    for (let i = 0; i < 7; i++) {
      const an = (i / 7) * TAU + t * 0.6;
      star4(ctx, x + Math.cos(an) * 58 * s, g + Math.sin(an) * 58 * s * 0.25, 3.4 * s * a, STARWHITE);
    }
    ctx.restore();
  },
  burst: (ctx, x, g, s, e, t) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const fade = 1 - seg(e, 0.3, 1);
    glowDot(ctx, x, g - 60 * s, 90 * s * (0.6 + e), ICE, 0.45 * fade);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.4;
      const d = 30 * s + e * 120 * s;
      star4(ctx, x + Math.cos(a) * d, g - 60 * s + Math.sin(a) * d * 0.6, 5 * s * fade, i % 2 ? NEBULA : STARWHITE);
    }
    ctx.restore();
  },
};
