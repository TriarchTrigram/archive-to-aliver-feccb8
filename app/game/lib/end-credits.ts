// The end credits after Zenith falls in Book 5: ten pictures from after the fight, each a small posed scene. The fighters
// are the game's own (their real designs, drawn by the engine in a held pose); the backdrop and the props around them
// (peace signs, burgers, sunglasses, a kite, a hammock) are painted here. Pictures 1 to 4 were asked for by name.
import { W, H, GROUND, HEAD, drawScene, newGame, rig, type Game, type Pose } from "./arena-engine";
import { DEF_BY_ID, type FighterDef } from "./fighters";
import { ZENITH } from "./zenith";
import { CARNAEL } from "./carnael";
import { NIHIL } from "./nihil";
import { AEGIS } from "./aegis";
import { DECEIT_EMPEROR } from "./deceit-emperor";
import { DREAMWEAVER } from "./dreamweaver";
import { PRIMARY } from "./primary";

type Pt = { x: number; y: number };
type Rig = ReturnType<typeof rig>;
type Cast = { def: FighterDef; x: number; y?: number; s: number; face: 1 | -1; pose: Pose; spin?: number };
type Panel = {
  cast: Cast[];
  /** Moves the cast each frame, after the breathing every pose gets. */
  move?: (g: Game, t: number, cast: Cast[]) => void;
  back: (ctx: CanvasRenderingContext2D, t: number) => void;
  front?: (ctx: CanvasRenderingContext2D, t: number, rigs: Rig[], g: Game) => void;
};

/** How long each picture holds, in seconds. */
export const PANEL_SEC = 6;
const INK = "hsl(245 30% 8%)";
const STANCE: Pose = { t: 0.12, aF1: 0.75, aF2: 2.35, aB1: 0.35, aB2: 1.95, lF1: 0.4, lF2: 0.02, lB1: -0.32, lB2: -0.14 };
const pose = (o: Partial<Pose>): Pose => ({ ...STANCE, ...o });
const TAU = Math.PI * 2;
/** A fixed scatter, so stars and confetti sit in the same places every frame. */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- painting helpers ----------

