// Nihil's finishers. When Nihil defeats someone it floats down and walks to them, then:
// - a main fighter: it snaps its fingers and erases them;
// - a New Gen or Fourth Gen: void tendrils rise and drag them into its void;
// - a boss: it says "I expected more" and rips their power out of them.
// The engine (arena-engine.ts) holds the match until it finishes. Browser-safe: no engine import.
import type { FighterDef } from './fighters';
import { NIHIL_INK, NIHIL_LIGHT } from './nihil';

export type NihilEndKind = 'snap' | 'tendrils' | 'rip';
export type NihilEnd = { by: number; victim: number; kind: NihilEndKind; t: number; done: boolean; fired?: Record<string, boolean> };
type Pose = { t: number; aF1: number; aF2: number; aB1: number; aB2: number; lF1: number; lF2: number; lB1: number; lB2: number };
type Body = { x: number; y: number; scale: number; facing: number; def: FighterDef; erasedA?: number; spin: number; spinV: number; vx: number; vy: number };

export const NIHIL_END_TIME = 3.8;
const GROUND = 538;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (n: number) => { const u = clamp(n); return u * u * (3 - 2 * u); };

/** Which finisher a defeated fighter gets. */
export function nihilEndKind(def: FighterDef, younger: boolean): NihilEndKind {
  if (def.boss) return 'rip';
  return younger ? 'tendrils' : 'snap';
}

/** The moment each finisher lands. */
const STRIKE: Record<NihilEndKind, number> = { snap: 2.1, tendrils: 2.0, rip: 2.5 };

/** Nihil floats down out of its hover during the first half second. */
export const nihilEndHover = (ne: NihilEnd) => 38 * (1 - smooth(ne.t / 0.5));

export function nihilEndPose(ne: NihilEnd, walk: number): Pose {
  const step = Math.sin(walk);
  const walking = ne.t > 0.5 && ne.t < STRIKE[ne.kind] - 0.4;
  const p: Pose = { t: -0.05, aF1: -0.55, aF2: 0.35, aB1: -0.5, aB2: 0.4,
    lF1: walking ? 0.45 * step : 0.12, lF2: walking ? Math.max(0, -step) * 0.5 : 0,
    lB1: walking ? -0.45 * step : -0.12, lB2: walking ? Math.max(0, step) * 0.5 : 0 };
  const raise = smooth(seg(ne.t, STRIKE[ne.kind] - 0.45, STRIKE[ne.kind] - 0.1));
  if (ne.kind === 'snap') {
    // the hand comes up beside its head, fingers together, and snaps
    const flick = ne.t > STRIKE.snap ? 0.25 : 0;
    p.aF1 += (1.25 - p.aF1) * raise; p.aF2 += (2.95 + flick - p.aF2) * raise;
  } else if (ne.kind === 'tendrils') {
    // a palm turned down over the floor, both hands open
    p.aF1 += (1.3 - p.aF1) * raise; p.aF2 += (0.95 - p.aF2) * raise;
    p.aB1 += (-1.3 - p.aB1) * raise; p.aB2 += (-0.95 - p.aB2) * raise;
  } else {
    // its hand reaches out, closes, and tears back
    const tear = smooth(seg(ne.t, STRIKE.rip, STRIKE.rip + 0.9));
    p.aF1 += (1.6 - 0.9 * tear - p.aF1) * raise; p.aF2 += (1.55 + 1.1 * tear - p.aF2) * raise;
    p.t += 0.2 * raise - 0.3 * tear;
  }
  return p;
}

/** Moves the victim and reports one-off effects for the engine to play. */
export function nihilEndVictim(ne: NihilEnd, _g: unknown, nihil: Body, v: Body) {
  const fired = (ne.fired ??= {});
  const once = (k: string) => (fired[k] ? false : (fired[k] = true));
  const out: { burst?: { x: number; y: number }; shake?: number; sound?: 'ko' | 'final' } = {};
  const at = STRIKE[ne.kind];
  const s = v.scale;
  if (ne.t > 1) { v.spinV = 0; v.spin *= 0.9; }
  if (ne.kind === 'snap') {
    v.erasedA = 1 - seg(ne.t, at, at + 0.7);
    if (ne.t >= at && once('snap')) { out.burst = { x: v.x, y: v.y - 40 * s }; out.shake = 10; out.sound = 'final'; }
  } else if (ne.kind === 'tendrils') {
    const drag = smooth(seg(ne.t, at + 0.4, at + 1.4));
    if (ne.t > at) { v.vx = 0; v.vy = 0; v.y = GROUND + drag * 110 * s; }
    v.erasedA = 1 - seg(ne.t, at + 0.8, at + 1.5);
    if (ne.t >= at && once('grab')) { out.shake = 8; out.sound = 'ko'; }
    if (ne.t >= at + 1.4 && once('gone')) { out.burst = { x: v.x, y: GROUND - 10 }; out.shake = 12; }
  } else {
    // held up off the floor while its power is torn out, then dropped, a grey husk
    const lift = smooth(seg(ne.t, at - 0.6, at)) * (1 - smooth(seg(ne.t, at + 1.0, at + 1.2)));
    v.vx = 0; v.vy = 0; v.y = GROUND - lift * 70 * s;
    v.erasedA = 1 - 0.5 * seg(ne.t, at, at + 1.0);
    if (ne.t >= at && once('rip')) { out.shake = 14; out.sound = 'final'; }
    if (ne.t >= at + 1 && once('drop')) { out.burst = { x: nihil.x + nihil.facing * 30, y: nihil.y - 70 }; }
  }
  return out;
}

