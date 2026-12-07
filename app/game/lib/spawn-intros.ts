import { advFill, type AdvPower } from "./fighters";
// How each of the 16 fighters enters a fight. Before READY / FIGHT every fighter plays its own entrance:
// how its body appears (offset, fade, squash, a solid tint), the pose it holds, the particle bursts it throws
// and a drawing behind and in front of it. The engine (`arena-engine.ts`) times and plays them; a hybrid,
// a team-attack fighter or a juggernaut uses the entrance of the element it carries.
import type { Power, BossDesign } from "./fighters";
import { drawCrane, type PShape } from "./move-looks";
import { NIHIL_INK, NIHIL_LIGHT } from "./nihil";

/** Seconds one entrance lasts. */
export const INTRO_LEN = 1.5;
/** Share of the entrance after which the fighter counts as arrived (health bar and team ring show). */
export const INTRO_ARRIVED = 0.7;

export type IntroPose = "stance" | "air" | "crouch" | "rise" | "flex" | "land" | "guard" | "float";

/** How the body shows at one moment. Offsets and squash are measured from the feet. */
export type IntroBody = {
  dx: number; dy: number; alpha: number; sx: number; sy: number;
  pose: IntroPose;
  /** A flat colour laid over the body (frozen, glowing, shadow, metal) and how strongly. */
  solid?: string; solidA?: number;
  /** Hide anything below the floor line (rising out of the ground). */
  clip?: boolean;
  /** Copies of the body either side, closing in (Chrono). */
  echo?: { spread: number; alpha: number };
};

export type IntroBurst = {
  at: number; n: number; spd: number; shape: PShape; a: string; b: string; grav: number; add: boolean;
  from: "feet" | "body" | "sky";
  /** up: a cone upwards; out: every way; flat: along the floor; in: from a ring, closing on the body. */
  dir: "up" | "out" | "flat" | "in";
  spread?: number; size?: [number, number]; life?: number;
};

export type IntroDraw = {
  ctx: CanvasRenderingContext2D;
  /** Where the fighter will stand, the floor line, its scale, the entrance's progress 0..1, seconds in, facing. */
  x: number; y: number; ground: number; s: number; u: number; t: number; face: number;
  body: IntroBody;
};

export type IntroSpec = {
  /** Seconds this entrance lasts, when it is not the usual `INTRO_LEN` (a boss takes its time). */
  len?: number;
  /** The moment it lands: the entrance sound, screen shake and an optional blast ring. */
  hit: number; shake: number; wave?: [string, string];
  /** `face` is the way the fighter will face (1 right, -1 left), for an entrance that comes in from behind. */
  body(u: number, s: number, face?: number): IntroBody;
  bursts: IntroBurst[];
  /** A steady stream of particles until `until`. */
  trickle?: Omit<IntroBurst, "at" | "n"> & { rate: number; until: number };
  back?(d: IntroDraw): void;
  front?(d: IntroDraw): void;
};

// ---------- helpers ----------
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const easeIn = (k: number) => k * k;
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hsla = (h: number, s: number, l: number, a: number) => `hsl(${h} ${s}% ${l}% / ${clamp(a, 0, 1)})`;
const base = (pose: IntroPose, o: Partial<IntroBody> = {}): IntroBody => ({ dx: 0, dy: 0, alpha: 1, sx: 1, sy: 1, pose, ...o });
/** Stable wobble for a seed, so a drawing does not jitter randomly between frames unless it should. */
const wob = (seed: number) => Math.sin(seed * 12.9898) * 0.5 + Math.sin(seed * 4.1414) * 0.5;
/** Rising, ready, then the normal stance: the tail every entrance ends on. */
const settle = (u: number, held: IntroPose, until: number): IntroPose => (u < until ? held : u < 0.86 ? "flex" : "stance");

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, inner: string, outer: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A jagged line from one point to another; `seed` changes the zigzag. */
function jag(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, parts: number, amp: number, seed: number) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let i = 1; i < parts; i++) {
    const k = i / parts;
    const o = wob(seed + i * 3.7) * amp;
    ctx.lineTo(x0 + dx * k + nx * o, y0 + dy * k + ny * o);
  }
  ctx.lineTo(x1, y1);
}

/** A four-pointed sparkle. */
function twinkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  const q = r * 0.22;
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + q, y - q);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + q, y + q);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - q, y + q);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - q, y - q);
  ctx.closePath();
  ctx.fill();
}

/** Aero's ribbons of wind winding round the spot; the half of each turn nearer the viewer is drawn in front. */
function windRibbons({ ctx, x, y, ground, s, u, t }: IntroDraw, front: boolean) {
  const down = easeOut(seg(u, 0, 0.42));
  const out = easeIn(seg(u, 0.52, 0.82));
  const k = seg(u, 0, 0.06) * (1 - out);
  if (k <= 0 || down <= 0) return;
  const top = y - 140 * s - (1 - down) * 180 * s;
  const r = (30 + 130 * out) * s;
  ctx.save();
  ctx.lineCap = "round";
  for (let rib = 0; rib < 3; rib++) {
    ctx.strokeStyle = rib === 1 ? hsla(0, 0, 100, 0.85 * k) : hsla(168, 60, 70 + rib * 6, 0.8 * k);
    ctx.lineWidth = (rib === 1 ? 2.5 : 4) * s;
    let px0 = 0, py0 = 0;
    for (let i = 0; i <= 48; i++) {
      const f = i / 48;
      if (f > down) break;
      const ang = f * Math.PI * 5 + t * 10 + (rib * Math.PI * 2) / 3;
      const px = x + Math.cos(ang) * r * (0.7 + 0.3 * f);
      const py = lerp(top, ground - 4 * s, f) - out * 40 * s * (1 - f);
      if (i && Math.sin(ang) >= 0 === front) {
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      px0 = px;
      py0 = py;
    }
  }
  ctx.restore();
}

/** One of Magneto's horseshoe magnets; `side` -1 sits on the left with its poles pointing right. */
function magnet(ctx: CanvasRenderingContext2D, mx: number, cy: number, side: number, s: number) {
  ctx.save();
  ctx.translate(mx, cy);
  ctx.scale(-side, 1);
  const r = 44 * s, leg = 40 * s;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(leg, -r);
    ctx.lineTo(0, -r);
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(leg, r);
  };
  ctx.lineCap = "butt";
  shape();
  ctx.strokeStyle = "hsl(250 32% 14%)";
  ctx.lineWidth = 26 * s;
  ctx.stroke();
  shape();
  ctx.strokeStyle = "hsl(0 72% 52%)";
  ctx.lineWidth = 20 * s;
  ctx.stroke();
  ctx.strokeStyle = "hsl(210 18% 84%)";
  for (const py of [-r, r]) {
    ctx.beginPath();
    ctx.moveTo(leg - 16 * s, py);
    ctx.lineTo(leg, py);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where Tele blinks in, in order: the last hop is the spot itself. */
const TELE_HOPS = [
  { at: 0.08, dx: -120 }, { at: 0.24, dx: 95 }, { at: 0.4, dx: -45 }, { at: 0.56, dx: 0 },
] as const;

/** Nova's constellation, measured from her feet: head, neck, hips, hands, feet, then three loose stars. */
const NOVA_STARS: readonly (readonly [number, number])[] = [
  [0, -100], [0, -82], [0, -46], [-28, -62], [28, -62], [-18, 0], [18, 0], [-52, -96], [46, -118], [60, -30],
];
const NOVA_LINES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6]];