function grad(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function fillSky(ctx: CanvasRenderingContext2D, stops: [number, string][]) {
  ctx.fillStyle = grad(ctx, 0, H, stops);
  ctx.fillRect(0, 0, W, H);
}
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, outer: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function floor(ctx: CanvasRenderingContext2D, top: string, bottom: string, edge: string) {
  ctx.fillStyle = grad(ctx, GROUND, H, [[0, top], [1, bottom]]);
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = edge;
  ctx.fillRect(0, GROUND - 1, W, 4);
}
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rr = i % 2 ? r * 0.32 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
function starfield(ctx: CanvasRenderingContext2D, t: number, n: number, seed: number, maxY = H) {
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i) * W, y = rnd(seed + i + 500) * maxY;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = `hsl(220 60% 92% / ${tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
}
/** A thick outlined stroke, the way the game draws its limbs. */
function inked(ctx: CanvasRenderingContext2D, path: () => void, color: string, w: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 3;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
const bodyOf = (d: FighterDef) => d.body ?? d.color;

// ---------- props ----------

/** Two fingers up out of the fist, along the forearm. */
function peaceSign(ctx: CanvasRenderingContext2D, r: Rig, s: number, color: string) {
  const dx = r.hF.x - r.eF.x, dy = r.hF.y - r.eF.y;
  const len = Math.hypot(dx, dy) || 1;
  const base = Math.atan2(dy, dx);
  for (const k of [-0.3, 0.3]) {
    const a = base + k;
    const x0 = r.hF.x + (dx / len) * 2 * s, y0 = r.hF.y + (dy / len) * 2 * s;
    inked(ctx, () => { ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * 11 * s, y0 + Math.sin(a) * 11 * s); }, color, 3.4 * s);
  }
  ctx.beginPath();
  ctx.arc(r.hF.x, r.hF.y, 4.5 * s, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
}
function burger(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const w = 13 * s;
  ctx.lineWidth = 1.6 * s;
  ctx.strokeStyle = INK;
  // bottom bun
  ctx.fillStyle = "hsl(32 70% 52%)";
  ctx.beginPath();
  ctx.roundRect(x - w, y + 3 * s, w * 2, 5 * s, 2.5 * s);
  ctx.fill();
  ctx.stroke();
  // patty, cheese, lettuce
  ctx.fillStyle = "hsl(16 45% 24%)";
  ctx.beginPath();
  ctx.roundRect(x - w * 1.05, y - 1 * s, w * 2.1, 4.5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "hsl(46 100% 58%)";
  ctx.beginPath();
  ctx.moveTo(x - w, y - 1.5 * s);
  ctx.lineTo(x + w, y - 1.5 * s);
  ctx.lineTo(x + w * 0.4, y + 2.5 * s);
  ctx.lineTo(x + w * 0.1, y - 0.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "hsl(110 60% 45%)";
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(x - w * 1.1 + (i * w * 2.2) / 8, y - 2 * s + (i % 2 ? 2 * s : 0));
  ctx.lineTo(x + w * 1.1, y - 4 * s);
  ctx.lineTo(x - w * 1.1, y - 4 * s);
  ctx.closePath();
  ctx.fill();
  // top bun with seeds
  ctx.fillStyle = "hsl(32 78% 56%)";
  ctx.beginPath();
  ctx.ellipse(x, y - 4 * s, w, 7 * s, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "hsl(45 80% 90%)";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(x - w * 0.55 + i * w * 0.36, y - 7 * s - (i % 2) * 1.5 * s, 1.3 * s, 0.8 * s, 0.4, 0, TAU);
    ctx.fill();
  }
}
/** Wraparound shades across the front of the head, with a glint that sweeps across now and then. */
function sunglasses(ctx: CanvasRenderingContext2D, head: Pt, s: number, face: number, t: number, tilt = 0) {
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(tilt);
  ctx.scale(face, 1);
  ctx.lineCap = "round";
  // the strap back round the head
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(1 * s, -3.5 * s);
  ctx.lineTo(-HEAD * s, -2 * s);
  ctx.stroke();
  // the lens
  ctx.fillStyle = "hsl(240 30% 6%)";
  ctx.beginPath();
  ctx.moveTo(-1 * s, -5.5 * s);
  ctx.lineTo(13.5 * s, -5.5 * s);
  ctx.quadraticCurveTo(14 * s, 2.5 * s, 7 * s, 2.5 * s);
  ctx.quadraticCurveTo(1 * s, 2.5 * s, -1 * s, -1.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "hsl(46 90% 70%)";
  ctx.lineWidth = 1.1 * s;
  ctx.stroke();
  // the glint
  const k = (t * 0.45) % 1;
  if (k < 0.35) {
    const gx = -1 * s + (k / 0.35) * 15 * s;
    ctx.strokeStyle = "hsl(0 0% 100% / 0.85)";
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(gx, -4.5 * s);
    ctx.lineTo(gx - 3 * s, 1.5 * s);
    ctx.stroke();
  }
  ctx.restore();
}
function card(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, face: "up" | "back", mark = "hsl(355 75% 50%)") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = face === "up" ? "hsl(40 40% 96%)" : "hsl(265 55% 38%)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.roundRect(-4.5 * s, -6.5 * s, 9 * s, 13 * s, 1.5 * s);
  ctx.fill();
  ctx.stroke();
  if (face === "up") {
    // a little heart
    ctx.fillStyle = mark;
    ctx.beginPath();
    ctx.arc(-1.2 * s, -0.8 * s, 1.5 * s, 0, TAU);
    ctx.arc(1.2 * s, -0.8 * s, 1.5 * s, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2.7 * s, -0.4 * s);
    ctx.lineTo(0, 2.8 * s);
    ctx.lineTo(2.7 * s, -0.4 * s);
    ctx.fill();
  } else {
    ctx.strokeStyle = "hsl(46 90% 66%)";
    ctx.lineWidth = 0.9 * s;
    ctx.strokeRect(-2.8 * s, -4.8 * s, 5.6 * s, 9.6 * s);
  }
  ctx.restore();
}

// ---------- the ten pictures ----------

const D = DEF_BY_ID;

const PANELS: Panel[] = [
  // 1. Nova and Pyro, peace signs up, in front of a pink photo-booth sky
  {
    cast: [
      { def: D.nova, x: 405, s: 1.9, face: 1, pose: pose({ t: 0.16, aF1: 1.9, aF2: 3.05, aB1: -0.55, aB2: 0.55, lF1: 0.3, lF2: 0.05, lB1: -0.25, lB2: -0.12 }) },
      { def: D.pyro, x: 560, s: 1.9, face: -1, pose: pose({ t: 0.1, aF1: 1.9, aF2: 3.05, aB1: -0.55, aB2: 0.55, lF1: 0.45, lF2: 0.1, lB1: -0.2, lB2: -0.1 }) },
    ],
    move: (g, t) => {
      // Nova bounces on her toes
      g.fighters[0].y = GROUND - Math.max(0, Math.sin(t * 3.4)) * 9;
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(318 78% 70%)"], [0.55, "hsl(18 92% 74%)"], [1, "hsl(46 100% 80%)"]]);
      glow(ctx, 480, 300, 330, "hsl(50 100% 92% / 0.9)", "hsl(50 100% 92% / 0)");
      // rays turning slowly behind them
      ctx.save();
      ctx.translate(480, 330);
      ctx.rotate(t * 0.08);
      ctx.fillStyle = "hsl(0 0% 100% / 0.16)";
      for (let i = 0; i < 14; i++) {
        ctx.rotate(TAU / 14);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-40, -700);
        ctx.lineTo(40, -700);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // confetti drifting down
      for (let i = 0; i < 46; i++) {
        const x = rnd(i) * W + Math.sin(t * 1.3 + i) * 14;
        const y = ((rnd(i + 90) * H + t * (40 + rnd(i + 7) * 50)) % (GROUND + 20)) - 10;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 3 + i);
        ctx.fillStyle = `hsl(${Math.floor(rnd(i + 3) * 360)} 90% 62%)`;
        ctx.fillRect(-4, -2, 8, 4);
        ctx.restore();
      }
      floor(ctx, "hsl(328 42% 40%)", "hsl(328 45% 22%)", "hsl(330 60% 78%)");
    },
    front: (ctx, t, rigs, g) => {
      rigs.forEach((r, i) => {
        const f = g.fighters[i];
        peaceSign(ctx, r, f.scale, bodyOf(f.def));
        star(ctx, r.hF.x + f.facing * 26 * f.scale, r.hF.y - 26 * f.scale, (7 + Math.sin(t * 6 + i * 2) * 3) * f.scale, "hsl(0 0% 100%)");
      });
    },
  },

  // 2. Volt and Electro leaning on a brick wall under a neon burger sign, eating burgers
  {
    cast: [
      { def: D.volt, x: 390, s: 1.8, face: 1, pose: pose({ t: -0.16, aF1: 1.85, aF2: -2.15, aB1: -0.25, aB2: 0.15, lF1: 0.12, lF2: 0.04, lB1: 0.5, lB2: -1.2 }) },
      { def: D.electro, x: 575, s: 1.8, face: -1, pose: pose({ t: -0.16, aF1: 1.85, aF2: -2.15, aB1: -0.25, aB2: 0.15, lF1: 0.12, lF2: 0.04, lB1: 0.5, lB2: -1.2 }) },
    ],
    move: (g, t, cast) => {
      // each takes a bite on its own beat: the burger comes away from the mouth, then back
      g.fighters.forEach((f, i) => {
        const k = Math.max(0, Math.sin(t * 1.3 + i * 2.1));
        f.pose.aF2 = cast[i].pose.aF2 - k * 0.6;
        f.pose.aF1 = cast[i].pose.aF1 - k * 0.25;
      });
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(258 50% 16%)"], [0.3, "hsl(285 42% 26%)"], [1, "hsl(285 42% 26%)"]]);
      starfield(ctx, t, 30, 11, 80);
      // the wall
      const top = 92;
      ctx.fillStyle = "hsl(12 36% 31%)";
      ctx.fillRect(0, top, W, GROUND - top);
      ctx.strokeStyle = "hsl(12 38% 21%)";
      ctx.lineWidth = 3;
      for (let row = 0, y = top + 14; y < GROUND; row++, y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        for (let x = (row % 2) * 30; x < W; x += 60) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 26);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "hsl(20 14% 46%)";
      ctx.fillRect(0, top - 6, W, 20);
      // the warm wash of the neon on the bricks, flickering now and then
      const on = Math.sin(t * 17) > -0.92 ? 1 : 0.35;
      glow(ctx, 480, 205, 260, `hsl(28 100% 60% / ${0.38 * on})`, "hsl(28 100% 60% / 0)");
      // the neon burger: top bun, patty, bottom bun
      ctx.save();
      ctx.lineCap = "round";
      ctx.shadowBlur = 22 * on;
      ctx.lineWidth = 7;
      ctx.shadowColor = "hsl(30 100% 60%)";
      ctx.strokeStyle = `hsl(36 100% ${55 + 25 * on}%)`;
      ctx.beginPath();
      ctx.ellipse(480, 198, 74, 46, 0, Math.PI, TAU);
      ctx.closePath();
      ctx.stroke();
      ctx.shadowColor = "hsl(350 100% 60%)";
      ctx.strokeStyle = `hsl(350 100% ${50 + 25 * on}%)`;
      ctx.beginPath();
      ctx.moveTo(400, 216);
      for (let i = 0; i <= 8; i++) ctx.lineTo(400 + i * 20, 216 + (i % 2 ? 9 : 0));
      ctx.stroke();
      ctx.shadowColor = "hsl(30 100% 60%)";
      ctx.strokeStyle = `hsl(36 100% ${55 + 25 * on}%)`;
      ctx.beginPath();
      ctx.roundRect(404, 236, 152, 22, 11);
      ctx.stroke();
      ctx.restore();
      floor(ctx, "hsl(230 12% 26%)", "hsl(230 14% 12%)", "hsl(230 10% 40%)");
    },
    front: (ctx, _t, rigs, g) => {
      rigs.forEach((r, i) => {
        const f = g.fighters[i];
        burger(ctx, r.hF.x + f.facing * 7 * f.scale, r.hF.y - 1 * f.scale, f.scale * 0.9);
      });
    },
  },

  // 3. Zenith and Carnael back to back, leaning on each other, arms folded, in sunglasses
  {
    cast: [
      { def: ZENITH, x: 432, s: 1.75, face: -1, spin: 0.08, pose: pose({ t: -0.3, aF1: 0.25, aF2: 1.55, aB1: 0.15, aB2: 1.5, lF1: 0.3, lF2: 0.2, lB1: 0.05, lB2: 0 }) },
      { def: CARNAEL, x: 528, s: 1.75, face: 1, spin: -0.08, pose: pose({ t: -0.3, aF1: 0.25, aF2: 1.55, aB1: 0.15, aB2: 1.5, lF1: 0.3, lF2: 0.2, lB1: 0.05, lB2: 0 }) },
    ],
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(268 55% 14%)"], [0.42, "hsl(345 70% 38%)"], [0.72, "hsl(28 95% 58%)"], [1, "hsl(46 100% 70%)"]]);
      starfield(ctx, t, 40, 37, 180);
      // half gold, half red sun on the horizon
      ctx.save();
      ctx.beginPath();
      ctx.arc(480, 420, 170, 0, TAU);
      ctx.clip();
      ctx.fillStyle = "hsl(46 100% 64%)";
      ctx.fillRect(310, 250, 170, 340);
      ctx.fillStyle = "hsl(355 85% 52%)";
      ctx.fillRect(480, 250, 170, 340);
      ctx.fillStyle = "hsl(20 90% 30% / 0.35)";
      for (let i = 0; i < 6; i++) ctx.fillRect(300, 430 + i * 18, 360, 5 + i * 1.4);
      ctx.restore();
      glow(ctx, 480, 420, 300, "hsl(36 100% 70% / 0.35)", "hsl(36 100% 70% / 0)");
      // a rooftop edge at the top of the stair
      floor(ctx, "hsl(275 30% 14%)", "hsl(275 30% 6%)", "hsl(46 90% 66%)");
    },
    front: (ctx, t, rigs, g) => {
      rigs.forEach((r, i) => {
        const f = g.fighters[i];
        sunglasses(ctx, r.head, f.scale, f.facing, t + i * 1.1, f.spin);
      });
    },
  },

  // 4. Nihil and Aegis as the two eyes of a yin-yang: the black god in the white half, the white god in the black half
  {
    cast: [
      { def: NIHIL, x: 330, y: 340, s: 1.35, face: 1, pose: pose({}) },
      { def: AEGIS, x: 630, y: 340, s: 1.35, face: -1, pose: pose({ t: -0.05, aF1: 2.1, aF2: 2.5, aB1: -2.0, aB2: -2.4, lF1: 0.12, lF2: 0.02, lB1: -0.06, lB2: -0.12 }) },
    ],
    move: (g, t) => {
      // the disc turns slowly and both gods turn with it, staying upright in their own halves
      const rot = t * 0.22 - Math.PI / 2;
      const R = 118;
      g.fighters.forEach((f, i) => {
        // Nihil sits in the white swirl's eye, Aegis in the black one's
        const a = rot + (i ? Math.PI / 2 : -Math.PI / 2);
        f.x = 480 + Math.cos(a) * R;
        f.y = 300 + Math.sin(a) * R + 55 * f.scale;
      });
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(250 40% 5%)"], [1, "hsl(265 35% 10%)"]]);
      starfield(ctx, t, 120, 71);
      const cx = 480, cy = 300, R = 236, rot = t * 0.22 - Math.PI / 2;
      glow(ctx, cx, cy, R + 120, "hsl(46 100% 70% / 0.22)", "hsl(46 100% 70% / 0)");
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      // white half (the left, where Nihil floats) and black half
      ctx.fillStyle = "hsl(0 0% 97%)";
      ctx.beginPath();
      ctx.arc(0, 0, R, Math.PI / 2, Math.PI * 1.5);
      ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2, false);
      ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "hsl(0 0% 3%)";
      ctx.beginPath();
      ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
      ctx.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2, false);
      ctx.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // a gold rim and a slow outer ring of marks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "hsl(46 100% 66%)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, R + 4, 0, TAU);
      ctx.stroke();
      ctx.rotate(-t * 0.12);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "hsl(46 100% 66% / 0.55)";
      ctx.beginPath();
      ctx.arc(0, 0, R + 26, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        ctx.fillStyle = i % 2 ? "hsl(0 0% 100% / 0.8)" : "hsl(0 0% 0% / 0.9)";
        ctx.strokeStyle = "hsl(46 100% 66%)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (R + 26), Math.sin(a) * (R + 26), 6, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // 5. Terra and Aero flying a kite on a windy hill
  {
    cast: [
      { def: D.terra, x: 350, s: 1.7, face: 1, pose: pose({ t: -0.05, aF1: 2.3, aF2: 2.5, aB1: 1.2, aB2: 1.6, lF1: 0.35, lF2: 0.1, lB1: -0.35, lB2: -0.15 }) },
      { def: D.aero, x: 220, s: 1.6, face: 1, pose: pose({ t: 0.05, aF1: 2.6, aF2: 2.9, aB1: 2.4, aB2: 3.0, lF1: 0.35, lF2: 0.05, lB1: -0.3, lB2: -0.1 }) },
    ],
    move: (g, t) => {
      // Aero cheers with a hop
      g.fighters[1].y = GROUND - Math.max(0, Math.sin(t * 4)) * 12;
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(204 85% 58%)"], [0.7, "hsl(195 85% 78%)"], [1, "hsl(190 70% 86%)"]]);
      // clouds drifting
      for (let i = 0; i < 5; i++) {
        const x = ((rnd(i + 20) * W + t * (12 + i * 4)) % (W + 240)) - 120;
        const y = 60 + rnd(i + 40) * 180;
        ctx.fillStyle = "hsl(0 0% 100% / 0.9)";
        for (const [dx, dy, r] of [[0, 0, 30], [32, -12, 38], [66, 0, 28], [34, 8, 30]]) {
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, TAU);
          ctx.fill();
        }
      }
      // the hill
      ctx.fillStyle = "hsl(120 42% 48%)";
      ctx.beginPath();
      ctx.moveTo(0, GROUND - 30);
      ctx.quadraticCurveTo(300, GROUND - 120, 620, GROUND - 40);
      ctx.quadraticCurveTo(820, GROUND - 10, W, GROUND - 60);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      floor(ctx, "hsl(105 45% 40%)", "hsl(110 45% 26%)", "hsl(95 55% 58%)");
      // grass blades leaning in the wind
      ctx.strokeStyle = "hsl(100 50% 32%)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 70; i++) {
        const x = rnd(i + 300) * W, y = GROUND + 6 + rnd(i + 301) * 50;
        const bend = 6 + Math.sin(t * 3 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + bend * 0.4, y - 8, x + bend, y - 14);
        ctx.stroke();
      }
    },
    front: (ctx, t, rigs, g) => {
      const terra = rigs[0], aero = rigs[1], s = g.fighters[1].scale;
      // the kite, bobbing on the wind
      const kx = 760 + Math.sin(t * 1.1) * 30, ky = 130 + Math.sin(t * 1.7) * 18;
      const tilt = Math.sin(t * 1.4) * 0.18;
      // the string, sagging a little
      ctx.strokeStyle = "hsl(0 0% 100% / 0.9)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(terra.hF.x, terra.hF.y);
      ctx.quadraticCurveTo((terra.hF.x + kx) / 2 + 20, (terra.hF.y + ky) / 2 + 60, kx, ky + 30);
      ctx.stroke();
      // the tail of bows
      ctx.fillStyle = "hsl(46 100% 58%)";
      for (let i = 1; i <= 6; i++) {
        const tx = kx - i * 16 + Math.sin(t * 4 + i) * 6, ty = ky + 40 + i * 16;
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty - 4); ctx.lineTo(tx + 6, ty + 4); ctx.lineTo(tx + 6, ty - 4); ctx.lineTo(tx - 6, ty + 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(tilt);
      const quads: [string, Pt, Pt][] = [
        ["hsl(4 85% 56%)", { x: 0, y: -44 }, { x: -32, y: 0 }],
        ["hsl(206 85% 52%)", { x: 0, y: -44 }, { x: 32, y: 0 }],
        ["hsl(46 100% 58%)", { x: -32, y: 0 }, { x: 0, y: 32 }],
        ["hsl(140 60% 46%)", { x: 32, y: 0 }, { x: 0, y: 32 }],
      ];
      for (const [c, a, b] of quads) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -44); ctx.lineTo(-32, 0); ctx.lineTo(0, 32); ctx.lineTo(32, 0); ctx.closePath();
      ctx.moveTo(0, -44); ctx.lineTo(0, 32); ctx.moveTo(-32, 0); ctx.lineTo(32, 0);
      ctx.stroke();
      ctx.restore();
      // Aero's gusts curling up toward it
      ctx.strokeStyle = "hsl(170 80% 92% / 0.85)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.7 + i / 3) % 1;
        const x = aero.hF.x + 40 + k * 360, y = aero.hF.y - 20 - k * 240 + i * 14;
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.beginPath();
        ctx.moveTo(x - 30 * s, y + 6);
        ctx.quadraticCurveTo(x, y - 10, x + 20, y);
        ctx.arc(x + 20, y + 8, 8, -Math.PI / 2, Math.PI, false);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  },

  // 6. The Deceit Emperor and the Dreamweaver at cards; the Emperor keeps a spare ace behind its back
  {
    cast: [
      { def: DECEIT_EMPEROR, x: 352, s: 1.55, face: 1, pose: pose({ t: 0.1, aF1: 0.9, aF2: 1.9, aB1: -0.5, aB2: -0.2, lF1: 1.45, lF2: 0.05, lB1: 1.35, lB2: -0.05 }) },
      { def: DREAMWEAVER, x: 608, s: 1.55, face: -1, pose: pose({ t: 0.14, aF1: 0.9, aF2: 1.9, aB1: 0.7, aB2: 1.7, lF1: 1.45, lF2: 0.05, lB1: 1.35, lB2: -0.05 }) },
    ],
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(262 38% 12%)"], [1, "hsl(262 32% 20%)"]]);
      // wallpaper stripes and a hanging lamp
      ctx.fillStyle = "hsl(262 30% 17%)";
      for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 22, GROUND);
      const sway = Math.sin(t * 0.9) * 4;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(480, 0);
      ctx.lineTo(480 + sway, 150);
      ctx.stroke();
      ctx.fillStyle = "hsl(46 70% 40%)";
      ctx.beginPath();
      ctx.moveTo(450 + sway, 180); ctx.lineTo(510 + sway, 180); ctx.lineTo(492 + sway, 148); ctx.lineTo(468 + sway, 148);
      ctx.closePath();
      ctx.fill();
      glow(ctx, 480 + sway, 300, 330, "hsl(42 100% 70% / 0.5)", "hsl(42 100% 70% / 0)");
      floor(ctx, "hsl(24 40% 26%)", "hsl(24 40% 14%)", "hsl(30 45% 40%)");
      // the stools
      for (const x of [352, 608]) {
        ctx.fillStyle = "hsl(24 45% 32%)";
        ctx.fillRect(x - 28, GROUND - 40, 56, 9);
        ctx.fillRect(x - 22, GROUND - 31, 6, 31);
        ctx.fillRect(x + 16, GROUND - 31, 6, 31);
      }
      // the table: green felt, a pile of cards and chips
      ctx.fillStyle = "hsl(24 45% 26%)";
      ctx.fillRect(466, GROUND - 82, 28, 82);
      ctx.fillStyle = "hsl(150 45% 26%)";
      ctx.beginPath();
      ctx.ellipse(480, GROUND - 86, 92, 14, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "hsl(30 50% 38%)";
      ctx.lineWidth = 4;
      ctx.stroke();
      const chip = ["hsl(355 75% 50%)", "hsl(210 75% 52%)", "hsl(46 95% 56%)"];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = chip[i % 3];
        ctx.beginPath();
        ctx.ellipse(436 + (i % 3) * 10, GROUND - 92 - Math.floor(i / 3) * 4, 7, 3, 0, 0, TAU);
        ctx.fill();
      }
      card(ctx, 510, GROUND - 92, 1.6, 1.3, "back");
      card(ctx, 520, GROUND - 93, 1.6, 1.0, "back");
    },
    front: (ctx, t, rigs, g) => {
      rigs.forEach((r, i) => {
        const f = g.fighters[i];
        const s = f.scale;
        // a fan of three cards in the front hand, backs to the viewer for the Dreamweaver, faces for the Emperor
        for (let k = -1; k <= 1; k++) card(ctx, r.hF.x + f.facing * 4 * s, r.hF.y - 6 * s, s, f.facing * (k * 0.28 - 0.1), i === 0 ? "up" : "back");
      });
      // the spare ace behind the Emperor's back, wiggling now and then
      const r = rigs[0], s = g.fighters[0].scale;
      card(ctx, r.hB.x, r.hB.y + 2 * s, s, -0.3 + Math.sin(t * 5) * 0.08, "up", "hsl(46 100% 50%)");
      // the Dreamweaver's thought: little dream bubbles rising
      const d = rigs[1];
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.4 + k / 3) % 1;
        ctx.fillStyle = `hsl(280 80% 85% / ${0.8 * Math.sin(u * Math.PI)})`;
        ctx.beginPath();
        ctx.arc(d.head.x + 14 + u * 20, d.head.y - 20 - u * 70, 4 + u * 7, 0, TAU);
        ctx.fill();
      }
    },
  },

  // 7. Hydro and Lux fishing off the end of a pier at sunset
  {
    cast: [
      { def: D.hydro, x: 600, s: 1.55, face: 1, pose: pose({ t: 0.05, aF1: 0.9, aF2: 1.75, aB1: 0.6, aB2: 1.7, lF1: 0.3, lF2: 0.05, lB1: -0.25, lB2: -0.1 }) },
      { def: D.lux, x: 700, y: GROUND - 10 + 24.5 * 1.55, s: 1.55, face: 1, pose: pose({ t: 0.08, aF1: 0.9, aF2: 1.75, aB1: 0.6, aB2: 1.7, lF1: 1.4, lF2: 0.1, lB1: 1.3, lB2: 0.0 }) },
    ],
    move: (g, t) => {
      // Lux swings its feet over the water
      const f = g.fighters[1];
      f.pose.lF2 = 0.1 + Math.sin(t * 2.6) * 0.35;
      f.pose.lB2 = Math.sin(t * 2.6 + 1.6) * 0.35;
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(262 50% 30%)"], [0.35, "hsl(340 70% 58%)"], [0.6, "hsl(28 95% 64%)"]]);
      const sea = 380;
      glow(ctx, 260, sea, 220, "hsl(46 100% 75% / 0.9)", "hsl(46 100% 75% / 0)");
      ctx.fillStyle = "hsl(42 100% 70%)";
      ctx.beginPath();
      ctx.arc(260, sea, 64, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = grad(ctx, sea, H, [[0, "hsl(222 55% 36%)"], [1, "hsl(230 60% 14%)"]]);
      ctx.fillRect(0, sea, W, H - sea);
      // the sun's road on the water
      for (let i = 0; i < 12; i++) {
        const y = sea + 8 + i * 14;
        const w = 70 - i * 3 + Math.sin(t * 2 + i) * 10;
        ctx.fillStyle = `hsl(42 100% 72% / ${0.75 - i * 0.05})`;
        ctx.fillRect(260 - w / 2 + Math.sin(t * 1.5 + i) * 6, y, w, 3);
      }
      // the pier, out to x 720
      ctx.fillStyle = "hsl(24 35% 22%)";
      for (let x = 30; x < 720; x += 90) ctx.fillRect(x, GROUND, 14, H - GROUND);
      ctx.fillStyle = "hsl(26 40% 34%)";
      ctx.fillRect(0, GROUND - 4, 722, 18);
      ctx.strokeStyle = "hsl(24 35% 20%)";
      ctx.lineWidth = 2;
      for (let x = 0; x < 722; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND - 4);
        ctx.lineTo(x, GROUND + 14);
        ctx.stroke();
      }
      // a bucket on the boards
      ctx.fillStyle = "hsl(205 20% 60%)";
      ctx.beginPath();
      ctx.moveTo(470, GROUND - 34); ctx.lineTo(506, GROUND - 34); ctx.lineTo(500, GROUND - 4); ctx.lineTo(476, GROUND - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.stroke();
    },
    front: (ctx, t, rigs, g) => {
      rigs.forEach((r, i) => {
        const f = g.fighters[i];
        const s = f.scale;
        const a = -0.75 + Math.sin(t * 1.2 + i) * 0.05;
        const tip = { x: r.hF.x + Math.cos(a) * 110 * s * 0.75, y: r.hF.y + Math.sin(a) * 110 * s * 0.75 };
        inked(ctx, () => { ctx.moveTo(r.hF.x - 14 * s * Math.cos(a), r.hF.y - 14 * s * Math.sin(a)); ctx.lineTo(tip.x, tip.y); }, "hsl(28 40% 30%)", 2.4 * s);
        const bob = { x: tip.x + 50 + i * 30, y: 470 + i * 20 + Math.sin(t * 3 + i * 2) * 3 };
        ctx.strokeStyle = "hsl(0 0% 100% / 0.75)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo(bob.x - 10, (tip.y + bob.y) / 2, bob.x, bob.y);
        ctx.stroke();
        ctx.fillStyle = "hsl(355 85% 55%)";
        ctx.beginPath();
        ctx.arc(bob.x, bob.y, 5, Math.PI, TAU);
        ctx.fill();
        ctx.fillStyle = "hsl(0 0% 98%)";
        ctx.beginPath();
        ctx.arc(bob.x, bob.y, 5, 0, Math.PI);
        ctx.fill();
      });
      // a fish leaps out of the water every few seconds
      const k = (t % 3.2) / 1.1;
      if (k < 1) {
        const x = 820 + k * 90, y = 470 - Math.sin(k * Math.PI) * 90;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-Math.cos(k * Math.PI) * 0.9);
        ctx.fillStyle = "hsl(196 70% 62%)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 7, 0, 0, TAU);
        ctx.moveTo(-14, 0); ctx.lineTo(-26, -8); ctx.lineTo(-26, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(9, -1.5, 1.8, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    },
  },

  // 8. Primary asleep in a hammock between two palm trees
  {
    cast: [{ def: PRIMARY, x: 480, y: 430 + 55 * 1.45, s: 1.45, face: 1, spin: -Math.PI / 2, pose: pose({ t: 0, aF1: 3.0, aF2: 3.3, aB1: 2.9, aB2: 3.25, lF1: 0.1, lF2: 0.05, lB1: 0.16, lB2: 0.22 }) }],
    move: (g, t) => {
      // the hammock rocks
      const f = g.fighters[0];
      f.spin = -Math.PI / 2 + Math.sin(t * 1.1) * 0.05;
      f.x = 480 + Math.sin(t * 1.1) * 8;
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(190 80% 52%)"], [0.65, "hsl(180 70% 78%)"], [1, "hsl(48 90% 84%)"]]);
      glow(ctx, 820, 90, 120, "hsl(50 100% 90% / 0.95)", "hsl(50 100% 90% / 0)");
      ctx.fillStyle = "hsl(195 70% 45%)";
      ctx.fillRect(0, 410, W, GROUND - 410);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = "hsl(0 0% 100% / 0.5)";
        ctx.fillRect(((i * 140 + t * 20) % (W + 60)) - 30, 430 + (i % 3) * 30, 40, 3);
      }
      floor(ctx, "hsl(44 70% 72%)", "hsl(40 60% 58%)", "hsl(46 80% 82%)");
      // two palms and the hammock strung between them
      const rock = Math.sin(t * 1.1) * 8;
      for (const [x, lean] of [[250, -0.12], [710, 0.12]] as const) {
        ctx.save();
        ctx.translate(x, GROUND);
        ctx.rotate(lean);
        ctx.fillStyle = "hsl(28 40% 36%)";
        ctx.fillRect(-9, -290, 18, 290);
        ctx.strokeStyle = "hsl(28 40% 26%)";
        ctx.lineWidth = 2;
        for (let y = -280; y < 0; y += 22) {
          ctx.beginPath();
          ctx.moveTo(-9, y);
          ctx.lineTo(9, y + 6);
          ctx.stroke();
        }
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.3 + i) * 0.04;
          ctx.strokeStyle = "hsl(130 50% 34%)";
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, -290);
          ctx.quadraticCurveTo(Math.cos(a) * 70, -290 + Math.sin(a) * 70 - 10, Math.cos(a) * 120, -290 + Math.sin(a) * 120 + 40);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.strokeStyle = "hsl(24 30% 30%)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(268, 340);
      ctx.quadraticCurveTo(480 + rock, 520, 692, 340);
      ctx.stroke();
    },
    front: (ctx, t, _rigs, g) => {
      const f = g.fighters[0];
      const rock = f.x - 480;
      // the near edge of the hammock, a net over the sleeper's back
      ctx.strokeStyle = "hsl(20 70% 52%)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(268, 340);
      ctx.quadraticCurveTo(480 + rock, 560, 692, 340);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "hsl(46 80% 70%)";
      for (let i = 1; i < 10; i++) {
        const u = i / 10;
        const x = (1 - u) * (1 - u) * 268 + 2 * (1 - u) * u * (480 + rock) + u * u * 692;
        const y = (1 - u) * (1 - u) * 340 + 2 * (1 - u) * u * 560 + u * u * 340;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (u - 0.5) * 20, y - 26);
        ctx.stroke();
      }
      // z's drifting up from its head (on the left)
      ctx.font = "bold 28px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.35 + k / 3) % 1;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.fillStyle = "hsl(0 0% 100%)";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        const x = 420 + rock + u * 50 + Math.sin(u * 8) * 8, y = 380 - u * 150;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(0.6 + u * 0.7, 0.6 + u * 0.7);
        ctx.strokeText("z", 0, 0);
        ctx.fillText("z", 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  },

  // 9. Cryo at an ice cream cart, Pyro holding a cone that will not survive the trip
  {
    cast: [
      { def: D.cryo, x: 610, s: 1.7, face: -1, pose: pose({ t: 0.1, aF1: 1.55, aF2: 1.75, aB1: 0.4, aB2: 1.7, lF1: 0.3, lF2: 0.05, lB1: -0.25, lB2: -0.1 }) },
      { def: D.pyro, x: 380, s: 1.7, face: 1, pose: pose({ t: 0.05, aF1: 1.3, aF2: 2.9, aB1: -0.3, aB2: 0.3, lF1: 0.3, lF2: 0.05, lB1: -0.25, lB2: -0.1 }) },
    ],
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(200 85% 66%)"], [1, "hsl(185 70% 86%)"]]);
      glow(ctx, 160, 100, 140, "hsl(50 100% 92% / 0.95)", "hsl(50 100% 92% / 0)");
      // a row of park trees
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 150;
        ctx.fillStyle = "hsl(28 35% 34%)";
        ctx.fillRect(x - 6, GROUND - 120, 12, 120);
        ctx.fillStyle = i % 2 ? "hsl(130 45% 42%)" : "hsl(118 42% 46%)";
        ctx.beginPath();
        ctx.arc(x, GROUND - 150, 52 + Math.sin(t + i) * 2, 0, TAU);
        ctx.fill();
      }
      floor(ctx, "hsl(108 45% 50%)", "hsl(110 45% 34%)", "hsl(95 55% 64%)");
    },
    front: (ctx, t, rigs, g) => {
      // the cart in front of Cryo: striped awning, a box, a wheel
      const cx = 640;
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.fillStyle = "hsl(195 70% 90%)";
      ctx.beginPath();
      ctx.roundRect(cx - 90, GROUND - 118, 180, 92, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "hsl(195 85% 55%)";
      ctx.fillRect(cx - 90, GROUND - 86, 180, 14);
      // three tubs of colour on top
      ["hsl(340 80% 72%)", "hsl(40 60% 88%)", "hsl(25 50% 40%)"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(cx - 10 + i * 40, GROUND - 120, 16, Math.PI, TAU);
        ctx.fill();
        ctx.stroke();
      });
      ctx.fillStyle = "hsl(0 0% 20%)";
      ctx.beginPath();
      ctx.arc(cx + 54, GROUND - 18, 18, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // the awning on poles
      ctx.fillStyle = INK;
      ctx.fillRect(cx - 86, GROUND - 270, 5, 152);
      ctx.fillRect(cx + 81, GROUND - 270, 5, 152);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? "hsl(0 0% 98%)" : "hsl(195 85% 55%)";
        ctx.beginPath();
        ctx.moveTo(cx - 104 + i * 35, GROUND - 270);
        ctx.lineTo(cx - 104 + (i + 1) * 35, GROUND - 270);
        ctx.lineTo(cx - 104 + (i + 1) * 35, GROUND - 246);
        ctx.arc(cx - 104 + i * 35 + 17.5, GROUND - 246, 17.5, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Cryo's frosty hand holding out a fresh cone, and Pyro's melting one
      const cr = rigs[0], py = rigs[1];
      const s = g.fighters[0].scale;
      cone(ctx, cr.hF.x, cr.hF.y - 4 * s, s, "hsl(340 80% 72%)", 0);
      cone(ctx, py.hF.x + 4, py.hF.y - 4 * s, s, "hsl(40 60% 88%)", ((t * 0.3) % 1));
      // little flames round Pyro's cone
      for (let k = 0; k < 3; k++) {
        const u = (t * 1.2 + k / 3) % 1;
        ctx.fillStyle = `hsl(${20 + k * 14} 100% 58% / ${1 - u})`;
        ctx.beginPath();
        const x = py.hF.x - 18 + k * 18, y = py.hF.y - 30 - u * 30;
        ctx.moveTo(x, y - 10);
        ctx.quadraticCurveTo(x + 7, y, x, y + 6);
        ctx.quadraticCurveTo(x - 7, y, x, y - 10);
        ctx.fill();
      }
      // frost sparkles off Cryo
      for (let k = 0; k < 4; k++) star(ctx, cr.head.x - 30 + rnd(k) * 60, cr.head.y - 30 + Math.sin(t * 2 + k) * 10, 5 + Math.sin(t * 5 + k) * 2, "hsl(195 100% 95%)");
    },
  },

  // 10. The last picture: everyone at the foot of the stair of light, cheering for the camera
  {
    cast: [
      { def: D.nova, x: 120, s: 1.15, face: 1, pose: pose({ aF1: 2.6, aF2: 2.9, aB1: 2.9, aB2: 3.1 }) },
      { def: D.pyro, x: 215, s: 1.15, face: 1, pose: pose({ aF1: 1.9, aF2: 3.05, aB1: -0.55, aB2: 0.55 }) },
      { def: ZENITH, x: 330, s: 1.3, face: 1, pose: pose({ t: -0.05, aF1: 0.25, aF2: 1.55, aB1: 0.15, aB2: 1.5 }) },
      { def: NIHIL, x: 440, y: GROUND - 10, s: 1.2, face: 1, pose: pose({}) },
      { def: AEGIS, x: 545, y: GROUND - 10, s: 1.2, face: -1, pose: pose({ aF1: 2.1, aF2: 2.5, aB1: -2.0, aB2: -2.4 }) },
      { def: CARNAEL, x: 650, s: 1.3, face: -1, pose: pose({ t: -0.05, aF1: 0.25, aF2: 1.55, aB1: 0.15, aB2: 1.5 }) },
      { def: D.electro, x: 755, s: 1.15, face: -1, pose: pose({ aF1: 2.6, aF2: 2.9, aB1: 2.9, aB2: 3.1 }) },
      { def: D.volt, x: 850, s: 1.15, face: -1, pose: pose({ aF1: 1.9, aF2: 3.05, aB1: -0.55, aB2: 0.55 }) },
    ],
    move: (g, t) => {
      for (const i of [0, 6]) g.fighters[i].y = GROUND - Math.max(0, Math.sin(t * 4 + i)) * 14;
    },
    back: (ctx, t) => {
      fillSky(ctx, [[0, "hsl(250 50% 8%)"], [0.7, "hsl(262 45% 20%)"], [1, "hsl(285 40% 28%)"]]);
      starfield(ctx, t, 110, 151, 420);
      // the stair of light, every step lit, all the way to the top
      for (let i = 0; i < 16; i++) {
        const x = 520 + i * 30, y = 430 - i * 28;
        const lit = 0.55 + 0.45 * Math.sin(t * 2 - i * 0.5);
        ctx.fillStyle = `hsl(46 100% ${70 + lit * 18}% / ${0.35 + lit * 0.5})`;
        ctx.fillRect(x, y, 44, 7);
      }
      glow(ctx, 960, 0, 260, "hsl(46 100% 80% / 0.6)", "hsl(46 100% 80% / 0)");
      floor(ctx, "hsl(262 30% 18%)", "hsl(262 30% 8%)", "hsl(46 90% 66%)");
    },
    front: (ctx, t, rigs, g) => {
      [1, 7].forEach((i) => peaceSign(ctx, rigs[i], g.fighters[i].scale, bodyOf(g.fighters[i].def)));
      [2, 5].forEach((i) => sunglasses(ctx, rigs[i].head, g.fighters[i].scale, g.fighters[i].facing, t + i));
      burger(ctx, rigs[6].hB.x, rigs[6].hB.y - 10, g.fighters[6].scale * 0.8);
      // the camera flash, once a picture
      const k = t % PANEL_SEC;
      if (k > 3.2 && k < 3.7) {
        ctx.fillStyle = `hsl(0 0% 100% / ${0.85 * (1 - (k - 3.2) / 0.5)})`;
        ctx.fillRect(0, 0, W, H);
      }
    },
  },
];

function cone(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, scoop: string, melt: number) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6 * s;
  ctx.fillStyle = "hsl(34 70% 58%)";
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x + 6 * s, y);
  ctx.lineTo(x, y + 15 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = scoop;
  ctx.beginPath();
  ctx.arc(x, y - 3 * s, 7.5 * s, Math.PI * 0.9, Math.PI * 2.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (melt > 0) {
    // drips running down and falling off
    for (let k = 0; k < 3; k++) {
      const len = (2 + melt * 9 + k * 2) * s;
      const dx = (k - 1) * 4.5 * s;
      ctx.beginPath();
      ctx.moveTo(x + dx - 1.4 * s, y);
      ctx.lineTo(x + dx - 1.4 * s, y + len);
      ctx.arc(x + dx, y + len, 1.4 * s, Math.PI, 0, true);
      ctx.lineTo(x + dx + 1.4 * s, y);
      ctx.fill();
      const fall = ((melt * 3 + k * 0.33) % 1) * 40 * s;
      ctx.beginPath();
      ctx.arc(x + dx, y + len + 6 * s + fall, 1.6 * s, 0, TAU);
      ctx.fill();
    }
  }
}

export const CREDIT_PANEL_COUNT = PANELS.length;

/** One picture, ready to draw: its own still game holding the cast, and the canvas its backdrop is painted on. */
export type CreditRun = { panel: Panel; g: Game; back: HTMLCanvasElement; bctx: CanvasRenderingContext2D };

export function startCreditPanel(i: number): CreditRun | null {
  const panel = PANELS[i];
  const back = document.createElement("canvas");
  back.width = W;
  back.height = H;
  const bctx = back.getContext("2d");
  if (!panel || !bctx) return null;
  const g = newGame(panel.cast.map((c) => c.def), true);
  // no health bars, no rings: just the picture
  g.demo = true;
  panel.cast.forEach((c, k) => {
    const f = g.fighters[k];
    f.x = c.x;
    f.y = c.y ?? GROUND;
    f.scale = c.s;
    f.facing = c.face;
    f.spin = c.spin ?? 0;
    f.pose = { ...c.pose };
  });
  return { panel, g, back, bctx };
}

/** Draws one picture at time `t` (seconds into it). */
export function drawCreditPanel(ctx: CanvasRenderingContext2D, run: CreditRun, t: number) {
  const { panel, g, back, bctx } = run;
  g.t = t;
  panel.cast.forEach((c, k) => {
    const f = g.fighters[k];
    f.pose = { ...c.pose, t: c.pose.t + Math.sin(t * 2.1 + k) * 0.025 };
  });
  panel.move?.(g, t, panel.cast);
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.clearRect(0, 0, W, H);
  panel.back(bctx, t);
  drawScene(ctx, g, back);
  // a spun fighter (leaning, lying down) is turned about its middle, so its props turn with it
  const rigs = g.fighters.map((f) => {
    const r = rig(f.x, f.y, f.pose, f.scale, f.facing);
    if (!f.spin) return r;
    const cx = f.x, cy = f.y - 55 * f.scale, c = Math.cos(f.spin), sn = Math.sin(f.spin);
    const turn = (p: Pt) => ({ x: cx + (p.x - cx) * c - (p.y - cy) * sn, y: cy + (p.x - cx) * sn + (p.y - cy) * c });
    return Object.fromEntries(Object.entries(r).map(([k, p]) => [k, turn(p)])) as Rig;
  });
  ctx.save();
  panel.front?.(ctx, t, rigs, g);
  ctx.restore();
}
