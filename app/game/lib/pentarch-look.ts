// The Pentarch's second layer (see pentarch.ts): a long night robe lined in crimson, a tall top hat with a crimson band,
// a porcelain face with a monocle on a chain, white gloves, and its five weapons hung in a slow fan behind it; the one
// it is holding changes every few seconds. Plus the charge, mark, floor sign and landing flourish every boss look carries.
import { CRIMSON, GILT, SILVER } from "./pentarch";
import { TAU, HEAD, INK, ring, dot, glowDot, drift, hsla, seg, easeOut, mid, star4, type BossLook, type Pt } from "./boss-looks-kit";
import { WEAPONS, type WeaponId } from "./pentarch-weapons";

const DIM = "hsl(270 6% 46%)";

/** One weapon from its grip at `x, y`, pointing along `ang`, `len` long. */
export function drawWeapon(ctx: CanvasRenderingContext2D, w: WeaponId, x: number, y: number, ang: number, len: number, s: number, alive: boolean) {
  const steel = alive ? SILVER : DIM;
  const haft = alive ? "hsl(270 30% 22%)" : "hsl(270 4% 26%)";
  const gold = alive ? GILT : DIM;
  const red = alive ? CRIMSON : DIM;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  const shaft = (from: number, to: number, c: string, wd: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = wd + 2 * s;
    ctx.beginPath(); ctx.moveTo(from, 0); ctx.lineTo(to, 0); ctx.stroke();
    ctx.strokeStyle = c;
    ctx.lineWidth = wd;
    ctx.beginPath(); ctx.moveTo(from, 0); ctx.lineTo(to, 0); ctx.stroke();
  };
  const fill = (c: string) => {
    ctx.fillStyle = c;
    ctx.lineWidth = 1.2 * s;
    ctx.strokeStyle = INK;
    ctx.fill();
    ctx.stroke();
  };
  switch (w) {
    case "katana": {
      shaft(-len * 0.08, len * 0.26, red, 3.4 * s);
      ctx.fillStyle = gold;
      ctx.fillRect(len * 0.25, -4 * s, 2.4 * s, 8 * s);
      ctx.beginPath();
      ctx.moveTo(len * 0.28, -1.8 * s);
      ctx.quadraticCurveTo(len * 0.7, -3.6 * s, len, -6 * s);
      ctx.quadraticCurveTo(len * 0.7, 1 * s, len * 0.28, 1.8 * s);
      ctx.closePath();
      fill(steel);
      break;
    }
    case "scepter": {
      shaft(-len * 0.1, len * 0.85, gold, 2.6 * s);
      ctx.beginPath();
      ctx.arc(len * 0.92, 0, 5 * s, 0, TAU);
      fill(red);
      star4(ctx, len * 0.92, 0, 3.4 * s, alive ? "hsl(0 0% 100%)" : DIM);
      ring(ctx, len * 0.92, 0, 7.5 * s, gold, 1.4 * s);
      break;
    }
    case "scythe": {
      shaft(-len * 0.1, len, haft, 2.6 * s);
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.quadraticCurveTo(len * 0.95, len * 0.42, len * 0.55, len * 0.5);
      ctx.quadraticCurveTo(len * 0.86, len * 0.34, len * 0.94, 2 * s);
      ctx.closePath();
      fill(steel);
      break;
    }
    case "spear": {
      shaft(-len * 0.1, len * 0.8, haft, 2.4 * s);
      ctx.fillStyle = red;
      ctx.fillRect(len * 0.74, -3 * s, 3 * s, 6 * s);
      ctx.beginPath();
      ctx.moveTo(len * 0.8, -4 * s);
      ctx.lineTo(len * 1.05, 0);
      ctx.lineTo(len * 0.8, 4 * s);
      ctx.closePath();
      fill(steel);
      break;
    }
    case "sickles": {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * 0.28);
        shaft(0, len * 0.4, haft, 2.6 * s);
        ctx.beginPath();
        ctx.moveTo(len * 0.4, 0);
        ctx.quadraticCurveTo(len * 0.62, side * -len * 0.36, len * 0.3, side * -len * 0.42);
        ctx.quadraticCurveTo(len * 0.52, side * -len * 0.28, len * 0.38, side * -2 * s);
        ctx.closePath();
        fill(steel);
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}

/** Which weapon is in its hand: a new one every four seconds. */
const heldAt = (t: number): WeaponId => WEAPONS[Math.floor(t / 4) % WEAPONS.length]!;

function hat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, face: number, t: number, alive: boolean) {
  const tilt = -face * 0.12 + Math.sin(t * 1.4) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const black = alive ? "hsl(270 30% 8%)" : "hsl(270 4% 18%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5 * s;
  // the brim
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17 * s, 3.6 * s, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // the crown of the hat, a little wider at the top
  ctx.beginPath();
  ctx.moveTo(-10 * s, -1 * s);
  ctx.lineTo(-11.5 * s, -30 * s);
  ctx.lineTo(11.5 * s, -30 * s);
  ctx.lineTo(10 * s, -1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // a sheen down one side
  ctx.strokeStyle = alive ? "hsl(270 20% 30%)" : "hsl(270 4% 30%)";
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(-6.5 * s, -27 * s); ctx.lineTo(-5.5 * s, -10 * s); ctx.stroke();
  // the crimson band with five silver studs, one for each weapon
  ctx.fillStyle = alive ? CRIMSON : DIM;
  ctx.fillRect(-10.4 * s, -9 * s, 20.8 * s, 5 * s);
  for (let i = 0; i < 5; i++) dot(ctx, (-8 + i * 4) * s, -6.5 * s, 1.1 * s, alive ? SILVER : "hsl(270 4% 60%)");
  // a playing card tucked in the band
  ctx.fillStyle = alive ? "hsl(0 0% 98%)" : "hsl(0 0% 60%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1 * s;
  ctx.save();
  ctx.translate(face * 8 * s, -12 * s);
  ctx.rotate(face * 0.3);
  ctx.fillRect(-2.6 * s, -5 * s, 5.2 * s, 7.4 * s);
  ctx.strokeRect(-2.6 * s, -5 * s, 5.2 * s, 7.4 * s);
  dot(ctx, 0, -1.4 * s, 1.2 * s, alive ? CRIMSON : DIM);
  ctx.restore();
  ctx.restore();
}

function faceOf(ctx: CanvasRenderingContext2D, h: Pt, s: number, face: number, t: number, alive: boolean) {
  // a porcelain mask over the head, a thin smile and one eye behind a monocle
  ctx.fillStyle = alive ? "hsl(30 30% 94%)" : "hsl(30 4% 66%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.ellipse(h.x, h.y, 9.5 * s, 11.5 * s, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  const eye = alive ? CRIMSON : INK;
  const blink = alive && t % 5 < 0.12 ? 0.2 : 1;
  ctx.fillStyle = eye;
  ctx.beginPath();
  ctx.ellipse(h.x - face * 1.5 * s, h.y - 2 * s, 1.5 * s, 1.8 * s * blink, 0, 0, TAU);
  ctx.fill();
  const mx = h.x + face * 4.5 * s, my = h.y - 2 * s;
  ctx.beginPath();
  ctx.ellipse(mx, my, 1.5 * s, 1.8 * s * blink, 0, 0, TAU);
  ctx.fill();
  // the monocle and its chain to the collar
  ring(ctx, mx, my, 4 * s, alive ? GILT : DIM, 1.4 * s);
  if (alive) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, mx - 1.5 * s, my - 1.5 * s, 2.4 * s, "hsl(0 0% 100%)", 0.5);
    ctx.restore();
  }
  ctx.strokeStyle = alive ? GILT : DIM;
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.moveTo(mx, my + 4 * s);
  ctx.quadraticCurveTo(mx + face * 3 * s, h.y + 12 * s, h.x + face * 2 * s, h.y + 16 * s);
  ctx.stroke();
  // the smile
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3 * s;
  ctx.beginPath();
  ctx.arc(h.x + face * 1.5 * s, h.y + 3 * s, 4 * s, 0.25, Math.PI - 0.25);
  ctx.stroke();
}