function text(ctx: CanvasRenderingContext2D, msg: string, x: number, y: number, a: number) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'italic bold 22px serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(msg).width + 26;
  ctx.fillStyle = NIHIL_INK; ctx.strokeStyle = NIHIL_LIGHT; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 26, w, 36, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = NIHIL_LIGHT; ctx.fillText(msg, x, y);
  ctx.restore();
}

/** Drawn over the fighters while a finisher plays. */
export function drawNihilEnd(ctx: CanvasRenderingContext2D, ne: NihilEnd, g: { t: number }, nihil?: Body, v?: Body) {
  if (!nihil || !v) return;
  const at = STRIKE[ne.kind];
  const s = v.scale;
  const hand = { x: nihil.x + nihil.facing * 34 * nihil.scale, y: nihil.y - 95 * nihil.scale };
  ctx.save();
  // the arena dims while it works
  ctx.fillStyle = `hsl(0 0% 0% / ${0.35 * seg(ne.t, 0.3, 1) * (1 - seg(ne.t, NIHIL_END_TIME - 0.4, NIHIL_END_TIME))})`;
  ctx.fillRect(-2000, -2000, 6000, 6000);
  if (ne.kind === 'snap') {
    const k = seg(ne.t, at, at + 0.5);
    if (k > 0 && k < 1) {
      ctx.strokeStyle = `hsl(0 0% 100% / ${1 - k})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hand.x, hand.y - 18, 8 + k * 40, 0, Math.PI * 2); ctx.stroke();
      // the victim comes apart into flakes drifting upward
      for (let i = 0; i < 40; i++) {
        const r = (i * 37) % 100 / 100, q = (i * 61) % 100 / 100;
        ctx.fillStyle = i % 3 ? NIHIL_INK : v.def.glow;
        ctx.globalAlpha = 1 - k;
        ctx.fillRect(v.x + (r - 0.5) * 60 * s + k * 50 * (q - 0.3), v.y - q * 110 * s - k * 120 * (0.5 + r), 4, 4);
      }
      ctx.globalAlpha = 1;
    }
  } else if (ne.kind === 'tendrils') {
    const open = smooth(seg(ne.t, at - 0.5, at - 0.1)) * (1 - smooth(seg(ne.t, at + 1.5, at + 1.8)));
    if (open > 0) {
      ctx.fillStyle = NIHIL_INK; ctx.strokeStyle = NIHIL_LIGHT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(v.x, GROUND + 2, 90 * s * open, 16 * s * open, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const rise = smooth(seg(ne.t, at - 0.2, at + 0.2));
      ctx.strokeStyle = NIHIL_INK; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const ox = (i - 3) * 22 * s;
        const top = v.y - (20 + (i % 3) * 30) * s * rise;
        const sway = Math.sin(g.t * 6 + i) * 14 * s;
        ctx.lineWidth = (7 - Math.abs(i - 3)) * s;
        ctx.beginPath(); ctx.moveTo(v.x + ox, GROUND);
        ctx.quadraticCurveTo(v.x + ox * 1.6 + sway, (GROUND + top) / 2, v.x + ox * 0.3 - sway * 0.5, Math.min(GROUND, top));
        ctx.stroke();
      }
      // a white rim over the front so the body sinks into it
      ctx.fillStyle = NIHIL_INK;
      ctx.fillRect(v.x - 100 * s, GROUND + 2, 200 * s, 140 * s);
    }
  } else {
    const say = seg(ne.t, 0.9, 1.2) * (1 - seg(ne.t, at - 0.1, at + 0.2));
    if (say > 0) text(ctx, 'I expected more.', nihil.x, nihil.y - 150 * nihil.scale, say);
    const pull = ne.t > at && ne.t < at + 1.05;
    if (pull) {
      // their power torn out of them in a stream of their own colour, into Nihil's hand
      const vc = { x: v.x, y: v.y - 55 * s };
      ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const u = ((g.t * 1.8 + i / 26) % 1);
        const x = vc.x + (hand.x - vc.x) * u, y = vc.y + (hand.y - vc.y) * u + Math.sin(u * Math.PI * 3 + i) * 14;
        ctx.fillStyle = i % 2 ? v.def.glow : v.def.color;
        ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(x, y, 4 + 3 * Math.sin(u * Math.PI), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = v.def.glow; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(vc.x, vc.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    }
  }
  ctx.restore();
}