// ---------- the entrances ----------
const BASE_INTROS: Record<Power, IntroSpec> = advFill({
  // Wisp: a ball of smoke rolls in along the floor, swells on the spot, and blows apart to leave Wisp standing in it,
  // a last curl of smoke still sliding off their shoulders.
  smoke: {
    len: 1.6, hit: 0.52, shake: 5,
    body: (u, s) => base(u < 0.52 ? "crouch" : settle(u, "rise", 0.7), {
      alpha: seg(u, 0.4, 0.6),
      dy: (1 - easeOut(seg(u, 0.42, 0.62))) * 10 * s,
      solid: "hsl(210 10% 30%)", solidA: 1 - seg(u, 0.5, 0.86),
    }),
    bursts: [
      { at: 0.52, n: 30, spd: 260, shape: "smoke", a: "hsl(210 8% 36%)", b: "hsl(210 8% 62%)", grav: -60, add: false, from: "body", dir: "out", size: [10, 22], life: 1.1 },
      { at: 0.54, n: 14, spd: 300, shape: "spark", a: "hsl(168 80% 60%)", b: "hsl(168 80% 86%)", grav: -40, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 40, until: 0.5, spd: 40, shape: "smoke", a: "hsl(210 8% 38%)", b: "hsl(210 8% 58%)", grav: -40, add: false, from: "feet", dir: "flat", spread: 40, life: 0.9 },
    back: ({ ctx, x, ground, s, u }) => {
      if (u >= 0.6) return;
      // the rolling ball of smoke, coming in from the side and swelling on the spot
      const roll = easeOut(seg(u, 0, 0.36));
      const cx = lerp(x - 220 * s, x, roll);
      const r = (24 + 26 * seg(u, 0.3, 0.52)) * s * (1 - seg(u, 0.52, 0.6) * 0.6);
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const a = u * 9 + i * 1.3;
        glow(ctx, cx + Math.cos(a) * r * 0.5, ground - r + Math.sin(a) * r * 0.4, r, r, hsla(210, 8, 40 + i * 4, 0.55), hsla(210, 8, 40, 0));
      }
      ctx.restore();
    },
  },
  // Boreal: curtains of green and violet light ripple down out of the sky onto the spot, fold together into a figure
  // and set, leaving Boreal standing in a fading shimmer.
  aurora: {
    len: 1.7, hit: 0.56, shake: 6, wave: ["hsl(160 80% 56%)", "hsl(292 90% 72%)"],
    body: (u, s) => base(u < 0.56 ? "float" : settle(u, "rise", 0.74), {
      alpha: seg(u, 0.36, 0.56),
      sy: 0.6 + 0.4 * easeOut(seg(u, 0.36, 0.6)),
      solid: "hsl(160 90% 76%)", solidA: 1 - seg(u, 0.54, 0.86),
    }),
    bursts: [
      { at: 0.56, n: 28, spd: 360, shape: "spark", a: "hsl(160 80% 60%)", b: "hsl(292 90% 80%)", grav: -30, add: true, from: "body", dir: "out" },
      { at: 0.58, n: 12, spd: 200, shape: "star", a: "hsl(292 90% 72%)", b: "hsl(0 0% 100%)", grav: -60, add: true, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      const k = easeOut(seg(u, 0, 0.4)) * (1 - seg(u, 0.56, 0.9));
      if (k <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // three curtains, waving, closing in on the spot
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 70 * s * (1 - seg(u, 0.3, 0.56));
        const hue = i === 1 ? 292 : 160;
        const g = ctx.createLinearGradient(0, ground - 260 * s, 0, ground);
        g.addColorStop(0, hsla(hue, 90, 70, 0));
        g.addColorStop(0.6, hsla(hue, 90, 66, 0.35 * k));
        g.addColorStop(1, hsla(hue, 90, 66, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let j = 0; j <= 10; j++) {
          const yy = ground - 260 * s + j * 26 * s;
          const xx = x + off + Math.sin(t * 3 + j * 0.6 + i) * 14 * s;
          j ? ctx.lineTo(xx - 12 * s, yy) : ctx.moveTo(xx - 12 * s, yy);
        }
        for (let j = 10; j >= 0; j--) {
          const yy = ground - 260 * s + j * 26 * s;
          const xx = x + off + Math.sin(t * 3 + j * 0.6 + i) * 14 * s;
          ctx.lineTo(xx + 12 * s, yy);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // Gleam: a tall pane of mirror drops out of the sky onto the spot with Gleam's reflection already in it, then
  // shatters, and Gleam steps out through the falling glass.
  glass: {
    len: 1.6, hit: 0.56, shake: 6, wave: ["hsl(188 100% 76%)", "hsl(200 20% 90%)"],
    body: (u, s) => base(u < 0.56 ? "guard" : settle(u, "rise", 0.72), {
      alpha: 0.35 + 0.65 * seg(u, 0.3, 0.58),
      solid: "hsl(190 60% 88%)", solidA: 1 - seg(u, 0.56, 0.86),
    }),
    bursts: [
      { at: 0.56, n: 34, spd: 380, shape: "shard", a: "hsl(190 60% 88%)", b: "hsl(188 100% 72%)", grav: 700, add: false, from: "body", dir: "out", size: [5, 11], life: 1 },
      { at: 0.58, n: 14, spd: 260, shape: "spark", a: "hsl(188 100% 76%)", b: "hsl(0 0% 100%)", grav: -20, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      if (u >= 0.57) return;
      // the pane, falling from above the arena and landing upright on the spot
      const drop = easeIn(seg(u, 0, 0.32));
      const top = lerp(ground - 620 * s, ground - 150 * s, drop);
      const w = 70 * s, h = 150 * s;
      ctx.save();
      const g = ctx.createLinearGradient(x - w / 2, top, x + w / 2, top + h);
      g.addColorStop(0, hsla(195, 40, 86, 0.75));
      g.addColorStop(0.5, hsla(190, 70, 70, 0.55));
      g.addColorStop(1, hsla(200, 30, 90, 0.75));
      ctx.fillStyle = g;
      ctx.fillRect(x - w / 2, top, w, h);
      ctx.strokeStyle = hsla(0, 0, 100, 0.9);
      ctx.lineWidth = 3 * s;
      ctx.strokeRect(x - w / 2, top, w, h);
      // a glint sliding across it
      const k = (t * 1.4) % 1;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = hsla(0, 0, 100, 0.5);
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + k * w, top);
      ctx.lineTo(x - w / 2 + k * w + 14 * s, top);
      ctx.lineTo(x - w / 2 + k * w - 16 * s, top + h);
      ctx.lineTo(x - w / 2 + k * w - 30 * s, top + h);
      ctx.closePath();
      ctx.fill();
      // cracks spreading from the middle just before it breaks
      const c = seg(u, 0.4, 0.56);
      if (c > 0) {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = hsla(0, 0, 100, 0.95);
        ctx.lineWidth = 1.6 * s;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          ctx.beginPath();
          jag(ctx, x, top + h / 2, x + Math.cos(a) * w * 0.7 * c, top + h / 2 + Math.sin(a) * h * 0.5 * c, 4, 5 * s, i * 3.1);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  // Loom: red and gold threads spin down out of the sky, wind round and round the spot into a cocoon, then
  // unravel all at once and leave Loom standing in the loose ends.
  thread: {
    len: 1.7, hit: 0.6, shake: 4,
    body: (u, s) => base(u < 0.6 ? "float" : settle(u, "rise", 0.76), {
      alpha: seg(u, 0.5, 0.64),
      solid: "hsl(350 70% 50%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.6, n: 26, spd: 300, shape: "spark", a: "hsl(350 90% 56%)", b: "hsl(42 100% 70%)", grav: 120, add: false, from: "body", dir: "out", life: 1.2 },
      { at: 0.62, n: 10, spd: 160, shape: "star", a: "hsl(42 100% 66%)", b: "hsl(0 0% 100%)", grav: -40, add: true, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      if (u >= 0.66) return;
      const cy = ground - 52 * s;
      ctx.save();
      ctx.lineCap = "round";
      // threads coming down from the sky onto the spot
      const fall = easeOut(seg(u, 0, 0.3));
      for (let i = 0; i < 6; i++) {
        const sx = x + (i - 2.5) * 60 * s;
        ctx.strokeStyle = i % 2 ? hsla(42, 100, 64, 0.8) : hsla(350, 80, 52, 0.8);
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(sx, ground - 640 * s);
        ctx.quadraticCurveTo(lerp(sx, x, 0.6), lerp(ground - 640 * s, cy, 0.5) + Math.sin(t * 3 + i) * 20 * s, lerp(sx, x, fall), lerp(ground - 640 * s, cy, fall));
        ctx.stroke();
      }
      // the cocoon, wound tighter and tighter, then torn open
      const wind = seg(u, 0.2, 0.56) * (1 - seg(u, 0.58, 0.66));
      if (wind > 0) {
        for (let i = 0; i < 12 * wind; i++) {
          ctx.strokeStyle = i % 2 ? hsla(42, 100, 64, 0.85) : hsla(350, 80, 50, 0.9);
          ctx.lineWidth = 2 * s;
          const yy = cy - 50 * s + i * 9 * s;
          ctx.beginPath();
          ctx.ellipse(x, yy, (22 - Math.abs(i - 6) * 1.4) * s, 5 * s, Math.sin(t * 4 + i) * 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  // Hive: a buzzing cloud flies in from the edge of the arena, swirls round the spot, and packs itself tight into
  // the shape of Hive, who shakes the last few bees off their shoulders.
  swarm: {
    len: 1.6, hit: 0.56, shake: 3,
    body: (u, s) => base(u < 0.56 ? "crouch" : settle(u, "rise", 0.72), {
      alpha: seg(u, 0.42, 0.6),
      solid: "hsl(44 100% 50%)", solidA: 1 - seg(u, 0.56, 0.84),
    }),
    bursts: [
      { at: 0.56, n: 24, spd: 220, shape: "dust", a: "hsl(44 100% 54%)", b: "hsl(30 30% 12%)", grav: -20, add: false, from: "body", dir: "out", size: [3, 6], life: 1 },
    ],
    trickle: { rate: 30, until: 0.56, spd: 60, shape: "dust", a: "hsl(44 100% 54%)", b: "hsl(30 30% 14%)", grav: -10, add: false, from: "body", dir: "in", spread: 60 },
    back: ({ ctx, x, ground, s, u, t }) => {
      if (u >= 0.6) return;
      const come = easeOut(seg(u, 0, 0.34));
      const tight = seg(u, 0.3, 0.56);
      const cx = lerp(x + 320 * s, x, come), cy = ground - lerp(140, 56, come) * s;
      ctx.save();
      for (let i = 0; i < 46; i++) {
        const a = t * (3 + (i % 5)) + i * 2.4;
        const r = (70 - 52 * tight) * s * (0.4 + 0.6 * ((i * 37) % 10) / 10);
        const bx = cx + Math.cos(a) * r, by = cy + Math.sin(a * 1.3) * r * 0.8;
        ctx.fillStyle = i % 3 ? "hsl(44 100% 54%)" : "hsl(30 30% 12%)";
        ctx.beginPath();
        ctx.ellipse(bx, by, 3 * s, 2 * s, a, 0, Math.PI * 2);
        ctx.fill();
        // a blur of wings on every bee
        ctx.fillStyle = hsla(0, 0, 100, 0.45);
        ctx.beginPath();
        ctx.ellipse(bx, by - 2.5 * s, 2 * s, 1.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // Oxide: the floor rusts through in a spreading stain, and Oxide rises out of it slowly like an old iron statue,
  // flakes of rust falling off until the colour comes back.
  rust: {
    len: 1.7, hit: 0.62, shake: 7,
    body: (u, s) => base(u < 0.62 ? "rise" : settle(u, "flex", 0.78), {
      dy: (1 - easeOut(seg(u, 0.18, 0.62))) * 130 * s,
      clip: true,
      solid: "hsl(18 70% 34%)", solidA: 1 - seg(u, 0.62, 0.92),
    }),
    bursts: [
      { at: 0.62, n: 22, spd: 240, shape: "chunk", a: "hsl(18 70% 36%)", b: "hsl(172 60% 50%)", grav: 900, add: false, from: "body", dir: "out", size: [3, 7] },
      { at: 0.2, n: 18, spd: 200, shape: "dust", a: "hsl(18 50% 30%)", b: "hsl(30 40% 50%)", grav: 200, add: false, from: "feet", dir: "flat", spread: 60 },
    ],
    trickle: { rate: 26, until: 0.9, spd: 30, shape: "chunk", a: "hsl(18 70% 36%)", b: "hsl(172 60% 50%)", grav: 700, add: false, from: "body", dir: "out", spread: 20, size: [2, 4] },
    back: ({ ctx, x, ground, s, u }) => {
      const k = easeOut(seg(u, 0, 0.3)) * (1 - seg(u, 0.8, 1));
      if (k <= 0.01) return;
      // the rust stain spreading over the floor
      glow(ctx, x, ground + 2 * s, 110 * s * k, 16 * s * k, hsla(18, 70, 30, 0.85), hsla(18, 70, 30, 0));
      glow(ctx, x, ground + 2 * s, 60 * s * k, 9 * s * k, hsla(172, 60, 46, 0.5), hsla(172, 60, 46, 0));
    },
  },
  // Pyro: a lit fuse fizzes along the floor from behind, runs up to the spot and sets off a firework. Pyro is
  // crouched in the burst, white-hot, while sparkles rain down around them.
  pyro: {
    len: 1.6, hit: 0.5, shake: 8, wave: ["hsl(18 100% 58%)", "hsl(48 100% 70%)"],
    body: (u) => base(settle(u, "crouch", 0.66), { alpha: u < 0.5 ? 0 : 1, solid: "hsl(48 100% 90%)", solidA: 1 - seg(u, 0.5, 0.82) }),
    bursts: [
      { at: 0.5, n: 36, spd: 560, shape: "ember", a: "hsl(16 100% 56%)", b: "hsl(48 100% 68%)", grav: -120, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 26, spd: 380, shape: "star", a: "hsl(40 100% 66%)", b: "hsl(0 0% 100%)", grav: 260, add: true, from: "body", dir: "out", life: 1.2 },
      { at: 0.52, n: 12, spd: 200, shape: "smoke", a: "hsl(20 10% 30%)", b: "hsl(20 10% 55%)", grav: -50, add: false, from: "body", dir: "out", size: [10, 20], life: 1 },
    ],
    back: ({ ctx, x, y, ground, s, u, t, face }) => {
      ctx.save();
      const x0 = x - face * 300 * s;
      const run = easeInOut(seg(u, 0, 0.47));
      const fuseY = (k: number) => ground - 3 * s + Math.sin(k * 14) * 3 * s;
      const rope = (k0: number, k1: number) => {
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const k = lerp(k0, k1, i / 30);
          if (i) ctx.lineTo(lerp(x0, x, k), fuseY(k));
          else ctx.moveTo(lerp(x0, x, k), fuseY(k));
        }
        ctx.stroke();
      };
      const fade = 1 - seg(u, 0.5, 0.8);
      ctx.lineCap = "round";
      ctx.lineWidth = 3 * s;
      if (fade > 0 && run > 0) {
        // burnt to ash behind the flame
        ctx.strokeStyle = hsla(20, 10, 22, 0.6 * fade);
        rope(0, run);
      }
      if (u < 0.5) {
        ctx.strokeStyle = "hsl(32 45% 40%)";
        rope(run, 1);
        // the fizzing flame at the head of the fuse
        const hx = lerp(x0, x, run), hy = fuseY(run);
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, hx, hy, 22 * s, 22 * s, hsla(45, 100, 80, 0.9), hsla(20, 100, 55, 0));
        ctx.strokeStyle = hsla(48, 100, 75, 0.9);
        ctx.lineWidth = 1.6 * s;
        const seed = Math.floor(t * 30);
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + wob(seed + i * 5) * 1.4;
          const l = (8 + (wob(seed * 3 + i) + 1) * 8) * s;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + Math.cos(a) * l, hy + Math.sin(a) * l);
          ctx.stroke();
        }
      }
      // the firework: a flash and streaks of colour flying out from the spot
      const fw = seg(u, 0.5, 0.8);
      if (fw > 0 && fw < 1) {
        const cy = y - 60 * s, r = 180 * s * easeOut(fw), a = 1 - easeIn(fw);
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, cy, 120 * s, 120 * s, hsla(45, 100, 85, 0.7 * (1 - seg(fw, 0, 0.3))), hsla(20, 100, 55, 0));
        ctx.lineWidth = 3 * s;
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2 + 0.2;
          const hue = i % 3 === 0 ? 48 : i % 3 === 1 ? 14 : 330;
          const r0 = r * 0.62, droop = fw * fw * 40 * s;
          ctx.strokeStyle = hsla(hue, 100, 66, a);
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(ang) * r0, cy + Math.sin(ang) * r0 + droop * 0.6);
          ctx.lineTo(x + Math.cos(ang) * r, cy + Math.sin(ang) * r + droop);
          ctx.stroke();
          twinkle(ctx, x + Math.cos(ang) * r, cy + Math.sin(ang) * r + droop, 5 * s, hsla(hue, 100, 85, a));
        }
      }
      ctx.restore();
    },
  },

  // Cryo: one huge snowflake spirals slowly down out of the sky, turning as it falls, and bursts into a flurry on
  // the spot. Cryo is left standing in it, frosted over, and the frost melts off.
  cryo: {
    len: 1.7, hit: 0.56, shake: 5, wave: ["hsl(195 90% 78%)", "hsl(0 0% 100%)"],
    body: (u) => base(u < 0.56 ? "guard" : settle(u, "rise", 0.72), { alpha: seg(u, 0.52, 0.6), solid: "hsl(195 90% 90%)", solidA: 1 - seg(u, 0.58, 0.92) }),
    bursts: [
      { at: 0.56, n: 40, spd: 380, shape: "flake", a: "hsl(195 85% 82%)", b: "hsl(0 0% 100%)", grav: 40, add: false, from: "body", dir: "out" },
      { at: 0.56, n: 16, spd: 300, shape: "shard", a: "hsl(198 80% 74%)", b: "hsl(190 100% 94%)", grav: 600, add: false, from: "body", dir: "out" },
      { at: 0.6, n: 12, spd: 140, shape: "flake", a: "hsl(195 85% 86%)", b: "hsl(0 0% 100%)", grav: -30, add: false, from: "feet", dir: "up" },
    ],
    trickle: { rate: 24, until: 0.56, spd: 40, shape: "flake", a: "hsl(195 85% 86%)", b: "hsl(0 0% 100%)", grav: 120, add: false, from: "sky", dir: "out", spread: 160, life: 1.3 },
    back: ({ ctx, x, y, ground, s, u, t }) => {
      ctx.save();
      const fall = easeInOut(seg(u, 0, 0.54));
      if (u < 0.56) {
        const cx = x + Math.sin(fall * Math.PI * 2) * 40 * s * (1 - fall);
        const cy = lerp(ground - 440 * s, y - 58 * s, fall);
        const r = lerp(20, 64, fall) * s;
        const rot = t * 2.6;
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, cx, cy, r * 1.5, r * 1.5, hsla(195, 90, 80, 0.35), hsla(200, 90, 70, 0));
        ctx.lineCap = "round";
        for (const [w, c] of [[6, hsla(195, 90, 70, 0.4)], [2.4, hsla(0, 0, 100, 0.95)]] as const) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w * s;
          for (let i = 0; i < 6; i++) {
            const a = rot + (i / 6) * Math.PI * 2;
            const ex = Math.cos(a), ey = Math.sin(a);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + ex * r, cy + ey * r);
            for (const [at, len] of [[0.45, 0.3], [0.72, 0.2]] as const) {
              const bx = cx + ex * r * at, by = cy + ey * r * at;
              for (const side of [-1, 1]) {
                const b = a + side * 1.0;
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(b) * r * len, by + Math.sin(b) * r * len);
              }
            }
            ctx.stroke();
          }
        }
      }
      // a ring of frost left on the floor
      const fr = seg(u, 0.56, 0.62) * (1 - seg(u, 0.75, 1));
      if (fr > 0) glow(ctx, x, ground + 3, 90 * s, 13 * s, hsla(195, 90, 92, 0.75 * fr), hsla(200, 80, 80, 0));
      ctx.restore();
    },
  },

  // Electro: two tesla coils shoot up out of the floor either side of the spot, arc to each other, and the arc
  // swells into a ball of lightning that sinks to the spot and pops into Electro. The coils drop back down.
  electro: {
    len: 1.6, hit: 0.5, shake: 9, wave: ["hsl(52 100% 58%)", "hsl(0 0% 100%)"],
    body: (u) => base(settle(u, "land", 0.66), { alpha: u < 0.5 ? 0 : 1, solid: "hsl(0 0% 100%)", solidA: 1 - seg(u, 0.5, 0.7) }),
    bursts: [
      { at: 0.04, n: 10, spd: 200, shape: "dust", a: "hsl(220 10% 50%)", b: "hsl(220 10% 75%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.5, n: 36, spd: 600, shape: "spark", a: "hsl(52 100% 60%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 12, spd: 360, shape: "bolt", a: "hsl(50 100% 58%)", b: "hsl(58 100% 88%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, ground, s, u, t }) => {
      const h = 112 * s * easeOut(seg(u, 0, 0.16)) * (1 - easeIn(seg(u, 0.62, 0.86)));
      if (h <= 1) return;
      ctx.save();
      const tops: [number, number][] = [];
      for (const d of [-1, 1]) {
        const px = x + d * 78 * s, top = ground - h;
        ctx.beginPath();
        ctx.moveTo(px - 9 * s, ground);
        ctx.lineTo(px - 4 * s, top);
        ctx.lineTo(px + 4 * s, top);
        ctx.lineTo(px + 9 * s, ground);
        ctx.closePath();
        ctx.fillStyle = "hsl(220 15% 32%)";
        ctx.fill();
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 2.5 * s;
        ctx.stroke();
        // copper windings
        ctx.strokeStyle = "hsl(28 70% 52%)";
        ctx.lineWidth = 3 * s;
        for (let i = 1; i <= 4; i++) {
          const yy = ground - h * (i / 5);
          ctx.beginPath();
          ctx.ellipse(px, yy, (9 - i * 1.1) * s, 2.5 * s, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        const sy = top - 8 * s;
        ctx.fillStyle = "hsl(52 100% 72%)";
        ctx.beginPath();
        ctx.arc(px, sy, 8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        tops.push([px, sy]);
      }
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const seed = Math.floor(t * 30);
      for (const [px, py] of tops) glow(ctx, px, py, 22 * s, 22 * s, hsla(55, 100, 85, 0.7), hsla(50, 100, 60, 0));
      if (u > 0.16 && u < 0.5) {
        // the arc between the coils, gathering into a ball that sinks to the spot
        const grow = seg(u, 0.18, 0.5);
        const ox = x, oy = lerp(tops[0][1], y - 55 * s, easeInOut(seg(u, 0.3, 0.5)));
        const r = (6 + 22 * grow) * s;
        for (const [px, py] of tops) {
          ctx.strokeStyle = hsla(52, 100, 62, 0.7);
          ctx.lineWidth = 7 * s;
          jag(ctx, px, py, ox, oy, 6, 10 * s, seed + px);
          ctx.stroke();
          ctx.strokeStyle = hsla(0, 0, 100, 0.95);
          ctx.lineWidth = 2.2 * s;
          ctx.stroke();
        }
        glow(ctx, ox, oy, r * 2.2, r * 2.2, hsla(55, 100, 90, 0.8), hsla(50, 100, 60, 0));
        ctx.strokeStyle = hsla(58, 100, 88, 0.9);
        ctx.lineWidth = 1.8 * s;
        for (let i = 0; i < 4; i++) {
          const a = wob(seed + i * 7) * Math.PI * 2;
          jag(ctx, ox, oy, ox + Math.cos(a) * r * 1.4, oy + Math.sin(a) * r * 1.4, 3, 4 * s, seed + i);
          ctx.stroke();
        }
      } else if (u >= 0.5 && u < 0.72) {
        // leftover crackle from the coils to Electro
        const k = 1 - seg(u, 0.5, 0.72);
        ctx.strokeStyle = hsla(55, 100, 82, 0.8 * k);
        ctx.lineWidth = 2 * s;
        for (const [px, py] of tops) {
          jag(ctx, px, py, x, y - 60 * s, 5, 9 * s, seed + px * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Terra: a boulder comes rolling and bouncing in from behind, thuds to a stop on the spot, glows along a crack,
  // and splits open like a geode with Terra crouched among the crystals inside.
  terra: {
    len: 1.7, hit: 0.55, shake: 10, wave: ["hsl(30 40% 52%)", "hsl(275 70% 72%)"],
    body: (u) => base(settle(u, "crouch", 0.7), { alpha: u < 0.55 ? 0 : 1, solid: "hsl(30 25% 52%)", solidA: 1 - seg(u, 0.55, 0.8) }),
    bursts: [
      { at: 0.4, n: 14, spd: 260, shape: "dust", a: "hsl(34 30% 55%)", b: "hsl(40 40% 75%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.55, n: 28, spd: 520, shape: "chunk", a: "hsl(28 35% 36%)", b: "hsl(36 35% 60%)", grav: 1300, add: false, from: "body", dir: "out" },
      { at: 0.55, n: 18, spd: 340, shape: "shard", a: "hsl(275 70% 68%)", b: "hsl(290 90% 86%)", grav: 800, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 12, spd: 200, shape: "dust", a: "hsl(34 30% 55%)", b: "hsl(40 45% 78%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u, t, face }) => {
      const R = 48 * s;
      const pts = Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return [Math.cos(a) * R * (0.9 + 0.12 * wob(i * 3.1)), Math.sin(a) * R * (0.9 + 0.12 * wob(i * 5.7))] as const;
      });
      ctx.save();
      if (u < 0.55) {
        const k = easeOut(seg(u, 0, 0.4));
        const bounce = Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k) * 46 * s;
        const shakeX = Math.sin(t * 70) * 2.5 * s * seg(u, 0.42, 0.55);
        const bx = lerp(x - face * 330 * s, x, k) + shakeX, by = ground - R - bounce;
        ctx.translate(bx, by);
        ctx.rotate(face * k * 6.5);
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        const g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, 0, 0, 0, R);
        g.addColorStop(0, "hsl(34 30% 62%)");
        g.addColorStop(1, "hsl(26 32% 32%)");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 3 * s;
        ctx.stroke();
        // the crack, glowing violet as it opens
        const c = seg(u, 0.4, 0.55);
        if (c > 0) {
          ctx.rotate(-face * k * 6.5);
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = hsla(285, 90, 72, 0.5 + 0.5 * c);
          ctx.lineWidth = (2 + 3 * c) * s;
          jag(ctx, 0, -R, 0, -R + 2 * R * c, 5, 6 * s, 3);
          ctx.stroke();
          glow(ctx, 0, 0, R * 1.2 * c, R * 1.2 * c, hsla(285, 90, 70, 0.4 * c), hsla(285, 90, 60, 0));
        }
      } else {
        // the two halves fall away, showing the crystals inside
        const p = seg(u, 0.55, 0.85);
        if (p < 1) {
          for (const d of [-1, 1]) {
            ctx.save();
            ctx.globalAlpha = 1 - easeIn(p);
            ctx.translate(x + d * (8 + 90 * easeOut(p)) * s, ground - R + p * p * 30 * s);
            ctx.rotate(d * p * 1.1);
            ctx.beginPath();
            ctx.moveTo(0, -R);
            for (let i = 0; i <= 8; i++) {
              const a = -Math.PI / 2 + d * (i / 8) * Math.PI;
              ctx.lineTo(Math.cos(a) * R * (0.9 + 0.1 * wob(i)), Math.sin(a) * R);
            }
            ctx.closePath();
            ctx.fillStyle = "hsl(28 30% 40%)";
            ctx.fill();
            ctx.strokeStyle = "hsl(250 32% 14%)";
            ctx.lineWidth = 3 * s;
            ctx.stroke();
            ctx.fillStyle = "hsl(280 70% 70%)";
            for (let i = 0; i < 5; i++) {
              const yy = -R * 0.8 + i * R * 0.4;
              ctx.beginPath();
              ctx.moveTo(0, yy - 7 * s);
              ctx.lineTo(d * 13 * s, yy);
              ctx.lineTo(0, yy + 7 * s);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }
      ctx.restore();
    },
  },

  // Aero: ribbons of wind wind down out of the sky into a spinning cocoon on the spot. It unwinds outward in one
  // gust and Aero spins out of the middle, coming to a light crouch.
  aero: {
    len: 1.6, hit: 0.52, shake: 3, wave: ["hsl(168 60% 74%)", "hsl(0 0% 100%)"],
    body: (u, s) => base(u < 0.52 ? "float" : settle(u, "crouch", 0.68), {
      alpha: seg(u, 0.3, 0.52),
      sx: lerp(Math.max(0.15, Math.abs(Math.cos(u * 38))), 1, seg(u, 0.44, 0.66)),
      dy: -20 * s * (1 - seg(u, 0.5, 0.62)),
      solid: "hsl(168 60% 90%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.52, n: 24, spd: 440, shape: "dust", a: "hsl(170 40% 82%)", b: "hsl(0 0% 100%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.52, n: 16, spd: 360, shape: "leaf", a: "hsl(150 45% 55%)", b: "hsl(90 50% 62%)", grav: 60, add: false, from: "body", dir: "out" },
    ],
    back: (d) => windRibbons(d, false),
    front: (d) => windRibbons(d, true),
  },

  // Hydro: a wave rolls in from behind and rears up on the spot. Hydro rides in on top of the crest and drops down
  // as it breaks, landing in a ring of foam.
  hydro: {
    len: 1.7, hit: 0.6, shake: 6, wave: ["hsl(205 90% 60%)", "hsl(190 100% 88%)"],
    body: (u, s) => base(u < 0.6 ? "crouch" : settle(u, "land", 0.74), {
      alpha: seg(u, 0.34, 0.42),
      dy: (u < 0.5 ? -112 : -112 * (1 - easeIn(seg(u, 0.5, 0.6)))) * s,
    }),
    bursts: [
      { at: 0.5, n: 30, spd: 420, shape: "drop", a: "hsl(205 90% 58%)", b: "hsl(195 100% 88%)", grav: 1200, add: false, from: "body", dir: "out" },
      { at: 0.6, n: 26, spd: 480, shape: "drop", a: "hsl(210 90% 55%)", b: "hsl(195 100% 85%)", grav: 1100, add: false, from: "feet", dir: "flat" },
      { at: 0.62, n: 12, spd: 120, shape: "bubble", a: "hsl(205 90% 72%)", b: "hsl(190 100% 92%)", grav: -120, add: false, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t, face }) => {
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(face, 1);
      const come = easeOut(seg(u, 0, 0.42));
      const H = 128 * s * (0.35 + 0.65 * come) * (1 - easeIn(seg(u, 0.5, 0.72)));
      const wx = lerp(-360 * s, 0, come);
      if (H > 2) {
        const g = ctx.createLinearGradient(0, ground - H, 0, ground);
        g.addColorStop(0, "hsl(195 95% 72%)");
        g.addColorStop(1, "hsl(215 85% 38%)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(wx - 190 * s, ground);
        ctx.quadraticCurveTo(wx - 70 * s, ground - H * 0.2, wx - 14 * s, ground - H);
        // the lip curls over forward as it breaks
        const curl = seg(u, 0.42, 0.6);
        ctx.quadraticCurveTo(wx + (24 + 30 * curl) * s, ground - H * (1.05 - 0.1 * curl), wx + (34 + 20 * curl) * s, ground - H * (0.7 - 0.3 * curl));
        ctx.quadraticCurveTo(wx + 12 * s, ground - H * 0.55, wx + 40 * s, ground);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "hsl(250 32% 14% / 0.5)";
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        // foam along the crest
        ctx.fillStyle = "hsl(195 100% 96% / 0.9)";
        for (let i = 0; i < 6; i++) {
          const k = i / 5;
          ctx.beginPath();
          ctx.arc(wx - 50 * s + k * 80 * s, ground - H * (0.78 + 0.22 * Math.sin(k * Math.PI)) + Math.sin(t * 14 + i) * 3 * s, (7 - Math.abs(k - 0.6) * 5) * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // a ring of foam spreading after the landing
      const ring = seg(u, 0.6, 1);
      if (ring > 0 && ring < 1) {
        ctx.strokeStyle = hsla(195, 100, 94, 0.85 * (1 - ring));
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.ellipse(0, ground + 3, (30 + 90 * easeOut(ring)) * s, (5 + 14 * easeOut(ring)) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Umbra: a flock of shadow crows sweeps in from every side of the sky and dives into one point, where they
  // knot together into Umbra. A single violet eye opens under the hood before the colour comes back.
  umbra: {
    len: 1.7, hit: 0.55, shake: 3, wave: ["hsl(275 60% 30%)", "hsl(285 85% 66%)"],
    body: (u) => base(settle(u, "crouch", 0.7), { alpha: seg(u, 0.4, 0.56), solid: "hsl(268 50% 9%)", solidA: 1 - seg(u, 0.58, 0.88) }),
    bursts: [
      { at: 0.55, n: 22, spd: 300, shape: "smoke", a: "hsl(275 55% 18%)", b: "hsl(285 70% 50%)", grav: -60, add: false, from: "body", dir: "out" },
      { at: 0.55, n: 14, spd: 260, shape: "shard", a: "hsl(270 40% 10%)", b: "hsl(285 60% 40%)", grav: 220, add: false, from: "body", dir: "out", life: 1.1 },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const cy = y - 58 * s;
      ctx.save();
      const swirl = seg(u, 0.25, 0.55) * (1 - seg(u, 0.55, 0.8));
      if (swirl > 0) glow(ctx, x, cy, 70 * s * swirl, 80 * s * swirl, hsla(275, 70, 12, 0.8 * swirl), hsla(285, 70, 40, 0));
      for (let i = 0; i < 10; i++) {
        const p = easeIn(seg(u, i * 0.018, 0.5 + (i % 3) * 0.02));
        if (p >= 1) continue;
        const a0 = i * 2.4 + 0.5;
        const sx = x + Math.cos(a0) * 400 * s, sy = cy - (60 + Math.abs(Math.sin(a0)) * 240) * s;
        const bx = lerp(sx, x, p) + Math.sin(p * 6 + i) * 30 * s * (1 - p);
        const by = lerp(sy, cy, p);
        const sz = 13 * s * (1 - 0.5 * p);
        const flap = Math.sin(t * 24 + i * 1.7);
        const dir = Math.sign(x - sx) || 1;
        ctx.fillStyle = "hsl(270 40% 8%)";
        ctx.beginPath();
        ctx.moveTo(bx - sz * 1.4, by - flap * sz * 0.8);
        ctx.quadraticCurveTo(bx - sz * 0.5, by - sz * 0.2, bx, by + sz * 0.15);
        ctx.quadraticCurveTo(bx + sz * 0.5, by - sz * 0.2, bx + sz * 1.4, by - flap * sz * 0.8);
        ctx.quadraticCurveTo(bx + sz * 0.5, by + sz * 0.25, bx, by + sz * 0.45);
        ctx.quadraticCurveTo(bx - sz * 0.5, by + sz * 0.25, bx - sz * 1.4, by - flap * sz * 0.8);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + dir * sz * 0.35, by + sz * 0.1, sz * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(285, 90, 70, 0.9);
        ctx.fillRect(bx + dir * sz * 0.45 - sz * 0.06, by + sz * 0.02, sz * 0.12, sz * 0.12);
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u, face }) => {
      const open = easeOut(seg(u, 0.46, 0.58)) * (1 - seg(u, 0.66, 0.86));
      if (open <= 0) return;
      const ex = x + face * 4 * s, ey = y - 101 * s;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, ex, ey, 18 * s, 10 * s, hsla(285, 100, 70, 0.7 * open), hsla(285, 100, 60, 0));
      ctx.fillStyle = hsla(290, 100, 82, open);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 6 * s, 3.2 * s * open + 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },

  // Lux: a sun rises out of the floor behind the spot, rays fanning out across the arena. Lux rises with it as a
  // dark silhouette against the light, then lights up as the sun fades.
  lux: {
    len: 1.7, hit: 0.55, shake: 3, wave: ["hsl(46 100% 66%)", "hsl(0 0% 100%)"],
    body: (u, s) => base(settle(u, "rise", 0.7), {
      clip: true, alpha: u < 0.15 ? 0 : 1,
      dy: (1 - easeOut(seg(u, 0.15, 0.55))) * 115 * s,
      solid: u < 0.55 ? "hsl(30 40% 16%)" : "hsl(50 100% 96%)",
      solidA: u < 0.55 ? 0.85 : 1 - seg(u, 0.55, 0.82),
    }),
    bursts: [
      { at: 0.55, n: 30, spd: 420, shape: "star", a: "hsl(48 100% 70%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 14, spd: 140, shape: "dot", a: "hsl(45 100% 76%)", b: "hsl(55 100% 94%)", grav: -120, add: true, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      const k = seg(u, 0, 0.12) * (1 - seg(u, 0.6, 0.95));
      if (k <= 0) return;
      const R = 84 * s;
      const cy = ground + R - easeOut(seg(u, 0, 0.5)) * R * 1.2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 600 * s, -600 * s, 1200 * s, ground + 600 * s);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      // rays turning slowly
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI + (i / 13) * Math.PI + Math.sin(t * 0.8) * 0.05;
        const w = 0.05;
        ctx.fillStyle = hsla(46, 100, 72, (i % 2 ? 0.16 : 0.26) * k);
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x + Math.cos(a - w) * 420 * s, cy + Math.sin(a - w) * 420 * s);
        ctx.lineTo(x + Math.cos(a + w) * 420 * s, cy + Math.sin(a + w) * 420 * s);
        ctx.closePath();
        ctx.fill();
      }
      glow(ctx, x, cy, R * 2, R * 2, hsla(40, 100, 70, 0.5 * k), hsla(30, 100, 60, 0));
      const g = ctx.createRadialGradient(x, cy, 0, x, cy, R);
      g.addColorStop(0, hsla(55, 100, 97, k));
      g.addColorStop(0.7, hsla(46, 100, 72, k));
      g.addColorStop(1, hsla(30, 100, 60, 0.85 * k));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // the horizon glowing along the floor
      glow(ctx, x, ground + 1, 200 * s, 8 * s, hsla(42, 100, 80, 0.6 * k), hsla(40, 100, 70, 0));
    },
  },

  // Gravi: a pinpoint of darkness opens in the air and starts pulling: pebbles lift off the floor and orbit it,
  // light bends round it, and it swells into a black sphere that collapses with a thud into Gravi, landing heavy.
  gravi: {
    len: 1.7, hit: 0.56, shake: 13, wave: ["hsl(250 80% 62%)", "hsl(250 90% 85%)"],
    body: (u, s) => {
      const sq = u >= 0.58 && u < 0.7 ? 1 - Math.sin(seg(u, 0.58, 0.7) * Math.PI) * 0.2 : 1;
      return base(settle(u, "land", 0.72), {
        alpha: u < 0.56 ? 0 : 1,
        dy: -(1 - easeIn(seg(u, 0.56, 0.6))) * 30 * s,
        sx: 2 - sq, sy: sq,
        solid: "hsl(250 50% 14%)", solidA: 1 - seg(u, 0.56, 0.76),
      });
    },
    bursts: [
      { at: 0.06, n: 12, spd: 110, shape: "chunk", a: "hsl(250 20% 34%)", b: "hsl(250 30% 56%)", grav: -140, add: false, from: "feet", dir: "up", life: 0.8 },
      { at: 0.58, n: 26, spd: 560, shape: "chunk", a: "hsl(250 20% 30%)", b: "hsl(250 30% 55%)", grav: 1300, add: false, from: "feet", dir: "up" },
      { at: 0.58, n: 14, spd: 360, shape: "ring", a: "hsl(245 80% 65%)", b: "hsl(250 90% 85%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, ground, s, u, t }) => {
      ctx.save();
      const cy = y - 58 * s;
      if (u < 0.58) {
        const pull = easeIn(seg(u, 0.08, 0.54));
        const r = (4 + 38 * pull) * s * (1 - seg(u, 0.54, 0.58));
        const k = seg(u, 0, 0.08);
        // lines of pull streaming in
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = hsla(255, 90, 78, 0.45 * k);
        ctx.lineWidth = 1.8 * s;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + 0.3;
          const ph = (t * 2.4 + i * 0.37) % 1;
          const r1 = lerp(190, 40, ph) * s, r0 = r1 - 30 * s;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.7);
          ctx.lineTo(x + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
          ctx.stroke();
        }
        // the bent light round it
        glow(ctx, x, cy, r * 3, r * 3, hsla(258, 80, 55, 0.45 * k), hsla(258, 80, 40, 0));
        ctx.strokeStyle = hsla(250, 100, 82, 0.8 * k);
        ctx.lineWidth = 3 * s;
        ctx.setLineDash([12 * s, 8 * s]);
        ctx.lineDashOffset = -t * 160;
        ctx.beginPath();
        ctx.ellipse(x, cy, r * 2.4 + 6 * s, r * 0.55 + 3 * s, -0.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "hsl(250 60% 5%)";
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, Math.PI * 2);
        ctx.fill();
        // pebbles orbiting closer and closer
        for (let i = 0; i < 7; i++) {
          const a = t * (2 + 4 * pull) + (i / 7) * Math.PI * 2;
          const orb = lerp(130, 30 + 30 * pull, pull) * s;
          const lift = Math.min(1, seg(u, 0.04 + i * 0.02, 0.24 + i * 0.02));
          const px = x + Math.cos(a) * orb;
          const py = lerp(ground - 4 * s, cy + Math.sin(a) * orb * 0.32, easeOut(lift));
          ctx.fillStyle = hsla(250, 18, 34 + (i % 3) * 10, k);
          ctx.beginPath();
          ctx.moveTo(px - 6 * s, py);
          ctx.lineTo(px - 1 * s, py - 6 * s);
          ctx.lineTo(px + 6 * s, py - 2 * s);
          ctx.lineTo(px + 4 * s, py + 5 * s);
          ctx.closePath();
          ctx.fill();
        }
      }
      // the dent the landing leaves
      const dent = seg(u, 0.58, 0.62) * (1 - seg(u, 0.8, 1));
      if (dent > 0) {
        ctx.fillStyle = hsla(250, 40, 10, 0.7 * dent);
        ctx.beginPath();
        ctx.ellipse(x, ground + 4, 74 * s, 12 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // Tele: Tele blinks in three times in quick hops, here, there, closer, each with a pink pop and a fading outline
  // left behind, and the fourth blink lands on the spot.
  tele: {
    len: 1.6, hit: 0.56, shake: 4, wave: ["hsl(312 80% 62%)", "hsl(300 100% 88%)"],
    body: (u, s) => {
      let dx = 0, alpha = 0, last = false;
      for (const h of TELE_HOPS) {
        if (u < h.at) break;
        dx = h.dx * s;
        last = h.dx === 0;
        alpha = last ? 1 : 1 - seg(u, h.at + 0.08, h.at + 0.12);
      }
      return base(last ? settle(u, "flex", 0.72) : "guard", { dx, alpha, solid: "hsl(300 100% 88%)", solidA: last ? 1 - seg(u, 0.56, 0.8) : 0.6 });
    },
    bursts: [
      { at: 0.56, n: 26, spd: 400, shape: "pixel", a: "hsl(312 80% 62%)", b: "hsl(280 90% 80%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 10, spd: 0, shape: "pixel", a: "hsl(312 80% 70%)", b: "hsl(300 100% 90%)", grav: 0, add: true, from: "body", dir: "in", spread: 90, life: 0.3 },
    ],
    back: ({ ctx, x, y, s, u }) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const h of TELE_HOPS) {
        const p = seg(u, h.at, h.at + 0.2);
        if (p <= 0 || p >= 1) continue;
        const hx = x + h.dx * s, cy = y - 55 * s;
        // the pop
        ctx.strokeStyle = hsla(310, 100, 75, 1 - p);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(hx, cy, (20 + 60 * easeOut(p)) * s, (40 + 50 * easeOut(p)) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
        twinkle(ctx, hx, cy, 34 * s * (1 - p), hsla(300, 100, 90, 1 - p));
        // the outline left behind when it blinks away
        if (h.dx !== 0) {
          const o = seg(u, h.at + 0.08, h.at + 0.2);
          if (o > 0) {
            ctx.strokeStyle = hsla(300, 100, 80, 0.6 * (1 - o));
            ctx.lineWidth = 2 * s;
            ctx.setLineDash([5 * s, 5 * s]);
            ctx.beginPath();
            ctx.arc(hx, y - 101 * s, 11 * s, 0, Math.PI * 2);
            ctx.moveTo(hx, y - 90 * s);
            ctx.lineTo(hx, y - 45 * s);
            ctx.moveTo(hx - 16 * s, y);
            ctx.lineTo(hx, y - 45 * s);
            ctx.lineTo(hx + 16 * s, y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
      ctx.restore();
    },
  },

  // Vita: a heartbeat line runs across the spot and beats three times, louder each time, grass springing up on
  // every beat. On the last beat Vita appears in a pulse of green life.
  vita: {
    len: 1.7, hit: 0.58, shake: 2, wave: ["hsl(140 70% 52%)", "hsl(110 80% 78%)"],
    body: (u) => base(settle(u, "rise", 0.72), { alpha: seg(u, 0.5, 0.62), solid: "hsl(130 80% 76%)", solidA: 1 - seg(u, 0.58, 0.86) }),
    bursts: [
      { at: 0.58, n: 22, spd: 320, shape: "plus", a: "hsl(140 70% 58%)", b: "hsl(110 80% 82%)", grav: -60, add: false, from: "body", dir: "out" },
      { at: 0.58, n: 14, spd: 300, shape: "leaf", a: "hsl(140 58% 44%)", b: "hsl(110 70% 65%)", grav: 140, add: false, from: "body", dir: "out" },
      { at: 0.6, n: 10, spd: 180, shape: "petal", a: "hsl(330 80% 75%)", b: "hsl(345 90% 88%)", grav: 100, add: false, from: "feet", dir: "up" },
    ],
    trickle: { rate: 18, until: 0.56, spd: 50, shape: "plus", a: "hsl(140 70% 60%)", b: "hsl(110 80% 82%)", grav: -100, add: false, from: "feet", dir: "up", spread: 70 },
    back: ({ ctx, x, y, ground, s, u, t }) => {
      ctx.save();
      // grass springing up beat by beat
      const grass = easeOut(seg(u, 0.12, 0.6)) * (1 - seg(u, 0.82, 1));
      if (grass > 0) {
        ctx.strokeStyle = "hsl(130 55% 38%)";
        ctx.lineWidth = 2.5 * s;
        ctx.lineCap = "round";
        for (let i = 0; i < 12; i++) {
          const side = i % 2 ? 1 : -1;
          const gx = x + side * (14 + Math.floor(i / 2) * 15) * s;
          const show = seg(grass, Math.floor(i / 2) * 0.12, Math.floor(i / 2) * 0.12 + 0.3);
          if (show <= 0) continue;
          for (const lean of [-0.5, 0, 0.5]) {
            ctx.beginPath();
            ctx.moveTo(gx, ground);
            ctx.quadraticCurveTo(gx + lean * 4 * s, ground - 8 * s * show, gx + lean * 9 * s + Math.sin(t * 3 + i) * 1.5 * s, ground - 15 * s * show);
            ctx.stroke();
          }
        }
      }
      // the heartbeat line
      const k = seg(u, 0, 0.06) * (1 - seg(u, 0.58, 0.8));
      if (k > 0) {
        const ly = y - 56 * s, half = 180 * s;
        const beat = Math.min(2, Math.floor(u / 0.19));
        const amp = (34 + beat * 16) * s;
        const head = u < 0.57 ? ((u % 0.19) / 0.19) : 1;
        const shape = (dx: number) => {
          const q = dx / (26 * s);
          if (q < -1 || q > 1) return 0;
          if (q < -0.5) return (q + 1) * 0.3;
          if (q < -0.15) return 0.15 - (q + 0.5) * 1.2;
          if (q < 0.15) return -0.27 + ((q + 0.15) / 0.3) * 1.27 * 1;
          if (q < 0.5) return 1 - ((q - 0.15) / 0.35) * 1.3;
          return -0.3 + ((q - 0.5) / 0.5) * 0.3;
        };
        ctx.globalCompositeOperation = "lighter";
        ctx.lineJoin = "round";
        for (const [w, c] of [[7, hsla(130, 90, 55, 0.35 * k)], [2.6, hsla(120, 100, 82, k)]] as const) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w * s;
          ctx.beginPath();
          const n = 80;
          for (let i = 0; i <= n; i++) {
            const f = i / n;
            if (f > head) break;
            const px = x - half + f * half * 2;
            const py = ly - shape(px - x) * amp;
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
        if (u < 0.57) {
          const hx = x - half + head * half * 2;
          glow(ctx, hx, ly - shape(hx - x) * amp, 12 * s, 12 * s, hsla(110, 100, 85, k), hsla(130, 90, 55, 0));
        }
      }
      ctx.restore();
    },
  },

  // Toxi: a rusty hazard barrel drops out of the sky and lands with a clang, rattles as green light leaks from its
  // seams, then bursts apart, and Toxi is crouched in the spill.
  toxi: {
    len: 1.7, hit: 0.55, shake: 7, wave: ["hsl(86 80% 48%)", "hsl(80 100% 72%)"],
    body: (u) => base(settle(u, "crouch", 0.7), { alpha: u < 0.55 ? 0 : 1, solid: "hsl(86 80% 52%)", solidA: 1 - seg(u, 0.55, 0.86) }),
    bursts: [
      { at: 0.3, n: 12, spd: 240, shape: "dust", a: "hsl(40 20% 55%)", b: "hsl(40 30% 75%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.55, n: 28, spd: 340, shape: "bubble", a: "hsl(86 78% 46%)", b: "hsl(80 100% 72%)", grav: -80, add: false, from: "body", dir: "out" },
      { at: 0.55, n: 20, spd: 420, shape: "drop", a: "hsl(90 80% 40%)", b: "hsl(80 100% 64%)", grav: 1000, add: false, from: "body", dir: "out" },
      { at: 0.57, n: 12, spd: 160, shape: "smoke", a: "hsl(95 50% 28%)", b: "hsl(86 60% 50%)", grav: -70, add: false, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      const W = 54 * s, H = 76 * s;
      ctx.save();
      if (u < 0.55) {
        const drop = easeIn(seg(u, 0, 0.3));
        const bounce = u > 0.3 ? Math.sin(seg(u, 0.3, 0.38) * Math.PI) * 10 * s : 0;
        const rattle = seg(u, 0.38, 0.55);
        const bx = x + Math.sin(t * 60) * 3 * s * rattle;
        const bottom = lerp(ground - 540 * s, ground, drop) - bounce;
        ctx.translate(bx, bottom);
        ctx.rotate(Math.sin(t * 45) * 0.05 * rattle);
        // the seams leak green
        if (rattle > 0) {
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, 0, -H * 0.5, W * 1.4, H * 0.9, hsla(86, 100, 55, 0.5 * rattle), hsla(86, 100, 50, 0));
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.fillStyle = "hsl(44 70% 46%)";
        ctx.fillRect(-W / 2, -H, W, H);
        ctx.fillStyle = "hsl(30 50% 26%)";
        for (const f of [0.22, 0.78]) ctx.fillRect(-W / 2, -H * f - 3 * s, W, 6 * s);
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 3 * s;
        ctx.strokeRect(-W / 2, -H, W, H);
        // the hazard sign
        ctx.fillStyle = "hsl(250 32% 14%)";
        ctx.beginPath();
        ctx.arc(0, -H * 0.5, 3.5 * s, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, -H * 0.5);
          ctx.arc(0, -H * 0.5, 13 * s, a - 0.45, a + 0.45);
          ctx.closePath();
          ctx.fill();
        }
        // the lid, jumping as it rattles
        const lid = Math.max(0, Math.sin(t * 30)) * 5 * s * rattle;
        ctx.fillStyle = "hsl(40 50% 36%)";
        ctx.beginPath();
        ctx.ellipse(0, -H - lid, W / 2 + 3 * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (rattle > 0) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = hsla(86, 100, 62, 0.8 * rattle);
          ctx.fillRect(-W / 2, -H - 2 * s, W, 3 * s);
        }
      } else {
        // staves and lid flying apart
        const p = seg(u, 0.55, 0.9);
        if (p < 1) {
          ctx.globalAlpha = 1 - easeIn(p);
          for (let i = 0; i < 4; i++) {
            const d = i < 2 ? -1 : 1;
            const off = (i - 1.5) * (W / 4);
            ctx.save();
            ctx.translate(x + off + d * (60 + i * 20) * s * p, ground - H / 2 - 140 * s * p + 320 * s * p * p);
            ctx.rotate(d * p * (2 + i));
            ctx.fillStyle = "hsl(44 70% 46%)";
            ctx.fillRect(-W / 8, -H / 2, W / 4, H);
            ctx.strokeStyle = "hsl(250 32% 14%)";
            ctx.lineWidth = 2.5 * s;
            ctx.strokeRect(-W / 8, -H / 2, W / 4, H);
            ctx.restore();
          }
          ctx.save();
          ctx.translate(x + 20 * s * p, ground - H - 240 * s * p + 300 * s * p * p);
          ctx.rotate(p * 9);
          ctx.fillStyle = "hsl(40 50% 36%)";
          ctx.beginPath();
          ctx.ellipse(0, 0, W / 2 + 3 * s, 6 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // the spill
        const pool = 1 - seg(u, 0.75, 1);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hsla(90, 75, 34, 0.75 * pool);
        ctx.beginPath();
        ctx.ellipse(x, ground + 3, 70 * s * easeOut(seg(u, 0.55, 0.65)), 11 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // Chrono: a great hourglass stands over the spot. Golden sand runs from the top bulb and piles up into the shape
  // of Chrono below; when the last grain falls, the glass shatters into clock glyphs.
  chrono: {
    len: 1.8, hit: 0.6, shake: 4, wave: ["hsl(38 94% 55%)", "hsl(45 100% 82%)"],
    body: (u) => {
      const fill = easeOut(seg(u, 0.15, 0.58));
      return base(u < 0.6 ? "guard" : settle(u, "rise", 0.74), {
        alpha: seg(u, 0.14, 0.2),
        sy: u < 0.6 ? 0.05 + 0.95 * fill : 1,
        sx: u < 0.6 ? 1 + 0.4 * (1 - fill) : 1,
        solid: "hsl(40 70% 62%)", solidA: 1 - seg(u, 0.6, 0.88),
      });
    },
    bursts: [
      { at: 0.6, n: 22, spd: 360, shape: "glyph", a: "hsl(38 94% 55%)", b: "hsl(45 100% 80%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 24, spd: 380, shape: "shard", a: "hsl(45 40% 88%)", b: "hsl(40 80% 75%)", grav: 700, add: false, from: "body", dir: "out" },
      { at: 0.62, n: 14, spd: 220, shape: "dust", a: "hsl(40 70% 58%)", b: "hsl(45 80% 75%)", grav: 200, add: false, from: "body", dir: "out" },
    ],
    front: ({ ctx, x, y, ground, s, u }) => {
      const k = seg(u, 0, 0.12) * (1 - seg(u, 0.6, 0.66));
      if (k <= 0) return;
      const top = y - 214 * s, neck = y - 132 * s, hw = 46 * s;
      ctx.save();
      ctx.globalAlpha = k;
      // the sand in the top bulb, draining
      const left = 1 - seg(u, 0.14, 0.58);
      if (left > 0) {
        const sh = (neck - top - 14 * s) * left;
        ctx.fillStyle = "hsl(40 75% 60%)";
        ctx.beginPath();
        ctx.moveTo(x - hw * 0.85 * left, neck - sh);
        ctx.lineTo(x + hw * 0.85 * left, neck - sh);
        ctx.lineTo(x, neck - 2 * s);
        ctx.closePath();
        ctx.fill();
        if (u > 0.14 && u < 0.58) {
          ctx.strokeStyle = "hsl(42 85% 66%)";
          ctx.lineWidth = 2.5 * s;
          ctx.beginPath();
          ctx.moveTo(x, neck);
          ctx.lineTo(x, ground - 6 * s);
          ctx.stroke();
        }
      }
      // the glass
      ctx.fillStyle = hsla(45, 60, 90, 0.12);
      ctx.strokeStyle = hsla(45, 60, 92, 0.8);
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(x - hw, top + 8 * s);
      ctx.bezierCurveTo(x - hw, neck - 30 * s, x - 6 * s, neck - 10 * s, x - 5 * s, neck);
      ctx.bezierCurveTo(x - 6 * s, neck + 14 * s, x - hw * 1.2, neck + 40 * s, x - hw * 1.2, ground - 8 * s);
      ctx.lineTo(x + hw * 1.2, ground - 8 * s);
      ctx.bezierCurveTo(x + hw * 1.2, neck + 40 * s, x + 6 * s, neck + 14 * s, x + 5 * s, neck);
      ctx.bezierCurveTo(x + 6 * s, neck - 10 * s, x + hw, neck - 30 * s, x + hw, top + 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // the frame: two caps and two posts
      ctx.fillStyle = "hsl(28 50% 34%)";
      ctx.strokeStyle = "hsl(250 32% 14%)";
      ctx.lineWidth = 2.5 * s;
      for (const cy of [top, ground - 8 * s]) {
        ctx.fillRect(x - hw * 1.45, cy - 4 * s, hw * 2.9, 10 * s);
        ctx.strokeRect(x - hw * 1.45, cy - 4 * s, hw * 2.9, 10 * s);
      }
      for (const d of [-1, 1]) {
        ctx.fillRect(x + d * hw * 1.35 - 3 * s, top + 6 * s, 6 * s, ground - top - 14 * s);
        ctx.strokeRect(x + d * hw * 1.35 - 3 * s, top + 6 * s, 6 * s, ground - top - 14 * s);
      }
      ctx.restore();
    },
  },

  // Magneto: two giant horseshoe magnets slide in from both sides and slam together around the spot with a clang,
  // field lines crackling between their poles. They pull apart and Magneto is standing where they met.
  magneto: {
    len: 1.6, hit: 0.5, shake: 8, wave: ["hsl(0 70% 55%)", "hsl(210 20% 88%)"],
    body: (u) => base(u < 0.56 ? "guard" : settle(u, "flex", 0.72), { alpha: seg(u, 0.48, 0.56), solid: "hsl(210 14% 80%)", solidA: 1 - seg(u, 0.5, 0.8) }),
    bursts: [
      { at: 0.06, n: 20, spd: 0, shape: "shard", a: "hsl(210 15% 70%)", b: "hsl(210 20% 88%)", grav: 0, add: false, from: "body", dir: "in", spread: 210, life: 0.4 },
      { at: 0.34, n: 30, spd: 500, shape: "spark", a: "hsl(0 70% 58%)", b: "hsl(210 20% 92%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 16, spd: 360, shape: "spark", a: "hsl(210 30% 88%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const cy = y - 58 * s;
      const shut = easeIn(seg(u, 0, 0.34));
      const open = easeOut(seg(u, 0.5, 0.78));
      const d = lerp(lerp(320, 72, shut), 230, open) * s;
      const fade = 1 - seg(u, 0.6, 0.85);
      if (fade <= 0) return;
      ctx.save();
      ctx.globalAlpha = fade;
      for (const side of [-1, 1]) magnet(ctx, x + side * d, cy, side, s);
      // field lines between the poles while they are clamped
      const field = seg(u, 0.3, 0.36) * (1 - seg(u, 0.5, 0.62));
      if (field > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = hsla(210, 80, 85, 0.75 * field);
        ctx.lineWidth = 2 * s;
        ctx.setLineDash([8 * s, 6 * s]);
        ctx.lineDashOffset = -t * 140;
        const tipX = d - 40 * s;
        for (const py of [-44, 44]) {
          for (const bulge of [16, 34, 52]) {
            ctx.beginPath();
            ctx.moveTo(x - tipX, cy + py * s);
            ctx.quadraticCurveTo(x, cy + py * s + Math.sign(py) * bulge * s, x + tipX, cy + py * s);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
        glow(ctx, x, cy, 70 * s, 70 * s, hsla(210, 80, 90, 0.5 * field * (1 - seg(u, 0.34, 0.42) * 0.6)), hsla(0, 70, 55, 0));
      }
      ctx.restore();
    },
  },

  // Psy: a giant eye opens in the air above the spot and stares down. A pink beam of thought pours out of it and
  // draws Psy into being below; the eye blinks shut once they are there.
  psy: {
    len: 1.7, hit: 0.56, shake: 2, wave: ["hsl(330 84% 66%)", "hsl(320 100% 88%)"],
    body: (u, s) => base(u < 0.56 ? "float" : settle(u, "flex", 0.72), {
      alpha: seg(u, 0.26, 0.56),
      dy: -14 * s * (1 - seg(u, 0.52, 0.62)),
      solid: "hsl(325 100% 84%)", solidA: 1 - seg(u, 0.56, 0.86),
    }),
    bursts: [
      { at: 0.56, n: 18, spd: 340, shape: "ring", a: "hsl(330 84% 66%)", b: "hsl(320 100% 88%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 16, spd: 300, shape: "star", a: "hsl(330 84% 72%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, ground, s, u, t }) => {
      const ey = y - 228 * s, ew = 64 * s;
      const lid = easeOut(seg(u, 0.04, 0.22)) * (1 - easeIn(seg(u, 0.6, 0.74)));
      ctx.save();
      // the beam of thought
      const beam = seg(u, 0.18, 0.26) * (1 - seg(u, 0.56, 0.7));
      if (beam > 0) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(0, ey, 0, ground);
        g.addColorStop(0, hsla(325, 100, 75, 0.5 * beam));
        g.addColorStop(1, hsla(325, 100, 70, 0.12 * beam));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - 12 * s, ey + 8 * s);
        ctx.lineTo(x + 12 * s, ey + 8 * s);
        ctx.lineTo(x + 60 * s, ground);
        ctx.lineTo(x - 60 * s, ground);
        ctx.closePath();
        ctx.fill();
        // rings of thought travelling down the beam
        ctx.strokeStyle = hsla(320, 100, 88, 0.6 * beam);
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 4; i++) {
          const p = (t * 1.4 + i / 4) % 1;
          const ry = lerp(ey + 10 * s, ground, p), rw = lerp(12, 60, p) * s;
          ctx.beginPath();
          ctx.ellipse(x, ry, rw, rw * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
      }
      if (lid > 0.02) {
        const eh = 26 * s * lid;
        const almond = () => {
          ctx.beginPath();
          ctx.moveTo(x - ew, ey);
          ctx.quadraticCurveTo(x, ey - eh * 2, x + ew, ey);
          ctx.quadraticCurveTo(x, ey + eh * 2, x - ew, ey);
          ctx.closePath();
        };
        almond();
        ctx.fillStyle = "hsl(320 60% 96%)";
        ctx.fill();
        ctx.save();
        almond();
        ctx.clip();
        const look = Math.sin(t * 2) * 6 * s * (1 - seg(u, 0.2, 0.3));
        ctx.fillStyle = "hsl(328 85% 62%)";
        ctx.beginPath();
        ctx.arc(x + look, ey + 3 * s * seg(u, 0.2, 0.3), 19 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "hsl(280 50% 12%)";
        ctx.beginPath();
        ctx.arc(x + look, ey + 3 * s * seg(u, 0.2, 0.3), (6 + 3 * Math.sin(t * 5)) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        almond();
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 3 * s;
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ey, ew * 1.5, eh * 2.4 + 10 * s, hsla(325, 100, 70, 0.35 * lid), hsla(325, 100, 60, 0));
      }
      ctx.restore();
    },
  },

  // Shift: a little blob of goo comes bouncing in from behind in three hops, changing colour every landing. On the
  // spot it stretches up tall and snaps into Shift, still wobbling.
  shift: {
    len: 1.7, hit: 0.56, shake: 4, wave: ["hsl(186 84% 50%)", "hsl(300 90% 70%)"],
    body: (u) => {
      const w = seg(u, 0.56, 0.82);
      const sy = 1 + 0.22 * Math.sin(w * Math.PI * 3) * (1 - w);
      return base(settle(u, "flex", 0.7), {
        alpha: seg(u, 0.54, 0.58), sy, sx: 2 - sy,
        solid: `hsl(${Math.round((u * 900) % 360)} 85% 62%)`, solidA: 1 - seg(u, 0.56, 0.8),
      });
    },
    bursts: [
      { at: 0.56, n: 30, spd: 420, shape: "dot", a: "hsl(186 84% 50%)", b: "hsl(300 90% 70%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 10, spd: 280, shape: "star", a: "hsl(46 100% 66%)", b: "hsl(180 100% 82%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, ground, s, u, face }) => {
      const R = 22 * s;
      const stops = [-300, -190, -90, 0];
      const hues = [186, 300, 46];
      ctx.save();
      // splats where it landed
      for (let j = 0; j < 3; j++) {
        const at = (j + 1) * 0.16;
        const k = seg(u, at, at + 0.02) * (1 - seg(u, at + 0.15, at + 0.5));
        if (k <= 0) continue;
        ctx.fillStyle = `hsl(${hues[j]} 80% 55% / ${0.55 * k})`;
        ctx.beginPath();
        ctx.ellipse(x + face * stops[j + 1] * s, ground + 2, 22 * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (u < 0.56) {
        let bx: number, by: number, rx: number, ry: number, hue: number;
        if (u < 0.48) {
          const j = Math.min(2, Math.floor(u / 0.16));
          const p = (u - j * 0.16) / 0.16;
          const sq = 1 - 0.35 * Math.max(0, 1 - Math.min(p, 1 - p) * 6);
          bx = x + face * lerp(stops[j], stops[j + 1], p) * s;
          ry = R * sq;
          rx = R * (2 - sq);
          by = ground - ry - Math.sin(p * Math.PI) * (90 - j * 18) * s;
          hue = hues[j];
        } else {
          const p = easeIn(seg(u, 0.48, 0.56));
          bx = x;
          rx = lerp(R, 12 * s, p);
          ry = lerp(R, 62 * s, p);
          by = ground - ry;
          hue = 46 + p * 140;
        }
        const g = ctx.createRadialGradient(bx - rx * 0.3, by - ry * 0.4, 0, bx, by, Math.max(rx, ry));
        g.addColorStop(0, `hsl(${hue} 90% 80%)`);
        g.addColorStop(1, `hsl(${hue} 80% 48%)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "hsl(250 32% 14%)";
        ctx.lineWidth = 2.5 * s;
        ctx.stroke();
        // two little eyes
        ctx.fillStyle = "hsl(250 32% 14%)";
        for (const e of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(bx + face * 5 * s + e * 6 * s, by - ry * 0.25, 2.6 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  },

  // Nova: stars blink on one by one in the air over the spot and join up into a constellation in her shape. It
  // flares bright, and she steps down out of it onto the floor.
  nova: {
    len: 1.8, hit: 0.6, shake: 5, wave: ["hsl(324 80% 74%)", "hsl(232 70% 64%)"],
    body: (u, s) => base(settle(u, "rise", 0.74), {
      alpha: seg(u, 0.56, 0.64),
      dy: -40 * s * (1 - easeOut(seg(u, 0.6, 0.74))),
      solid: "hsl(232 90% 90%)", solidA: 1 - seg(u, 0.6, 0.9),
    }),
    bursts: [
      { at: 0.6, n: 30, spd: 400, shape: "star", a: "hsl(324 85% 76%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 14, spd: 260, shape: "dot", a: "hsl(232 80% 66%)", b: "hsl(200 100% 86%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const k = 1 - seg(u, 0.6, 0.7);
      if (k <= 0) return;
      const oy = y - 40 * s, sc = 1.15 * s;
      const flare = seg(u, 0.5, 0.6);
      const at = (i: number) => 0.04 + i * 0.045;
      const pt = (i: number) => [x + NOVA_STARS[i][0] * sc, oy + NOVA_STARS[i][1] * sc] as const;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, oy - 55 * sc, 110 * s, 120 * s, hsla(240, 60, 30, 0.45 * seg(u, 0, 0.15) * k), hsla(240, 60, 20, 0));
      ctx.lineWidth = (1.6 + flare * 2) * s;
      for (const [a, b] of NOVA_LINES) {
        const p = seg(u, Math.max(at(a), at(b)), Math.max(at(a), at(b)) + 0.06);
        if (p <= 0) continue;
        const [ax, ay] = pt(a), [bx, by] = pt(b);
        ctx.strokeStyle = hsla(232, 90, 82, (0.55 + 0.45 * flare) * k);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(lerp(ax, bx, p), lerp(ay, by, p));
        ctx.stroke();
      }
      NOVA_STARS.forEach((_, i) => {
        const on = seg(u, at(i), at(i) + 0.03);
        if (on <= 0) return;
        const [px, py] = pt(i);
        const tw = 0.75 + 0.25 * Math.sin(t * 9 + i * 2);
        const r = (i === 0 ? 9 : 6) * s * (1 + flare * 0.6) * tw * (0.6 + 0.4 * on);
        glow(ctx, px, py, r * 2.2, r * 2.2, hsla(i % 2 ? 232 : 324, 90, 80, 0.6 * on * k), hsla(280, 90, 70, 0));
        twinkle(ctx, px, py, r, hsla(0, 0, 100, on * k));
      });
      ctx.restore();
    },
  },
  // ----- quest fighters -----
  // Parallax: a thin cut opens in the air, peels wide into a pane of open space, he steps out unfolding,
  // and the pane folds shut behind him into a spinning cube that snaps away.
  spatio: {
    len: 1.9, hit: 0.5, shake: 9, wave: ["hsl(188 100% 70%)", "hsl(250 70% 50%)"],
    body: (u, s) => base(u < 0.5 ? "guard" : settle(u, "flex", 0.7), {
      alpha: seg(u, 0.3, 0.46),
      sx: 0.1 + 0.9 * easeOut(seg(u, 0.32, 0.55)),
      dy: -(1 - easeOut(seg(u, 0.3, 0.55))) * 30 * s,
      solid: "hsl(188 100% 82%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.08, n: 14, spd: 180, shape: "shard", a: "hsl(188 100% 70%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 36, spd: 520, shape: "shard", a: "hsl(250 70% 60%)", b: "hsl(188 100% 80%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 14, spd: 300, shape: "ring", a: "hsl(188 100% 70%)", b: "hsl(270 90% 74%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 40, until: 0.45, spd: 0, shape: "spark", a: "hsl(188 100% 76%)", b: "hsl(260 90% 76%)", grav: 0, add: true, from: "body", dir: "in", spread: 120, life: 0.6 },
    back: ({ ctx, x, y, s, u, t }) => {
      const cy = y - 55 * s;
      // the cut, then the pane peeling open
      const cut = easeOut(seg(u, 0, 0.18));
      const open = easeOut(seg(u, 0.16, 0.42)) * (1 - easeInOut(seg(u, 0.6, 0.82)));
      if (cut <= 0) return;
      const h = 150 * s * cut;
      const w = 4 * s + 70 * s * open;
      ctx.save();
      ctx.fillStyle = "hsl(245 60% 5% / 0.92)";
      ctx.beginPath();
      ctx.moveTo(x, cy - h * 0.6);
      ctx.lineTo(x + w, cy - h * 0.3);
      ctx.lineTo(x + w * 0.8, cy + h * 0.5);
      ctx.lineTo(x, cy + h * 0.6);
      ctx.lineTo(x - w, cy + h * 0.3);
      ctx.lineTo(x - w * 0.8, cy - h * 0.5);
      ctx.closePath();
      ctx.fill();
      // stars seen through the opening
      for (let i = 0; i < 18; i++) {
        const sx = x + wob(i * 1.3) * w * 0.8, sy = cy + wob(i * 2.9 + 4) * h * 0.45;
        ctx.fillStyle = hsla(i % 3 ? 188 : 280, 100, 85, open * (0.5 + 0.5 * Math.abs(Math.sin(t * 4 + i))));
        ctx.fillRect(sx, sy, 2 * s, 2 * s);
      }
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = hsla(188, 100, 72, 0.9 * (open + 0.3 * cut));
      ctx.lineWidth = 2.5 * s;
      ctx.stroke();
      // the pane folding shut into a cube that spins off upward
      const fold = seg(u, 0.78, 1);
      if (fold > 0 && fold < 1) {
        const cs = 16 * s * (1 - fold), cx2 = x, cyy = cy - 60 * s * easeIn(fold);
        ctx.strokeStyle = hsla(188, 100, 75, 1 - fold);
        ctx.lineWidth = 2 * s;
        ctx.strokeRect(cx2 - cs, cyy - cs, cs * 2, cs * 2);
        ctx.strokeRect(cx2 - cs * 0.5 + cs * 0.4 * Math.sin(t * 9), cyy - cs * 1.4, cs * 2, cs * 2);
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u }) => {
      // a flash of a second cut across the first, the moment space gives way
      const k = seg(u, 0.44, 0.58);
      if (k <= 0 || k >= 1) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = hsla(0, 0, 100, 1 - k);
      ctx.lineWidth = 3 * s * (1 - k);
      ctx.beginPath();
      ctx.moveTo(x - 120 * s * k - 20 * s, y - 120 * s);
      ctx.lineTo(x + 120 * s * k + 20 * s, y + 4 * s);
      ctx.stroke();
      ctx.restore();
    },
  },

  // Hexizon: the screen glitches green, a skull blaster opens its jaw in the sky and fires straight down,
  // and he drops out of the beam in a burst of pixels, staff first, his flare eye lighting last.
  hexizon: {
    len: 1.9, hit: 0.56, shake: 11, wave: ["hsl(128 100% 55%)", "hsl(150 30% 6%)"],
    body: (u, s) => base(u < 0.5 ? "air" : settle(u, "land", 0.7), {
      alpha: u < 0.36 ? 0 : Math.floor(u * 60) % 3 === 0 && u < 0.56 ? 0.3 : 1,
      dy: u < 0.56 ? -(1 - easeIn(seg(u, 0.36, 0.56))) * 230 * s : 0,
      solid: "hsl(128 100% 60%)", solidA: 1 - seg(u, 0.56, 0.86),
    }),
    bursts: [
      { at: 0.1, n: 18, spd: 260, shape: "pixel", a: "hsl(128 100% 55%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "sky", dir: "out" },
      { at: 0.56, n: 40, spd: 560, shape: "pixel", a: "hsl(128 100% 55%)", b: "hsl(150 30% 8%)", grav: 400, add: false, from: "feet", dir: "up" },
      { at: 0.56, n: 16, spd: 360, shape: "dust", a: "hsl(45 25% 85%)", b: "hsl(128 100% 60%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 50, until: 0.56, spd: 160, shape: "pixel", a: "hsl(128 100% 55%)", b: "hsl(0 0% 100%)", grav: 600, add: true, from: "sky", dir: "out", spread: 40 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const top = ground - 330 * s;
      const skull = easeOut(seg(u, 0.08, 0.3)) * (1 - seg(u, 0.62, 0.8));
      const beam = seg(u, 0.3, 0.36) * (1 - seg(u, 0.56, 0.7));
      ctx.save();
      // glitch bars across the arena
      if (u < 0.6) {
        for (let i = 0; i < 5; i++) {
          if (Math.floor(t * 20 + i * 3) % 4) continue;
          ctx.fillStyle = hsla(128, 100, 50, 0.18);
          ctx.fillRect(x - 300 * s, top + wob(i + Math.floor(t * 20)) * 160 * s + 160 * s, 600 * s, 6 * s);
        }
      }
      // the beam
      if (beam > 0) {
        ctx.globalCompositeOperation = "lighter";
        const bw = 34 * s * beam * (1 + 0.1 * Math.sin(t * 50));
        const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
        g.addColorStop(0, hsla(190, 100, 70, 0));
        g.addColorStop(0.3, hsla(190, 100, 80, 0.8));
        g.addColorStop(0.5, hsla(0, 0, 100, 1));
        g.addColorStop(0.7, hsla(190, 100, 80, 0.8));
        g.addColorStop(1, hsla(190, 100, 70, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - bw, top + 20 * s, bw * 2, ground - top - 20 * s);
        ctx.globalCompositeOperation = "source-over";
      }
      // the skull blaster: long horse-like skull, jaw dropping open before it fires
      if (skull > 0.01) {
        const jaw = easeOut(seg(u, 0.22, 0.32)) * 14 * s;
        ctx.globalAlpha = skull;
        ctx.translate(x, top);
        ctx.scale(skull * s, skull * s);
        ctx.fillStyle = "hsl(45 25% 92%)";
        ctx.strokeStyle = "hsl(150 30% 6%)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-26, -30); ctx.quadraticCurveTo(0, -46, 26, -30); ctx.lineTo(18, 6); ctx.lineTo(-18, 6); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-16, 6 + jaw / s); ctx.lineTo(16, 6 + jaw / s); ctx.lineTo(10, 22 + jaw / s); ctx.lineTo(-10, 22 + jaw / s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // eye sockets, one lit green
        ctx.fillStyle = "hsl(150 30% 6%)";
        ctx.beginPath(); ctx.ellipse(-11, -16, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(11, -16, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "hsl(128 100% 60%)";
        ctx.beginPath(); ctx.arc(11, -16, 3 + Math.sin(t * 20), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u, t }) => {
      // the flare eye igniting once he has landed
      const k = seg(u, 0.72, 0.9);
      if (k <= 0 || k >= 1) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, y - 115 * s, 40 * s * k, 40 * s * k, hsla(128, 100, 60, 0.8 * (1 - k)), hsla(128, 100, 50, 0));
      ctx.strokeStyle = hsla(128, 100, 70, 1 - k);
      ctx.lineWidth = 2 * s;
      for (let i = 0; i < 6; i++) {
        const an = (i / 6) * Math.PI * 2 + t;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(an) * 10 * s, y - 115 * s + Math.sin(an) * 10 * s);
        ctx.lineTo(x + Math.cos(an) * (10 + 40 * k) * s, y - 115 * s + Math.sin(an) * (10 + 40 * k) * s);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Halflife: a warning glow builds under the floor, the ground cracks green, and he bursts up out of it in a
  // mushroom of radioactive light, smoking, his core the last thing to steady.
  gamma: {
    len: 1.9, hit: 0.5, shake: 13, wave: ["hsl(78 100% 56%)", "hsl(100 60% 20%)"],
    body: (u, s) => base(u < 0.5 ? "crouch" : settle(u, "flex", 0.72), {
      clip: u < 0.56,
      alpha: u < 0.38 ? 0 : 1,
      dy: u < 0.5 ? (1 - easeOut(seg(u, 0.38, 0.5))) * 110 * s : -Math.sin(seg(u, 0.5, 0.66) * Math.PI) * 26 * s,
      sx: u < 0.5 ? 1 : 1 + 0.12 * (1 - seg(u, 0.5, 0.7)), sy: u < 0.5 ? 1 : 1 - 0.1 * (1 - seg(u, 0.5, 0.7)),
      solid: "hsl(72 100% 70%)", solidA: 1 - seg(u, 0.5, 0.86),
    }),
    bursts: [
      { at: 0.5, n: 40, spd: 540, shape: "spark", a: "hsl(78 100% 56%)", b: "hsl(60 100% 80%)", grav: -60, add: true, from: "feet", dir: "up", spread: 0.9 },
      { at: 0.5, n: 22, spd: 300, shape: "chunk", a: "hsl(100 20% 22%)", b: "hsl(90 30% 40%)", grav: 1000, add: false, from: "feet", dir: "up" },
      { at: 0.56, n: 18, spd: 120, shape: "smoke", a: "hsl(100 40% 18%)", b: "hsl(80 60% 34%)", grav: -90, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 36, until: 0.5, spd: 140, shape: "spark", a: "hsl(78 100% 56%)", b: "hsl(60 100% 78%)", grav: -200, add: true, from: "feet", dir: "up", spread: 0.5, life: 0.7 },
    back: ({ ctx, x, ground, s, u, t }) => {
      ctx.save();
      // the glow building under the floor
      const warn = seg(u, 0, 0.45) * (1 - seg(u, 0.7, 0.95));
      if (warn > 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground, (60 + 40 * warn) * s, (14 + 6 * warn) * s, hsla(78, 100, 56, 0.7 * warn * (0.75 + 0.25 * Math.sin(t * 18))), hsla(78, 100, 50, 0));
      }
      // cracks running out along the floor
      const cr = easeOut(seg(u, 0.15, 0.5)) * (1 - seg(u, 0.8, 1));
      if (cr > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = hsla(72, 100, 66, 0.9 * cr);
        ctx.lineWidth = 2.4 * s;
        for (let i = 0; i < 6; i++) {
          const side = i % 2 ? 1 : -1, len = (50 + 30 * wob(i + 2)) * s * cr;
          jag(ctx, x, ground + 1, x + side * len, ground + 1 + wob(i * 5) * 4 * s, 4, 3 * s, i * 7);
          ctx.stroke();
        }
      }
      // the mushroom of light once he bursts out
      const m = seg(u, 0.48, 0.9);
      if (m > 0 && m < 1) {
        ctx.globalCompositeOperation = "lighter";
        const a = 1 - m;
        const stemH = 180 * s * easeOut(m);
        const g = ctx.createLinearGradient(0, ground, 0, ground - stemH);
        g.addColorStop(0, hsla(72, 100, 70, 0.7 * a));
        g.addColorStop(1, hsla(78, 100, 56, 0.1 * a));
        ctx.fillStyle = g;
        ctx.fillRect(x - 22 * s * (1 + m), ground - stemH, 44 * s * (1 + m), stemH);
        glow(ctx, x, ground - stemH, (50 + 70 * m) * s, (26 + 30 * m) * s, hsla(66, 100, 74, 0.75 * a), hsla(84, 100, 40, 0));
        ctx.strokeStyle = hsla(70, 100, 80, 0.8 * a);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, ground - 4 * s, (40 + 160 * m) * s, (6 + 14 * m) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u, t }) => {
      // the core igniting: three blades flick round once and settle
      const k = seg(u, 0.7, 0.95);
      if (k <= 0 || k >= 1) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cy = y - 70 * s;
      glow(ctx, x, cy, 46 * s * (1 - k * 0.5), 46 * s * (1 - k * 0.5), hsla(70, 100, 70, 0.7 * (1 - k)), hsla(78, 100, 50, 0));
      ctx.fillStyle = hsla(66, 100, 78, 1 - k);
      for (let i = 0; i < 3; i++) {
        const a0 = t * 8 + (i * Math.PI * 2) / 3, r = 30 * s * (1 - k * 0.6);
        ctx.beginPath(); ctx.moveTo(x, cy); ctx.arc(x, cy, r, a0, a0 + 0.8); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    },
  },

  // Redline: a red-gold streak laps the arena twice, carving a ring of fire into the floor, then stops dead on his
  // mark so hard the air cracks into a sonic boom, and his afterimages catch up with him one by one.
  velo: {
    len: 1.7, hit: 0.52, shake: 10, wave: ["hsl(44 100% 66%)", "hsl(356 80% 46%)"],
    body: (u, s) => base(u < 0.52 ? "air" : settle(u, "land", 0.7), {
      alpha: u < 0.46 ? 0 : 1,
      dx: u < 0.52 ? -(1 - easeOut(seg(u, 0.46, 0.52))) * 160 * s : 0,
      sx: u < 0.56 ? 1.25 - 0.25 * seg(u, 0.5, 0.56) : 1, sy: u < 0.56 ? 0.88 : 1,
      echo: u > 0.5 && u < 0.85 ? { spread: (1 - seg(u, 0.5, 0.85)) * 70 * s, alpha: 0.5 * (1 - seg(u, 0.5, 0.85)) } : undefined,
      solid: "hsl(44 100% 70%)", solidA: 1 - seg(u, 0.52, 0.78),
    }),
    bursts: [
      { at: 0.52, n: 30, spd: 620, shape: "spark", a: "hsl(44 100% 66%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.52, n: 24, spd: 520, shape: "dust", a: "hsl(30 30% 60%)", b: "hsl(40 40% 80%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.54, n: 12, spd: 360, shape: "ember", a: "hsl(14 100% 56%)", b: "hsl(48 100% 70%)", grav: -200, add: true, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, y, ground, s, u, t }) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the streak running laps: a bright head on an ellipse round the spot, with a fading tail
      const run = seg(u, 0, 0.5);
      if (run > 0 && run < 1) {
        const R = 170 * s, Ry = 34 * s, cy = ground - 26 * s;
        const head = easeIn(run) * Math.PI * 4;
        for (let i = 0; i < 18; i++) {
          const a = head - i * 0.12;
          if (a < 0) break;
          const px = x + Math.cos(a) * R * (1 - run * 0.6), py = cy + Math.sin(a) * Ry;
          glow(ctx, px, py - 30 * s, (16 - i * 0.7) * s, (40 - i * 1.5) * s, hsla(i < 3 ? 44 : 356, 100, i < 3 ? 70 : 54, 0.6 * (1 - i / 18)), hsla(356, 100, 50, 0));
        }
      }
      // the ring of fire left on the floor
      const ring = seg(u, 0.1, 0.5) * (1 - seg(u, 0.75, 1));
      if (ring > 0) {
        ctx.strokeStyle = hsla(24, 100, 58, 0.7 * ring);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, ground, 170 * s * (1 - seg(u, 0, 0.5) * 0.6), 18 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2, R = 170 * s * (1 - seg(u, 0, 0.5) * 0.6);
          ctx.fillStyle = hsla(40, 100, 64, ring * (0.4 + 0.6 * Math.abs(Math.sin(t * 14 + i))));
          ctx.fillRect(x + Math.cos(a) * R - 1.5 * s, ground + Math.sin(a) * 18 * s - 6 * s, 3 * s, 6 * s);
        }
      }
      // the sonic boom: a cone of rings bursting from where he stopped
      const boom = seg(u, 0.5, 0.8);
      if (boom > 0 && boom < 1) {
        for (let i = 0; i < 3; i++) {
          const k = Math.min(1, boom * (1 + i * 0.4));
          ctx.strokeStyle = hsla(0, 0, 100, (1 - k) * 0.8);
          ctx.lineWidth = 3 * s * (1 - k);
          ctx.beginPath();
          ctx.ellipse(x, y - 55 * s, (20 + 140 * k) * s, (50 + 70 * k) * s, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Liminal: two small doors open on either side, bits of matter pour out of both and stream to the middle, where
  // they click together into its body; a great ring door swings open behind it and shuts.
  portal: {
    len: 1.9, hit: 0.58, shake: 9, wave: ["hsl(318 100% 66%)", "hsl(176 100% 60%)"],
    body: (u, s) => base(u < 0.58 ? "float" : settle(u, "flex", 0.74), {
      alpha: seg(u, 0.3, 0.58),
      sx: 0.6 + 0.4 * easeOut(seg(u, 0.3, 0.6)), sy: 0.6 + 0.4 * easeOut(seg(u, 0.3, 0.6)),
      dy: -(1 - easeOut(seg(u, 0.3, 0.62))) * 20 * s,
      solid: "hsl(318 100% 80%)", solidA: 1 - seg(u, 0.55, 0.85),
    }),
    bursts: [
      { at: 0.58, n: 30, spd: 420, shape: "ring", a: "hsl(318 100% 66%)", b: "hsl(176 100% 70%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.58, n: 20, spd: 320, shape: "chunk", a: "hsl(285 40% 36%)", b: "hsl(176 100% 70%)", grav: 700, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 60, until: 0.56, spd: 0, shape: "chunk", a: "hsl(318 100% 66%)", b: "hsl(176 100% 70%)", grav: 0, add: false, from: "body", dir: "in", spread: 150, life: 0.5 },
    back: ({ ctx, x, y, s, u, t }) => {
      ctx.save();
      const cy = y - 55 * s;
      // the two side doors
      const side = easeOut(seg(u, 0, 0.18)) * (1 - easeIn(seg(u, 0.5, 0.66)));
      if (side > 0.01) {
        for (const sd of [-1, 1]) {
          const dx = x + sd * 130 * s, rx = 14 * s * side, ry = 46 * s * side;
          ctx.fillStyle = "hsl(270 50% 4% / 0.9)";
          ctx.beginPath(); ctx.ellipse(dx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = hsla(sd < 0 ? 318 : 176, 100, 66, side);
          ctx.lineWidth = 4 * s;
          ctx.beginPath(); ctx.ellipse(dx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          // matter streaming out toward the middle
          for (let i = 0; i < 8; i++) {
            const k = (t * 1.6 + i / 8) % 1;
            const mx = lerp(dx, x, k), my = cy + Math.sin(i * 2.7 + k * 5) * 30 * s * (1 - k);
            const z = 3.5 * s * (1 - k * 0.4);
            ctx.fillStyle = hsla(i % 2 ? 318 : 176, 100, 70, side * 0.9);
            ctx.fillRect(mx - z, my - z, z * 2, z * 2);
          }
          ctx.globalCompositeOperation = "source-over";
        }
      }
      // the great door behind, swinging open as it forms and shutting after
      const big = easeOut(seg(u, 0.36, 0.6)) * (1 - easeInOut(seg(u, 0.7, 0.95)));
      if (big > 0.01) {
        const rx = 50 * s * big, ry = 80 * s;
        ctx.fillStyle = "hsl(270 50% 4% / 0.85)";
        ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = hsla(i % 2 ? 318 : 176, 100, 80, big * (0.4 + 0.6 * Math.abs(Math.sin(t * 5 + i))));
          ctx.fillRect(x + wob(i * 1.7) * rx * 0.7, cy + wob(i * 3.1 + 2) * ry * 0.7, 2 * s, 2 * s);
        }
        ctx.strokeStyle = hsla(318, 100, 66, big);
        ctx.lineWidth = 5 * s;
        ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = hsla(176, 100, 66, big * 0.8);
        ctx.lineWidth = 2.5 * s;
        ctx.beginPath(); ctx.ellipse(x, cy, rx * 0.8, ry * 0.86, 0, t * 4, t * 4 + 4.4); ctx.stroke();
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u }) => {
      // the click: a bright keyhole flash where its face will be
      const k = seg(u, 0.56, 0.74);
      if (k <= 0 || k >= 1) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const hy = y - 112 * s;
      glow(ctx, x, hy, 44 * s * k + 6 * s, 44 * s * k + 6 * s, hsla(0, 0, 100, 0.9 * (1 - k)), hsla(318, 100, 66, 0));
      ctx.restore();
    },
  },

  // Overtone: four slow beats thump through the arena, each one a ring of sound closing on the spot and a row of
  // equalizer bars jumping higher, then the drop: a huge shockwave and he lands on the beat.
  sono: {
    len: 1.8, hit: 0.56, shake: 11, wave: ["hsl(36 100% 58%)", "hsl(48 100% 86%)"],
    body: (u, s) => base(u < 0.56 ? "air" : settle(u, "land", 0.72), {
      alpha: u < 0.5 ? 0 : 1,
      dy: u < 0.56 ? -(1 - easeIn(seg(u, 0.5, 0.56))) * 120 * s : 0,
      sx: u < 0.62 && u >= 0.56 ? 1.15 : 1, sy: u < 0.62 && u >= 0.56 ? 0.85 : 1,
      solid: "hsl(40 100% 70%)", solidA: 1 - seg(u, 0.56, 0.8),
    }),
    bursts: [
      { at: 0.56, n: 28, spd: 520, shape: "ring", a: "hsl(36 100% 58%)", b: "hsl(48 100% 86%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.56, n: 20, spd: 480, shape: "dust", a: "hsl(30 20% 50%)", b: "hsl(40 30% 76%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, ground, s, u }) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cy = y - 55 * s;
      // the build: one ring of sound closing in on each beat
      for (let i = 0; i < 4; i++) {
        const k = seg(u, i * 0.13, i * 0.13 + 0.13);
        if (k <= 0 || k >= 1) continue;
        const R = (220 - 170 * easeIn(k)) * s;
        ctx.strokeStyle = hsla(i % 2 ? 48 : 36, 100, i % 2 ? 86 : 58, 0.8 * (0.3 + 0.7 * k));
        ctx.lineWidth = (3 + i) * s;
        ctx.beginPath(); ctx.ellipse(x, cy, R, R * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // the drop: one huge ring blowing outward
      const drop = seg(u, 0.56, 0.9);
      if (drop > 0 && drop < 1) {
        ctx.strokeStyle = hsla(0, 0, 100, 0.9 * (1 - drop));
        ctx.lineWidth = 8 * s * (1 - drop);
        ctx.beginPath(); ctx.ellipse(x, cy, (30 + 260 * easeOut(drop)) * s, (24 + 120 * easeOut(drop)) * s, 0, 0, Math.PI * 2); ctx.stroke();
        glow(ctx, x, ground, 180 * s * easeOut(drop), 16 * s, hsla(36, 100, 60, 0.6 * (1 - drop)), hsla(36, 100, 60, 0));
      }
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      // equalizer bars on either side of the spot, jumping higher on every beat and dropping away after he lands
      const on = seg(u, 0, 0.08) * (1 - seg(u, 0.7, 0.95));
      if (on <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beat = Math.pow(Math.max(0, Math.sin(Math.min(u, 0.56) / 0.13 * Math.PI)), 2);
      const build = Math.min(1, u / 0.56);
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const bx = x + sd * (70 + i * 14) * s;
          const bh = (10 + 70 * build * (0.4 + 0.6 * beat) * (1 - i * 0.12) + 6 * Math.sin(t * 20 + i)) * s * on;
          ctx.fillStyle = hsla(i === 0 ? 48 : 36, 100, i === 0 ? 86 : 58, 0.75 * on);
          ctx.fillRect(bx - 4 * s, ground - bh, 8 * s, bh);
        }
      }
      ctx.restore();
    },
  },

  // Vellum: a single sheet of paper drifts down out of the sky, folds itself smaller and smaller into a crane that
  // circles the spot once, then unfolds all at once into Vellum in a burst of paper scraps.
  paper: {
    len: 1.9, hit: 0.62, shake: 6, wave: ["hsl(42 40% 92%)", "hsl(352 85% 56%)"],
    body: (u, s) => base(u < 0.62 ? "float" : settle(u, "flex", 0.76), {
      alpha: seg(u, 0.56, 0.64),
      sx: 0.5 + 0.5 * easeOut(seg(u, 0.56, 0.7)), sy: 0.5 + 0.5 * easeOut(seg(u, 0.56, 0.7)),
      solid: "hsl(42 50% 96%)", solidA: 1 - seg(u, 0.62, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 34, spd: 380, shape: "leaf", a: "hsl(42 40% 92%)", b: "hsl(42 50% 98%)", grav: 160, add: false, from: "body", dir: "out" },
      { at: 0.62, n: 10, spd: 300, shape: "leaf", a: "hsl(352 85% 56%)", b: "hsl(352 85% 66%)", grav: 160, add: false, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      ctx.save();
      const cy = y - 60 * s;
      // the sheet drifting down, rocking side to side like falling paper
      const fall = seg(u, 0, 0.3);
      if (fall < 1) {
        const px = x + Math.sin(fall * Math.PI * 3) * 40 * s, py = cy - (1 - easeOut(fall)) * 220 * s;
        const sz = 34 * s;
        ctx.translate(px, py);
        ctx.rotate(Math.sin(fall * Math.PI * 3) * 0.5);
        ctx.scale(1, 0.45 + 0.25 * Math.cos(fall * 12));
        ctx.fillStyle = "hsl(42 45% 93%)";
        ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
        ctx.strokeStyle = "hsl(352 85% 56%)";
        ctx.lineWidth = 2 * s;
        ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
        ctx.restore();
        return;
      }
      // folding: the square halves, then halves again, into a diamond
      const fold = seg(u, 0.3, 0.42);
      if (fold < 1) {
        const sz = 34 * s * (1 - 0.6 * easeInOut(fold));
        ctx.translate(x, cy);
        ctx.rotate(fold * Math.PI / 4);
        ctx.fillStyle = "hsl(42 45% 93%)";
        ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
        ctx.strokeStyle = "hsl(30 20% 60%)";
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath(); ctx.moveTo(-sz, -sz); ctx.lineTo(sz, sz); ctx.moveTo(sz, -sz); ctx.lineTo(-sz, sz); ctx.stroke();
        ctx.strokeStyle = "hsl(352 85% 56%)";
        ctx.lineWidth = 2 * s;
        ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
        ctx.restore();
        return;
      }
      // the crane: one loop round the spot, then a dive into the middle
      const fly = seg(u, 0.42, 0.62);
      if (fly < 1) {
        const a = fly * Math.PI * 2;
        const R = 70 * s * (1 - easeIn(fly));
        const cx = x + Math.cos(a) * R, cyy = cy + Math.sin(a) * R * 0.4;
        drawCrane(ctx, cx, cyy, 14 * s, a + Math.PI / 2, Math.sin(t * 16), "hsl(42 45% 95%)", "hsl(352 85% 56%)");
      }
      ctx.restore();
    },
  },

  // Facet: crystals punch up out of the floor in a tight cluster, grow taller and close over the spot, then the whole
  // cluster shatters outward and Facet is standing in the middle, still glassy for a moment.
  crys: {
    len: 1.8, hit: 0.6, shake: 9, wave: ["hsl(286 45% 66%)", "hsl(172 100% 76%)"],
    body: (u, s) => base(u < 0.6 ? "crouch" : settle(u, "guard", 0.78), {
      alpha: seg(u, 0.56, 0.62),
      solid: "hsl(286 60% 84%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.6, n: 36, spd: 460, shape: "shard", a: "hsl(286 50% 70%)", b: "hsl(172 100% 82%)", grav: 700, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 14, spd: 300, shape: "shard", a: "hsl(0 0% 100%)", b: "hsl(172 100% 88%)", grav: 500, add: true, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      if (u >= 0.6) return;
      ctx.save();
      const grow = easeOut(seg(u, 0.05, 0.52));
      // seven crystals of different heights leaning in over the spot
      for (let i = 0; i < 7; i++) {
        const k = (i - 3) / 3;
        const delay = Math.abs(k) * 0.18;
        const g = clamp((grow - delay) / (1 - delay), 0, 1);
        if (g <= 0) continue;
        const h = (110 - Math.abs(k) * 55) * s * g;
        const w = (13 - Math.abs(k) * 3) * s;
        const bx = x + k * 30 * s;
        ctx.save();
        ctx.translate(bx, ground);
        ctx.rotate(-k * 0.28);
        ctx.fillStyle = i % 2 ? "hsl(286 40% 58% / 0.92)" : "hsl(280 45% 46% / 0.92)";
        ctx.strokeStyle = "hsl(172 100% 80%)";
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-w, 0); ctx.lineTo(-w, -h + w); ctx.lineTo(0, -h); ctx.lineTo(w, -h + w); ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // a bright facet line down one face
        ctx.strokeStyle = hsla(0, 0, 100, 0.55 + 0.3 * Math.sin(t * 6 + i));
        ctx.beginPath(); ctx.moveTo(-w * 0.35, -4 * s); ctx.lineTo(-w * 0.35, -h + w * 1.2); ctx.stroke();
        ctx.restore();
      }
      // light building inside the cluster just before it breaks
      const charge = seg(u, 0.4, 0.6);
      if (charge > 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground - 50 * s, 70 * s * charge, 90 * s * charge, hsla(172, 100, 80, 0.7 * charge), hsla(286, 60, 60, 0));
      }
      ctx.restore();
    },
  },

  // Sirocco: a dust devil drifts in across the floor, spins tighter and taller on the spot, and when it stops the sand
  // pours off and Sirocco is left standing in it.
  sand: {
    len: 1.8, hit: 0.64, shake: 6, wave: ["hsl(36 55% 60%)", "hsl(20 100% 60%)"],
    body: (u, s) => base(u < 0.64 ? "float" : settle(u, "flex", 0.8), {
      alpha: seg(u, 0.5, 0.66),
      sx: 0.7 + 0.3 * easeOut(seg(u, 0.5, 0.7)),
      solid: "hsl(36 55% 62%)", solidA: 1 - seg(u, 0.64, 0.9),
    }),
    bursts: [
      { at: 0.64, n: 40, spd: 360, shape: "dust", a: "hsl(36 50% 60%)", b: "hsl(40 60% 74%)", grav: 500, add: false, from: "body", dir: "out" },
      { at: 0.64, n: 22, spd: 300, shape: "dust", a: "hsl(34 45% 52%)", b: "hsl(26 100% 64%)", grav: 200, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 40, until: 0.64, spd: 160, shape: "dust", a: "hsl(36 50% 62%)", b: "hsl(40 55% 76%)", grav: 120, add: false, from: "feet", dir: "up", life: 0.6 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const fade = 1 - seg(u, 0.6, 0.78);
      if (fade <= 0) return;
      ctx.save();
      // it comes in from the side, then holds still on the spot
      const cx = x + (1 - easeOut(seg(u, 0, 0.35))) * -260 * s;
      const tall = (60 + 90 * easeOut(seg(u, 0.2, 0.6))) * s;
      // the funnel: stacked rings of sand, narrow at the floor, wide at the top, each spinning
      for (let i = 0; i < 14; i++) {
        const k = i / 13;
        const ry = ground - k * tall;
        const rx = (8 + k * k * 46) * s;
        const sway = Math.sin(t * 5 + k * 4) * 6 * s * k;
        ctx.strokeStyle = hsla(36, 50, 62 - k * 10, (0.35 + 0.45 * (1 - k)) * fade);
        ctx.lineWidth = (3.2 - k * 1.6) * s;
        ctx.beginPath();
        const a0 = t * 14 + i;
        ctx.ellipse(cx + sway, ry, rx, rx * 0.22, 0, a0, a0 + Math.PI * 1.4);
        ctx.stroke();
      }
      // the low sun-coloured haze it drags with it
      glow(ctx, cx, ground - tall * 0.4, 70 * s, tall * 0.6, hsla(26, 100, 60, 0.22 * fade), hsla(26, 100, 60, 0));
      ctx.restore();
    },
  },

  // Past Riftmaker: a warm rift splits open down the air, edged in gold, he steps through it with his scarf
  // streaming after him, and it zips shut behind him in a scatter of stars.
  pastrift: {
    len: 1.8, hit: 0.5, shake: 8, wave: ["hsl(40 100% 62%)", "hsl(298 80% 66%)"],
    body: (u) => base(u < 0.5 ? "guard" : settle(u, "flex", 0.7), {
      alpha: seg(u, 0.32, 0.5),
      sx: 0.2 + 0.8 * easeOut(seg(u, 0.32, 0.58)),
      solid: "hsl(44 100% 80%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.5, n: 26, spd: 420, shape: "star", a: "hsl(40 100% 64%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.72, n: 18, spd: 360, shape: "shard", a: "hsl(298 80% 72%)", b: "hsl(44 100% 84%)", grav: 400, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 30, until: 0.5, spd: 0, shape: "star", a: "hsl(40 100% 66%)", b: "hsl(298 80% 78%)", grav: 0, add: true, from: "body", dir: "in", spread: 120, life: 0.6 },
    back: ({ ctx, x, y, s, u, t }) => {
      const w = 40 * s * easeOut(seg(u, 0.04, 0.32)) * (1 - easeIn(seg(u, 0.58, 0.74)));
      if (w < 0.5) return;
      const top = y - 180 * s, bot = y + 2;
      ctx.save();
      // the rift: a lens of a bright dawn sky, still warm, before anything went wrong
      ctx.beginPath();
      ctx.moveTo(x, top);
      for (let i = 1; i < 12; i++) {
        const k = i / 12;
        ctx.lineTo(x - w * Math.sin(k * Math.PI) + wob(i * 1.7) * 5 * s, top + (bot - top) * k);
      }
      ctx.lineTo(x, bot);
      for (let i = 11; i >= 1; i--) {
        const k = i / 12;
        ctx.lineTo(x + w * Math.sin(k * Math.PI) + wob(i * 2.9) * 5 * s, top + (bot - top) * k);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, "hsl(280 60% 30%)");
      g.addColorStop(0.55, "hsl(320 70% 52%)");
      g.addColorStop(1, "hsl(38 100% 60%)");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowColor = "hsl(40 100% 60%)";
      ctx.shadowBlur = 16 * s;
      ctx.strokeStyle = "hsl(44 100% 78%)";
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "hsl(0 0% 100% / 0.85)";
      for (let i = 0; i < 12; i++) {
        const k = (i * 0.41 + t * 0.2) % 1;
        ctx.fillRect(x + wob(i * 4.3) * w * 0.5, top + (bot - top) * k, 2 * s, 2 * s);
      }
      ctx.restore();
    },
  },

  // Argent: beads of mercury roll in from both sides and run together into one silver puddle, the puddle swells upward
  // into a body of liquid chrome, and the shine runs off it as Argent sets.
  merc: {
    len: 1.8, hit: 0.56, shake: 6, wave: ["hsl(210 12% 80%)", "hsl(196 100% 72%)"],
    body: (u) => base(u < 0.56 ? "crouch" : settle(u, "flex", 0.76), {
      alpha: seg(u, 0.3, 0.42),
      sy: u < 0.56 ? 0.1 + 0.9 * easeOut(seg(u, 0.3, 0.56)) : 1,
      sx: u < 0.56 ? 1.5 - 0.5 * easeOut(seg(u, 0.3, 0.56)) : 1,
      solid: "hsl(210 14% 82%)", solidA: 1 - seg(u, 0.56, 0.9),
    }),
    bursts: [
      { at: 0.56, n: 28, spd: 380, shape: "drop", a: "hsl(210 12% 78%)", b: "hsl(0 0% 100%)", grav: 900, add: false, from: "body", dir: "out" },
      { at: 0.56, n: 16, spd: 260, shape: "spark", a: "hsl(196 100% 72%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      const fade = 1 - seg(u, 0.6, 0.8);
      if (fade <= 0) return;
      ctx.save();
      // the beads rolling in from both sides, meeting in the middle
      const roll = easeInOut(seg(u, 0, 0.3));
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1;
        const start = (120 + (i >> 1) * 36) * s;
        const bx = x + side * start * (1 - roll);
        const r = (3 + (i % 3)) * s;
        const g = ctx.createRadialGradient(bx - r * 0.3, ground - r * 1.3, 0, bx, ground - r, r);
        g.addColorStop(0, `hsl(0 0% 100% / ${fade})`);
        g.addColorStop(1, `hsl(212 10% 58% / ${fade})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, ground - r, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // the puddle they make, spreading, then drawn up into the body
      const spread = easeOut(seg(u, 0.18, 0.34)) * (1 - 0.6 * seg(u, 0.36, 0.6));
      if (spread > 0) {
        const rx = 46 * s * spread;
        const g = ctx.createLinearGradient(x - rx, ground, x + rx, ground);
        g.addColorStop(0, hsla(212, 10, 52, 0.9 * fade));
        g.addColorStop(0.45 + Math.sin(t * 3) * 0.1, hsla(0, 0, 100, 0.95 * fade));
        g.addColorStop(1, hsla(212, 10, 48, 0.9 * fade));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, ground, rx, rx * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        glow(ctx, x, ground, rx * 1.3, rx * 0.4, hsla(196, 100, 72, 0.25 * fade), hsla(196, 100, 72, 0));
      }
      ctx.restore();
    },
  },

  // Crucible: an alchemy circle draws itself on the floor one ring and symbol at a time, flares gold, and Crucible
  // rises out of the light as a statue of gold that warms into a living fighter.
  alch: {
    len: 1.9, hit: 0.58, shake: 7, wave: ["hsl(44 90% 60%)", "hsl(14 100% 62%)"],
    body: (u) => base(u < 0.58 ? "rise" : settle(u, "flex", 0.78), {
      dy: u < 0.58 ? (1 - easeOut(seg(u, 0.4, 0.58))) * 80 : 0,
      alpha: seg(u, 0.4, 0.5),
      clip: u < 0.6,
      solid: "hsl(44 90% 58%)", solidA: 1 - seg(u, 0.6, 0.92),
    }),
    bursts: [
      { at: 0.58, n: 32, spd: 380, shape: "spark", a: "hsl(44 100% 62%)", b: "hsl(50 100% 86%)", grav: 260, add: true, from: "feet", dir: "up" },
      { at: 0.58, n: 14, spd: 300, shape: "chunk", a: "hsl(218 8% 36%)", b: "hsl(44 90% 60%)", grav: 900, add: false, from: "feet", dir: "out" },
    ],
    trickle: { rate: 26, until: 0.58, spd: 140, shape: "spark", a: "hsl(44 100% 62%)", b: "hsl(14 100% 66%)", grav: -60, add: true, from: "feet", dir: "up", life: 0.6 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const draw = easeOut(seg(u, 0, 0.4));
      const fade = 1 - seg(u, 0.66, 0.86);
      if (draw <= 0 || fade <= 0) return;
      ctx.save();
      ctx.translate(x, ground);
      ctx.scale(1, 0.24);
      const flare = 1 + 1.4 * seg(u, 0.44, 0.58) * (1 - seg(u, 0.58, 0.7));
      ctx.shadowColor = "hsl(40 100% 60%)";
      ctx.shadowBlur = 12 * s * flare;
      ctx.strokeStyle = hsla(44, 100, 64, Math.min(1, 0.8 * flare) * fade);
      // two rings drawn round like a compass
      for (const [r, w] of [[70, 2.6], [56, 1.6]] as const) {
        ctx.lineWidth = w * s * 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw);
        ctx.stroke();
      }
      // a triangle and a square inside them, turning slowly
      const turn = t * 0.6;
      for (const sides of [3, 4]) {
        if (draw < 0.5) break;
        ctx.lineWidth = 1.6 * s * 2.4;
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const a = turn * (sides === 3 ? 1 : -1) + (i / sides) * Math.PI * 2;
          const px = Math.cos(a) * 54 * s, py = Math.sin(a) * 54 * s;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.globalAlpha = seg(draw, 0.5, 1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // small marks round the outer ring
      ctx.fillStyle = hsla(44, 100, 72, fade * seg(draw, 0.7, 1));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - turn;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 63 * s, Math.sin(a) * 63 * s, 3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // the column of light it raises
      const col = seg(u, 0.4, 0.58) * (1 - seg(u, 0.62, 0.8));
      if (col > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground - 60 * s, 34 * s, 110 * s, hsla(46, 100, 70, 0.5 * col), hsla(30, 100, 60, 0));
        ctx.restore();
      }
    },
  },

  // Nadir: a thin beam of gold comes straight down out of the sky, his father's light, and a beam of dusk rises out of
  // the floor to meet it. Where they touch, the light goes white and Nadir is there, hanging in the air, before he sinks
  // the last of the way down and lands without a sound.
  nadir: {
    len: 1.8, hit: 0.5, shake: 5, wave: ["hsl(46 92% 72%)", "hsl(248 40% 46%)"],
    body: (u, s) => base(u < 0.74 ? "float" : settle(u, "land", 0.8), {
      dy: u < 0.74 ? -(1 - easeInOut(seg(u, 0.5, 0.74))) * 54 * s : 0,
      alpha: seg(u, 0.47, 0.53),
      solid: "hsl(48 60% 94%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.5, n: 26, spd: 320, shape: "ring", a: "hsl(46 92% 72%)", b: "hsl(48 60% 94%)", grav: -40, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 16, spd: 240, shape: "star", a: "hsl(248 40% 56%)", b: "hsl(46 92% 80%)", grav: -120, add: true, from: "body", dir: "up" },
    ],
    trickle: { rate: 18, until: 0.5, spd: 90, shape: "dot", a: "hsl(46 92% 72%)", b: "hsl(248 50% 70%)", grav: -80, add: true, from: "feet", dir: "up", life: 0.7 },
    back: ({ ctx, x, ground, s, u }) => {
      const fade = 1 - seg(u, 0.52, 0.72);
      if (fade <= 0) return;
      const meet = ground - 60 * s;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // gold from above, reaching down to where they meet
      const down = easeOut(seg(u, 0, 0.45)), top = -40;
      const yDown = top + (meet - top) * down;
      let g = ctx.createLinearGradient(0, top, 0, yDown);
      g.addColorStop(0, hsla(46, 92, 72, 0));
      g.addColorStop(1, hsla(46, 92, 76, 0.75 * fade));
      ctx.fillStyle = g;
      ctx.fillRect(x - 5 * s, top, 10 * s, yDown - top);
      // dusk from the floor, rising to meet it
      const up = easeOut(seg(u, 0.12, 0.45)), yUp = ground - (ground - meet) * up;
      g = ctx.createLinearGradient(0, ground, 0, yUp);
      g.addColorStop(0, hsla(248, 50, 50, 0.1 * fade));
      g.addColorStop(1, hsla(248, 60, 70, 0.7 * fade));
      ctx.fillStyle = g;
      ctx.fillRect(x - 5 * s, yUp, 10 * s, ground - yUp);
      // the flash where they touch
      const f = seg(u, 0.4, 0.5) * (1 - seg(u, 0.5, 0.66));
      if (f > 0) glow(ctx, x, meet, 46 * s, 46 * s, hsla(48, 80, 94, 0.8 * f), hsla(46, 92, 72, 0));
      ctx.restore();
    },
  },

  // Volta: a small star streaks down out of the sky, slams into the spot in a flash of plasma, and Volta is crouched
  // in the scorch mark, still white-hot, before springing up grinning.
  plasma: {
    len: 1.7, hit: 0.48, shake: 10, wave: ["hsl(322 90% 64%)", "hsl(190 100% 70%)"],
    body: (u, s) => base(u < 0.48 ? "air" : settle(u, "land", 0.7), {
      alpha: seg(u, 0.46, 0.5),
      sy: u < 0.62 ? 0.85 + 0.15 * easeOut(seg(u, 0.48, 0.62)) : 1,
      solid: "hsl(0 0% 100%)", solidA: 1 - seg(u, 0.5, 0.82),
    }),
    bursts: [
      { at: 0.48, n: 40, spd: 520, shape: "spark", a: "hsl(322 90% 66%)", b: "hsl(190 100% 80%)", grav: 200, add: true, from: "feet", dir: "out" },
      { at: 0.48, n: 20, spd: 380, shape: "bolt", a: "hsl(190 100% 70%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (u < 0.48) {
        // the falling star and its tail
        const k = easeIn(seg(u, 0, 0.48));
        const sx = lerp(x - 240 * s, x, k), sy = lerp(ground - 380 * s, ground - 14 * s, k);
        for (let i = 6; i >= 0; i--) {
          const b = Math.max(0, k - i * 0.04);
          const tx = lerp(x - 240 * s, x, b), ty = lerp(ground - 380 * s, ground - 14 * s, b);
          glow(ctx, tx, ty, (14 - i * 1.6) * s, (14 - i * 1.6) * s, hsla(322, 90, 66, 0.55 - i * 0.07), hsla(322, 90, 66, 0));
        }
        glow(ctx, sx, sy, 20 * s, 20 * s, hsla(0, 0, 100, 0.95), hsla(190, 100, 70, 0));
      } else {
        // the scorch: a flash, then arcs of plasma crawling over the floor
        const f = 1 - seg(u, 0.48, 0.85);
        glow(ctx, x, ground - 20 * s, 120 * s * (1.2 - f * 0.2), 70 * s, hsla(322, 90, 70, 0.6 * f), hsla(190, 100, 70, 0));
        ctx.strokeStyle = hsla(190, 100, 76, 0.85 * f);
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI + wob(i + Math.floor(t * 14)) * 0.3;
          jag(ctx, x, ground - 4 * s, x + Math.cos(a) * 80 * s, ground - Math.sin(a) * 30 * s, 5, 8 * s, i + Math.floor(t * 20));
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Turbo: a blue streak tears in along the floor, Turbo skids to a stop on the spot in a spray of sparks and a ring of
  // chaos energy, and stands up with the scarf still flying.
  chaos: {
    len: 1.6, hit: 0.44, shake: 8, wave: ["hsl(218 90% 60%)", "hsl(28 100% 62%)"],
    body: (u, s) => base(u < 0.44 ? "air" : settle(u, "land", 0.66), {
      alpha: u < 0.3 ? 0 : 1,
      dx: u < 0.44 ? -(1 - easeOut(seg(u, 0.3, 0.44))) * 280 * s : 0,
      dy: u < 0.44 ? -10 * s * (1 - seg(u, 0.3, 0.44)) : 0,
      sx: u < 0.52 ? 1.3 - 0.3 * seg(u, 0.44, 0.52) : 1, sy: u < 0.52 ? 0.86 : 1,
      echo: u > 0.3 && u < 0.7 ? { spread: (1 - seg(u, 0.3, 0.7)) * 60 * s, alpha: 0.45 * (1 - seg(u, 0.3, 0.7)) } : undefined,
      solid: "hsl(215 100% 70%)", solidA: 1 - seg(u, 0.44, 0.7),
    }),
    bursts: [
      { at: 0.44, n: 30, spd: 560, shape: "spark", a: "hsl(28 100% 62%)", b: "hsl(48 100% 80%)", grav: 260, add: true, from: "feet", dir: "flat" },
      { at: 0.44, n: 18, spd: 380, shape: "star", a: "hsl(218 100% 70%)", b: "hsl(0 0% 100%)", grav: -40, add: true, from: "body", dir: "out" },
      { at: 0.46, n: 16, spd: 300, shape: "dust", a: "hsl(30 20% 60%)", b: "hsl(40 25% 80%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the streak: a bright head racing in along the floor with a long blue tail
      const run = seg(u, 0.04, 0.44);
      if (run > 0 && u < 0.5) {
        const hx = lerp(x - 700 * s, x, easeOut(run));
        const tail = 240 * s * (1 - seg(u, 0.44, 0.5));
        for (let i = 0; i < 10; i++) {
          const k = i / 10;
          glow(ctx, hx - k * tail, ground - 36 * s, (26 - i * 1.6) * s, (34 - i * 2.4) * s, hsla(i < 2 ? 0 : 218, i < 2 ? 0 : 100, i < 2 ? 100 : 62, 0.55 * (1 - k)), hsla(218, 100, 55, 0));
        }
        // a thin orange line where the scarf streams behind
        ctx.strokeStyle = hsla(28, 100, 62, 0.8);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(hx - 6 * s, ground - 54 * s);
        for (let i = 1; i <= 8; i++) ctx.lineTo(hx - (i / 8) * tail * 0.8, ground - 54 * s + Math.sin(t * 20 + i) * 5 * s);
        ctx.stroke();
      }
      // the skid marks and the ring of chaos energy left where he stopped
      const mark = seg(u, 0.42, 0.5) * (1 - seg(u, 0.75, 1));
      if (mark > 0) {
        ctx.strokeStyle = hsla(28, 100, 62, 0.7 * mark);
        ctx.lineWidth = 2 * s;
        for (const dy of [-1, 2]) {
          ctx.beginPath();
          ctx.moveTo(x - 140 * s, ground + dy * s);
          ctx.lineTo(x, ground + dy * s);
          ctx.stroke();
        }
        const ring = seg(u, 0.44, 0.8);
        ctx.strokeStyle = hsla(218, 100, 74, 0.8 * mark);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, ground - 2 * s, (30 + ring * 120) * s, (6 + ring * 18) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Briar: a seed drops and lands on the spot, vines spiral up out of it into a tall closed bud, and the bud opens
  // petal by petal with Briar standing in the middle.
  flora: {
    len: 1.8, hit: 0.62, shake: 6, wave: ["hsl(118 50% 50%)", "hsl(330 100% 74%)"],
    body: (u, s) => base(u < 0.62 ? "crouch" : settle(u, "rise", 0.78), {
      alpha: seg(u, 0.58, 0.66),
      solid: "hsl(118 50% 60%)", solidA: 1 - seg(u, 0.62, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 30, spd: 320, shape: "petal", a: "hsl(330 100% 74%)", b: "hsl(345 100% 86%)", grav: 120, add: false, from: "body", dir: "out" },
      { at: 0.62, n: 20, spd: 260, shape: "leaf", a: "hsl(118 50% 46%)", b: "hsl(90 70% 62%)", grav: 160, add: false, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, ground, s, u, t }) => {
      ctx.save();
      // the seed falling onto the spot
      if (u < 0.14) {
        const k = easeIn(seg(u, 0, 0.14));
        ctx.fillStyle = "hsl(30 45% 36%)";
        ctx.beginPath();
        ctx.ellipse(x, lerp(ground - 200 * s, ground - 3 * s, k), 3.5 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const grow = easeOut(seg(u, 0.12, 0.56));
      const open = easeOut(seg(u, 0.58, 0.8));
      const fade = 1 - seg(u, 0.78, 0.98);
      if (grow > 0 && fade > 0) {
        const tall = 120 * s * grow;
        // two vines winding round each other up to the bud
        for (let v = 0; v < 2; v++) {
          ctx.strokeStyle = hsla(118, 46, v ? 34 : 42, 0.95 * fade);
          ctx.lineWidth = (5 - v) * s;
          ctx.beginPath();
          for (let i = 0; i <= 20; i++) {
            const k = i / 20;
            const px = x + Math.sin(k * 9 + v * Math.PI + t * 1.5) * 22 * s * (1 - k * 0.4) * (1 - open);
            const py = ground - k * tall;
            if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
        // the bud: five petals closed into a point, falling open outward
        const by = ground - tall * 0.55;
        for (let i = 0; i < 5; i++) {
          const side = (i - 2) / 2;
          const ang = -Math.PI / 2 + side * (0.25 + open * 1.1);
          const len = 70 * s * grow;
          ctx.save();
          ctx.translate(x + side * 10 * s, ground - 8 * s);
          ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = hsla(330, 90, i % 2 ? 66 : 72, 0.92 * fade);
          ctx.strokeStyle = hsla(345, 100, 86, 0.8 * fade);
          ctx.lineWidth = 1.2 * s;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-18 * s, -len * 0.5, 0, -len);
          ctx.quadraticCurveTo(18 * s, -len * 0.5, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // a warm glow inside the bud just before it opens
        const charge = seg(u, 0.42, 0.62) * fade;
        if (charge > 0) {
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, x, by, 50 * s * charge, 70 * s * charge, hsla(52, 100, 74, 0.6 * charge), hsla(330, 100, 70, 0));
        }
      }
      ctx.restore();
    },
  },

});

// ---------- the 7 Advanced Generation fighters: bespoke upgraded entrances ----------
const ADV_INTROS: Record<AdvPower, IntroSpec> = {
  // Blaze: a black-crimson hellfire vortex tears open beneath a blazing emerald pillar; fiery chains snap outward.
  blaze: {
    len: 1.6, hit: 0.48, shake: 9, wave: ["hsl(352 90% 42%)", "hsl(132 100% 60%)"],
    body: (u, s) => base(u < 0.48 ? "air" : settle(u, "land", 0.68), {
      dy: u < 0.48 ? -240 * s * (1 - easeIn(seg(u, 0.14, 0.48))) : 0,
      alpha: seg(u, 0.14, 0.34),
      solid: "hsl(132 100% 62%)",
      solidA: 1 - seg(u, 0.48, 0.78),
    }),
    bursts: [
      { at: 0.12, n: 16, spd: 240, shape: "ember", a: "hsl(352 92% 40%)", b: "hsl(132 100% 60%)", grav: -240, add: true, from: "feet", dir: "up" },
      { at: 0.48, n: 42, spd: 640, shape: "ember", a: "hsl(352 92% 44%)", b: "hsl(132 100% 62%)", grav: -140, add: true, from: "body", dir: "out" },
      { at: 0.48, n: 18, spd: 420, shape: "dot", a: "hsl(132 100% 58%)", b: "hsl(352 95% 55%)", grav: -200, add: true, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 52, until: 0.82, spd: 280, shape: "ember", a: "hsl(352 90% 42%)", b: "hsl(132 100% 60%)", grav: -320, add: true, from: "feet", dir: "up", spread: 38 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const grow = easeOut(seg(u, 0, 0.35));
      const fade = 1 - seg(u, 0.54, 0.94);
      if (grow <= 0 || fade <= 0) return;
      const h = 320 * s * grow;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, ground + 2 * s, 96 * s * grow, 18 * s, hsla(352, 92, 42, 0.8 * fade), hsla(352, 90, 30, 0));
      // Outer crimson-black hellfire spire + inner emerald flame core
      for (const [w, hue, l] of [[50, 352, 42], [26, 132, 56]] as const) {
        const ww = w * s * (0.5 + 0.5 * fade);
        ctx.beginPath();
        ctx.moveTo(x - ww, ground);
        for (let i = 1; i <= 7; i++) {
          const yy = ground - (h * i) / 7;
          ctx.lineTo(x - ww * (1 - (i / 7) * 0.72) + Math.sin(t * 24 + i * 2) * 7 * s, yy);
        }
        ctx.lineTo(x, ground - h * 1.1);
        for (let i = 7; i >= 1; i--) {
          const yy = ground - (h * i) / 7;
          ctx.lineTo(x + ww * (1 - (i / 7) * 0.72) + Math.sin(t * 20 + i * 1.9) * 7 * s, yy);
        }
        ctx.closePath();
        ctx.fillStyle = hsla(hue, 96, l, 0.82 * fade);
        ctx.fill();
      }
      // Four hellfire chains snapping outward on impact
      if (u > 0.42) {
        const ck = easeOut(seg(u, 0.42, 0.65)) * fade;
        ctx.strokeStyle = hsla(132, 100, 62, 0.9 * ck);
        ctx.lineWidth = 2.6 * s;
        for (const dir of [-1, 1]) {
          jag(ctx, x, ground - 36 * s, x + dir * 130 * s * ck, ground - (72 + dir * 18) * s, 6, 8 * s, dir * 4 + t * 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Rime: twin crossed glacier blades slam from the sky, freeze the floor into a star, and shatter into a blizzard.
  rime: {
    len: 1.55, hit: 0.5, shake: 8, wave: ["hsl(198 86% 58%)", "hsl(184 100% 94%)"],
    body: (u, s) => base(u < 0.5 ? "guard" : settle(u, "flex", 0.74), {
      dx: u < 0.5 ? -56 * s * (1 - easeOut(seg(u, 0.16, 0.5))) : 0,
      alpha: seg(u, 0.14, 0.36),
      solid: "hsl(186 100% 90%)",
      solidA: u < 0.5 ? 0.55 : 0,
    }),
    bursts: [
      { at: 0.2, n: 14, spd: 200, shape: "flake", a: "hsl(198 86% 64%)", b: "hsl(186 100% 94%)", grav: 60, add: false, from: "sky", dir: "up" },
      { at: 0.5, n: 44, spd: 620, shape: "shard", a: "hsl(198 86% 58%)", b: "hsl(184 100% 94%)", grav: 620, add: true, from: "body", dir: "out" },
      { at: 0.5, n: 20, spd: 320, shape: "flake", a: "hsl(196 90% 78%)", b: "hsl(0 0% 100%)", grav: 40, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 38, until: 0.85, spd: 180, shape: "flake", a: "hsl(198 88% 72%)", b: "hsl(186 100% 96%)", grav: 80, add: false, from: "body", dir: "out", spread: 48 },
    front: ({ ctx, x, ground, s, u }) => {
      const drop = easeIn(seg(u, 0.08, 0.44));
      const fade = 1 - seg(u, 0.5, 0.82);
      if (drop <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const dir of [-1, 1]) {
        const tipX = x + dir * (16 - drop * 16) * s;
        const tipY = lerp(ground - 260 * s, ground, drop);
        const baseX = tipX - dir * 48 * s;
        const baseY = tipY - 120 * s;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(baseX - dir * 10 * s, baseY + 18 * s);
        ctx.lineTo(baseX + dir * 8 * s, baseY);
        ctx.closePath();
        ctx.fillStyle = hsla(196, 92, 74, 0.78 * fade);
        ctx.strokeStyle = hsla(184, 100, 96, 0.95 * fade);
        ctx.lineWidth = 2.2 * s;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Volt: three sky-to-ground railgun bolts triangulate the spot, collapsing into a golden-cyan overload ring.
  volt: {
    len: 1.45, hit: 0.46, shake: 9, wave: ["hsl(52 100% 56%)", "hsl(196 100% 76%)"],
    body: (u) => base(u < 0.46 ? "crouch" : settle(u, "flex", 0.68), {
      alpha: seg(u, 0.34, 0.46),
      echo: u < 0.76 ? { spread: (1 - seg(u, 0.38, 0.76)) * 64, alpha: 0.65 * (1 - seg(u, 0.46, 0.78)) } : undefined,
      solid: "hsl(196 100% 80%)",
      solidA: 1 - seg(u, 0.46, 0.7),
    }),
    bursts: [
      { at: 0.16, n: 16, spd: 460, shape: "spark", a: "hsl(196 100% 66%)", b: "hsl(52 100% 70%)", grav: 0, add: true, from: "feet", dir: "up" },
      { at: 0.46, n: 46, spd: 720, shape: "spark", a: "hsl(52 100% 56%)", b: "hsl(196 100% 80%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 48, until: 0.78, spd: 340, shape: "spark", a: "hsl(52 100% 58%)", b: "hsl(196 100% 78%)", grav: 0, add: true, from: "body", dir: "out", spread: 34 },
    front: ({ ctx, x, ground, s, u, t }) => {
      const k = seg(u, 0.06, 0.48);
      const fade = 1 - seg(u, 0.48, 0.76);
      if (k <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const [ox, hue] of [[-70, 196], [0, 52], [70, 196]] as const) {
        const sx = x + ox * s * (1 - easeIn(k));
        ctx.strokeStyle = hsla(hue, 100, 68, 0.9 * fade);
        ctx.lineWidth = (hue === 52 ? 4.5 : 2.8) * s;
        jag(ctx, sx, ground - 380 * s, x + ox * 0.25 * s * (1 - k), ground, 9, 14 * s, t * 28 + ox);
        ctx.stroke();
      }
      glow(ctx, x, ground - 40 * s, 85 * s * fade, 85 * s * fade, hsla(52, 100, 74, 0.75 * fade), hsla(196, 100, 64, 0));
      ctx.restore();
    },
  },

  // Tide: a spiraling ocean waterspout erupts from a foaming whirlpool and parts into twin cresting waves.
  tide: {
    len: 1.55, hit: 0.5, shake: 7, wave: ["hsl(208 86% 50%)", "hsl(176 94% 74%)"],
    body: (u, s) => base(u < 0.5 ? "float" : settle(u, "rise", 0.72), {
      dy: u < 0.5 ? 58 * s * (1 - easeOut(seg(u, 0.14, 0.5))) : 0,
      alpha: seg(u, 0.14, 0.36),
      clip: u < 0.46,
      solid: "hsl(176 94% 74%)",
      solidA: 1 - seg(u, 0.44, 0.72),
    }),
    bursts: [
      { at: 0.14, n: 18, spd: 280, shape: "drop", a: "hsl(208 86% 50%)", b: "hsl(176 94% 76%)", grav: 520, add: false, from: "feet", dir: "up" },
      { at: 0.5, n: 40, spd: 560, shape: "drop", a: "hsl(208 86% 52%)", b: "hsl(176 96% 80%)", grav: 560, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 40, until: 0.8, spd: 220, shape: "drop", a: "hsl(204 88% 54%)", b: "hsl(176 94% 78%)", grav: 480, add: false, from: "feet", dir: "up", spread: 36 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const grow = easeOut(seg(u, 0, 0.38));
      const fade = 1 - seg(u, 0.54, 0.92);
      if (grow <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const h = 230 * s * grow;
      for (let i = 0; i < 6; i++) {
        const k = i / 5;
        const yy = ground - k * h;
        const rx = (22 + k * 42) * s * (0.6 + 0.4 * fade);
        ctx.strokeStyle = hsla(i % 2 ? 176 : 208, 92, i % 2 ? 74 : 54, 0.85 * fade);
        ctx.lineWidth = (4.5 - k * 1.5) * s;
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 9 + i) * 6 * s, yy, rx, rx * 0.24, 0, t * 6 + i, t * 6 + i + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Quake: glowing amber fissures split the floor; giant tectonic slabs heave upward as Quake drops like a meteor.
  quake: {
    len: 1.6, hit: 0.48, shake: 12, wave: ["hsl(28 60% 42%)", "hsl(38 100% 64%)"],
    body: (u, s) => base(u < 0.48 ? "air" : settle(u, "land", 0.72), {
      dy: u < 0.48 ? -320 * s * (1 - easeIn(seg(u, 0.1, 0.48))) : 0,
      sx: u >= 0.48 && u < 0.64 ? 1 + 0.24 * (1 - seg(u, 0.48, 0.64)) : 1,
      sy: u >= 0.48 && u < 0.64 ? 1 - 0.2 * (1 - seg(u, 0.48, 0.64)) : 1,
      alpha: seg(u, 0.08, 0.2),
    }),
    bursts: [
      { at: 0.48, n: 36, spd: 580, shape: "chunk", a: "hsl(28 54% 38%)", b: "hsl(38 98% 64%)", grav: 900, add: false, from: "feet", dir: "up" },
      { at: 0.48, n: 24, spd: 460, shape: "ember", a: "hsl(36 100% 58%)", b: "hsl(46 100% 76%)", grav: -120, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const k = easeOut(seg(u, 0.44, 0.62));
      const fade = 1 - seg(u, 0.68, 0.96);
      if (k <= 0 || fade <= 0) return;
      ctx.save();
      for (const dir of [-1, 1]) {
        const sx = x + dir * 48 * s * k;
        ctx.beginPath();
        ctx.moveTo(sx - dir * 18 * s, ground + 4 * s);
        ctx.lineTo(sx + dir * 20 * s, ground - 72 * s * k);
        ctx.lineTo(sx + dir * 38 * s, ground - 48 * s * k);
        ctx.lineTo(sx + dir * 24 * s, ground + 4 * s);
        ctx.closePath();
        ctx.fillStyle = hsla(28, 42, 30, 0.92 * fade);
        ctx.strokeStyle = hsla(38, 100, 64, 0.95 * fade);
        ctx.lineWidth = 2.4 * s;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Gale: a high-altitude teal cyclone funnels down from the sky as Gale swoops in with a hawk-dive landing.
  gale: {
    len: 1.48, hit: 0.46, shake: 7, wave: ["hsl(162 62% 62%)", "hsl(174 96% 90%)"],
    body: (u, s) => base(u < 0.46 ? "air" : settle(u, "land", 0.68), {
      dx: u < 0.46 ? Math.sin(u * 26) * 28 * s * (1 - seg(u, 0.28, 0.46)) : 0,
      dy: u < 0.46 ? -260 * s * (1 - easeInOut(seg(u, 0.08, 0.46))) : 0,
      alpha: seg(u, 0.1, 0.28),
    }),
    bursts: [
      { at: 0.12, n: 18, spd: 320, shape: "dust", a: "hsl(162 64% 64%)", b: "hsl(174 95% 92%)", grav: -80, add: true, from: "sky", dir: "out" },
      { at: 0.46, n: 40, spd: 640, shape: "dust", a: "hsl(162 64% 62%)", b: "hsl(174 100% 94%)", grav: -60, add: true, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 44, until: 0.82, spd: 260, shape: "dust", a: "hsl(162 60% 64%)", b: "hsl(174 96% 92%)", grav: -100, add: true, from: "body", dir: "out", spread: 42 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const grow = easeOut(seg(u, 0, 0.34));
      const fade = 1 - seg(u, 0.5, 0.9);
      if (grow <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 8; i++) {
        const k = i / 7;
        const yy = ground - k * 280 * s * grow;
        const rx = (18 + k * 66) * s * (0.5 + 0.5 * fade);
        ctx.strokeStyle = hsla(164 + k * 10, 74, 72 + k * 16, 0.78 * fade);
        ctx.lineWidth = (3.2 - k * 1.2) * s;
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 14 + i) * 8 * s, yy, rx, rx * 0.22, 0, t * 12 + i, t * 12 + i + Math.PI * 1.3);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Eclipse: a blazing golden solar corona opens around a pitch-black void disc overhead as Eclipse steps out of totality.
  eclipse: {
    len: 1.65, hit: 0.52, shake: 8, wave: ["hsl(268 58% 30%)", "hsl(48 100% 72%)"],
    body: (u) => base(u < 0.52 ? "float" : settle(u, "rise", 0.76), {
      alpha: seg(u, 0.26, 0.52),
      solid: "hsl(268 55% 8%)",
      solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.16, n: 18, spd: 260, shape: "star", a: "hsl(268 60% 34%)", b: "hsl(48 100% 74%)", grav: 0, add: true, from: "body", dir: "in" },
      { at: 0.52, n: 44, spd: 620, shape: "star", a: "hsl(48 100% 72%)", b: "hsl(268 65% 42%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 36, until: 0.85, spd: 200, shape: "star", a: "hsl(48 100% 72%)", b: "hsl(268 60% 42%)", grav: -40, add: true, from: "body", dir: "out", spread: 40 },
    back: ({ ctx, x, ground, s, u }) => {
      const grow = easeOut(seg(u, 0, 0.42));
      const fade = 1 - seg(u, 0.56, 0.94);
      if (grow <= 0 || fade <= 0) return;
      const cy = ground - 56 * s;
      const r = 64 * s * grow;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, cy, r * 1.9, r * 1.9, hsla(48, 100, 72, 0.85 * fade), hsla(268, 60, 26, 0));
      ctx.restore();
      ctx.save();
      ctx.fillStyle = hsla(268, 55, 5, 0.92 * fade);
      ctx.strokeStyle = hsla(48, 100, 74, 0.98 * fade);
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.arc(x, cy, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
  },
};

export const INTROS: Record<Power, IntroSpec> = { ...BASE_INTROS, ...ADV_INTROS };

// ---------- the 8 Story bosses ----------
// A boss never borrows an element's entrance: each has its own, longer one.
const BOSS_LEN = 2.2;
/** A colour string "hsl(h s% l%)" with an alpha added. */
const withA = (hsl: string, a: number) => hsl.replace(")", ` / ${clamp(a, 0, 1)})`);

// ---------- the seven gods: each arrives its own way ----------
/** Vespera's path: a shrinking orbit, one and a half turns round the spot, slung in to land on it. */
function vesperaPath(u: number, s: number, face: number) {
  const k = easeInOut(seg(u, 0.1, 0.66));
  const ang = k * Math.PI * 3;
  const r = (1 - k) * 230 * s;
  return {
    k,
    dx: -face * Math.cos(ang) * r,
    dy: -(1 - k) * 140 * s - Math.sin(ang) * r * 0.34,
  };
}

/** Meridion's march: six ticking steps in from behind, each one snapping forward like a clock hand. */
function meridionWalk(u: number) {
  const n = 6;
  const p = seg(u, 0.28, 0.68) * n;
  const i = Math.min(n - 1, Math.floor(p));
  const f = p - i;
  return { w: p >= n ? 1 : (i + easeInOut(Math.min(1, f * 1.7))) / n, step: i, p };
}

/** Deceit Emperor's three copies: spread apart, then weaving through each other like a shell game. */
function deceitSpread(u: number, s: number) {
  const open = easeOut(seg(u, 0.24, 0.36));
  const sh = seg(u, 0.36, 0.62);
  return 72 * s * open * Math.cos(sh * Math.PI * 3);
}

export const BOSS_INTROS: Record<BossDesign, IntroSpec> = {
  // Vespera: three small moons start circling the spot on tilted orbits; far off, a gold star swings round them on a
  // shrinking orbit, one and a half turns, and slings itself down onto the spot as Vespera. The moons snap into her.
  vespera: {
    len: 2.4, hit: 0.66, shake: 11, wave: ["hsl(48 100% 76%)", "hsl(164 48% 26%)"],
    body: (u, s, face = 1) => {
      const p = vesperaPath(u, s, face);
      const sc = lerp(0.45, 1, p.k);
      return base(u < 0.66 ? "air" : settle(u, "land", 0.76), {
        dx: p.dx, dy: p.dy, sx: sc, sy: sc,
        alpha: seg(u, 0.08, 0.3),
        solid: "hsl(48 100% 76%)", solidA: 1 - seg(u, 0.55, 0.8),
      });
    },
    bursts: [
      { at: 0.1, n: 12, spd: 160, shape: "star", a: "hsl(48 100% 76%)", b: "hsl(164 60% 60%)", grav: 0, add: true, from: "body", dir: "in", spread: 170 },
      { at: 0.66, n: 36, spd: 600, shape: "star", a: "hsl(48 100% 76%)", b: "hsl(164 55% 46%)", grav: 0, add: true, from: "feet", dir: "flat" },
      { at: 0.67, n: 14, spd: 320, shape: "ring", a: "hsl(48 100% 80%)", b: "hsl(164 60% 60%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 30, until: 0.62, spd: 0, shape: "dot", a: "hsl(48 100% 80%)", b: "hsl(164 70% 70%)", grav: 0, add: true, from: "body", dir: "in", spread: 190, life: 0.7 },
    back: ({ ctx, x, y, ground, s, u, t, face }) => {
      const grow = easeOut(seg(u, 0, 0.26));
      const fade = 1 - seg(u, 0.66, 0.9);
      if (grow <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the orbit lattice: three tilted rings stitched round the spot
      const cy = ground - 62 * s;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = hsla(164, 60, 62, 0.55 * fade);
        ctx.lineWidth = 1.6 * s;
        ctx.setLineDash([6 * s, 5 * s]);
        ctx.beginPath();
        ctx.ellipse(x, cy, (80 + i * 34) * s * grow, (22 + i * 8) * s * grow, (i - 1) * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // the comet trail of her own orbit
      for (let j = 22; j >= 1; j--) {
        const uu = u - j * 0.011;
        if (uu < 0.1 || uu > 0.66) continue;
        const p = vesperaPath(uu, s, face);
        const a = (1 - j / 22) * 0.8 * fade;
        glow(ctx, x + p.dx, y + p.dy - 50 * s * lerp(0.45, 1, p.k), 14 * s * (1 - j / 30), 14 * s * (1 - j / 30), hsla(48, 100, 76, a), hsla(48, 100, 60, 0));
      }
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      const grow = easeOut(seg(u, 0, 0.26));
      const pull = easeIn(seg(u, 0.62, 0.8));
      if (grow <= 0 || pull >= 1) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cy = ground - 62 * s;
      for (let i = 0; i < 3; i++) {
        const ang = t * (2.4 + i * 0.9) + i * 2.1;
        const rx = (80 + i * 34) * s * grow * (1 - pull), ry = (22 + i * 8) * s * grow * (1 - pull);
        const tilt = (i - 1) * 0.42;
        const ex = Math.cos(ang) * rx, ey = Math.sin(ang) * ry;
        const mx = x + ex * Math.cos(tilt) - ey * Math.sin(tilt);
        const my = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt) - pull * 10 * s;
        glow(ctx, mx, my, 11 * s, 11 * s, hsla(164, 80, 80, 0.9), hsla(164, 60, 40, 0));
        ctx.fillStyle = hsla(48, 100, 88, 1 - pull);
        ctx.beginPath();
        ctx.arc(mx, my, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // Palimpsest: a tall sheet of old paper unrolls down onto the spot and lines of writing scrawl across it, row by
  // row. A cyan redaction stroke strikes it all out, the page tears down the middle, and the halves curl away to ash.
  palimpsest: {
    len: 2.5, hit: 0.62, shake: 10, wave: ["hsl(188 90% 80%)", "hsl(344 42% 30%)"],
    body: (u) => base(u < 0.62 ? "guard" : settle(u, "flex", 0.72), {
      alpha: seg(u, 0.4, 0.56),
      solid: "hsl(344 42% 22%)", solidA: 1 - seg(u, 0.62, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 30, spd: 420, shape: "glyph", a: "hsl(188 90% 80%)", b: "hsl(344 50% 46%)", grav: -40, add: true, from: "body", dir: "out", spread: 30 },
      { at: 0.63, n: 26, spd: 340, shape: "leaf", a: "hsl(40 45% 88%)", b: "hsl(344 42% 34%)", grav: 160, add: false, from: "body", dir: "out", spread: 40 },
      { at: 0.64, n: 14, spd: 120, shape: "smoke", a: "hsl(344 20% 24%)", b: "hsl(30 10% 40%)", grav: -70, add: false, from: "body", dir: "up", spread: 50 },
    ],
    trickle: { rate: 16, until: 0.6, spd: 70, shape: "glyph", a: "hsl(344 50% 40%)", b: "hsl(188 90% 80%)", grav: -50, add: true, from: "body", dir: "out", spread: 55 },
    front: ({ ctx, x, ground, s, u }) => {
      const unroll = easeOut(seg(u, 0.02, 0.22));
      const tear = easeIn(seg(u, 0.62, 0.92));
      const fade = 1 - seg(u, 0.74, 0.98);
      if (unroll <= 0 || fade <= 0) return;
      const w = 124 * s, H = 178 * s;
      const top = ground - H - 6 * s;
      const shown = H * unroll;
      // the torn middle edge, shared by both halves
      const tearPts: [number, number][] = [];
      for (let i = 0; i <= 10; i++) tearPts.push([wob(i * 5.3) * 9 * s, (i / 10) * shown]);
      const sheet = (side: -1 | 0 | 1) => {
        ctx.save();
        if (side) {
          ctx.translate(x + side * tear * 96 * s, top);
          ctx.rotate(side * tear * 0.55);
        } else ctx.translate(x, top);
        ctx.beginPath();
        if (side === 0) ctx.rect(-w / 2, 0, w, shown);
        else {
          ctx.moveTo(side * w / 2, 0);
          ctx.lineTo(tearPts[0][0], 0);
          for (const [px, py] of tearPts) ctx.lineTo(px, py);
          ctx.lineTo(side * w / 2, shown);
          ctx.closePath();
        }
        ctx.fillStyle = hsla(40, 42, 88, 0.97 * fade);
        ctx.fill();
        ctx.clip();
        // old ink showing through from what was written before
        ctx.strokeStyle = hsla(344, 30, 60, 0.18 * fade);
        ctx.lineWidth = 1.2 * s;
        for (let r = 0; r < 9; r++) {
          ctx.beginPath();
          ctx.moveTo(-w / 2 + 10 * s, 18 * s + r * 18 * s + 5 * s);
          ctx.lineTo(w / 2 - 10 * s, 18 * s + r * 18 * s + 2 * s);
          ctx.stroke();
        }
        // fresh handwriting, row by row
        ctx.strokeStyle = hsla(344, 48, 30, 0.9 * fade);
        ctx.lineWidth = 1.8 * s;
        ctx.lineCap = "round";
        for (let r = 0; r < 8; r++) {
          const at = 0.2 + r * 0.035;
          const k = seg(u, at, at + 0.05);
          const ry = 22 * s + r * 19 * s;
          if (k <= 0 || ry > shown - 6 * s) continue;
          const x0 = -w / 2 + 12 * s, len = (w - 24 * s) * (r === 7 ? 0.55 : 0.8 + wob(r) * 0.15) * k;
          ctx.beginPath();
          ctx.moveTo(x0, ry);
          for (let q = 1; q <= 24; q++) {
            const f = q / 24;
            ctx.lineTo(x0 + len * f, ry + Math.sin(f * 40 + r * 3) * 3.2 * s * (0.6 + 0.4 * wob(q + r)));
          }
          ctx.stroke();
        }
        // the redaction stroke
        const red = easeOut(seg(u, 0.5, 0.6));
        if (red > 0) {
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = hsla(188, 90, 70, 0.85 * fade);
          ctx.lineWidth = 16 * s;
          ctx.beginPath();
          ctx.moveTo(-w / 2, 20 * s);
          ctx.lineTo(-w / 2 + w * red, 20 * s + (shown - 40 * s) * red);
          ctx.stroke();
          ctx.strokeStyle = hsla(0, 0, 100, 0.6 * fade);
          ctx.lineWidth = 4 * s;
          ctx.stroke();
        }
        // scorched edges as it burns away
        if (tear > 0) {
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = hsla(20, 90, 55, 0.8 * tear * fade);
          ctx.lineWidth = 3 * s;
          ctx.beginPath();
          for (const [px, py] of tearPts) ctx.lineTo(px, py);
          ctx.stroke();
        }
        ctx.restore();
      };
      ctx.save();
      if (tear <= 0) sheet(0);
      else { sheet(-1); sheet(1); }
      // the wooden rods the page hangs from and rolls up on
      if (tear <= 0) {
        ctx.fillStyle = hsla(344, 42, 26, fade);
        ctx.strokeStyle = hsla(188, 90, 80, 0.7 * fade);
        ctx.lineWidth = 1.5 * s;
        for (const ry of [top - 4 * s, top + shown - 4 * s]) {
          ctx.beginPath();
          ctx.roundRect(x - w / 2 - 10 * s, ry, w + 20 * s, 9 * s, 4 * s);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Thalune: the arena sinks into deep water from the top down, light shafts falling through it. Rings of pressure
  // close in on the spot and squeeze the sea into one glowing pearl on the floor; it implodes, and Thalune bursts
  // up out of the floor crushed flat, then springs to full height as the water drains away.
  thalune: {
    len: 2.5, hit: 0.6, shake: 15, wave: ["hsl(14 100% 77%)", "hsl(196 55% 30%)"],
    body: (u, s) => {
      const k = seg(u, 0.6, 0.92);
      const sy = u < 0.6 ? 0.45 : 1 - 0.55 * Math.exp(-5 * k) * Math.cos(k * 13);
      return base(u < 0.68 ? "crouch" : settle(u, "flex", 0.8), {
        clip: true, alpha: u < 0.6 ? 0 : 1,
        dy: (1 - easeOut(seg(u, 0.6, 0.7))) * 110 * s,
        sy, sx: 1 + (1 - sy) * 0.6,
        solid: "hsl(196 70% 40%)", solidA: 1 - seg(u, 0.62, 0.86),
      });
    },
    bursts: [
      { at: 0.6, n: 44, spd: 520, shape: "bubble", a: "hsl(190 90% 80%)", b: "hsl(0 0% 100%)", grav: -340, add: false, from: "feet", dir: "up" },
      { at: 0.6, n: 28, spd: 560, shape: "drop", a: "hsl(196 70% 50%)", b: "hsl(14 100% 80%)", grav: 900, add: false, from: "feet", dir: "flat" },
      { at: 0.61, n: 14, spd: 300, shape: "ring", a: "hsl(14 100% 77%)", b: "hsl(190 100% 86%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 40, until: 0.58, spd: 90, shape: "bubble", a: "hsl(190 80% 82%)", b: "hsl(196 60% 60%)", grav: -220, add: false, from: "feet", dir: "up", spread: 140, life: 1 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const flood = easeOut(seg(u, 0, 0.24));
      const drain = 1 - easeIn(seg(u, 0.66, 1));
      if (flood <= 0 || drain <= 0) return;
      ctx.save();
      // deep water filling the arena from the top
      const lvl = (ground + 200) * flood;
      const g = ctx.createLinearGradient(0, 0, 0, ground + 200);
      g.addColorStop(0, hsla(205, 70, 8, 0.7 * drain));
      g.addColorStop(1, hsla(196, 60, 22, 0.5 * drain));
      ctx.fillStyle = g;
      ctx.fillRect(x - 900, 0, 1800, lvl);
      // light shafts falling through it
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 4; i++) {
        const sx0 = x + (i - 1.5) * 90 * s + Math.sin(t * 0.8 + i) * 20 * s;
        ctx.fillStyle = hsla(188, 80, 70, 0.08 * drain * flood);
        ctx.beginPath();
        ctx.moveTo(sx0 - 14 * s, 0);
        ctx.lineTo(sx0 + 14 * s, 0);
        ctx.lineTo(sx0 + 60 * s, ground);
        ctx.lineTo(sx0 + 10 * s, ground);
        ctx.closePath();
        ctx.fill();
      }
      // isobars closing in on the spot, thickening as they squeeze
      const sq = easeIn(seg(u, 0.14, 0.58));
      const cy = ground - 50 * s;
      if (u < 0.6) for (let i = 0; i < 6; i++) {
        const r = (50 + i * 46) * s * (1 - sq * 0.92);
        ctx.strokeStyle = i % 2 ? hsla(14, 100, 77, 0.6 * flood) : hsla(190, 90, 78, 0.6 * flood);
        ctx.lineWidth = (1.5 + sq * 4) * s;
        ctx.beginPath();
        ctx.ellipse(x, cy + sq * 36 * s, r, r * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // the pearl the sea is pressed into
      const pearl = seg(u, 0.3, 0.58);
      if (pearl > 0 && u < 0.6) {
        const pr = (4 + 12 * pearl) * s + Math.sin(t * 20) * 1.2 * s;
        glow(ctx, x, ground - 14 * s, pr * 4, pr * 4, hsla(14, 100, 80, 0.6), hsla(196, 60, 30, 0));
        ctx.globalCompositeOperation = "source-over";
        const pg = ctx.createRadialGradient(x - pr * 0.35, ground - 14 * s - pr * 0.35, pr * 0.1, x, ground - 14 * s, pr);
        pg.addColorStop(0, "hsl(0 0% 100%)");
        pg.addColorStop(0.6, "hsl(14 90% 86%)");
        pg.addColorStop(1, "hsl(196 40% 60%)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(x, ground - 14 * s, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // Meridion: a compass rose draws itself on the floor and its needle spins wild. It swings to point behind the spot,
  // a road of light runs out that way, and Meridion marches in along it in six ticking steps. As he stops on the rose
  // the needle snaps north and all four points flare up.
  meridion: {
    len: 2.4, hit: 0.68, shake: 10, wave: ["hsl(156 100% 76%)", "hsl(42 64% 36%)"],
    body: (u, s, face = 1) => {
      const m = meridionWalk(u);
      return base(u < 0.68 ? (m.step % 2 ? "guard" : "flex") : settle(u, "land", 0.76), {
        dx: -face * 320 * s * (1 - m.w),
        dy: u < 0.68 ? -Math.abs(Math.sin(m.p * Math.PI)) * 7 * s : 0,
        alpha: seg(u, 0.24, 0.36),
        solid: "hsl(156 100% 76%)", solidA: 0.6 * (1 - seg(u, 0.6, 0.86)),
      });
    },
    bursts: [
      { at: 0.68, n: 30, spd: 560, shape: "shard", a: "hsl(156 100% 76%)", b: "hsl(42 70% 52%)", grav: 400, add: true, from: "feet", dir: "flat" },
      { at: 0.69, n: 12, spd: 260, shape: "plus", a: "hsl(156 100% 82%)", b: "hsl(42 90% 66%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 22, until: 0.6, spd: 120, shape: "spark", a: "hsl(156 100% 76%)", b: "hsl(42 80% 60%)", grav: -60, add: true, from: "feet", dir: "up", spread: 80 },
    back: ({ ctx, x, ground, s, u, t, face }) => {
      const draw = easeOut(seg(u, 0, 0.22));
      const fade = 1 - seg(u, 0.8, 1);
      if (draw <= 0 || fade <= 0) return;
      const cy = ground + 2 * s, rx = 92 * s, ry = 18 * s;
      ctx.save();
      // the road he walks in on
      const road = easeOut(seg(u, 0.2, 0.3)) * (1 - seg(u, 0.68, 0.84));
      if (road > 0) {
        ctx.globalCompositeOperation = "lighter";
        const ex = x - face * 340 * s * road;
        const g = ctx.createLinearGradient(x, 0, ex, 0);
        g.addColorStop(0, hsla(156, 100, 70, 0.55));
        g.addColorStop(1, hsla(42, 80, 50, 0));
        ctx.fillStyle = g;
        ctx.fillRect(Math.min(x, ex), cy - 3 * s, Math.abs(ex - x), 6 * s);
        ctx.globalCompositeOperation = "source-over";
      }
      // the rose: outer ring, ticks, four long points and four short ones
      ctx.strokeStyle = hsla(42, 70, 52, 0.95 * fade);
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw);
      ctx.stroke();
      ctx.lineWidth = 1.4 * s;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (i / 24 > draw) break;
        const l = i % 6 === 0 ? 0.78 : 0.9;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * rx, cy + Math.sin(a) * ry);
        ctx.lineTo(x + Math.cos(a) * rx * l, cy + Math.sin(a) * ry * l);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const l = (i % 2 ? 0.45 : 0.72) * draw;
        const side = a + Math.PI / 2;
        ctx.fillStyle = i % 2 ? hsla(42, 64, 40, 0.85 * fade) : hsla(156, 90, 66, 0.85 * fade);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * rx * l, cy + Math.sin(a) * ry * l);
        ctx.lineTo(x + Math.cos(side) * 9 * s, cy + Math.sin(side) * 2.4 * s);
        ctx.lineTo(x - Math.cos(side) * 9 * s, cy - Math.sin(side) * 2.4 * s);
        ctx.closePath();
        ctx.fill();
      }
      // the needle: spinning wild, then pointing at him as he comes, then snapping north
      const from = face > 0 ? Math.PI : 0;
      let na: number;
      if (u < 0.22) na = t * 22;
      else if (u < 0.68) na = from + Math.sin(t * 9) * 0.25 * (1 - seg(u, 0.22, 0.6));
      else na = lerp(from, -Math.PI / 2, easeOut(seg(u, 0.68, 0.74))) + Math.sin(t * 30) * 0.08 * (1 - seg(u, 0.68, 0.82));
      const nx = Math.cos(na), ny = Math.sin(na);
      ctx.lineWidth = 4 * s;
      ctx.lineCap = "round";
      ctx.strokeStyle = hsla(156, 100, 76, fade);
      ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + nx * rx * 0.62, cy + ny * ry * 0.62 - 3 * s); ctx.stroke();
      ctx.strokeStyle = hsla(42, 64, 36, fade);
      ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x - nx * rx * 0.4, cy - ny * ry * 0.4 - 3 * s); ctx.stroke();
      ctx.fillStyle = hsla(48, 90, 80, fade);
      ctx.beginPath(); ctx.arc(x, cy - 3 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
      // the four points flare
      const fl = seg(u, 0.68, 0.9);
      if (fl > 0 && fl < 1) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const px = x + Math.cos(a) * rx * 0.75, py = cy + Math.sin(a) * ry * 0.75;
          const h = 150 * s * easeOut(fl);
          const g = ctx.createLinearGradient(0, py, 0, py - h);
          g.addColorStop(0, hsla(156, 100, 76, 0.75 * (1 - fl)));
          g.addColorStop(1, hsla(156, 100, 76, 0));
          ctx.fillStyle = g;
          ctx.fillRect(px - 5 * s, py - h, 10 * s, h);
        }
      }
      ctx.restore();
    },
  },

  // Aegis: white feathers drift down, then six great wings of light fall out of the sky and fold shut round the spot
  // like overlapping shields. A six-sided ward seals over them with a chime, and the wings unfold outward and upward
  // into a fan, Aegis standing in the middle of it.
  aegis: {
    len: 2.6, hit: 0.64, shake: 12, wave: ["hsl(52 100% 96%)", "hsl(46 100% 72%)"],
    body: (u, s) => base(u < 0.64 ? "guard" : settle(u, "rise", 0.78), {
      alpha: seg(u, 0.4, 0.6),
      dy: -(1 - easeOut(seg(u, 0.64, 0.74))) * 18 * s * seg(u, 0.4, 0.5),
      solid: "hsl(0 0% 100%)", solidA: 1 - seg(u, 0.64, 0.88),
    }),
    bursts: [
      { at: 0.64, n: 30, spd: 420, shape: "leaf", a: "hsl(0 0% 100%)", b: "hsl(46 100% 80%)", grav: 70, add: false, from: "body", dir: "out", spread: 20 },
      { at: 0.64, n: 22, spd: 520, shape: "star", a: "hsl(46 100% 72%)", b: "hsl(190 100% 88%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 18, until: 0.6, spd: 50, shape: "leaf", a: "hsl(0 0% 100%)", b: "hsl(46 90% 86%)", grav: 70, add: false, from: "sky", dir: "out", spread: 220, life: 2 },
    back: ({ ctx, x, ground, s, u }) => {
      const k = seg(u, 0.1, 0.4) * (1 - seg(u, 0.7, 1));
      if (k <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, ground - 70 * s, 110 * s, 150 * s, hsla(46, 100, 80, 0.35 * k), hsla(46, 100, 60, 0));
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      const fall = easeOut(seg(u, 0.06, 0.4));
      const open = easeOut(seg(u, 0.64, 0.86));
      const fade = 1 - seg(u, 0.78, 1);
      if (fall <= 0 || fade <= 0) return;
      const rootY = ground - 6 * s - (1 - fall) * 260 * s;
      const L = 138 * s, W = 30 * s;
      ctx.save();
      ctx.lineJoin = "round";
      for (const i of [2, 5, 1, 4, 0, 3]) {
        const side = i < 3 ? -1 : 1, j = i % 3;
        const openA = side * (0.55 + j * 0.42);
        const shutA = side * (0.07 + j * 0.05);
        const a = u < 0.64 ? lerp(openA * 1.3, shutA, easeInOut(fall)) : lerp(shutA, openA * 1.05, open);
        ctx.save();
        ctx.translate(x + side * (4 + j * 3) * s, rootY);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, 0, -L);
        g.addColorStop(0, hsla(46, 100, 72, 0.9 * fade));
        g.addColorStop(1, hsla(0, 0, 100, 0.95 * fade));
        ctx.fillStyle = g;
        ctx.strokeStyle = hsla(46, 100, 64, fade);
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * W, -L * 0.45, 0, -L);
        ctx.quadraticCurveTo(-side * W * 0.45, -L * 0.5, 0, 0);
        ctx.fill();
        ctx.stroke();
        // vanes of the feather
        ctx.strokeStyle = hsla(210, 24, 80, 0.7 * fade);
        ctx.lineWidth = 1.2 * s;
        for (let q = 1; q <= 5; q++) {
          const yy = -L * (0.15 + q * 0.14);
          ctx.beginPath();
          ctx.moveTo(0, yy);
          ctx.lineTo(side * W * 0.55 * Math.sin((q / 6) * Math.PI), yy + 9 * s);
          ctx.stroke();
        }
        ctx.restore();
      }
      // the ward that seals the folded wings
      const seal = seg(u, 0.44, 0.64) * (1 - seg(u, 0.64, 0.76));
      if (seal > 0) {
        ctx.globalCompositeOperation = "lighter";
        const cy = ground - 70 * s, r = (70 + 10 * Math.sin(t * 16)) * s;
        ctx.strokeStyle = hsla(190, 100, 88, 0.9 * seal);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        for (let q = 0; q <= 6; q++) {
          const a = (q / 6) * Math.PI * 2 + Math.PI / 6;
          const px = x + Math.cos(a) * r * 0.72, py = cy + Math.sin(a) * r;
          if (q) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.stroke();
        glow(ctx, x, cy, r * 0.9, r * 1.1, hsla(52, 100, 96, 0.4 * seal), hsla(46, 100, 72, 0));
      }
      ctx.restore();
    },
  },

  // Primary: three orbs, red, yellow and blue, streak in from three corners of the sky, each trailing its own colour,
  // and circle the spot on a tightening spiral. They collide in a white flash; three tilted halos snap open round the
  // flash, and Primary stands up out of it as the halos spin down and fade.
  primary: {
    len: 2.6, hit: 0.6, shake: 13, wave: ["hsl(0 0% 100%)", "hsl(48 100% 58%)"],
    body: (u, s) => base(u < 0.6 ? "crouch" : settle(u, "rise", 0.76), {
      alpha: seg(u, 0.56, 0.64),
      sy: u < 0.6 ? 0.8 : lerp(0.8, 1, easeOut(seg(u, 0.6, 0.72))),
      solid: "hsl(0 0% 100%)", solidA: 1 - seg(u, 0.62, 0.86),
    }),
    bursts: [
      { at: 0.6, n: 18, spd: 560, shape: "ember", a: "hsl(356 88% 58%)", b: "hsl(14 100% 62%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 18, spd: 520, shape: "star", a: "hsl(48 100% 60%)", b: "hsl(40 100% 78%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 18, spd: 480, shape: "shard", a: "hsl(218 92% 60%)", b: "hsl(228 80% 76%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.61, n: 24, spd: 640, shape: "spark", a: "hsl(0 0% 100%)", b: "hsl(48 100% 80%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const k = seg(u, 0.5, 0.6) * (1 - seg(u, 0.66, 0.9));
      if (k <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, ground - 64 * s, 150 * s, 170 * s, hsla(0, 0, 100, 0.55 * k), hsla(0, 0, 100, 0));
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      const cols: [number, number, number][] = [[356, 88, 56], [48, 100, 58], [218, 92, 58]];
      const cy = ground - 64 * s;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the three orbs: in from the sky, then a tightening spiral, meeting at the hit
      const fly = seg(u, 0.02, 0.6);
      if (fly < 1) {
        for (let i = 0; i < 3; i++) {
          const [h, sat, l] = cols[i]!;
          for (let q = 6; q >= 0; q--) {
            const k = Math.max(0, fly - q * 0.018);
            const turn = (i * Math.PI * 2) / 3 + k * Math.PI * 3.2;
            const r = lerp(420, 0, easeOut(k) * 0.55 + k * 0.45) * s;
            const px = x + Math.cos(turn) * r, py = cy + Math.sin(turn) * r * 0.55 - (1 - easeOut(seg(k, 0, 0.35))) * 200 * s;
            const a = (q === 0 ? 0.95 : 0.4 * (1 - q / 7)) * seg(u, 0.02, 0.1);
            glow(ctx, px, py, (q === 0 ? 20 : 12) * s, (q === 0 ? 20 : 12) * s, hsla(h, sat, l + 14, a), hsla(h, sat, l, 0));
            if (q === 0) {
              ctx.fillStyle = hsla(h, sat, l + 20, a);
              ctx.beginPath(); ctx.arc(px, py, 6 * s, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      }
      // the three halos snap open round the flash and spin down
      const open = easeOut(seg(u, 0.6, 0.7));
      const fade = 1 - seg(u, 0.8, 1);
      if (open > 0 && fade > 0) {
        for (let i = 0; i < 3; i++) {
          const [h, sat, l] = cols[i]!;
          const tilt = [0.5, -0.5, 1.35][i]! + t * (1 - seg(u, 0.6, 1)) * 3 * (i % 2 ? -1 : 1);
          ctx.save();
          ctx.translate(x, cy);
          ctx.rotate(tilt);
          ctx.strokeStyle = hsla(h, sat, l + 10, 0.9 * fade);
          ctx.lineWidth = 3.5 * s;
          ctx.beginPath();
          ctx.ellipse(0, 0, lerp(20, 82 + i * 6, open) * s, lerp(6, 22, open) * s, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    },
  },

  // Deceit Emperor: plum stage curtains sweep shut over the spot, then part under a gold spotlight on three of him,
  // bowing side by side. The three weave through each other like a shell game; the two outer ones crack like mirrors
  // and shatter into gold shards, and his split mask flashes over the one that was real.
  deceit: {
    len: 2.6, hit: 0.66, shake: 11, wave: ["hsl(44 92% 62%)", "hsl(286 42% 18%)"],
    body: (u, s) => {
      const sp = deceitSpread(u, s);
      const ea = seg(u, 0.24, 0.34) * (1 - seg(u, 0.66, 0.7));
      return base(u < 0.36 ? "crouch" : u < 0.66 ? "guard" : settle(u, "flex", 0.76), {
        alpha: seg(u, 0.24, 0.34),
        dx: Math.sin(seg(u, 0.36, 0.62) * Math.PI * 3) * 26 * s,
        echo: { spread: Math.abs(sp) < 4 * s ? 4 * s : sp, alpha: ea },
        solid: "hsl(44 92% 62%)", solidA: u < 0.66 ? 0.85 : 0.85 * (1 - seg(u, 0.66, 0.86)),
      });
    },
    bursts: [
      { at: 0.3, n: 14, spd: 260, shape: "spark", a: "hsl(44 92% 62%)", b: "hsl(40 60% 92%)", grav: 0, add: true, from: "feet", dir: "flat" },
      { at: 0.66, n: 44, spd: 460, shape: "shard", a: "hsl(44 92% 62%)", b: "hsl(40 60% 92%)", grav: 420, add: true, from: "body", dir: "out", spread: 80 },
      { at: 0.67, n: 16, spd: 140, shape: "smoke", a: "hsl(286 42% 22%)", b: "hsl(338 50% 30%)", grav: -60, add: false, from: "feet", dir: "up", spread: 80 },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const k = seg(u, 0.2, 0.32) * (1 - seg(u, 0.72, 0.96));
      if (k <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(286, 40, 6, 0.45 * k);
      ctx.fillRect(x - 900, 0, 1800, ground + 200);
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createLinearGradient(0, ground - 320 * s, 0, ground);
      g.addColorStop(0, hsla(44, 92, 62, 0));
      g.addColorStop(1, hsla(44, 92, 62, 0.3 * k));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 20 * s, ground - 320 * s);
      ctx.lineTo(x + 20 * s, ground - 320 * s);
      ctx.lineTo(x + 140 * s, ground);
      ctx.lineTo(x - 140 * s, ground);
      ctx.closePath();
      ctx.fill();
      glow(ctx, x, ground + 2 * s, 150 * s, 18 * s, hsla(44, 92, 70, 0.5 * k), hsla(44, 92, 50, 0));
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      ctx.save();
      // the curtains: sweeping shut, then parting
      const cover = u < 0.22 ? easeOut(seg(u, 0, 0.12)) : 1 - easeInOut(seg(u, 0.22, 0.36));
      const cf = 1 - seg(u, 0.7, 0.95);
      const top = ground - 270 * s, half = 160 * s;
      if (cf > 0) {
        for (const side of [-1, 1]) {
          const w = half * cover;
          if (w <= 1) continue;
          const x0 = side < 0 ? x - half : x + half - w;
          ctx.fillStyle = hsla(286, 42, 18, 0.96 * cf);
          ctx.fillRect(x0, top, w, ground - top);
          // folds
          for (let q = 1; q < 6; q++) {
            ctx.fillStyle = hsla(286, 40, 10, 0.5 * cf);
            ctx.fillRect(x0 + (w * q) / 6 - 3 * s, top, 6 * s, ground - top);
          }
          ctx.fillStyle = hsla(44, 92, 62, 0.9 * cf);
          ctx.fillRect(x0, ground - 8 * s, w, 5 * s);
        }
        // the valance with its gold scallops
        ctx.fillStyle = hsla(338, 60, 26, 0.96 * cf);
        ctx.fillRect(x - half - 10 * s, top - 22 * s, half * 2 + 20 * s, 26 * s);
        ctx.fillStyle = hsla(44, 92, 62, 0.95 * cf);
        for (let q = 0; q < 10; q++) {
          ctx.beginPath();
          ctx.arc(x - half + (q + 0.5) * (half * 2) / 10, top + 4 * s, 9 * s, 0, Math.PI);
          ctx.fill();
        }
      }
      // the two false ones crack like mirrors before they shatter
      const cr = seg(u, 0.58, 0.66);
      if (cr > 0 && u < 0.68) {
        const sp = Math.abs(deceitSpread(0.62, s));
        ctx.strokeStyle = hsla(40, 60, 96, 0.95);
        ctx.lineWidth = 1.8 * s;
        for (const side of [-1, 1]) {
          const cx = x + side * sp, cy = ground - 58 * s;
          for (let q = 0; q < 6; q++) {
            const a = q * 1.05 + side;
            jag(ctx, cx, cy, cx + Math.cos(a) * 52 * s * cr, cy + Math.sin(a) * 62 * s * cr, 4, 6 * s, q * 3 + side * 11);
            ctx.stroke();
          }
        }
      }
      // the split mask flashes over the true one
      const m = seg(u, 0.66, 0.84);
      if (m > 0 && m < 1) {
        const mx = x, my = ground - 150 * s, sc = (1.4 + m * 1.2) * s, a = 1 - m;
        ctx.save();
        ctx.translate(mx, my + Math.sin(t * 6) * 2 * s);
        ctx.scale(sc, sc);
        ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
        ctx.fillStyle = hsla(44, 92, 62, a); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath();
        ctx.fillStyle = hsla(40, 60, 92, a); ctx.fill();
        ctx.fillStyle = hsla(286, 42, 12, a);
        ctx.beginPath(); ctx.ellipse(-6, -3, 3.5, 1.6, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(6, -3, 3.5, 1.6, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hsla(286, 42, 12, a); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
  },

  // Dreamweaver: the arena dims to night and a crescent moon hangs over the spot. Silver warp threads drop from it to
  // the floor like a loom, a glowing shuttle zips back and forth weaving rows of lavender and rose from the floor up,
  // and the woven figure is Dreamweaver; the threads snip and drift away as the god wakes.
  dreamweaver: {
    len: 2.6, hit: 0.66, shake: 9, wave: ["hsl(262 90% 84%)", "hsl(252 48% 22%)"],
    body: (u, s) => base(u < 0.66 ? "float" : settle(u, "rise", 0.78), {
      alpha: seg(u, 0.22, 0.62),
      dy: -Math.sin(seg(u, 0.22, 0.66) * Math.PI) * 6 * s,
      solid: "hsl(262 90% 84%)", solidA: 1 - seg(u, 0.62, 0.86),
    }),
    bursts: [
      { at: 0.66, n: 30, spd: 420, shape: "star", a: "hsl(262 90% 84%)", b: "hsl(44 95% 80%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.67, n: 22, spd: 220, shape: "dust", a: "hsl(330 80% 74%)", b: "hsl(262 90% 84%)", grav: -140, add: true, from: "body", dir: "up", spread: 50 },
    ],
    trickle: { rate: 18, until: 0.62, spd: 40, shape: "dot", a: "hsl(44 95% 80%)", b: "hsl(262 90% 84%)", grav: 0, add: true, from: "body", dir: "out", spread: 70 },
    back: ({ ctx, x, ground, s, u }) => {
      const k = easeOut(seg(u, 0, 0.18)) * (1 - seg(u, 0.72, 1));
      if (k <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(252, 48, 8, 0.4 * k);
      ctx.fillRect(x - 900, 0, 1800, ground + 200);
      // the crescent moon the threads hang from
      const cx = x, cy = ground - 236 * s, r = 26 * s, d = 14 * s;
      const h = Math.sqrt(r * r - (d / 2) * (d / 2));
      const phi = Math.atan2(h, d / 2);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, cx, cy, 70 * s, 70 * s, hsla(44, 95, 80, 0.35 * k), hsla(262, 60, 40, 0));
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = hsla(44, 95, 80, 0.95 * k);
      ctx.beginPath();
      ctx.arc(cx, cy, r, phi, Math.PI * 2 - phi);
      ctx.arc(cx + d, cy, r, Math.PI + phi, Math.PI - phi, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u, t }) => {
      const drop = easeOut(seg(u, 0.06, 0.24));
      const fade = 1 - seg(u, 0.66, 0.88);
      if (drop <= 0 || fade <= 0) return;
      const lift = easeIn(seg(u, 0.66, 0.9)) * 50 * s;
      const top = ground - 220 * s, half = 54 * s, n = 9;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the warp: silver threads from the moon to the floor
      ctx.strokeStyle = hsla(220, 40, 90, 0.5 * fade);
      ctx.lineWidth = 1.2 * s;
      for (let i = 0; i < n; i++) {
        const tx = x - half + (i / (n - 1)) * half * 2;
        ctx.beginPath();
        ctx.moveTo(x + (tx - x) * 0.15, top - lift);
        ctx.lineTo(tx, top + (ground - top) * drop - lift);
        ctx.stroke();
      }
      // the weft, woven from the floor up, over and under the warp
      const woven = easeInOut(seg(u, 0.22, 0.62));
      const rowH = 7 * s, rows = Math.floor((woven * 128 * s) / rowH);
      ctx.lineWidth = 3 * s;
      for (let r = 0; r < rows; r++) {
        const ry = ground - 4 * s - r * rowH - lift;
        ctx.strokeStyle = r % 2 ? hsla(330, 80, 74, 0.5 * fade) : hsla(262, 90, 84, 0.55 * fade);
        for (let i = (r % 2); i < n - 1; i += 2) {
          const x0 = x - half + (i / (n - 1)) * half * 2;
          const x1 = x - half + ((i + 1) / (n - 1)) * half * 2;
          ctx.beginPath();
          ctx.moveTo(x0, ry);
          ctx.quadraticCurveTo((x0 + x1) / 2, ry - 2 * s, x1, ry);
          ctx.stroke();
        }
      }
      // the shuttle at the row being woven
      if (u > 0.22 && u < 0.64) {
        const sy = ground - 4 * s - rows * rowH;
        const sx = x + Math.sin(t * 15) * half;
        glow(ctx, sx, sy, 16 * s, 8 * s, hsla(44, 95, 86, 0.9), hsla(262, 90, 70, 0));
        ctx.fillStyle = hsla(44, 95, 90, 1);
        ctx.beginPath();
        ctx.ellipse(sx, sy, 9 * s, 3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // Nihil: the sky cracks, a rift tears open, two white eyes look out of it, then the god sinks out of the tear
  // with its hands behind its back while black tendrils lash the floor, and the arena flinches when it settles.
  nihil: {
    len: 3.6, hit: 0.72, shake: 16, wave: [NIHIL_LIGHT, NIHIL_INK],
    body: (u, s) => base(u < 0.72 ? 'float' : 'stance', {
      alpha: seg(u, 0.36, 0.5),
      dy: -(1 - easeInOut(seg(u, 0.4, 0.72))) * 260 * s,
      solid: NIHIL_LIGHT, solidA: 1 - seg(u, 0.42, 0.62),
    }),
    bursts: [
      { at: 0.36, n: 30, spd: 260, shape: 'shard', a: NIHIL_LIGHT, b: NIHIL_INK, grav: 160, add: true, from: 'sky', dir: 'out' },
      { at: 0.72, n: 44, spd: 520, shape: 'star', a: NIHIL_LIGHT, b: NIHIL_INK, grav: -20, add: true, from: 'feet', dir: 'flat' },
      { at: 0.73, n: 24, spd: 220, shape: 'smoke', a: NIHIL_INK, b: 'hsl(0 0% 20%)', grav: -60, add: false, from: 'feet', dir: 'up' },
    ],
    trickle: { rate: 60, until: 0.7, spd: 0, shape: 'dot', a: NIHIL_LIGHT, b: NIHIL_INK, grav: 0, add: true, from: 'body', dir: 'in', spread: 220, life: 0.8 },
    back: ({ ctx, x, y, ground, s, u, t }) => {
      const ry = y - 320 * s;
      const open = easeOut(seg(u, 0.04, 0.3)) * (1 - easeIn(seg(u, 0.78, 1)));
      ctx.save();
      // the world dims around the tear
      ctx.fillStyle = withA('hsl(0 0% 0%)', 0.55 * open);
      ctx.fillRect(x - 900, 0, 1800, ground + 200);
      if (open > 0.01) {
        // cracks spreading across the sky
        ctx.strokeStyle = withA(NIHIL_LIGHT, 0.7 * open);
        ctx.lineWidth = 1.6 * s;
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7 + 0.3;
          let px = x, py = ry;
          ctx.beginPath(); ctx.moveTo(px, py);
          for (let k = 1; k <= 5; k++) {
            const r = k * 34 * s * open;
            px = x + Math.cos(a + wob(i * 7 + k) * 0.35) * r * 1.6;
            py = ry + Math.sin(a + wob(i * 3 + k) * 0.35) * r * 0.7;
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        // the rift itself: a jagged black tear rimmed in white
        const h = 150 * s * open, w = 46 * s * open;
        ctx.fillStyle = NIHIL_INK; ctx.shadowColor = NIHIL_LIGHT; ctx.shadowBlur = 26;
        ctx.beginPath(); ctx.moveTo(x, ry - h);
        for (let k = 1; k <= 8; k++) ctx.lineTo(x + w * (0.5 + 0.5 * wob(k + 1)) * Math.sin((k / 8) * Math.PI), ry - h + (k / 8) * h * 2);
        for (let k = 7; k >= 1; k--) ctx.lineTo(x - w * (0.5 + 0.5 * wob(k + 9)) * Math.sin((k / 8) * Math.PI), ry - h + (k / 8) * h * 2);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = NIHIL_LIGHT; ctx.lineWidth = 2.4 * s; ctx.stroke();
        ctx.shadowBlur = 0;
        // its eyes, watching from inside before it comes through
        const eyes = seg(u, 0.16, 0.24) * (1 - seg(u, 0.36, 0.42));
        if (eyes > 0) {
          ctx.fillStyle = withA(NIHIL_LIGHT, eyes);
          for (const dx of [-9, 9]) { ctx.beginPath(); ctx.ellipse(x + dx * s, ry - 8 * s, 3.5 * s, 6 * s * (0.3 + 0.7 * eyes), 0, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      // tendrils reaching down from the rift and whipping the floor
      const lash = seg(u, 0.4, 0.75) * (1 - seg(u, 0.82, 1));
      if (lash > 0) {
        ctx.strokeStyle = withA(NIHIL_INK, 0.9 * lash); ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const side = i % 2 ? 1 : -1, spread = (40 + i * 32) * s;
          const sway = Math.sin(t * 5 + i) * 30 * s;
          ctx.beginPath(); ctx.moveTo(x, ry);
          ctx.bezierCurveTo(x + side * spread * 0.4 + sway, ry + 120 * s, x + side * spread - sway, ground - 140 * s, x + side * spread * 1.3, ground);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u }) => {
      const k = seg(u, 0.72, 0.95);
      if (k <= 0 || k >= 1) return;
      ctx.save();
      ctx.strokeStyle = withA(NIHIL_LIGHT, 1 - k); ctx.lineWidth = 4 * s * (1 - k);
      ctx.beginPath(); ctx.ellipse(x, ground, 40 * s + k * 420 * s, 8 * s + k * 40 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    },
  },
  // Nullshade: a point of antimatter opens in the air, swallows the light around it, and turns inside out into the boss.
  antimatter: {
    len: BOSS_LEN, hit: 0.42, shake: 10, wave: ["hsl(186 100% 70%)", "hsl(268 60% 30%)"],
    body: (u, s) => base(u < 0.42 ? "float" : settle(u, "guard", 0.66), {
      alpha: u < 0.4 ? 0 : 1,
      sx: 0.08 + 0.92 * easeOut(seg(u, 0.4, 0.6)),
      dy: -(1 - easeOut(seg(u, 0.4, 0.72))) * 40 * s,
      solid: "hsl(186 100% 88%)", solidA: 1 - seg(u, 0.52, 0.84),
    }),
    bursts: [
      { at: 0.42, n: 34, spd: 560, shape: "spark", a: "hsl(186 100% 72%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.44, n: 18, spd: 260, shape: "smoke", a: "hsl(268 45% 12%)", b: "hsl(270 60% 28%)", grav: -40, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 55, until: 0.4, spd: 0, shape: "dot", a: "hsl(186 100% 76%)", b: "hsl(275 80% 70%)", grav: 0, add: true, from: "body", dir: "in", spread: 150, life: 0.7 },
    back: ({ ctx, x, y, s, u, t }) => {
      const cy = y - 55 * s;
      const open = easeOut(seg(u, 0.02, 0.32)) * (1 - easeIn(seg(u, 0.32, 0.44)));
      ctx.save();
      if (open > 0.01) {
        const r = 38 * s * open;
        glow(ctx, x, cy, r * 4, r * 4, hsla(268, 50, 6, 0.55 * open), hsla(268, 50, 6, 0));
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i % 2 ? hsla(275, 90, 70, 0.6 * open) : hsla(186, 100, 75, 0.8 * open);
          ctx.lineWidth = (3 - i) * s;
          ctx.beginPath();
          ctx.ellipse(x, cy, r * (1.9 + i * 0.35), r * (0.5 + i * 0.1), -0.25 + Math.sin(t * 2 + i) * 0.05, t * (4 + i), t * (4 + i) + Math.PI * 1.6);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "hsl(268 60% 3%)";
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hsla(186, 100, 85, open);
        ctx.lineWidth = 2 * s;
        ctx.stroke();
      }
      // the inversion: a cyan shell flung outward when it turns inside out
      const k = seg(u, 0.42, 0.72);
      if (k > 0 && k < 1) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = hsla(186, 100, 75, 1 - k);
        ctx.lineWidth = 6 * s * (1 - k);
        ctx.beginPath();
        ctx.arc(x, cy, 30 * s + 200 * s * easeOut(k), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Maelstrom: a whirlpool spins open in the floor, a waterspout lifts the boss high, then it crashes down in a wave.
  maelstrom: {
    len: BOSS_LEN, hit: 0.62, shake: 13, wave: ["hsl(200 90% 55%)", "hsl(186 100% 85%)"],
    body: (u, s) => base(u < 0.55 ? "float" : u < 0.72 ? "land" : u < 0.86 ? "flex" : "stance", {
      alpha: seg(u, 0.32, 0.45),
      dy: u < 0.55 ? -(170 + Math.sin(u * 30) * 6) * s * seg(u, 0.2, 0.4) : -170 * s * (1 - easeIn(seg(u, 0.55, 0.62))),
      solid: "hsl(192 90% 82%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.25, n: 20, spd: 420, shape: "drop", a: "hsl(200 85% 55%)", b: "hsl(188 100% 82%)", grav: 900, add: false, from: "feet", dir: "up" },
      { at: 0.62, n: 40, spd: 620, shape: "drop", a: "hsl(205 85% 50%)", b: "hsl(186 100% 85%)", grav: 1000, add: false, from: "feet", dir: "up" },
      { at: 0.62, n: 18, spd: 380, shape: "bubble", a: "hsl(195 90% 70%)", b: "hsl(0 0% 100%)", grav: -60, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 60, until: 0.72, spd: 40, shape: "drop", a: "hsl(205 70% 70%)", b: "hsl(190 80% 88%)", grav: 1100, add: false, from: "sky", dir: "out", spread: 220, life: 1 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const k = easeOut(seg(u, 0, 0.22)) * (1 - seg(u, 0.7, 1));
      if (k <= 0) return;
      ctx.save();
      // storm-dark sky
      ctx.fillStyle = hsla(215, 50, 10, 0.32 * k);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the whirlpool, rings turning faster toward the middle
      glow(ctx, x, ground + 4, 120 * s * k, 22 * s * k, hsla(200, 80, 40, 0.7 * k), hsla(205, 80, 30, 0));
      for (let i = 0; i < 5; i++) {
        const r = (110 - i * 20) * s * k;
        ctx.strokeStyle = i % 2 ? hsla(188, 100, 85, 0.75 * k) : hsla(205, 85, 55, 0.8 * k);
        ctx.lineWidth = 3 * s;
        const a0 = t * (3 + i * 2.2);
        ctx.beginPath();
        ctx.ellipse(x, ground + 4, r, r * 0.18, 0, a0, a0 + Math.PI * 1.3);
        ctx.stroke();
      }
      // the waterspout
      const h = 250 * s * easeOut(seg(u, 0.18, 0.4)) * (1 - easeIn(seg(u, 0.55, 0.66)));
      if (h > 2) {
        const w0 = 26 * s, w1 = 60 * s;
        ctx.beginPath();
        ctx.moveTo(x - w0, ground);
        for (let i = 1; i <= 10; i++) ctx.lineTo(x - w0 - (w1 - w0) * (i / 10) + Math.sin(t * 14 + i) * 7 * s, ground - (h * i) / 10);
        for (let i = 10; i >= 1; i--) ctx.lineTo(x + w0 + (w1 - w0) * (i / 10) + Math.sin(t * 12 + i * 1.7) * 7 * s, ground - (h * i) / 10);
        ctx.lineTo(x + w0, ground);
        ctx.closePath();
        const g = ctx.createLinearGradient(x - w1, 0, x + w1, 0);
        g.addColorStop(0, hsla(205, 85, 45, 0.25));
        g.addColorStop(0.5, hsla(190, 100, 80, 0.85));
        g.addColorStop(1, hsla(205, 85, 45, 0.25));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = hsla(0, 0, 100, 0.55);
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 5; i++) {
          const yy = ground - ((t * 260 + i * 60 * s) % h);
          const ww = w0 + (w1 - w0) * ((ground - yy) / h);
          ctx.beginPath();
          ctx.ellipse(x, yy, ww * 0.9, 5 * s, 0, 0, Math.PI);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // Magmaw: glowing cracks race across the floor, the ground bursts and the volcano climbs out of the lava.
  magmaw: {
    len: BOSS_LEN, hit: 0.42, shake: 20, wave: ["hsl(18 100% 50%)", "hsl(42 100% 62%)"],
    body: (u, s) => base(settle(u, "rise", 0.68), {
      clip: true, alpha: u < 0.42 ? 0 : 1,
      dy: (1 - easeOut(seg(u, 0.42, 0.6))) * 175 * s,
      solid: "hsl(26 100% 56%)", solidA: 1 - seg(u, 0.55, 0.85),
    }),
    bursts: [
      { at: 0.08, n: 14, spd: 180, shape: "dust", a: "hsl(20 20% 30%)", b: "hsl(30 30% 50%)", grav: -20, add: false, from: "feet", dir: "flat" },
      { at: 0.42, n: 36, spd: 760, shape: "chunk", a: "hsl(14 30% 18%)", b: "hsl(24 90% 48%)", grav: 1400, add: false, from: "feet", dir: "up" },
      { at: 0.42, n: 30, spd: 620, shape: "ember", a: "hsl(16 100% 52%)", b: "hsl(46 100% 64%)", grav: -120, add: true, from: "feet", dir: "up" },
      { at: 0.46, n: 16, spd: 220, shape: "smoke", a: "hsl(15 15% 18%)", b: "hsl(20 15% 30%)", grav: -90, add: false, from: "feet", dir: "up", spread: 40 },
    ],
    trickle: { rate: 45, until: 0.42, spd: 200, shape: "ember", a: "hsl(18 100% 52%)", b: "hsl(44 100% 64%)", grav: -200, add: true, from: "feet", dir: "up", spread: 80 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const k = easeOut(seg(u, 0, 0.4));
      const fade = 1 - seg(u, 0.72, 1);
      if (k <= 0 || fade <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, ground + 4, 140 * s * k, 20 * s * k, hsla(28, 100, 55, 0.75 * fade), hsla(10, 100, 40, 0));
      ctx.lineCap = "round";
      for (let i = 0; i < 8; i++) {
        const dir = i % 2 ? 1 : -1;
        const len = (90 + (i % 4) * 35) * s * k;
        const yy = ground + 3 + (i % 4) * 10;
        ctx.strokeStyle = hsla(30 + (i % 3) * 8, 100, 58, 0.9 * fade);
        ctx.lineWidth = (4 - (i % 3)) * s;
        jag(ctx, x, ground + 2, x + dir * len, yy, 6, 6 * s, i * 11);
        ctx.stroke();
      }
      // the lava fountain once it breaks through
      const f2 = seg(u, 0.4, 0.46) * (1 - seg(u, 0.55, 0.85));
      if (f2 > 0) {
        const h = 230 * s * f2;
        const g = ctx.createLinearGradient(0, ground, 0, ground - h);
        g.addColorStop(0, hsla(18, 100, 52, 0.95));
        g.addColorStop(0.6, hsla(38, 100, 60, 0.6));
        g.addColorStop(1, hsla(48, 100, 70, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - 50 * s, ground);
        ctx.quadraticCurveTo(x - 20 * s + Math.sin(t * 20) * 6 * s, ground - h * 0.6, x, ground - h);
        ctx.quadraticCurveTo(x + 20 * s + Math.sin(t * 17) * 6 * s, ground - h * 0.6, x + 50 * s, ground);
        ctx.fill();
      }
      ctx.restore();
    },
    front: ({ ctx, x, ground, s, u }) => {
      const up = easeOut(seg(u, 0.42, 0.52)) * (1 - seg(u, 0.78, 1));
      if (up <= 0) return;
      ctx.save();
      for (const [ox, hh, w] of [[-70, 58, 18], [-38, 84, 20], [40, 78, 19], [72, 52, 16], [-6, 40, 14]] as const) {
        const h = hh * s * up;
        ctx.beginPath();
        ctx.moveTo(x + (ox - w) * s, ground + 4);
        ctx.lineTo(x + (ox + w * 0.2) * s, ground - h);
        ctx.lineTo(x + (ox + w) * s, ground + 4);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, ground - h, 0, ground);
        g.addColorStop(0, "hsl(14 25% 16%)");
        g.addColorStop(0.7, "hsl(16 50% 22%)");
        g.addColorStop(1, "hsl(24 100% 48%)");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "hsl(28 100% 55%)";
        ctx.lineWidth = 2 * s;
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  // Everwinter: a blizzard sweeps in, a great clock face of ice runs backwards and stops, and the frozen boss cracks free.
  everwinter: {
    len: BOSS_LEN, hit: 0.62, shake: 9, wave: ["hsl(195 90% 75%)", "hsl(44 90% 72%)"],
    body: (u) => base(u < 0.62 ? "guard" : settle(u, "flex", 0.66), {
      alpha: seg(u, 0.1, 0.35),
      solid: "hsl(196 85% 90%)", solidA: u < 0.62 ? 0.85 : 1 - seg(u, 0.62, 0.74),
    }),
    bursts: [
      { at: 0.62, n: 38, spd: 560, shape: "shard", a: "hsl(196 90% 78%)", b: "hsl(0 0% 100%)", grav: 700, add: false, from: "body", dir: "out" },
      { at: 0.62, n: 20, spd: 300, shape: "flake", a: "hsl(190 100% 92%)", b: "hsl(44 90% 78%)", grav: 40, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 70, until: 0.7, spd: 120, shape: "flake", a: "hsl(200 60% 92%)", b: "hsl(0 0% 100%)", grav: 160, add: false, from: "sky", dir: "out", spread: 260, life: 1.4 },
    back: ({ ctx, x, y, s, u, t }) => {
      const k = easeOut(seg(u, 0, 0.22)) * (1 - seg(u, 0.72, 1));
      if (k <= 0) return;
      const cx = x, cy = y - 78 * s, r = 96 * s * k;
      ctx.save();
      glow(ctx, cx, cy, r * 1.5, r * 1.5, hsla(196, 90, 85, 0.35 * k), hsla(196, 90, 85, 0));
      ctx.strokeStyle = hsla(44, 90, 72, 0.9 * k);
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = hsla(196, 80, 90, 0.8 * k);
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r0 = r * (i % 3 === 0 ? 0.7 : 0.78);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
        ctx.stroke();
      }
      // the hands run backwards, slowing, and stop dead when the ice breaks
      const run = 1 - easeOut(seg(u, 0.1, 0.62));
      const spin = -(t * 9 * run + (1 - run) * 6.2);
      ctx.strokeStyle = hsla(44, 90, 75, k);
      ctx.lineCap = "round";
      for (const [len, w, m] of [[0.75, 3, 1], [0.5, 5, 1 / 12]] as const) {
        const a = spin * m - Math.PI / 2;
        ctx.lineWidth = w * s;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r * len, cy + Math.sin(a) * r * len);
        ctx.stroke();
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u }) => {
      const k = seg(u, 0.15, 0.35);
      if (k <= 0 || u > 0.66) return;
      const crack = seg(u, 0.5, 0.62);
      ctx.save();
      const cy = y - 55 * s;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        ctx.lineTo(x + Math.cos(a) * 52 * s, cy + Math.sin(a) * 78 * s);
      }
      ctx.closePath();
      ctx.fillStyle = hsla(196, 90, 85, 0.22 * k);
      ctx.fill();
      ctx.strokeStyle = hsla(0, 0, 100, 0.8 * k);
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      if (crack > 0) {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3;
          jag(ctx, x, cy, x + Math.cos(a) * 60 * s * crack, cy + Math.sin(a) * 80 * s * crack, 4, 6 * s, i * 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },

  // The Riftmaker: reality tears open down the middle and the boss squeezes out through the slit; mirror shards orbit it.
  riftmaker: {
    len: BOSS_LEN, hit: 0.36, shake: 11, wave: ["hsl(318 100% 70%)", "hsl(186 100% 80%)"],
    body: (u) => base(u < 0.5 ? "guard" : settle(u, "flex", 0.66), {
      alpha: seg(u, 0.34, 0.5),
      sx: 0.15 + 0.85 * easeOut(seg(u, 0.34, 0.6)),
      solid: "hsl(318 100% 82%)", solidA: 1 - seg(u, 0.5, 0.8),
    }),
    bursts: [
      { at: 0.36, n: 26, spd: 420, shape: "glyph", a: "hsl(318 100% 72%)", b: "hsl(186 100% 80%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.7, n: 24, spd: 520, shape: "shard", a: "hsl(300 80% 85%)", b: "hsl(0 0% 100%)", grav: 500, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 36, until: 0.36, spd: 0, shape: "glyph", a: "hsl(318 100% 72%)", b: "hsl(260 90% 75%)", grav: 0, add: true, from: "body", dir: "in", spread: 140, life: 0.6 },
    back: ({ ctx, x, y, s, u, t }) => {
      const w = 46 * s * easeOut(seg(u, 0.04, 0.34)) * (1 - easeIn(seg(u, 0.6, 0.76)));
      if (w < 0.5) return;
      const top = y - 190 * s, bot = y + 2;
      ctx.save();
      // the tear: a jagged lens of another sky, starry and violet
      ctx.beginPath();
      ctx.moveTo(x, top);
      for (let i = 1; i < 12; i++) {
        const k = i / 12;
        ctx.lineTo(x - w * Math.sin(k * Math.PI) + wob(i * 2.1) * 6 * s, top + (bot - top) * k);
      }
      ctx.lineTo(x, bot);
      for (let i = 11; i >= 1; i--) {
        const k = i / 12;
        ctx.lineTo(x + w * Math.sin(k * Math.PI) + wob(i * 3.3) * 6 * s, top + (bot - top) * k);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, "hsl(262 70% 10%)");
      g.addColorStop(0.5, "hsl(300 70% 22%)");
      g.addColorStop(1, "hsl(240 70% 12%)");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowColor = "hsl(318 100% 70%)";
      ctx.shadowBlur = 18 * s;
      ctx.strokeStyle = "hsl(318 100% 82%)";
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "hsl(0 0% 100% / 0.85)";
      for (let i = 0; i < 14; i++) {
        const k = (i * 0.37 + t * 0.15) % 1;
        ctx.fillRect(x + wob(i * 5.7) * w * 0.5, top + (bot - top) * k, 2 * s, 2 * s);
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u, t }) => {
      const k = seg(u, 0.36, 0.5) * (1 - seg(u, 0.66, 0.72));
      if (k <= 0) return;
      ctx.save();
      const cy = y - 55 * s;
      for (let i = 0; i < 8; i++) {
        const a = t * 2.4 + (i / 8) * Math.PI * 2;
        const px = x + Math.cos(a) * 80 * s, py = cy + Math.sin(a) * 34 * s;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a * 1.5);
        ctx.beginPath();
        ctx.moveTo(0, -10 * s); ctx.lineTo(7 * s, 6 * s); ctx.lineTo(-6 * s, 8 * s);
        ctx.closePath();
        ctx.fillStyle = hsla(i % 2 ? 318 : 186, 90, 85, 0.75 * k);
        ctx.fill();
        ctx.strokeStyle = hsla(0, 0, 100, k);
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
  },

  // The Hollow King: graves rise in a green fog, a ring of runes burns on the floor and the king rises slowly with souls circling.
  hollow: {
    len: BOSS_LEN, hit: 0.72, shake: 8, wave: ["hsl(140 80% 50%)", "hsl(150 60% 80%)"],
    body: (u, s) => base(settle(u, "rise", 0.74), {
      clip: true, alpha: u < 0.28 ? 0 : 1,
      dy: (1 - easeInOut(seg(u, 0.28, 0.72))) * 150 * s,
      solid: "hsl(140 70% 45%)", solidA: 0.7 * (1 - seg(u, 0.62, 0.88)),
    }),
    bursts: [
      { at: 0.28, n: 18, spd: 220, shape: "smoke", a: "hsl(150 40% 18%)", b: "hsl(140 60% 35%)", grav: -60, add: false, from: "feet", dir: "up", spread: 50 },
      { at: 0.72, n: 30, spd: 420, shape: "smoke", a: "hsl(140 80% 55%)", b: "hsl(150 60% 85%)", grav: -40, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 45, until: 0.72, spd: 140, shape: "smoke", a: "hsl(150 30% 16%)", b: "hsl(140 70% 40%)", grav: -80, add: false, from: "feet", dir: "up", spread: 90 },
    back: ({ ctx, x, ground, s, u, t }) => {
      const k = easeOut(seg(u, 0, 0.25)) * (1 - seg(u, 0.78, 1));
      if (k <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(160, 40, 6, 0.3 * k);
      ctx.fillRect(-400, -400, 2000, 1200);
      glow(ctx, x, ground, 150 * s, 40 * s, hsla(140, 80, 40, 0.45 * k), hsla(140, 80, 30, 0));
      // headstones rise out of the ground on both sides
      for (const [ox, hh, w] of [[-120, 46, 20], [-80, 34, 16], [96, 50, 22], [136, 30, 14]] as const) {
        const h = hh * s * easeOut(seg(u, 0.02, 0.22)) * (1 - easeIn(seg(u, 0.8, 1)));
        if (h <= 0) continue;
        const bx = x + ox * s;
        ctx.fillStyle = "hsl(160 10% 22%)";
        ctx.beginPath();
        ctx.moveTo(bx - w * s * 0.5, ground);
        ctx.lineTo(bx - w * s * 0.5, ground - h + w * s * 0.5);
        ctx.arc(bx, ground - h + w * s * 0.5, w * s * 0.5, Math.PI, 0);
        ctx.lineTo(bx + w * s * 0.5, ground);
        ctx.fill();
        ctx.strokeStyle = hsla(140, 70, 50, 0.6 * k);
        ctx.lineWidth = 1.5 * s;
        ctx.stroke();
      }
      // the rune ring burning on the floor
      ctx.globalCompositeOperation = "lighter";
      const rr = 90 * s * easeOut(seg(u, 0.08, 0.3));
      ctx.strokeStyle = hsla(140, 90, 55, 0.85 * k);
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.ellipse(x, ground + 3, rr, rr * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + t * 0.8;
        const px = x + Math.cos(a) * rr * 0.85, py = ground + 3 + Math.sin(a) * rr * 0.17;
        ctx.fillStyle = hsla(140, 90, 65, 0.8 * k);
        ctx.fillRect(px - 2 * s, py - 4 * s, 4 * s, 8 * s);
      }
      ctx.restore();
    },
    front: ({ ctx, x, y, s, u, t }) => {
      const k = seg(u, 0.3, 0.45) * (1 - seg(u, 0.75, 0.9));
      if (k <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 5; i++) {
        const a = t * 3 + (i / 5) * Math.PI * 2;
        const climb = ((t * 0.6 + i * 0.2) % 1);
        const px = x + Math.cos(a) * 58 * s, py = y - (10 + climb * 120) * s;
        const front = Math.sin(a) > 0;
        const r = (front ? 9 : 6) * s;
        glow(ctx, px, py, r * 2.2, r * 2.2, hsla(140, 90, 70, 0.55 * k), hsla(140, 90, 50, 0));
        ctx.fillStyle = hsla(150, 70, 88, 0.85 * k);
        ctx.beginPath();
        ctx.arc(px, py, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(160, 50, 10, 0.9 * k);
        ctx.fillRect(px - r * 0.35, py - r * 0.15, r * 0.2, r * 0.25);
        ctx.fillRect(px + r * 0.15, py - r * 0.15, r * 0.2, r * 0.25);
      }
      ctx.restore();
    },
  },

  // The Black Sun: the sky goes dark, a black sun with a gold corona sinks, and the boss descends in front of it.
  blacksun: {
    len: BOSS_LEN, hit: 0.7, shake: 15, wave: ["hsl(44 100% 60%)", "hsl(30 30% 8%)"],
    body: (u, s) => base(u < 0.7 ? "float" : u < 0.78 ? "land" : u < 0.88 ? "flex" : "stance", {
      alpha: seg(u, 0.18, 0.38),
      dy: -(1 - easeOut(seg(u, 0.18, 0.7))) * 270 * s,
      solid: "hsl(44 100% 72%)", solidA: 1 - seg(u, 0.55, 0.82),
    }),
    bursts: [
      { at: 0.7, n: 32, spd: 520, shape: "star", a: "hsl(44 100% 62%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.7, n: 18, spd: 360, shape: "dust", a: "hsl(30 20% 25%)", b: "hsl(40 30% 45%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 30, until: 0.7, spd: 160, shape: "spark", a: "hsl(44 100% 65%)", b: "hsl(36 100% 55%)", grav: 0, add: true, from: "body", dir: "out", life: 0.5 },
    back: ({ ctx, x, y, s, u, t }) => {
      const dark = easeOut(seg(u, 0, 0.2)) * (1 - seg(u, 0.75, 1));
      if (dark <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(30, 30, 4, 0.5 * dark);
      ctx.fillRect(-400, -400, 2000, 1200);
      const cy = y - 85 * s - (1 - easeOut(seg(u, 0.1, 0.7))) * 220 * s;
      const r = 70 * s;
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, cy, r * 2.4, r * 2.4, hsla(44, 100, 60, 0.55 * dark), hsla(36, 100, 50, 0));
      ctx.strokeStyle = hsla(44, 100, 68, 0.7 * dark);
      ctx.lineCap = "round";
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + t * 0.6;
        const len = (i % 2 ? 40 : 70) * s;
        ctx.lineWidth = (i % 2 ? 2 : 3.5) * s;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05);
        ctx.lineTo(x + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "hsl(30 30% 3%)";
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hsla(48, 100, 80, dark);
      ctx.lineWidth = 2.5 * s;
      ctx.stroke();
      ctx.restore();
    },
  },
  // The Axiom: the arena goes to open space, a spiral galaxy turns in the sky and falls toward the spot, collapses
  // into one bright point, and the boss unfolds out of it.
  axiom: {
    len: BOSS_LEN, hit: 0.66, shake: 16, wave: ["hsl(272 100% 80%)", "hsl(236 55% 12%)"],
    body: (u, s) => base(u < 0.66 ? "float" : settle(u, "guard", 0.82), {
      alpha: seg(u, 0.62, 0.7),
      sx: 0.1 + 0.9 * easeOut(seg(u, 0.62, 0.8)), sy: 0.1 + 0.9 * easeOut(seg(u, 0.62, 0.8)),
      dy: -(1 - easeOut(seg(u, 0.62, 0.8))) * 60 * s,
      solid: "hsl(48 100% 92%)", solidA: 1 - seg(u, 0.7, 0.92),
    }),
    bursts: [
      { at: 0.66, n: 44, spd: 560, shape: "star", a: "hsl(272 100% 80%)", b: "hsl(48 100% 86%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.66, n: 20, spd: 300, shape: "star", a: "hsl(200 100% 84%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out", life: 1.1 },
    ],
    trickle: { rate: 26, until: 0.66, spd: 200, shape: "star", a: "hsl(272 100% 82%)", b: "hsl(48 100% 86%)", grav: 0, add: true, from: "body", dir: "in", life: 0.5 },
    back: ({ ctx, x, y, s, u, t }) => {
      const dark = easeOut(seg(u, 0, 0.18)) * (1 - seg(u, 0.78, 1));
      if (dark <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(240, 60, 4, 0.62 * dark);
      ctx.fillRect(-400, -400, 2000, 1200);
      // a scatter of fixed stars across the dark
      ctx.fillStyle = hsla(0, 0, 100, 0.8 * dark);
      for (let i = 0; i < 40; i++) {
        const sx = x + wob(i * 3.1) * 520, sy = y - 200 * s + wob(i * 7.7) * 260;
        const tw = 0.5 + 0.5 * Math.sin(t * 4 + i);
        ctx.globalAlpha = dark * tw;
        ctx.fillRect(sx, sy, 2 * s, 2 * s);
      }
      ctx.globalAlpha = 1;
      // the galaxy: falls from the sky toward the spot, shrinking and spinning faster as it collapses
      const fall = easeIn(seg(u, 0.12, 0.62));
      const gx = x, gy = lerp(y - 230 * s, y - 50 * s, fall);
      const R = lerp(150, 6, fall) * s;
      if (u < 0.66) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, gx, gy, R * 1.2, R * 0.55, hsla(272, 100, 70, 0.45 * dark), hsla(272, 100, 60, 0));
        const spin = t * (1.5 + fall * 10);
        for (let arm = 0; arm < 2; arm++) {
          for (let i = 0; i < 46; i++) {
            const k = i / 45;
            const an = spin + arm * Math.PI + k * 4.2;
            const r = k * R;
            const px = gx + Math.cos(an) * r, py = gy + Math.sin(an) * r * 0.42;
            ctx.fillStyle = i % 5 === 0 ? hsla(48, 100, 86, 0.9 * dark) : hsla(272 - k * 70, 100, 80, (0.9 - k * 0.5) * dark);
            ctx.beginPath();
            ctx.arc(px, py, (2.6 - k * 1.4) * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        glow(ctx, gx, gy, 16 * s, 16 * s, hsla(0, 0, 100, dark), hsla(48, 100, 80, 0));
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    },
  },
  // The Lanternmaw: the arena sinks into deep dark water, one small light drifts down out of the black and hangs
  // at head height, swaying, and the boss looms up out of the dark behind its own lure.
  lanternmaw: {
    len: BOSS_LEN, hit: 0.64, shake: 12, wave: ["hsl(66 100% 64%)", "hsl(196 48% 11%)"],
    body: (u, s) => base(u < 0.64 ? "float" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.4, 0.66),
      dy: (1 - easeOut(seg(u, 0.4, 0.7))) * 50 * s,
      solid: "hsl(196 60% 6%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.64, n: 30, spd: 420, shape: "dot", a: "hsl(66 100% 70%)", b: "hsl(180 80% 76%)", grav: -60, add: true, from: "body", dir: "out" },
      { at: 0.64, n: 16, spd: 220, shape: "smoke", a: "hsl(196 50% 8%)", b: "hsl(190 40% 18%)", grav: -30, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 22, until: 0.64, spd: 60, shape: "dot", a: "hsl(180 70% 76%)", b: "hsl(190 60% 60%)", grav: -120, add: true, from: "feet", dir: "out", life: 0.9 },
    back: ({ ctx, x, y, s, u, t }) => {
      const dark = easeOut(seg(u, 0, 0.2)) * (1 - seg(u, 0.78, 1));
      if (dark <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(200, 60, 4, 0.66 * dark);
      ctx.fillRect(-400, -400, 2000, 1200);
      // shafts of dim light from the surface, far above
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 4; i++) {
        const sx = x + wob(i * 4.3) * 420;
        ctx.fillStyle = hsla(180, 60, 60, 0.05 * dark);
        ctx.beginPath();
        ctx.moveTo(sx - 20 * s, y - 420 * s);
        ctx.lineTo(sx + 20 * s, y - 420 * s);
        ctx.lineTo(sx + 70 * s + Math.sin(t + i) * 10 * s, y + 40 * s);
        ctx.lineTo(sx - 10 * s + Math.sin(t + i) * 10 * s, y + 40 * s);
        ctx.fill();
      }
      // the lure: drifts down from above and hangs, swaying, just in front of where the boss will be
      const fall = easeOut(seg(u, 0.04, 0.42));
      const lx = x + 24 * s + Math.sin(t * 2.2) * 14 * s * (1 - seg(u, 0.5, 0.7));
      const ly = lerp(y - 320 * s, y - 112 * s, fall);
      ctx.strokeStyle = hsla(186, 40, 40, 0.6 * dark);
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 400 * s * (1 - seg(u, 0.4, 0.64)));
      ctx.lineTo(lx, ly);
      ctx.stroke();
      glow(ctx, lx, ly, 40 * s, 40 * s, hsla(66, 100, 66, 0.75 * dark), hsla(66, 100, 60, 0));
      ctx.fillStyle = hsla(66, 100, 92, dark);
      ctx.beginPath();
      ctx.arc(lx, ly, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      // the shape behind the light: a pale eye opening in the dark just before the boss arrives
      const eye = seg(u, 0.3, 0.5) * (1 - seg(u, 0.6, 0.7));
      if (eye > 0) {
        ctx.fillStyle = hsla(60, 30, 85, 0.85 * eye);
        ctx.beginPath();
        ctx.ellipse(x, y - 150 * s, 46 * s, 16 * s * eye, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(64, 100, 50, eye);
        ctx.beginPath();
        ctx.arc(x + 6 * s, y - 150 * s, 13 * s * eye, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(200, 60, 3, eye);
        ctx.beginPath();
        ctx.ellipse(x + 6 * s, y - 150 * s, 3 * s, 12 * s * eye, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // The Sporemother: the floor splits and pale roots crawl out across it, a ring of mushrooms bursts up in a
  // circle, they all open their caps and sing, and the boss grows up out of the middle of the ring.
  sporemother: {
    len: BOSS_LEN, hit: 0.62, shake: 10, wave: ["hsl(170 100% 64%)", "hsl(318 26% 17%)"],
    body: (u, s) => base(u < 0.62 ? "rise" : settle(u, "flex", 0.8), {
      alpha: seg(u, 0.36, 0.6),
      dy: (1 - easeOut(seg(u, 0.36, 0.64))) * 70 * s,
      sy: 0.4 + 0.6 * easeOut(seg(u, 0.36, 0.64)), clip: true,
      solid: "hsl(318 30% 14%)", solidA: 1 - seg(u, 0.58, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 34, spd: 360, shape: "dust", a: "hsl(170 100% 70%)", b: "hsl(320 70% 84%)", grav: -40, add: true, from: "body", dir: "out" },
      { at: 0.62, n: 14, spd: 260, shape: "leaf", a: "hsl(316 30% 30%)", b: "hsl(24 30% 26%)", grav: 300, add: false, from: "feet", dir: "up" },
    ],
    trickle: { rate: 26, until: 0.62, spd: 70, shape: "dust", a: "hsl(170 100% 70%)", b: "hsl(320 60% 80%)", grav: -90, add: true, from: "feet", dir: "out", life: 1 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.16) * (1 - seg(u, 0.8, 1));
      if (on <= 0) return;
      ctx.save();
      // roots crawling out across the floor
      ctx.strokeStyle = hsla(40, 20, 74, 0.85 * on);
      ctx.lineCap = "round";
      const grow = easeOut(seg(u, 0.02, 0.34));
      for (let i = 0; i < 8; i++) {
        const dir = i % 2 ? 1 : -1, len = (90 + wob(i * 2.7) * 60 + 60) * s * grow;
        ctx.lineWidth = (4 - (i % 3)) * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k <= 6; k++) ctx.lineTo(x + dir * (len * k) / 6, y + Math.sin(k * 1.7 + i) * 3 * s);
        ctx.stroke();
      }
      // the ring of mushrooms bursting up, then opening and singing
      const pop = easeOut(seg(u, 0.18, 0.4));
      for (let i = 0; i < 7; i++) {
        const mx = x + (i - 3) * 30 * s, h = (14 + (i % 3) * 8) * s * pop;
        if (h <= 0) continue;
        ctx.strokeStyle = hsla(40, 20, 80, on);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(mx, y);
        ctx.lineTo(mx, y - h);
        ctx.stroke();
        ctx.fillStyle = hsla(320, 30, 38, on);
        ctx.beginPath();
        ctx.ellipse(mx, y - h, 9 * s * pop, 6 * s * pop, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        const sing = seg(u, 0.32, 0.5);
        if (sing > 0) glow(ctx, mx, y - h - 6 * s, 14 * s, 14 * s * (1 + Math.sin(t * 8 + i) * 0.2), hsla(170, 100, 66, 0.6 * sing * on), hsla(170, 100, 60, 0));
      }
      ctx.restore();
    },
  },
  // The Mnemovore: the arena drains of colour like an old photograph, a doorway that was never there is drawn
  // in thin pale lines, it opens onto white, and the boss steps out of it while the doorway is forgotten again.
  mnemovore: {
    len: BOSS_LEN, hit: 0.6, shake: 8, wave: ["hsl(300 100% 82%)", "hsl(262 18% 20%)"],
    body: (u, s) => base(u < 0.6 ? "float" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.4, 0.6),
      dx: (1 - easeOut(seg(u, 0.4, 0.62))) * -18 * s,
      solid: "hsl(40 30% 92%)", solidA: 1 - seg(u, 0.56, 0.84),
    }),
    bursts: [
      { at: 0.6, n: 28, spd: 320, shape: "pixel", a: "hsl(300 100% 84%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.6, n: 12, spd: 180, shape: "glyph", a: "hsl(40 30% 88%)", b: "hsl(270 20% 60%)", grav: 60, add: false, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, s, u }) => {
      const on = easeOut(seg(u, 0, 0.18)) * (1 - seg(u, 0.78, 1));
      if (on <= 0) return;
      ctx.save();
      // everything fades like an old photograph
      ctx.fillStyle = hsla(36, 20, 80, 0.32 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // a doorway that was never there, drawn in pale lines, then opening onto white
      const draw = easeOut(seg(u, 0.08, 0.34));
      const dw = 40 * s, dh = 120 * s;
      ctx.strokeStyle = hsla(300, 60, 70, 0.9 * on);
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(x - dw, y);
      ctx.lineTo(x - dw, y - dh * Math.min(1, draw * 2));
      if (draw > 0.5) ctx.lineTo(x - dw + 2 * dw * Math.min(1, (draw - 0.5) * 4), y - dh);
      if (draw > 0.75) ctx.lineTo(x + dw, y - dh + dh * Math.min(1, (draw - 0.75) * 4));
      ctx.stroke();
      const open = seg(u, 0.34, 0.5) * (1 - seg(u, 0.64, 0.78));
      if (open > 0) {
        ctx.fillStyle = hsla(40, 30, 96, open * on);
        ctx.fillRect(x - dw, y - dh, 2 * dw, dh);
        glow(ctx, x, y - dh / 2, 90 * s, 90 * s, hsla(300, 100, 90, 0.5 * open), hsla(300, 100, 80, 0));
      }
      ctx.restore();
    },
  },
  // The Dustmoth: the moon's light gutters, a cloud of dust and small moths spirals down out of the dark, the
  // dust gathers into a huge pair of folded wings, and they open on the boss with a wingbeat that shakes the arena.
  dustmoth: {
    len: BOSS_LEN, hit: 0.66, shake: 14, wave: ["hsl(208 100% 84%)", "hsl(32 12% 22%)"],
    body: (u, s) => base(u < 0.66 ? "air" : settle(u, "land", 0.8), {
      alpha: seg(u, 0.44, 0.66),
      dy: -(1 - easeOut(seg(u, 0.3, 0.66))) * 120 * s,
      solid: "hsl(34 16% 30%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.66, n: 40, spd: 520, shape: "dust", a: "hsl(40 40% 80%)", b: "hsl(208 100% 86%)", grav: 80, add: false, from: "body", dir: "out" },
      { at: 0.66, n: 18, spd: 300, shape: "star", a: "hsl(208 100% 88%)", b: "hsl(0 0% 100%)", grav: -20, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 30, until: 0.62, spd: 120, shape: "leaf", a: "hsl(36 20% 60%)", b: "hsl(40 30% 80%)", grav: 120, add: false, from: "body", dir: "out", life: 0.9 },
    back: ({ ctx, x, y, s, u, t }) => {
      const dark = easeOut(seg(u, 0, 0.2)) * (1 - seg(u, 0.8, 1));
      if (dark <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(230, 40, 6, 0.55 * dark);
      ctx.fillRect(-400, -400, 2000, 1200);
      // dust spiralling down out of the dark
      const fall = seg(u, 0.05, 0.6);
      ctx.fillStyle = hsla(40, 30, 80, 0.8 * dark);
      for (let i = 0; i < 40; i++) {
        const k = (i / 40 + fall) % 1;
        const r = (140 - k * 120) * s, a = t * 2 + i * 0.7;
        ctx.fillRect(x + Math.cos(a) * r, y - 90 * s - 200 * s * (1 - k) + Math.sin(a) * r * 0.3, 2 * s, 2 * s);
      }
      // the dust gathers into folded wings, which open as it lands
      const form = easeOut(seg(u, 0.36, 0.6));
      const spread = easeOut(seg(u, 0.6, 0.74));
      if (form > 0) {
        for (const dir of [1, -1]) {
          ctx.fillStyle = hsla(34, 20, 40, 0.9 * form * dark);
          ctx.beginPath();
          ctx.moveTo(x, y - 80 * s);
          ctx.quadraticCurveTo(x + dir * (20 + spread * 110) * s, y - (150 + spread * 40) * s, x + dir * (14 + spread * 120) * s, y - (20 + spread * 40) * s);
          ctx.quadraticCurveTo(x + dir * 10 * s, y - 30 * s, x, y - 80 * s);
          ctx.fill();
          if (spread > 0) {
            glow(ctx, x + dir * 70 * s * spread, y - 100 * s, 16 * s, 16 * s, hsla(40, 90, 60, spread * dark), hsla(40, 90, 50, 0));
          }
        }
      }
      ctx.restore();
    },
  },
  // The Somnarch: the light goes soft and gold, closed eyes open one by one in the dark all round the arena, a
  // slow spiral of dream dust turns on the floor, and the boss rises out of it as if waking from the ground.
  somnarch: {
    len: BOSS_LEN, hit: 0.64, shake: 10, wave: ["hsl(46 100% 74%)", "hsl(250 34% 18%)"],
    body: (u, s) => base(u < 0.64 ? "rise" : settle(u, "flex", 0.8), {
      alpha: seg(u, 0.4, 0.64),
      dy: (1 - easeOut(seg(u, 0.4, 0.66))) * 60 * s,
      sy: 0.5 + 0.5 * easeOut(seg(u, 0.4, 0.66)), clip: true,
      solid: "hsl(250 34% 20%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.64, n: 34, spd: 380, shape: "star", a: "hsl(46 100% 76%)", b: "hsl(260 80% 88%)", grav: -30, add: true, from: "body", dir: "out" },
      { at: 0.64, n: 16, spd: 220, shape: "bubble", a: "hsl(256 60% 80%)", b: "hsl(46 100% 84%)", grav: -80, add: true, from: "feet", dir: "up" },
    ],
    trickle: { rate: 24, until: 0.64, spd: 60, shape: "star", a: "hsl(46 100% 80%)", b: "hsl(256 80% 86%)", grav: -70, add: true, from: "feet", dir: "out", life: 1 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.18) * (1 - seg(u, 0.82, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(250, 40, 8, 0.45 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // eyes opening in the dark, one after another
      for (let i = 0; i < 10; i++) {
        const open = easeOut(seg(u, 0.06 + i * 0.04, 0.16 + i * 0.04));
        if (open <= 0) continue;
        const ex = x + wob(i * 3.1) * 320 * s, ey = y - (90 + Math.abs(wob(i * 1.7)) * 180) * s;
        ctx.fillStyle = hsla(46, 100, 74, 0.85 * on);
        ctx.beginPath();
        ctx.ellipse(ex, ey, 9 * s, 5 * s * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(250, 50, 8, on);
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2 * s * open, 0, Math.PI * 2);
        ctx.fill();
      }
      // a slow spiral of dream dust turning on the floor
      const turn = easeOut(seg(u, 0.1, 0.6));
      ctx.strokeStyle = hsla(46, 100, 76, 0.7 * on);
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = i * 0.22 + t * 1.5, r = i * 1.6 * s * turn;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.22;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    },
  },
  // The Hush: every sound in the arena stops, red rings spread across the floor without a sound, a great
  // cracked bell drops out of the dark on a black rope, and the boss is standing where it lands.
  hush: {
    len: BOSS_LEN, hit: 0.62, shake: 16, wave: ["hsl(354 100% 66%)", "hsl(350 14% 10%)"],
    body: (u, s) => base(u < 0.62 ? "air" : settle(u, "land", 0.8), {
      alpha: seg(u, 0.5, 0.62),
      dy: -(1 - easeIn(seg(u, 0.36, 0.62))) * 240 * s,
      solid: "hsl(350 14% 10%)", solidA: 1 - seg(u, 0.6, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 30, spd: 520, shape: "ring", a: "hsl(354 100% 70%)", b: "hsl(36 70% 70%)", grav: 0, add: true, from: "feet", dir: "out" },
      { at: 0.62, n: 18, spd: 300, shape: "dust", a: "hsl(350 10% 30%)", b: "hsl(30 20% 50%)", grav: 400, add: false, from: "feet", dir: "up" },
    ],
    back: ({ ctx, x, y, s, u }) => {
      const on = seg(u, 0, 0.14) * (1 - seg(u, 0.84, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(350, 30, 4, 0.5 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // red rings, spreading in total silence
      for (let i = 0; i < 4; i++) {
        const k = seg(u, 0.04 + i * 0.1, 0.4 + i * 0.1);
        if (k <= 0 || k >= 1) continue;
        ctx.strokeStyle = hsla(354, 100, 66, (1 - k) * 0.8 * on);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, y, k * 340 * s, k * 60 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // the bell dropping out of the dark on its rope
      const drop = easeIn(seg(u, 0.3, 0.62));
      const by = y - 420 * s + drop * 320 * s;
      if (u < 0.7) {
        ctx.strokeStyle = hsla(350, 10, 6, on);
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.moveTo(x, -400);
        ctx.lineTo(x, by - 40 * s);
        ctx.stroke();
        ctx.fillStyle = hsla(32, 40, 34, on * (1 - seg(u, 0.6, 0.7)));
        ctx.beginPath();
        ctx.moveTo(x - 14 * s, by - 40 * s);
        ctx.quadraticCurveTo(x - 22 * s, by, x - 40 * s, by + 20 * s);
        ctx.lineTo(x + 40 * s, by + 20 * s);
        ctx.quadraticCurveTo(x + 22 * s, by, x + 14 * s, by - 40 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // The Elder Dark: the stars go out one by one, the floor turns to night sky, arms of the dark reach up out of
  // it from every side, and an eye the size of the arena opens behind them as the boss climbs up through the floor.
  elderdark: {
    len: BOSS_LEN, hit: 0.7, shake: 20, wave: ["hsl(268 100% 78%)", "hsl(150 100% 60%)"],
    body: (u, s) => base(u < 0.7 ? "rise" : settle(u, "flex", 0.86), {
      alpha: seg(u, 0.46, 0.7),
      dy: (1 - easeOut(seg(u, 0.46, 0.72))) * 90 * s,
      sy: 0.3 + 0.7 * easeOut(seg(u, 0.46, 0.72)), clip: true,
      solid: "hsl(262 50% 6%)", solidA: 1 - seg(u, 0.66, 0.9),
    }),
    bursts: [
      { at: 0.7, n: 44, spd: 560, shape: "star", a: "hsl(268 100% 82%)", b: "hsl(0 0% 100%)", grav: -20, add: true, from: "body", dir: "out" },
      { at: 0.7, n: 24, spd: 340, shape: "dust", a: "hsl(150 100% 60%)", b: "hsl(262 60% 20%)", grav: 160, add: true, from: "feet", dir: "up" },
    ],
    trickle: { rate: 30, until: 0.7, spd: 90, shape: "star", a: "hsl(268 100% 84%)", b: "hsl(150 100% 70%)", grav: -100, add: true, from: "feet", dir: "out", life: 1.1 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.2) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(262, 60, 3, 0.7 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the eye behind everything, opening slowly
      const open = easeInOut(seg(u, 0.3, 0.72));
      if (open > 0) {
        const ey = y - 200 * s;
        glow(ctx, x, ey, 260 * s, 160 * s * open, hsla(150, 100, 50, 0.3 * on), hsla(150, 100, 50, 0));
        ctx.fillStyle = hsla(262, 60, 2, on);
        ctx.strokeStyle = hsla(268, 100, 80, on);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, ey, 230 * s, 110 * s * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hsla(150, 100, 56, on * open);
        ctx.beginPath();
        ctx.arc(x, ey, 70 * s * open, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hsla(262, 60, 2, on);
        ctx.beginPath();
        ctx.ellipse(x, ey, 12 * s, 62 * s * open, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // arms of the dark reaching up from the floor on every side
      const reach = easeOut(seg(u, 0.12, 0.6));
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1, bx = x + side * (80 + (i >> 1) * 70) * s;
        const h = (180 + Math.abs(wob(i * 2.3)) * 120) * s * reach, sw = Math.sin(t * 2 + i) * 20 * s;
        ctx.strokeStyle = hsla(262, 50, 6, on);
        ctx.lineWidth = (14 - (i >> 1) * 2) * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx, y + 10 * s);
        ctx.quadraticCurveTo(bx - side * 40 * s + sw, y - h * 0.6, bx + side * 10 * s + sw, y - h);
        ctx.stroke();
        ctx.strokeStyle = hsla(268, 100, 74, 0.5 * on);
        ctx.lineWidth = 1.4 * s;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  // Perihelion: the sky darkens, a comet streaks down out of the corner of it trailing cold fire, and hits the floor
  // in a flash of white; ice spikes up round the crater, and the boss stands up out of the light.
  perihelion: {
    len: BOSS_LEN, hit: 0.55, shake: 18, wave: ["hsl(190 100% 80%)", "hsl(44 100% 76%)"],
    body: (u) => base(u < 0.55 ? "crouch" : settle(u, "land", 0.74), {
      alpha: u < 0.55 ? 0 : 1,
      solid: "hsl(190 100% 92%)", solidA: 1 - seg(u, 0.55, 0.86),
    }),
    bursts: [
      { at: 0.55, n: 40, spd: 600, shape: "flake", a: "hsl(196 100% 82%)", b: "hsl(0 0% 100%)", grav: 300, add: true, from: "feet", dir: "up" },
      { at: 0.55, n: 24, spd: 420, shape: "ember", a: "hsl(190 100% 70%)", b: "hsl(44 100% 76%)", grav: -60, add: true, from: "body", dir: "out" },
      { at: 0.57, n: 16, spd: 300, shape: "dust", a: "hsl(210 20% 60%)", b: "hsl(210 20% 80%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 26, until: 0.55, spd: 40, shape: "flake", a: "hsl(196 100% 86%)", b: "hsl(0 0% 100%)", grav: 120, add: true, from: "sky", dir: "out", spread: 300, life: 1.2 },
    back: ({ ctx, x, y, s, u, face }) => {
      const on = seg(u, 0, 0.15) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(214, 50, 6, 0.55 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      if (u < 0.58) {
        // the comet falling, its tail stretched back along the way it came
        const k = easeIn(seg(u, 0.04, 0.55));
        const sx = x - face * 620 * s, sy = y - 540 * s;
        const cx = lerp(sx, x, k), cy = lerp(sy, y - 16 * s, k);
        const tx = cx + (sx - x) * 0.4, ty = cy + (sy - y) * 0.4;
        ctx.globalCompositeOperation = "lighter";
        for (const [w, col] of [[30, [205, 100, 60]], [14, [190, 100, 80]], [5, [0, 0, 100]]] as const) {
          const g = ctx.createLinearGradient(cx, cy, tx, ty);
          g.addColorStop(0, hsla(col[0], col[1], col[2], 0.8 * on));
          g.addColorStop(1, hsla(col[0], col[1], col[2], 0));
          ctx.strokeStyle = g;
          ctx.lineWidth = w * s;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
        glow(ctx, cx, cy, 46 * s, 46 * s, hsla(190, 100, 80, 0.9 * on), hsla(190, 100, 70, 0));
        ctx.fillStyle = hsla(0, 0, 100, on);
        ctx.beginPath();
        ctx.arc(cx, cy, 10 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      } else {
        // the crater: a glow on the floor and spikes of comet ice round it
        const k = seg(u, 0.55, 0.7), fade = 1 - seg(u, 0.74, 0.96);
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y, 150 * s, 40 * s, hsla(190, 100, 76, 0.6 * fade), hsla(190, 100, 70, 0));
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 8; i++) {
          const side = i % 2 ? 1 : -1, bx = x + side * (40 + (i >> 1) * 26) * s;
          const h = easeOut(k) * (30 + Math.abs(wob(i * 3.1)) * 40) * s;
          ctx.fillStyle = hsla(196, 70, 82, 0.95 * fade);
          ctx.strokeStyle = hsla(250, 32, 14, fade);
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(bx - 7 * s, y);
          ctx.lineTo(bx + side * 6 * s, y - h);
          ctx.lineTo(bx + 7 * s, y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  // Asterion: the arena goes dark and the Hunter's constellation lights up over it one star at a time, the lines
  // join, and then the whole figure in the sky draws down into one body and lands, spear first.
  asterion: {
    len: BOSS_LEN, hit: 0.66, shake: 12, wave: ["hsl(44 100% 76%)", "hsl(220 90% 80%)"],
    body: (u) => base(u < 0.66 ? "float" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.6, 0.68),
      solid: "hsl(48 100% 90%)", solidA: 1 - seg(u, 0.66, 0.9),
    }),
    bursts: [
      { at: 0.66, n: 40, spd: 520, shape: "star", a: "hsl(44 100% 80%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.66, n: 16, spd: 260, shape: "spark", a: "hsl(220 90% 80%)", b: "hsl(44 100% 86%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u, t, face }) => {
      const on = seg(u, 0, 0.15) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(232, 60, 5, 0.65 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the Hunter in the sky: head, shoulders, spear arm raised, belt, knees and feet
      const pts: [number, number][] = [[0, -62], [-14, -46], [14, -46], [30, -34], [42, -58], [-28, -30], [-36, -12], [-6, -10], [0, -8], [6, -6], [-12, 16], [12, 16], [-16, 40], [16, 40]];
      const lines: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [1, 7], [2, 9], [7, 8], [8, 9], [7, 10], [9, 11], [10, 12], [11, 13]];
      const pull = easeIn(seg(u, 0.5, 0.66));
      const sc = lerp(2.6, 1, pull) * s, cy = lerp(y - 200 * s, y - 50 * s, pull);
      const at = (i: number) => ({ x: x + pts[i][0] * face * sc, y: cy + pts[i][1] * sc });
      const fade = u < 0.66 ? 1 : 1 - seg(u, 0.66, 0.74);
      const joined = seg(u, 0.36, 0.5);
      if (joined > 0) {
        ctx.strokeStyle = hsla(44, 100, 80, 0.6 * on * fade);
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        lines.slice(0, Math.ceil(lines.length * joined)).forEach(([a, b]) => {
          const A = at(a), B = at(b);
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(B.x, B.y);
        });
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "lighter";
      pts.forEach((_, i) => {
        const lit = seg(u, 0.04 + i * 0.022, 0.08 + i * 0.022);
        if (lit <= 0) return;
        const q = at(i), r = (i === 0 ? 7 : 5) * s * (0.8 + 0.2 * Math.sin(t * 6 + i));
        glow(ctx, q.x, q.y, r * 3, r * 3, hsla(44, 100, 80, 0.8 * lit * on * fade), hsla(44, 100, 70, 0));
        ctx.fillStyle = hsla(48, 100, 94, lit * on * fade);
        ctx.fillRect(q.x - r * 0.4, q.y - r * 0.4, r * 0.8, r * 0.8);
      });
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    },
  },
  // Carina: the arena dims and a cloud of rose and green gas rolls in across the sky, stars blinking on inside it.
  // The cloud draws together into one bright knot, a new star flares, and the Star Mother steps out of its light.
  carina: {
    len: BOSS_LEN, hit: 0.62, shake: 10, wave: ["hsl(326 100% 76%)", "hsl(172 100% 74%)"],
    body: (u) => base(u < 0.62 ? "float" : settle(u, "guard", 0.78), {
      alpha: seg(u, 0.56, 0.66),
      solid: "hsl(326 100% 88%)", solidA: 1 - seg(u, 0.62, 0.9),
    }),
    bursts: [
      { at: 0.62, n: 44, spd: 480, shape: "star", a: "hsl(326 100% 80%)", b: "hsl(48 100% 94%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.62, n: 26, spd: 220, shape: "smoke", a: "hsl(300 40% 30%)", b: "hsl(172 60% 50%)", grav: -40, add: false, from: "body", dir: "out" },
      { at: 0.64, n: 18, spd: 260, shape: "dust", a: "hsl(172 100% 76%)", b: "hsl(326 100% 84%)", grav: 0, add: true, from: "feet", dir: "flat" },
    ],
    trickle: { rate: 18, until: 0.6, spd: 30, shape: "star", a: "hsl(48 100% 94%)", b: "hsl(326 100% 84%)", grav: 0, add: true, from: "sky", dir: "out", spread: 340, life: 1 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.15) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(300, 50, 5, 0.55 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the cloud: wide puffs that roll in and then pull together into one knot over the fighter
      const gather = easeIn(seg(u, 0.3, 0.62)), fade = u < 0.62 ? 1 : 1 - seg(u, 0.62, 0.8);
      const cy = y - 90 * s;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + t * 0.4;
        const r = lerp(260, 20, gather) * s * (0.7 + (i % 3) * 0.2);
        const px = x + Math.cos(a) * r * 1.4, py = cy + Math.sin(a) * r * 0.6;
        const sz = lerp(110, 40, gather) * s;
        glow(ctx, px, py, sz, sz * 0.7, i % 2 ? hsla(172, 90, 56, 0.3 * on * fade) : hsla(326, 100, 64, 0.34 * on * fade), hsla(310, 80, 50, 0));
      }
      // stars switching on in the cloud, one after another
      for (let i = 0; i < 16; i++) {
        const lit = seg(u, 0.08 + i * 0.02, 0.12 + i * 0.02);
        if (lit <= 0) continue;
        const a = i * 2.3 + t * 0.4, r = lerp(220, 10, gather) * s * (0.4 + ((i * 7) % 10) / 14);
        const px = x + Math.cos(a) * r * 1.3, py = cy + Math.sin(a) * r * 0.6;
        ctx.fillStyle = hsla(48, 100, 94, lit * on * fade);
        ctx.fillRect(px - 1.8 * s, py - 1.8 * s, 3.6 * s, 3.6 * s);
      }
      // the knot flares into a new star the moment she arrives
      const flare = seg(u, 0.5, 0.62) * (1 - seg(u, 0.62, 0.8));
      if (flare > 0) glow(ctx, x, lerp(cy, y - 50 * s, seg(u, 0.55, 0.62)), 120 * s * flare, 120 * s * flare, hsla(48, 100, 96, 0.9 * flare), hsla(326, 100, 70, 0));
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    },
  },
  // Orogen: the floor shudders, a jade crack runs across it, and a peak of grey stone pushes up out of the ground,
  // taller and taller, shedding rock. At the top it splits open and the Titan steps out of its own mountain.
  orogen: {
    len: BOSS_LEN, hit: 0.64, shake: 16, wave: ["hsl(150 90% 66%)", "hsl(28 10% 30%)"],
    body: (u, s) => base(u < 0.64 ? "crouch" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.5, 0.64), clip: u < 0.64,
      dy: (1 - easeOut(seg(u, 0.5, 0.64))) * 60 * s,
      solid: "hsl(28 10% 48%)", solidA: 1 - seg(u, 0.62, 0.88),
    }),
    bursts: [
      { at: 0.64, n: 34, spd: 520, shape: "chunk", a: "hsl(28 10% 46%)", b: "hsl(28 10% 70%)", grav: 1100, add: false, from: "body", dir: "out" },
      { at: 0.64, n: 22, spd: 300, shape: "dust", a: "hsl(28 10% 60%)", b: "hsl(150 60% 70%)", grav: 0, add: false, from: "feet", dir: "flat" },
      { at: 0.66, n: 18, spd: 260, shape: "spark", a: "hsl(150 100% 70%)", b: "hsl(150 100% 90%)", grav: -100, add: true, from: "feet", dir: "up" },
    ],
    trickle: { rate: 16, until: 0.6, spd: 120, shape: "chunk", a: "hsl(28 10% 44%)", b: "hsl(28 10% 64%)", grav: 900, add: false, from: "feet", dir: "up", spread: 60, life: 0.8 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.84, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(28, 20, 8, 0.4 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // a jade crack running out along the floor from where it will stand
      const run = easeOut(seg(u, 0.02, 0.3));
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = hsla(150, 100, 66, 0.9 * on);
      ctx.lineWidth = 3 * s;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 1; i <= 8; i++) ctx.lineTo(x + dir * i * 40 * s * run, y + Math.sin(i * 2.1 + dir) * 4 * s);
        ctx.stroke();
      }
      glow(ctx, x, y, 160 * s * run, 20 * s * run, hsla(150, 100, 66, 0.5 * on), hsla(150, 100, 50, 0));
      ctx.globalCompositeOperation = "source-over";
      // the peak rising out of the ground, then splitting open at the top as the Titan steps out
      const rise = easeOut(seg(u, 0.12, 0.5)), split = seg(u, 0.56, 0.7), fade = 1 - seg(u, 0.64, 0.84);
      if (rise > 0 && fade > 0) {
        const h = 190 * s * rise, w = 90 * s, shake = Math.sin(t * 60) * 2 * s * (1 - split);
        for (const side of [-1, 1]) {
          const off = side * split * 40 * s;
          ctx.fillStyle = hsla(28, 10, side < 0 ? 34 : 28, fade);
          ctx.strokeStyle = hsla(250, 32, 14, fade);
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(x + shake + off, y);
          ctx.lineTo(x + side * w + shake + off, y);
          ctx.lineTo(x + side * 12 * s + shake + off, y - h);
          ctx.lineTo(x + shake + off, y - h - 10 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // snow on the cap
          ctx.fillStyle = hsla(0, 0, 96, 0.9 * fade);
          ctx.beginPath();
          ctx.moveTo(x + shake + off, y - h - 10 * s);
          ctx.lineTo(x + side * 12 * s + shake + off, y - h);
          ctx.lineTo(x + side * 22 * s + shake + off, y - h + 26 * s * rise);
          ctx.lineTo(x + shake + off, y - h + 18 * s * rise);
          ctx.closePath();
          ctx.fill();
        }
        if (split > 0) {
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, x, y - h * 0.5, 50 * s * split, h * 0.6, hsla(150, 100, 70, 0.8 * fade), hsla(150, 100, 50, 0));
          ctx.globalCompositeOperation = "source-over";
        }
      }
      ctx.restore();
    },
  },
  // Gnarlroot: roots break up through the floor all round the spot, writhing, and wind together into a trunk that
  // grows and grows. Leaves burst from the top in a green flash, and the trunk unwinds into the Titan.
  gnarlroot: {
    len: BOSS_LEN, hit: 0.62, shake: 10, wave: ["hsl(92 90% 64%)", "hsl(24 30% 22%)"],
    body: (u) => base(u < 0.62 ? "rise" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.52, 0.62),
      solid: "hsl(28 34% 30%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.62, n: 40, spd: 420, shape: "leaf", a: "hsl(96 70% 46%)", b: "hsl(80 100% 72%)", grav: 160, add: false, from: "body", dir: "out" },
      { at: 0.62, n: 18, spd: 260, shape: "chunk", a: "hsl(24 30% 26%)", b: "hsl(30 30% 40%)", grav: 900, add: false, from: "feet", dir: "up" },
      { at: 0.64, n: 20, spd: 200, shape: "spark", a: "hsl(80 100% 70%)", b: "hsl(60 100% 86%)", grav: -40, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 14, until: 0.6, spd: 40, shape: "leaf", a: "hsl(96 60% 44%)", b: "hsl(80 100% 70%)", grav: 80, add: false, from: "sky", dir: "out", spread: 360, life: 1.2 },
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.84, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(100, 40, 6, 0.45 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // roots breaking out of the floor and leaning in toward the middle, winding tighter as they grow
      const grow = easeOut(seg(u, 0.06, 0.5)), wind = seg(u, 0.3, 0.6), fade = 1 - seg(u, 0.62, 0.82);
      if (grow > 0 && fade > 0) {
        ctx.lineCap = "round";
        for (let i = 0; i < 7; i++) {
          const fromX = x + (i - 3) * 46 * s * (1 - wind * 0.85);
          const topY = y - (90 + (i % 3) * 40) * s * grow;
          const sway = Math.sin(t * 3 + i) * 8 * s * (1 - wind);
          ctx.strokeStyle = hsla(24, 30, 18 + (i % 3) * 5, fade);
          ctx.lineWidth = (10 - Math.abs(i - 3) * 1.6) * s;
          ctx.beginPath();
          ctx.moveTo(fromX, y + 4 * s);
          ctx.quadraticCurveTo(fromX + sway, (y + topY) / 2, x + (fromX - x) * 0.2 + sway, topY);
          ctx.stroke();
        }
        // a green glow in the knot at the top, about to leaf
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y - 130 * s * grow, 60 * s * wind, 60 * s * wind, hsla(92, 100, 64, 0.6 * fade), hsla(92, 100, 50, 0));
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    },
  },
  // Ambrel: gold light seeps across the floor and the air goes thick and honey-coloured. A great bead of amber drips
  // down out of the dark, slow as resin, and sets on the ground; something moves inside it, and it cracks open.
  ambrel: {
    len: BOSS_LEN, hit: 0.66, shake: 9, wave: ["hsl(46 100% 72%)", "hsl(30 80% 30%)"],
    body: (u) => base(u < 0.66 ? "crouch" : settle(u, "guard", 0.82), {
      alpha: seg(u, 0.58, 0.66),
      solid: "hsl(40 100% 60%)", solidA: 1 - seg(u, 0.64, 0.9),
    }),
    bursts: [
      { at: 0.66, n: 36, spd: 460, shape: "shard", a: "hsl(40 100% 54%)", b: "hsl(50 100% 86%)", grav: 700, add: false, from: "body", dir: "out" },
      { at: 0.66, n: 20, spd: 240, shape: "drop", a: "hsl(36 90% 46%)", b: "hsl(48 100% 80%)", grav: 600, add: false, from: "body", dir: "out" },
      { at: 0.68, n: 16, spd: 200, shape: "spark", a: "hsl(46 100% 76%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "body", dir: "out" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.14) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(34, 80, 12, 0.45 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, y, 240 * s, 30 * s, hsla(44, 100, 60, 0.45 * on), hsla(40, 100, 50, 0));
      ctx.globalCompositeOperation = "source-over";
      // the bead: a long slow drip that stretches down from above, then gathers on the floor into a drop as tall as a person
      const drip = easeInOut(seg(u, 0.06, 0.42)), gather = easeOut(seg(u, 0.36, 0.56)), crack = seg(u, 0.58, 0.66), fade = 1 - seg(u, 0.64, 0.8);
      if (fade <= 0) { ctx.restore(); return; }
      const top = y - 420 * s, tipY = lerp(top, y - 20 * s, drip);
      ctx.fillStyle = hsla(38, 100, 48, 0.85 * fade);
      ctx.beginPath();
      ctx.moveTo(x - 5 * s * (1 - gather), top);
      ctx.lineTo(x - 3 * s, tipY);
      ctx.lineTo(x + 3 * s, tipY);
      ctx.lineTo(x + 5 * s * (1 - gather), top);
      ctx.fill();
      if (gather > 0) {
        const r = 46 * s * gather;
        const cy = y - r * 1.4;
        const g = ctx.createRadialGradient(x - r * 0.3, cy - r * 0.4, r * 0.1, x, cy, r * 1.4);
        g.addColorStop(0, hsla(50, 100, 80, 0.95 * fade));
        g.addColorStop(1, hsla(30, 90, 34, 0.95 * fade));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, cy - r * 1.8);
        ctx.quadraticCurveTo(x + r * 1.1, cy - r * 0.2, x + r, cy + r * 0.4);
        ctx.arc(x, cy + r * 0.4, r, 0, Math.PI);
        ctx.quadraticCurveTo(x - r * 1.1, cy - r * 0.2, x, cy - r * 1.8);
        ctx.fill();
        // the shape of something curled up inside, stirring
        ctx.fillStyle = hsla(28, 70, 18, 0.5 * fade * gather);
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 4) * 2 * s, cy + r * 0.3, r * 0.35, r * 0.55, 0.3, 0, Math.PI * 2);
        ctx.fill();
        if (crack > 0) {
          ctx.strokeStyle = hsla(50, 100, 92, fade);
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(x, cy - r * 1.2);
          ctx.lineTo(x + 8 * s, cy - r * 0.4);
          ctx.lineTo(x - 6 * s, cy + r * 0.2 * crack);
          ctx.lineTo(x + 10 * s, cy + r * crack);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  // Coilvast: the floor splits with a red glow from far below. A great loop of scaled body rolls up out of the crack and
  // back down again, then another, closer each time; the last loop rears up and the crack closes over the Titan.
  coilvast: {
    len: BOSS_LEN, hit: 0.64, shake: 14, wave: ["hsl(20 100% 66%)", "hsl(232 30% 24%)"],
    body: (u) => base(u < 0.64 ? "rise" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.56, 0.64),
      solid: "hsl(232 30% 30%)", solidA: 1 - seg(u, 0.62, 0.88),
    }),
    bursts: [
      { at: 0.64, n: 30, spd: 380, shape: "chunk", a: "hsl(232 20% 28%)", b: "hsl(232 14% 44%)", grav: 1000, add: false, from: "feet", dir: "up" },
      { at: 0.64, n: 26, spd: 460, shape: "ember", a: "hsl(18 100% 60%)", b: "hsl(40 100% 80%)", grav: -60, add: true, from: "feet", dir: "up" },
      { at: 0.66, n: 16, spd: 220, shape: "dust", a: "hsl(232 14% 40%)", b: "hsl(232 10% 60%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(232, 40, 5, 0.55 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the crack in the floor, glowing with the heat of the core
      const open = easeOut(seg(u, 0.04, 0.2)) * (1 - seg(u, 0.66, 0.84));
      if (open > 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y, 280 * s * open, 24 * s * open, hsla(18, 100, 56, 0.7 * open), hsla(18, 100, 40, 0));
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = hsla(30, 100, 70, open);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) {
          const px = x + (i - 6) * 26 * s * open;
          const py = y + 2 * s + (i % 2 ? -3 : 3) * s;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // three loops of the serpent's body rolling up out of the crack and back under, each one closer and taller
      for (let k = 0; k < 3; k++) {
        const v = seg(u, 0.12 + k * 0.15, 0.3 + k * 0.15);
        if (v <= 0 || v >= 1) continue;
        const span = (190 - k * 40) * s, tall = (70 + k * 40) * s * Math.sin(v * Math.PI);
        const cx = x + (k === 1 ? -1 : 1) * (120 - k * 50) * s + (v - 0.5) * 80 * s;
        const thick = (20 + k * 4) * s;
        ctx.lineCap = "round";
        ctx.strokeStyle = hsla(232, 30, 16, 0.95);
        ctx.lineWidth = thick + 4 * s;
        ctx.beginPath();
        ctx.moveTo(cx - span / 2, y + 6 * s);
        ctx.quadraticCurveTo(cx, y - tall * 2, cx + span / 2, y + 6 * s);
        ctx.stroke();
        ctx.strokeStyle = hsla(232, 26, 28, 1);
        ctx.lineWidth = thick;
        ctx.stroke();
        // the glowing seams between the scales, sliding along as it moves
        ctx.strokeStyle = hsla(20, 100, 62, 0.85);
        ctx.lineWidth = 2 * s;
        ctx.setLineDash([6 * s, 10 * s]);
        ctx.lineDashOffset = -t * 120 * s;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    },
  },
  // Anvilheart: the dark rings with three hammer blows, each one a flash and a fan of sparks off an unseen anvil, closer
  // and brighter every time. On the third a pillar of white-hot metal pours up from the floor and cools into the Titan.
  anvilheart: {
    len: BOSS_LEN, hit: 0.66, shake: 15, wave: ["hsl(38 100% 66%)", "hsl(18 22% 22%)"],
    body: (u) => base(u < 0.66 ? "rise" : settle(u, "flex", 0.8), {
      alpha: seg(u, 0.58, 0.66),
      solid: "hsl(44 100% 80%)", solidA: 1 - seg(u, 0.64, 0.9),
    }),
    bursts: [
      { at: 0.66, n: 34, spd: 520, shape: "spark", a: "hsl(36 100% 62%)", b: "hsl(50 100% 88%)", grav: 700, add: true, from: "feet", dir: "up" },
      { at: 0.66, n: 22, spd: 360, shape: "chunk", a: "hsl(18 22% 22%)", b: "hsl(18 14% 40%)", grav: 1000, add: false, from: "feet", dir: "up" },
      { at: 0.68, n: 18, spd: 200, shape: "smoke", a: "hsl(20 10% 30%)", b: "hsl(20 8% 48%)", grav: -40, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u }) => {
      const on = seg(u, 0, 0.1) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(18, 30, 4, 0.6 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // three hammer blows, each a flash and a fan of sparks, closer and brighter every time
      for (let k = 0; k < 3; k++) {
        const at = 0.14 + k * 0.16;
        const v = seg(u, at, at + 0.14);
        if (v <= 0 || v >= 1) continue;
        const bx = x + (k === 1 ? 1 : -1) * (150 - k * 70) * s, by = y + 2 * s;
        const flash = 1 - v;
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, bx, by - 10 * s, (60 + k * 40) * s, (30 + k * 20) * s, hsla(40, 100, 70, 0.9 * flash), hsla(24, 100, 50, 0));
        ctx.strokeStyle = hsla(44, 100, 80, flash);
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.28;
          const r0 = 10 * s + v * 30 * s, r1 = r0 + (20 + k * 10) * s * flash;
          ctx.moveTo(bx + Math.cos(a) * r0, by - 10 * s + Math.sin(a) * r0);
          ctx.lineTo(bx + Math.cos(a) * r1, by - 10 * s + Math.sin(a) * r1);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
      }
      // the pillar of white-hot metal pouring up out of the floor, then cooling to red as it takes shape
      const pour = easeOut(seg(u, 0.54, 0.66)) * (1 - seg(u, 0.7, 0.86));
      if (pour > 0) {
        const tall = 150 * s * pour;
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y - tall / 2, 60 * s, tall / 2 + 20 * s, hsla(42, 100, 76, 0.8 * pour), hsla(24, 100, 50, 0));
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = hsla(46, 100, 88, pour);
        ctx.fillRect(x - 14 * s, y - tall, 28 * s, tall);
      }
      ctx.restore();
    },
  },
  // Primeva: the dark beats. Three heartbeats roll out as red rings from the floor, each louder than the last, and
  // five coloured lights (one from each Titan) fly in from the edges and meet. On the third beat she is there.
  primeva: {
    len: BOSS_LEN, hit: 0.68, shake: 16, wave: ["hsl(350 100% 70%)", "hsl(286 22% 24%)"],
    body: (u) => base(u < 0.68 ? "float" : settle(u, "rise", 0.8), {
      alpha: seg(u, 0.58, 0.68),
      solid: "hsl(350 100% 80%)", solidA: 1 - seg(u, 0.66, 0.9),
    }),
    bursts: [
      { at: 0.68, n: 34, spd: 460, shape: "spark", a: "hsl(350 100% 66%)", b: "hsl(10 100% 88%)", grav: 200, add: true, from: "body", dir: "out" },
      { at: 0.68, n: 20, spd: 340, shape: "chunk", a: "hsl(286 30% 40%)", b: "hsl(300 70% 70%)", grav: 1000, add: false, from: "feet", dir: "up" },
      { at: 0.7, n: 16, spd: 200, shape: "dust", a: "hsl(340 30% 40%)", b: "hsl(350 40% 60%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u }) => {
      const on = seg(u, 0, 0.1) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(300, 30, 4, 0.62 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // three heartbeats, each a pair of red rings, bigger and brighter every time
      for (let k = 0; k < 3; k++) {
        for (let d = 0; d < 2; d++) {
          const at = 0.08 + k * 0.2 + d * 0.06;
          const v = seg(u, at, at + 0.22);
          if (v <= 0 || v >= 1) continue;
          const a = (1 - v) * (0.5 + k * 0.2) * (d ? 0.7 : 1);
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, x, y - 40 * s, (40 + k * 30) * s * (1 - v), (40 + k * 30) * s * (1 - v), hsla(350, 100, 66, a), hsla(340, 100, 50, 0));
          ctx.strokeStyle = hsla(350, 100, 70, a);
          ctx.lineWidth = (3 + k) * s;
          ctx.beginPath();
          ctx.ellipse(x, y - 40 * s, (30 + v * (160 + k * 60)) * s, (30 + v * (160 + k * 60)) * s * 0.8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalCompositeOperation = "source-over";
        }
      }
      // five lights flying in from the edges, one for each child, meeting where she will stand
      const kids = [150, 110, 40, 232, 24];
      const fly = easeOut(seg(u, 0.24, 0.68));
      if (fly > 0 && u < 0.72) {
        ctx.globalCompositeOperation = "lighter";
        kids.forEach((h, i) => {
          const a = -Math.PI / 2 + (i - 2) * 0.7;
          const r = (1 - fly) * 340 * s;
          const lx = x + Math.cos(a) * r, ly = y - 40 * s + Math.sin(a) * r * 0.7;
          glow(ctx, lx, ly, 14 * s, 14 * s, hsla(h, 100, 66, 0.9), hsla(h, 100, 50, 0));
        });
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    },
  },
  // Vela: everything goes dark, and far off a point of light starts to spin, two beams sweeping the arena like a
  // lighthouse, faster and faster. The beams fold in, the pulsar drops, and the floor rings with one huge beat.
  vela: {
    len: BOSS_LEN, hit: 0.6, shake: 16, wave: ["hsl(32 100% 70%)", "hsl(276 100% 74%)"],
    body: (u, s) => base(u < 0.6 ? "air" : settle(u, "land", 0.74), {
      alpha: seg(u, 0.5, 0.6),
      dy: -(1 - easeIn(seg(u, 0.5, 0.6))) * 260 * s,
      solid: "hsl(40 100% 86%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.6, n: 36, spd: 640, shape: "shard", a: "hsl(40 70% 78%)", b: "hsl(48 100% 94%)", grav: 900, add: false, from: "feet", dir: "up" },
      { at: 0.6, n: 28, spd: 520, shape: "spark", a: "hsl(32 100% 66%)", b: "hsl(276 100% 80%)", grav: 0, add: true, from: "feet", dir: "flat" },
      { at: 0.62, n: 14, spd: 240, shape: "dust", a: "hsl(36 40% 60%)", b: "hsl(40 40% 80%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(250, 40, 4, 0.65 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      if (u < 0.62) {
        // the pulsar far above, spinning faster and faster, its two beams sweeping the whole arena
        const fall = easeIn(seg(u, 0.48, 0.6));
        const px = x, py = lerp(y - 330 * s, y - 40 * s, fall);
        const spin = t * lerp(2, 14, seg(u, 0.05, 0.5));
        const len = lerp(900, 60, fall) * s, w = lerp(36, 6, fall) * s;
        ctx.globalCompositeOperation = "lighter";
        for (const a of [spin, spin + Math.PI]) {
          const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
          const nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
          const g = ctx.createLinearGradient(px, py, ex, ey);
          g.addColorStop(0, hsla(40, 100, 86, 0.7 * on));
          g.addColorStop(1, hsla(32, 100, 60, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ex + nx, ey + ny);
          ctx.lineTo(ex - nx, ey - ny);
          ctx.closePath();
          ctx.fill();
        }
        glow(ctx, px, py, 34 * s, 34 * s, hsla(36, 100, 80, 0.9 * on), hsla(32, 100, 60, 0));
        ctx.fillStyle = hsla(48, 100, 96, on);
        ctx.beginPath();
        ctx.arc(px, py, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      } else {
        // the beat: rings of amber and violet racing out along the floor
        const k = seg(u, 0.6, 0.86);
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 3; i++) {
          const r = easeOut(clamp(k * 1.4 - i * 0.2, 0, 1)) * 320 * s;
          if (r <= 0) continue;
          ctx.strokeStyle = i % 2 ? hsla(276, 100, 74, 0.6 * (1 - k)) : hsla(36, 100, 74, 0.7 * (1 - k));
          ctx.lineWidth = 4 * s;
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.18, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    },
  },
  // Aeon: the arena goes black, and every star in the sky slowly turns to look down. They draw together overhead into
  // one shape, a great eye, which opens. Its gaze comes down as a column of white light, and Aeon is standing in it.
  aeon: {
    len: BOSS_LEN, hit: 0.64, shake: 14, wave: ["hsl(46 100% 74%)", "hsl(222 100% 76%)"],
    body: (u) => base(u < 0.64 ? "float" : settle(u, "guard", 0.8), {
      alpha: seg(u, 0.56, 0.66),
      solid: "hsl(48 100% 96%)", solidA: 1 - seg(u, 0.64, 0.92),
    }),
    bursts: [
      { at: 0.64, n: 48, spd: 560, shape: "star", a: "hsl(46 100% 76%)", b: "hsl(48 100% 96%)", grav: 0, add: true, from: "body", dir: "out" },
      { at: 0.64, n: 24, spd: 300, shape: "spark", a: "hsl(222 100% 76%)", b: "hsl(0 0% 100%)", grav: 0, add: true, from: "feet", dir: "flat" },
      { at: 0.66, n: 16, spd: 200, shape: "dust", a: "hsl(44 40% 80%)", b: "hsl(46 100% 86%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, y, s, u, t }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.86, 1));
      if (on <= 0) return;
      ctx.save();
      ctx.fillStyle = hsla(230, 60, 3, 0.7 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      const ex = x, ey = y - 250 * s;
      const gather = easeIn(seg(u, 0.1, 0.42));
      const open = easeOut(seg(u, 0.42, 0.56));
      const fade = 1 - seg(u, 0.7, 0.86);
      ctx.globalCompositeOperation = "lighter";
      // the stars: scattered across the sky, then drawing together into the outline of an eye
      for (let i = 0; i < 40; i++) {
        const sx = x + (((i * 97) % 100) / 100 - 0.5) * 900 * s, sy = y - 60 * s - ((i * 53) % 100) / 100 * 360 * s;
        const a = (i / 40) * Math.PI * 2;
        const tx = ex + Math.cos(a) * 120 * s, ty = ey + Math.sin(a) * 120 * s * (0.12 + 0.38 * open);
        const px = lerp(sx, tx, gather), py = lerp(sy, ty, gather);
        const tw = 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i));
        ctx.fillStyle = hsla(48, 100, 94, on * fade * tw);
        ctx.fillRect(px - 1.8 * s, py - 1.8 * s, 3.6 * s, 3.6 * s);
      }
      // the eye opens: a sapphire iris and a gold pupil inside the ring of stars
      if (open > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, 118 * s, 118 * s * (0.12 + 0.38 * open), 0, 0, Math.PI * 2);
        ctx.clip();
        glow(ctx, ex, ey, 120 * s, 60 * s, hsla(48, 100, 92, 0.25 * on * fade), hsla(48, 100, 80, 0));
        glow(ctx, ex, ey, 44 * s, 44 * s, hsla(228, 90, 50, 0.9 * on * fade), hsla(228, 90, 40, 0));
        glow(ctx, ex, ey, 18 * s, 18 * s, hsla(46, 100, 80, on * fade), hsla(46, 100, 60, 0));
        ctx.restore();
      }
      // its gaze comes down: a column of white light onto the spot where Aeon will stand
      const beam = seg(u, 0.5, 0.62) * (1 - seg(u, 0.66, 0.84));
      if (beam > 0) {
        const w = 40 * s * beam;
        const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
        g.addColorStop(0, hsla(48, 100, 90, 0));
        g.addColorStop(0.5, hsla(48, 100, 96, 0.85 * beam));
        g.addColorStop(1, hsla(48, 100, 90, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - w, ey, w * 2, y - ey + 10 * s);
      }
      // the moment it lands, a ring of light runs out along the floor
      const k = seg(u, 0.64, 0.86);
      if (k > 0 && k < 1) {
        ctx.strokeStyle = hsla(46, 100, 80, 0.7 * (1 - k));
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.ellipse(x, y, easeOut(k) * 300 * s, easeOut(k) * 54 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    },
  },
  // Zenith: the sky opens straight overhead. A column of gold light drops onto the spot, four stars fall down it one
  // after another, and Zenith sinks slowly down the column after them, weightless, until its feet touch the floor.
  zenith: {
    len: BOSS_LEN, hit: 0.62, shake: 12, wave: ["hsl(46 100% 72%)", "hsl(232 70% 60%)"],
    body: (u, s) => base(u < 0.62 ? "float" : settle(u, "rise", 0.78), {
      alpha: seg(u, 0.3, 0.46),
      dy: -(1 - easeOut(seg(u, 0.3, 0.62))) * 220 * s,
      solid: "hsl(46 100% 86%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.62, n: 36, spd: 480, shape: "star", a: "hsl(46 100% 72%)", b: "hsl(0 0% 100%)", grav: 60, add: true, from: "feet", dir: "out" },
      { at: 0.64, n: 18, spd: 300, shape: "spark", a: "hsl(232 80% 72%)", b: "hsl(46 100% 80%)", grav: -80, add: true, from: "feet", dir: "up" },
    ],
    trickle: { rate: 40, until: 0.6, spd: 60, shape: "dot", a: "hsl(46 100% 76%)", b: "hsl(0 0% 100%)", grav: 180, add: true, from: "sky", dir: "up", spread: 24, life: 0.8 },
    back: ({ ctx, x, ground, s, u }) => {
      const open = easeOut(seg(u, 0, 0.22)) * (1 - seg(u, 0.7, 1));
      if (open <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // the column of light from the top of the sky
      const w = 30 * s * open;
      const g = ctx.createLinearGradient(0, 0, 0, ground);
      g.addColorStop(0, hsla(46, 100, 80, 0.05));
      g.addColorStop(1, hsla(46, 100, 80, 0.45 * open));
      ctx.fillStyle = g;
      ctx.fillRect(x - w, 0, w * 2, ground);
      glow(ctx, x, ground, 110 * s * open, 26 * s * open, hsla(46, 100, 80, 0.6 * open), hsla(46, 100, 80, 0));
      // four stars falling down the column, one after another
      for (let i = 0; i < 4; i++) {
        const k = seg(u, 0.06 + i * 0.08, 0.3 + i * 0.08);
        if (k <= 0 || k >= 1) continue;
        const y = lerp(-20 * s, ground - 150 * s + i * 20 * s, easeIn(k));
        glow(ctx, x, y, 14 * s, 14 * s, hsla(i % 2 ? 232 : 46, 100, 82, 0.9), hsla(46, 100, 70, 0));
      }
      ctx.restore();
    },
  },
  // Astra: the arena goes dark as night for a moment and seven stars come out over the spot. They fall in a ring, one
  // after another, a silver column of starlight opens between them, and Astra sinks slowly down it, her dark half
  // first, until her feet touch the floor.
  astra: {
    len: BOSS_LEN, hit: 0.62, shake: 12, wave: ["hsl(210 80% 92%)", "hsl(276 72% 68%)"],
    body: (u, s) => base(u < 0.62 ? "float" : settle(u, "rise", 0.78), {
      alpha: seg(u, 0.3, 0.46),
      dy: -(1 - easeOut(seg(u, 0.3, 0.62))) * 220 * s,
      solid: "hsl(210 80% 95%)", solidA: 1 - seg(u, 0.6, 0.88),
    }),
    bursts: [
      { at: 0.62, n: 36, spd: 480, shape: "star", a: "hsl(210 80% 95%)", b: "hsl(205 100% 84%)", grav: 60, add: true, from: "feet", dir: "out" },
      { at: 0.64, n: 18, spd: 300, shape: "spark", a: "hsl(276 72% 68%)", b: "hsl(210 80% 95%)", grav: -80, add: true, from: "feet", dir: "up" },
    ],
    trickle: { rate: 36, until: 0.6, spd: 60, shape: "dot", a: "hsl(210 80% 95%)", b: "hsl(276 72% 78%)", grav: 180, add: true, from: "sky", dir: "up", spread: 24, life: 0.8 },
    back: ({ ctx, x, ground, s, u }) => {
      const open = easeOut(seg(u, 0, 0.22)) * (1 - seg(u, 0.7, 1));
      if (open <= 0.01) return;
      ctx.save();
      // night falls over the arena for a moment
      ctx.fillStyle = hsla(258, 52, 8, 0.38 * open);
      ctx.fillRect(x - 900, 0, 1800, ground + 200);
      ctx.globalCompositeOperation = "lighter";
      // the silver column of starlight
      const w = 26 * s * open;
      const g = ctx.createLinearGradient(0, 0, 0, ground);
      g.addColorStop(0, hsla(210, 80, 92, 0.05));
      g.addColorStop(1, hsla(210, 80, 92, 0.42 * open));
      ctx.fillStyle = g;
      ctx.fillRect(x - w, 0, w * 2, ground);
      glow(ctx, x, ground, 110 * s * open, 26 * s * open, hsla(210, 80, 92, 0.55 * open), hsla(210, 80, 92, 0));
      // seven stars falling in a ring around the column, one after another
      for (let i = 0; i < 7; i++) {
        const k = seg(u, 0.04 + i * 0.05, 0.26 + i * 0.05);
        if (k <= 0) continue;
        const a = (i / 7) * Math.PI * 2;
        const sx = x + Math.cos(a) * 70 * s;
        const sy = lerp(-20 * s, ground - 150 * s + Math.sin(a) * 18 * s, easeIn(Math.min(1, k)));
        glow(ctx, sx, sy, 10 * s, 10 * s, i % 2 ? hsla(276, 72, 72, 0.9) : hsla(210, 80, 95, 0.9), hsla(210, 80, 92, 0));
      }
      ctx.restore();
    },
  },
  // Tetrael: a laugh first, from nowhere. Four long feathers drift down onto the spot and stick in the floor around it,
  // then the herald drops straight down between them, wings first, and lands in a storm of loose feathers.
  tetrael: {
    len: BOSS_LEN, hit: 0.6, shake: 12, wave: ["hsl(336 100% 72%)", "hsl(44 90% 80%)"],
    body: (u, s) => base(u < 0.6 ? "air" : settle(u, "land", 0.74), {
      alpha: seg(u, 0.36, 0.46),
      dy: -(1 - easeIn(seg(u, 0.36, 0.6))) * 260 * s,
      solid: "hsl(336 100% 86%)", solidA: 1 - seg(u, 0.58, 0.84),
    }),
    bursts: [
      { at: 0.6, n: 40, spd: 460, shape: "petal", a: "hsl(44 90% 86%)", b: "hsl(0 0% 100%)", grav: 120, add: false, from: "feet", dir: "out" },
      { at: 0.62, n: 20, spd: 300, shape: "spark", a: "hsl(336 100% 72%)", b: "hsl(264 60% 70%)", grav: -60, add: true, from: "body", dir: "out" },
    ],
    trickle: { rate: 30, until: 0.56, spd: 50, shape: "petal", a: "hsl(44 90% 86%)", b: "hsl(336 80% 80%)", grav: 90, add: false, from: "sky", dir: "up", spread: 120, life: 1 },
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.8, 1));
      if (on <= 0.01) return;
      ctx.save();
      // the sky dims to a rose dusk
      ctx.fillStyle = hsla(300, 40, 6, 0.4 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // four feathers falling one after another, each sticking in the floor around the spot
      for (let i = 0; i < 4; i++) {
        const k = seg(u, 0.04 + i * 0.07, 0.24 + i * 0.07);
        if (k <= 0) continue;
        const fx = x + (i - 1.5) * 46 * s;
        const fy = lerp(-30 * s, ground - 4 * s, easeIn(k));
        const ang = -Math.PI / 2 + (i - 1.5) * 0.25 + (1 - k) * Math.sin(u * 30 + i) * 0.5;
        const len = 46 * s;
        const tx = fx + Math.cos(ang) * len, ty = fy + Math.sin(ang) * len;
        ctx.fillStyle = hsla(40, 40, 92, on);
        ctx.strokeStyle = hsla(44, 90, 62, on);
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo((fx + tx) / 2 - Math.sin(ang) * 9 * s, (fy + ty) / 2 + Math.cos(ang) * 9 * s, tx, ty);
        ctx.quadraticCurveTo((fx + tx) / 2 + Math.sin(ang) * 9 * s, (fy + ty) / 2 - Math.cos(ang) * 9 * s, fx, fy);
        ctx.fill();
        ctx.stroke();
        if (k >= 1) {
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, fx, ground, 26 * s, 8 * s, hsla(336, 100, 72, 0.5 * on), hsla(336, 100, 72, 0));
          ctx.globalCompositeOperation = "source-over";
        }
      }
      ctx.restore();
    },
  },
  // Carnael: the sky goes the colour of blood. A red line splits the floor where Zenith's seal used to hold, the crack
  // tears open, and the reaper climbs up out of it wings first, the scythe already raised.
  carnael: {
    len: BOSS_LEN, hit: 0.62, shake: 16, wave: ["hsl(356 92% 52%)", "hsl(8 100% 66%)"],
    body: (u, s) => base(u < 0.62 ? "rise" : settle(u, "land", 0.74), {
      alpha: seg(u, 0.34, 0.44),
      dy: (1 - easeOut(seg(u, 0.34, 0.62))) * 130 * s,
      clip: u < 0.62,
      solid: "hsl(356 92% 30%)", solidA: 1 - seg(u, 0.6, 0.86),
    }),
    bursts: [
      { at: 0.62, n: 46, spd: 520, shape: "ember", a: "hsl(356 92% 52%)", b: "hsl(8 100% 66%)", grav: -80, add: true, from: "feet", dir: "out" },
      { at: 0.64, n: 26, spd: 340, shape: "dust", a: "hsl(350 26% 8%)", b: "hsl(356 60% 30%)", grav: 60, add: false, from: "body", dir: "out" },
    ],
    trickle: { rate: 34, until: 0.58, spd: 90, shape: "ember", a: "hsl(356 92% 52%)", b: "hsl(20 100% 70%)", grav: -160, add: true, from: "feet", dir: "up", spread: 90, life: 0.9 },
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.12) * (1 - seg(u, 0.8, 1));
      if (on <= 0.01) return;
      ctx.save();
      // the sky turns red
      ctx.fillStyle = hsla(356, 70, 8, 0.45 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the seal splits: a red line across the floor that widens into a crack
      const open = easeOut(seg(u, 0.08, 0.34));
      const w = 130 * s * open;
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, ground, w + 30 * s, (10 + 14 * open) * s, hsla(356, 100, 56, 0.7 * on), hsla(356, 100, 56, 0));
      ctx.strokeStyle = hsla(8, 100, 70, on);
      ctx.lineWidth = (1.5 + open * 3) * s;
      ctx.beginPath();
      ctx.moveTo(x - w, ground);
      for (let i = 1; i <= 8; i++) ctx.lineTo(x - w + (i / 8) * w * 2, ground + (i % 2 ? -1 : 1) * 4 * s * open);
      ctx.stroke();
      ctx.restore();
    },
  },
  // Vinculum: the light goes cold and grey. A chain drops out of the dark above and snaps taut, the Warden comes down it
  // like a weight on a line and lands hard, and the bars of a cell punch up out of the floor all round it.
  vinculum: {
    len: BOSS_LEN, hit: 0.56, shake: 17, wave: ["hsl(44 100% 64%)", "hsl(212 12% 40%)"],
    body: (u, s) => base(u < 0.56 ? "air" : settle(u, "land", 0.74), {
      alpha: seg(u, 0.24, 0.3),
      dy: -(1 - easeIn(seg(u, 0.26, 0.56))) * 420 * s,
      solid: "hsl(212 12% 20%)", solidA: 1 - seg(u, 0.58, 0.84),
    }),
    bursts: [
      { at: 0.56, n: 30, spd: 460, shape: "spark", a: "hsl(44 100% 64%)", b: "hsl(50 100% 88%)", grav: 800, add: true, from: "feet", dir: "up" },
      { at: 0.56, n: 24, spd: 320, shape: "chunk", a: "hsl(212 12% 30%)", b: "hsl(18 62% 40%)", grav: 1000, add: false, from: "feet", dir: "flat" },
      { at: 0.6, n: 16, spd: 160, shape: "dust", a: "hsl(212 8% 34%)", b: "hsl(212 6% 52%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.1) * (1 - seg(u, 0.84, 1));
      if (on <= 0.01) return;
      ctx.save();
      // the light goes cold
      ctx.fillStyle = hsla(212, 30, 6, 0.5 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the chain: drops from the top of the sky to the Warden's hands, then goes slack after it lands
      const drop = easeOut(seg(u, 0.06, 0.24));
      const top = -400, bodyY = ground - 90 * s - (1 - easeIn(seg(u, 0.26, 0.56))) * 420 * s;
      const endY = lerp(top, bodyY, drop);
      const slack = seg(u, 0.56, 0.72);
      ctx.globalAlpha = on * (1 - slack);
      ctx.lineWidth = 2 * s;
      for (let yy = top, i = 0; yy < endY; yy += 9 * s, i++) {
        ctx.strokeStyle = hsla(212, 12, i % 2 ? 26 : 50, 1);
        ctx.beginPath();
        ctx.ellipse(x, yy, i % 2 ? 1.4 * s : 3 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // the cell: ten bars punching up out of the floor in a ring as it lands, then sinking back
      const up = easeOut(seg(u, 0.56, 0.66)) * (1 - seg(u, 0.78, 0.92));
      if (up > 0) {
        for (let i = 0; i < 10; i++) {
          const an = (i / 10) * Math.PI * 2;
          const bx = x + Math.cos(an) * 110 * s, by = ground + Math.sin(an) * 22 * s;
          ctx.strokeStyle = hsla(212, 12, 18, on);
          ctx.lineWidth = 5 * s;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx, by - 120 * s * up);
          ctx.stroke();
          ctx.strokeStyle = hsla(212, 14, 62, on);
          ctx.lineWidth = 2 * s;
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground, 120 * s, 22 * s, hsla(44, 100, 64, 0.5 * up * on), hsla(44, 100, 64, 0));
      }
      ctx.restore();
    },
  },
  // Obolus: the light goes warm and dim, gold coins patter down out of the sky, then one coin the size of a door falls
  // spinning, lands on its edge and topples flat, and the Tithe Taker is standing where it fell.
  pentarch: {
    len: BOSS_LEN, hit: 0.5, shake: 14, wave: ["hsl(352 82% 58%)", "hsl(210 24% 90%)"],
    body: (u, s) => base(u < 0.5 ? "crouch" : settle(u, "flex", 0.7), {
      alpha: seg(u, 0.46, 0.56),
      dy: (1 - easeOut(seg(u, 0.46, 0.6))) * 20 * s,
      solid: "hsl(352 82% 62%)", solidA: 1 - seg(u, 0.52, 0.8),
    }),
    bursts: [
      { at: 0.5, n: 34, spd: 420, shape: "spark", a: "hsl(352 82% 58%)", b: "hsl(210 24% 92%)", grav: 700, add: true, from: "feet", dir: "up" },
      { at: 0.54, n: 16, spd: 140, shape: "dust", a: "hsl(270 20% 30%)", b: "hsl(352 30% 50%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
  },
  obolus: {
    len: BOSS_LEN, hit: 0.5, shake: 13, wave: ["hsl(46 100% 62%)", "hsl(282 30% 34%)"],
    body: (u, s) => base(u < 0.5 ? "crouch" : settle(u, "flex", 0.7), {
      alpha: seg(u, 0.46, 0.56),
      dy: (1 - easeOut(seg(u, 0.46, 0.6))) * 20 * s,
      solid: "hsl(46 100% 70%)", solidA: 1 - seg(u, 0.52, 0.8),
    }),
    bursts: [
      { at: 0.5, n: 34, spd: 420, shape: "spark", a: "hsl(46 100% 62%)", b: "hsl(50 100% 88%)", grav: 700, add: true, from: "feet", dir: "up" },
      { at: 0.5, n: 18, spd: 300, shape: "chunk", a: "hsl(42 88% 54%)", b: "hsl(36 70% 36%)", grav: 1100, add: false, from: "feet", dir: "flat" },
      { at: 0.54, n: 14, spd: 140, shape: "dust", a: "hsl(282 20% 40%)", b: "hsl(40 30% 60%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.1) * (1 - seg(u, 0.84, 1));
      if (on <= 0.01) return;
      ctx.save();
      // the light goes warm and dim
      ctx.fillStyle = hsla(282, 40, 8, 0.45 * on);
      ctx.fillRect(-400, -400, 2000, 1200);
      // small coins pattering down all round
      for (let i = 0; i < 16; i++) {
        const k = (u * 1.6 + wob(i) * 0.5 + 1) % 1;
        const cx = x + wob(i * 7.3) * 260 * s, cy = lerp(-200, ground, k);
        ctx.fillStyle = hsla(44, 90, 58, on * (1 - k * 0.4));
        ctx.beginPath();
        ctx.ellipse(cx, cy, 4 * s * Math.abs(Math.cos(u * 20 + i)) + 0.6, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // the great coin: falls spinning, lands on its edge, then topples flat and sinks into the floor
      const R = 56 * s;
      const fall = easeIn(seg(u, 0.08, 0.46));
      const cy = u < 0.46 ? lerp(-260, ground - R, fall) : ground - R * (1 - easeIn(seg(u, 0.46, 0.6)));
      const turn = u < 0.46 ? Math.cos(u * 30) : 1 - seg(u, 0.46, 0.6);
      const ry = u < 0.46 ? R : R * Math.max(0.18, 1 - seg(u, 0.46, 0.6));
      const fade = 1 - seg(u, 0.6, 0.74);
      if (fade > 0) {
        ctx.globalAlpha = on * fade;
        ctx.fillStyle = hsla(42, 88, 52, 1);
        ctx.strokeStyle = hsla(36, 70, 26, 1);
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(x, cy, Math.max(4 * s, R * Math.abs(turn)), ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (Math.abs(turn) > 0.4) {
          // the slot punched through the middle, and a ring of light round the rim
          ctx.fillStyle = hsla(282, 40, 10, 1);
          ctx.fillRect(x - 4 * s * Math.abs(turn), cy - ry * 0.45, 8 * s * Math.abs(turn), ry * 0.9);
          ctx.strokeStyle = hsla(50, 100, 82, 1);
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.ellipse(x, cy, R * Math.abs(turn) * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      const flash = seg(u, 0.46, 0.52) * (1 - seg(u, 0.52, 0.7));
      if (flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground, 140 * s, 30 * s, hsla(48, 100, 70, 0.6 * flash * on), hsla(48, 100, 70, 0));
      }
      ctx.restore();
    },
  },
  // Campanel: the arena goes dark as a night with no morning, a great bronze bell is lowered out of the sky on its rope
  // and set down over the spot, it rings once (rings of sound roll across the floor and the dawn floods in), then it
  // lifts away and the Dawn Bell is standing where it rang.
  campanel: {
    len: BOSS_LEN, hit: 0.5, shake: 12, wave: ["hsl(30 100% 70%)", "hsl(214 24% 34%)"],
    body: (u, s) => base(u < 0.5 ? "crouch" : settle(u, "flex", 0.72), {
      alpha: seg(u, 0.5, 0.62),
      dy: (1 - easeOut(seg(u, 0.5, 0.64))) * 12 * s,
      solid: "hsl(30 100% 76%)", solidA: 1 - seg(u, 0.56, 0.82),
    }),
    bursts: [
      { at: 0.5, n: 30, spd: 380, shape: "spark", a: "hsl(30 100% 70%)", b: "hsl(40 100% 88%)", grav: 500, add: true, from: "feet", dir: "up" },
      { at: 0.5, n: 16, spd: 260, shape: "dust", a: "hsl(214 16% 44%)", b: "hsl(34 40% 64%)", grav: -30, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.1) * (1 - seg(u, 0.84, 1));
      if (on <= 0.01) return;
      ctx.save();
      // a night with no morning: the arena goes dark, then the dawn floods back in once the bell rings
      const night = 1 - seg(u, 0.5, 0.7) * 0.7;
      ctx.fillStyle = hsla(220, 40, 6, 0.55 * on * night);
      ctx.fillRect(-400, -400, 2000, 1200);
      // the bell, lowered on its rope, resting over the spot, then lifted away
      const H = 100 * s, W = 64 * s;
      const down = easeOut(seg(u, 0.06, 0.48)), upk = easeIn(seg(u, 0.58, 0.82));
      const lipY = lerp(-120, ground, down) - upk * (ground + 160);
      const shake = u > 0.48 && u < 0.6 ? Math.sin(u * 220) * 3 * s * (1 - seg(u, 0.48, 0.6)) : 0;
      const bx = x + shake;
      ctx.globalAlpha = on;
      ctx.strokeStyle = hsla(36, 40, 62, 1);
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(bx, -400);
      ctx.lineTo(bx, lipY - H - 8 * s);
      ctx.stroke();
      ctx.fillStyle = hsla(32, 62, 44, 1);
      ctx.strokeStyle = hsla(26, 60, 20, 1);
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(bx - W, lipY);
      ctx.quadraticCurveTo(bx - W * 0.66, lipY - H * 0.3, bx - W * 0.6, lipY - H * 0.72);
      ctx.quadraticCurveTo(bx - W * 0.56, lipY - H, bx, lipY - H);
      ctx.quadraticCurveTo(bx + W * 0.56, lipY - H, bx + W * 0.6, lipY - H * 0.72);
      ctx.quadraticCurveTo(bx + W * 0.66, lipY - H * 0.3, bx + W, lipY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = hsla(26, 60, 26, 1);
      ctx.lineWidth = 2.4 * s;
      for (const k of [0.36, 0.46]) {
        const w = W * (0.62 + (0.46 - k) * 0.4);
        ctx.beginPath();
        ctx.moveTo(bx - w, lipY - H * k);
        ctx.quadraticCurveTo(bx, lipY - H * k + 8 * s, bx + w, lipY - H * k);
        ctx.stroke();
      }
      ctx.fillStyle = hsla(40, 80, 70, 0.7);
      ctx.beginPath();
      ctx.ellipse(bx - W * 0.32, lipY - H * 0.6, 6 * s, 20 * s, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // the note: rings of sound rolling out across the floor, and a column of dawn standing up out of the spot
      const rang = seg(u, 0.48, 0.86);
      if (rang > 0 && rang < 1) {
        for (let i = 0; i < 4; i++) {
          const k = seg(rang, i * 0.12, 0.6 + i * 0.12);
          if (k <= 0 || k >= 1) continue;
          ctx.strokeStyle = hsla(30, 100, 72, (1 - k) * on);
          ctx.lineWidth = 3 * s * (1 - k) + 0.5;
          ctx.beginPath();
          ctx.ellipse(x, ground, 40 * s + k * 320 * s, (40 * s + k * 320 * s) * 0.2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground - 60 * s, 120 * s, 160 * s, hsla(30, 100, 70, 0.5 * (1 - rang) * on), hsla(30, 100, 70, 0));
      }
      ctx.restore();
    },
  },
  // Ignifer: the arena goes dark, then a row of lamp posts along the floor lights one by one from both edges in toward
  // the spot, each flame jumping from post to post; when they meet, a tall flame stands up out of the spot and the
  // Lamplighter steps out of it with its pole.
  ignifer: {
    len: BOSS_LEN, hit: 0.56, shake: 9, wave: ["hsl(38 100% 66%)", "hsl(222 18% 30%)"],
    body: (u, s) => base(u < 0.56 ? "crouch" : settle(u, "flex", 0.74), {
      alpha: seg(u, 0.54, 0.66),
      dy: (1 - easeOut(seg(u, 0.54, 0.68))) * 10 * s,
      solid: "hsl(40 100% 74%)", solidA: 1 - seg(u, 0.6, 0.84),
    }),
    bursts: [
      { at: 0.56, n: 34, spd: 340, shape: "ember", a: "hsl(36 100% 62%)", b: "hsl(48 100% 86%)", grav: -220, add: true, from: "feet", dir: "up" },
      { at: 0.56, n: 12, spd: 200, shape: "smoke", a: "hsl(222 12% 34%)", b: "hsl(30 20% 50%)", grav: -60, add: false, from: "feet", dir: "flat" },
    ],
    back: ({ ctx, x, ground, s, u }) => {
      const on = seg(u, 0, 0.08) * (1 - seg(u, 0.86, 1));
      if (on <= 0.01) return;
      ctx.save();
      ctx.fillStyle = hsla(222, 40, 5, 0.5 * on * (1 - seg(u, 0.56, 0.8) * 0.6));
      ctx.fillRect(-400, -400, 2000, 1200);
      // eight lamp posts, four each side, lit from the outside in
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 4; i++) {
          const px = x + side * (220 - i * 48) * s;
          const lit = seg(u, 0.1 + i * 0.09, 0.16 + i * 0.09);
          ctx.globalAlpha = on;
          ctx.strokeStyle = hsla(222, 18, 26, 1);
          ctx.lineWidth = 3 * s;
          ctx.beginPath();
          ctx.moveTo(px, ground);
          ctx.lineTo(px, ground - 56 * s);
          ctx.stroke();
          ctx.fillStyle = hsla(42, 64, 46, 1);
          ctx.fillRect(px - 5 * s, ground - 68 * s, 10 * s, 12 * s);
          if (lit > 0) {
            ctx.globalCompositeOperation = "lighter";
            glow(ctx, px, ground - 62 * s, 26 * s * lit, 26 * s * lit, hsla(40, 100, 70, 0.7 * lit * on), hsla(40, 100, 70, 0));
            ctx.globalCompositeOperation = "source-over";
          }
          // the flame jumping in from this post to the next, an arc of sparks
          const hop = seg(u, 0.16 + i * 0.09, 0.19 + i * 0.09);
          if (hop > 0 && hop < 1) {
            const nx = x + side * (220 - (i + 1) * 48) * s;
            const hx = lerp(px, nx, hop), hy = ground - 62 * s - Math.sin(hop * Math.PI) * 30 * s;
            ctx.globalCompositeOperation = "lighter";
            glow(ctx, hx, hy, 10 * s, 10 * s, hsla(36, 100, 72, 0.9 * on), hsla(36, 100, 72, 0));
            ctx.globalCompositeOperation = "source-over";
          }
        }
      }
      ctx.globalAlpha = 1;
      // the flame standing up out of the spot where the two lines meet
      const rise = seg(u, 0.46, 0.58) * (1 - seg(u, 0.66, 0.86));
      if (rise > 0) {
        const H = 160 * s * easeOut(Math.min(1, rise * 1.4));
        const flick = 1 + 0.08 * Math.sin(u * 140);
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, ground - H * 0.5, 50 * s * flick, H * 0.7, hsla(34, 100, 64, 0.6 * rise * on), hsla(34, 100, 64, 0));
        ctx.fillStyle = hsla(44, 100, 84, 0.7 * rise * on);
        ctx.beginPath();
        ctx.moveTo(x - 18 * s, ground);
        ctx.quadraticCurveTo(x - 24 * s * flick, ground - H * 0.5, x, ground - H);
        ctx.quadraticCurveTo(x + 24 * s * flick, ground - H * 0.5, x + 18 * s, ground);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // Lucky: a plain arrival for now (his own entrance is still to come): a green glow swells on the spot and he steps
  // out of it in a shower of clover leaves and gold sparks.
  lucky: {
    len: 1.8, hit: 0.5, shake: 6, wave: ["hsl(134 62% 42%)", "hsl(46 96% 58%)"],
    body: (u, s) => base(u < 0.5 ? "crouch" : settle(u, "rise", 0.7), {
      alpha: seg(u, 0.36, 0.56),
      dy: (1 - easeOut(seg(u, 0.38, 0.6))) * 12 * s,
      solid: "hsl(134 70% 60%)", solidA: 1 - seg(u, 0.5, 0.86),
    }),
    bursts: [
      { at: 0.5, n: 26, spd: 280, shape: "leaf", a: "hsl(134 62% 42%)", b: "hsl(128 70% 74%)", grav: 60, add: false, from: "body", dir: "out", life: 1.2 },
      { at: 0.52, n: 18, spd: 320, shape: "star", a: "hsl(46 96% 58%)", b: "hsl(48 70% 92%)", grav: -30, add: true, from: "body", dir: "up" },
    ],
    trickle: { rate: 30, until: 0.48, spd: 50, shape: "spark", a: "hsl(134 62% 42%)", b: "hsl(46 96% 58%)", grav: -40, add: true, from: "feet", dir: "up", spread: 30, life: 0.8 },
    back: ({ ctx, x, ground, s, u }) => {
      if (u >= 0.62) return;
      const r = (20 + 50 * easeOut(seg(u, 0, 0.5))) * s * (1 - seg(u, 0.5, 0.62));
      glow(ctx, x, ground - 46 * s, r, r * 1.3, hsla(134, 70, 60, 0.7), hsla(134, 70, 40, 0));
    },
  },
  // Zenaeon is only ever made in a scene (Zenith and Aeon fuse in front of the player): when a fight opens on it, it
  // comes down the way Aeon does, in a column of light from one great eye
  get zenaeon() {
    return BOSS_INTROS.aeon;
  },
};

// ---------- hybrids ----------
/**
 * A hybrid's own entrance: both parents' entrances play side by side, drawn in from either side, while two orbs of
 * their colours circle in and meet; at the moment they touch the hybrid bursts into being in both colours.
 * `ca` and `cb` are each parent's [colour, glow].
 */
export function fusionIntro(a: Power, b: Power, ca: [string, string], cb: [string, string]): IntroSpec {
  const A = INTROS[a], B = INTROS[b];
  const FUSE = 0.5;
  const sub = (u: number) => clamp(u / FUSE, 0, 1) * 0.78;
  const off = (u: number, s: number) => 120 * s * (1 - easeInOut(seg(u, 0.1, FUSE)));
  const parents = (which: "back" | "front", d: IntroDraw) => {
    const fade = 1 - seg(d.u, FUSE - 0.06, FUSE + 0.06);
    const su = sub(d.u);
    if (fade <= 0 || su <= 0) return;
    for (const [spec, side] of [[A, -1], [B, 1]] as const) {
      const fn = spec[which];
      if (!fn) continue;
      d.ctx.save();
      d.ctx.globalAlpha = fade;
      fn({ ...d, x: d.x + side * off(d.u, d.s), u: su, t: su * INTRO_LEN, body: spec.body(su, d.s) });
      d.ctx.restore();
    }
  };
  return {
    len: 1.8, hit: FUSE, shake: 11, wave: [ca[1], cb[1]],
    body: (u, s) => u < FUSE
      ? base("guard", { alpha: 0, echo: { spread: off(u, s), alpha: 0.8 * seg(u, 0.08, 0.28) }, solid: "hsl(0 0% 100%)", solidA: 0.85 })
      : base(settle(u, "land", 0.64), { solid: "hsl(0 0% 100%)", solidA: 1 - seg(u, FUSE, FUSE + 0.22) }),
    bursts: [
      { at: FUSE, n: 26, spd: 560, shape: "spark", a: ca[0], b: ca[1], grav: 0, add: true, from: "body", dir: "out" },
      { at: FUSE, n: 26, spd: 480, shape: "star", a: cb[0], b: cb[1], grav: 0, add: true, from: "body", dir: "out" },
      { at: FUSE, n: 12, spd: 300, shape: "dust", a: "hsl(250 15% 60%)", b: "hsl(250 15% 80%)", grav: -20, add: false, from: "feet", dir: "flat" },
    ],
    back: (d) => parents("back", d),
    front: (d) => {
      parents("front", d);
      const { ctx, x, y, s, u, t } = d;
      const cy = y - 55 * s;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (u < FUSE) {
        const k = seg(u, 0.04, 0.2);
        const o = off(u, s);
        const orbs = [[-1, ca], [1, cb]] as const;
        for (const [side, c] of orbs) {
          const a = t * 9 + (side > 0 ? Math.PI : 0);
          const px = x + side * o + Math.cos(a) * 16 * s * (o / (120 * s) + 0.2);
          const py = cy + Math.sin(a) * 12 * s;
          glow(ctx, px, py, 26 * s, 26 * s, withA(c[1], 0.9 * k), withA(c[0], 0));
          ctx.fillStyle = withA("hsl(0 0% 100%)", k);
          ctx.beginPath();
          ctx.arc(px, py, 5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        // the two powers reach for each other as they close in
        if (u > 0.3) {
          const reach = seg(u, 0.3, FUSE);
          ctx.lineWidth = 2.5 * s;
          for (let i = 0; i < 2; i++) {
            ctx.strokeStyle = withA(i ? cb[1] : ca[1], 0.8 * reach);
            jag(ctx, x - o, cy, x + o, cy, 7, 10 * s, Math.floor(t * 24) + i * 9);
            ctx.stroke();
          }
        }
      } else {
        const k = seg(u, FUSE, FUSE + 0.32);
        if (k < 1) {
          for (const [c, d0] of [[ca, 0], [cb, 0.06]] as const) {
            const kk = clamp(k - d0, 0, 1);
            ctx.strokeStyle = withA(c[1], 1 - kk);
            ctx.lineWidth = 7 * s * (1 - kk);
            ctx.beginPath();
            ctx.arc(x, cy, 20 * s + 190 * s * easeOut(kk), 0, Math.PI * 2);
            ctx.stroke();
          }
          glow(ctx, x, cy, 90 * s * (1 - k * 0.5), 90 * s * (1 - k * 0.5), withA("hsl(0 0% 100%)", 0.7 * (1 - k)), withA("hsl(0 0% 100%)", 0));
        }
      }
      ctx.restore();
    },
  };
}