function glove(ctx: CanvasRenderingContext2D, h: Pt, s: number, alive: boolean) {
  ctx.fillStyle = alive ? "hsl(0 0% 98%)" : "hsl(0 0% 62%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(h.x, h.y, 3.8 * s, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

export const PENTARCH_LOOK: BossLook = {
  back: (ctx, r, s, face, t, alive, vx) => {
    const c = mid(r.hip, r.neck);
    ctx.save();
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      glowDot(ctx, c.x, c.y, 80 * s, "hsl(352 80% 40%)", 0.12 + Math.sin(t * 1.6) * 0.03);
      ctx.globalCompositeOperation = "source-over";
    }
    // the four weapons it is not holding, hung in a slow fan behind its shoulders
    const held = heldAt(t);
    const rest = WEAPONS.filter((w) => w !== held);
    rest.forEach((w, i) => {
      const k = (i - (rest.length - 1) / 2) / rest.length;
      const ang = -Math.PI / 2 + k * 2.2 + Math.sin(t * 0.8 + i) * 0.06;
      const bob = Math.sin(t * 1.6 + i * 1.3) * 3 * s;
      const gx = r.neck.x - face * 6 * s + Math.cos(ang) * 22 * s;
      const gy = r.neck.y + 4 * s + Math.sin(ang) * 18 * s + bob;
      drawWeapon(ctx, w, gx, gy, ang, 48 * s, s, alive);
    });
    // the robe: shoulders to the ankles, flaring, lined in crimson, trimmed in silver
    const top = r.neck.y + 1 * s, hem = r.hip.y + 40 * s;
    const sway = Math.sin(t * 1.3) * 2.5 * s - vx * 0.012 * s;
    ctx.fillStyle = alive ? "hsl(352 60% 30%)" : "hsl(352 4% 30%)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(r.neck.x - 10 * s, top);
    ctx.lineTo(r.neck.x + 10 * s, top);
    ctx.lineTo(r.hip.x + 27 * s + sway, hem);
    ctx.lineTo(r.hip.x - 27 * s + sway, hem);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = alive ? "hsl(270 34% 12%)" : "hsl(270 4% 22%)";
    ctx.beginPath();
    ctx.moveTo(r.neck.x - 9 * s, top);
    ctx.lineTo(r.neck.x + 9 * s, top);
    ctx.lineTo(r.hip.x + 22 * s + sway, hem - 2 * s);
    ctx.lineTo(r.hip.x - 22 * s + sway, hem - 2 * s);
    ctx.closePath();
    ctx.fill();
    // stars in the robe, like a night sky
    for (let i = 0; i < 7; i++) {
      const k = (i + 1) / 8;
      const sx = r.hip.x + Math.sin(i * 2.1) * 15 * s * k + sway * k, sy = top + (hem - top) * k;
      dot(ctx, sx, sy, 1 * s, alive ? hsla(210, 30, 92, 0.5 + Math.sin(t * 3 + i) * 0.3) : DIM);
    }
    ctx.strokeStyle = alive ? SILVER : DIM;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(r.hip.x - 22 * s + sway, hem - 2 * s);
    ctx.lineTo(r.hip.x + 22 * s + sway, hem - 2 * s);
    ctx.stroke();
    ctx.restore();
  },
  front: (ctx, r, s, face, t, alive) => {
    ctx.save();
    // a high crimson collar
    ctx.fillStyle = alive ? CRIMSON : DIM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(r.neck.x, r.neck.y + 3 * s);
      ctx.lineTo(r.neck.x + side * 11 * s, r.neck.y - 6 * s);
      ctx.lineTo(r.neck.x + side * 7 * s, r.neck.y + 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    faceOf(ctx, r.head, s, face, t, alive);
    hat(ctx, r.head.x, r.head.y - HEAD * s + 2 * s, s, face, t, alive);
    // the weapon in its hand, pointing out past the hand from the elbow
    const ang = Math.atan2(r.hF.y - r.eF.y, r.hF.x - r.eF.x);
    drawWeapon(ctx, heldAt(t), r.hF.x - Math.cos(ang) * 8 * s, r.hF.y - Math.sin(ang) * 8 * s, ang, 60 * s, s, alive);
    glove(ctx, r.hF, s, alive);
    glove(ctx, r.hB, s, alive);
    if (alive) {
      ctx.globalCompositeOperation = "lighter";
      drift(4, t, 0.4, 8, (i, k, r1) => {
        const x = r.hip.x + (r1 - 0.5) * 56 * s, y = r.hip.y + 36 * s - k * 110 * s;
        glowDot(ctx, x, y, 2.6 * s, i % 2 ? CRIMSON : SILVER, (1 - k) * 0.6);
      });
    }
    ctx.restore();
  },
  charge: (ctx, h, s, t, k) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, h.x, h.y, (8 + 12 * k) * s, CRIMSON, 0.4 + 0.5 * k);
    for (let i = 0; i < 5; i++) {
      const a = t * 3 + (i / 5) * TAU, d = (1 - k) * 26 * s + 6 * s;
      dot(ctx, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 2 * s, i % 2 ? SILVER : GILT);
    }
    ctx.restore();
  },
  mark: (ctx, x, y, R, k, face, seed) => {
    const fade = 1 - k;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ring(ctx, x, y, R * (0.5 + k * 0.7), hsla(352, 82, 58, fade), 2);
    // five short cuts, one for each weapon
    ctx.strokeStyle = hsla(210, 30, 92, fade);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = seed + (i / 5) * TAU + k;
      const d0 = R * (0.2 + k * 0.4), d1 = R * (0.5 + k * 0.7);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0);
      ctx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1);
      ctx.stroke();
    }
    ctx.restore();
  },
  sign: (ctx, x, g, s, k, t) => {
    ctx.save();
    const a = Math.min(1, k * 1.4) * (k > 0.85 ? (1 - k) / 0.15 : 1);
    const R = 66 * s * easeOut(Math.min(1, k * 1.3));
    ring(ctx, x, g, R, hsla(352, 82, 58, a), 2 * s, 0.25);
    // a five-pointed star drawn on the floor
    ctx.strokeStyle = hsla(210, 30, 92, a * 0.9);
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const an = -Math.PI / 2 + ((i * 2) / 5) * TAU + t * 0.3;
      const px = x + Math.cos(an) * R, py = g + Math.sin(an) * R * 0.25;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  },
  burst: (ctx, x, g, s, e, t) => {
    ctx.save();
    const fade = 1 - seg(e, 0.3, 1);
    ctx.globalCompositeOperation = "lighter";
    glowDot(ctx, x, g - 60 * s, 90 * s * (0.6 + e), CRIMSON, 0.4 * fade);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = fade;
    WEAPONS.forEach((w, i) => {
      const a = -Math.PI / 2 + ((i - 2) / 5) * 1.8;
      const d = 20 * s + e * 90 * s;
      drawWeapon(ctx, w, x + Math.cos(a) * d, g - 60 * s + Math.sin(a) * d, a + t * 0.2, 40 * s, s, true);
    });
    ctx.restore();
  },
};
