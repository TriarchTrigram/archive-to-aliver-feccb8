// Dreamweaver, a god of sleep and illusion: browser-safe boss data, phases, art and copy. Summoned by typing its name in the arena.
import type { BossRig } from "./boss-designs";
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";

const NIGHT = "hsl(252 48% 22%)";
const VIOLET = "hsl(266 70% 62%)";
const LAVENDER = "hsl(262 90% 84%)";
const MOON = "hsl(44 95% 80%)";
const ROSE = "hsl(330 80% 74%)";
const CRIMSON = "hsl(350 78% 52%)";
const STAR = "hsl(200 100% 90%)";

const move = (name: string, kind: Move["kind"], extra: Partial<Move> = {}): Move => ({
  id: `dreamweaver-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name, kind, anim: "cast", range: 700, cd: 4.5, dmg: 12,
  wind: 0.26, act: 0.18, rec: 0.26, ...extra,
});

/** Eight schools of dreamcraft: 53 core techniques. */
export const DREAMWEAVER_DOMAINS = [
  { name: "Loom of sleep", moves: [
    move("Shuttle Strike", "melee", { anim: "jab", range: 140, cd: 1, dmg: 15, kb: 320 }),
    move("Warp and Weft", "projectile", { range: 720, cd: 2.4, dmg: 7, count: 6, spread: 0.4, speed: 740, size: 10, shape: "wave", pierce: true }),
    move("Lullaby Thread", "pull", { anim: "cast", range: 760, minRange: 90, cd: 3.9, dmg: 11, status: "slow", statusDur: 0.9 }),
    move("Spindle Spin", "burst", { anim: "spin", range: 260, radius: 260, cd: 5, dmg: 14, kb: 480, lift: -260 }),
    move("Cradle of Wool", "zone", { anim: "raise", range: 500, radius: 200, dur: 4.5, cd: 7.6, dmg: 5, pullIn: 140, status: "slow", statusDur: 0.7 }),
    move("Tapestry Rend", "dash", { anim: "lunge", range: 560, dist: 540, cd: 3.2, dmg: 17, kb: 440 }),
    move("Sweet Rest", "heal", { anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 80, below: 0.58, wind: 0.5 }),
  ] },
  { name: "Moonthread", moves: [
    move("Crescent Needle", "projectile", { anim: "thrust", range: 820, cd: 2.6, dmg: 12, speed: 960, size: 12, shape: "blade", pierce: true }),
    move("Silver Stitch", "beam", { anim: "thrust", range: 920, cd: 3.3, dmg: 18, act: 0.3, status: "stun", statusDur: 0.25 }),
    move("Moonfall Bobbins", "rain", { anim: "raise", range: 780, radius: 280, count: 10, cd: 5.6, dmg: 8, shape: "orb", status: "slow", statusDur: 0.5 }),
    move("Tidal Moon", "burst", { anim: "raise", range: 320, radius: 320, cd: 6.1, dmg: 13, kb: 640, lift: -320 }),
    move("Lunar Hem", "zone", { anim: "cast", range: 560, radius: 220, dur: 4.4, cd: 8, dmg: 6, erase: true, status: "blind", statusDur: 0.6 }),
    move("Halfmoon Step", "blink", { anim: "kick", range: 780, minRange: 90, cd: 2.8, dmg: 16, lift: -380, kb: 320 }),
    move("Night Loom Pillars", "eruption", { anim: "thrust", range: 720, radius: 56, count: 6, cd: 5.6, dmg: 12, lift: -640 }),
  ] },
  { name: "Lucid illusion", moves: [
    move("Mirror Dreamer", "projectile", { anim: "cast", range: 800, cd: 3, dmg: 8, count: 5, spread: 0.5, speed: 820, size: 14, shape: "disc", pierce: true }),
    move("False Floor", "eruption", { anim: "slam", range: 740, radius: 78, count: 4, cd: 5.4, dmg: 15, lift: -720, kb: 280 }),
    move("Phantom Embrace", "pull", { anim: "raise", range: 900, minRange: 80, cd: 4.4, dmg: 13, status: "stun", statusDur: 0.4 }),
    move("Daydream Veil", "zone", { anim: "raise", range: 600, radius: 240, dur: 4.6, cd: 8.4, dmg: 5, pullIn: 120, status: "blind", statusDur: 0.75 }),
    move("Wrong Way Round", "blink", { anim: "uppercut", range: 860, minRange: 80, cd: 2.7, dmg: 15, lift: -560, status: "stun", statusDur: 0.25 }),
    move("Kaleidoscope", "burst", { anim: "spin", range: 300, radius: 300, cd: 5.6, dmg: 14, kb: 420, status: "blind", statusDur: 0.7 }),
    move("Painted Door", "dash", { anim: "lunge", range: 680, dist: 660, cd: 3.4, dmg: 16, kb: 380, status: "blind", statusDur: 0.4 }),
  ] },
  { name: "Somnolence", moves: [
    move("Heavy Eyelids", "burst", { anim: "raise", range: 2000, world: true, cd: 13, dmg: 6, status: "slow", statusDur: 1.1, wind: 0.55 }),
    move("Sandman's Drift", "rain", { anim: "raise", range: 760, radius: 300, count: 14, cd: 6, dmg: 6, shape: "orb", status: "slow", statusDur: 0.6 }),
    move("Yawn of the Void", "zone", { anim: "cast", range: 580, radius: 250, dur: 4.4, cd: 8.6, dmg: 6, pullIn: 260, status: "slow", statusDur: 0.9 }),
    move("Counting Sheep", "projectile", { anim: "cast", range: 760, cd: 3.6, dmg: 9, count: 4, spread: 0.3, speed: 480, size: 20, shape: "orb", arc: true, kb: 300 }),
    move("Deep Sleep", "burst", { anim: "slam", range: 240, radius: 240, cd: 5.4, dmg: 15, kb: 220, status: "freeze", statusDur: 0.5 }),
    move("Pillow Comet", "dash", { anim: "lunge", range: 620, dist: 600, cd: 3.5, dmg: 18, kb: 460, lift: -240 }),
  ] },
  { name: "Reverie", moves: [
    move("Starlit Reverie", "rain", { anim: "raise", range: 820, radius: 320, count: 12, cd: 6, dmg: 7, shape: "shard", status: "stun", statusDur: 0.18 }),
    move("Memory Lantern", "projectile", { anim: "cast", range: 760, cd: 3.8, dmg: 13, speed: 560, size: 22, shape: "orb", pierce: true, kb: 340 }),
    move("Wishing Ribbon", "beam", { anim: "thrust", range: 980, cd: 3.8, dmg: 19, act: 0.34, kb: 400 }),
    move("Hush of Petals", "zone", { anim: "raise", range: 520, radius: 210, dur: 5, cd: 8.4, dmg: 5, pullIn: 100, erase: true, status: "slow", statusDur: 0.5 }),
    move("Carousel Dream", "burst", { anim: "spin", range: 290, radius: 290, cd: 5.2, dmg: 14, kb: 430, status: "stun", statusDur: 0.3 }),
    move("Feather Fall", "eruption", { anim: "raise", range: 720, radius: 50, count: 7, cd: 5.8, dmg: 11, lift: -600, shape: "blade" }),
    move("Drifting Kite", "blink", { anim: "jab", range: 880, minRange: 70, cd: 2.3, dmg: 14, kb: 280 }),
  ] },
  { name: "Night terrors", moves: [
    move("Clawing Shadow", "melee", { anim: "spin", range: 150, cd: 1.1, dmg: 17, kb: 360, status: "blind", statusDur: 0.3 }),
    move("Falling Dream", "pull", { anim: "slam", range: 820, minRange: 90, cd: 4, dmg: 14, status: "stun", statusDur: 0.35 }),
    move("Under the Bed", "eruption", { anim: "slam", range: 760, radius: 70, count: 5, cd: 5.5, dmg: 14, lift: -700 }),
    move("Teeth in the Dark", "projectile", { anim: "thrust", range: 840, cd: 3.2, dmg: 8, count: 7, spread: 0.55, speed: 880, size: 9, shape: "shard", pierce: true }),
    move("Endless Hallway", "zone", { anim: "cast", range: 640, radius: 260, dur: 4.6, cd: 8.8, dmg: 6, pullIn: 200, status: "blind", statusDur: 0.6 }),
    move("Scream Without Sound", "burst", { anim: "raise", range: 340, radius: 340, cd: 6.4, dmg: 16, kb: 580, lift: -340, status: "stun", statusDur: 0.3 }),
    move("Something Follows", "dash", { anim: "lunge", range: 760, dist: 740, cd: 3.1, dmg: 17, kb: 420, status: "slow", statusDur: 0.6 }),
  ] },
  { name: "Dreamscape", moves: [
    move("Upside-Down Sky", "rain", { anim: "raise", range: 880, radius: 350, count: 9, cd: 6.2, dmg: 11, size: 18, shape: "rock", kb: 300 }),
    move("Melting Clock", "zone", { anim: "slam", range: 600, radius: 250, dur: 4.4, cd: 8.2, dmg: 6, status: "freeze", statusDur: 0.3 }),
    move("Staircase Nowhere", "eruption", { anim: "uppercut", range: 780, radius: 60, count: 8, cd: 5.9, dmg: 11, lift: -760 }),
    move("Horizon Fold", "beam", { anim: "thrust", range: 1060, cd: 4.2, dmg: 21, act: 0.36, kb: 440, status: "slow", statusDur: 0.7 }),
    move("Paper Moon Toss", "projectile", { anim: "spin", range: 720, cd: 3.7, dmg: 13, speed: 680, size: 24, shape: "disc", pierce: true, kb: 320 }),
    move("Gravity Forgets", "burst", { anim: "raise", range: 2000, world: true, cd: 14, dmg: 7, lift: -520, wind: 0.6 }),
  ] },
  { name: "The waking edge", moves: [
    move("Alarm of Stars", "burst", { anim: "raise", range: 2000, world: true, cd: 15, dmg: 10, kb: 300, status: "stun", statusDur: 0.4, wind: 0.65 }),
    move("Thousand Sleepers", "rain", { anim: "raise", range: 920, radius: 360, count: 18, cd: 7.5, dmg: 6, shape: "shard", status: "blind", statusDur: 0.4 }),
    move("Unspooling", "pull", { anim: "raise", range: 1000, minRange: 80, cd: 4.8, dmg: 15, status: "stun", statusDur: 0.45 }),
    move("Last Light Before Waking", "beam", { anim: "thrust", range: 1100, cd: 3.6, dmg: 20, act: 0.28, status: "blind", statusDur: 0.5 }),
    move("Woven Oblivion", "annihilate", { anim: "raise", range: 900, radius: 135, cd: 7.8, dmg: 25, kb: 480, status: "stun", statusDur: 0.35 }),
    move("Long Night's Mend", "heal", { anim: "raise", range: 2000, cd: 22, dmg: 0, heal: 120, below: 0.35, wind: 0.65 }),
  ] },
];

/** Dreamweaver begins in its base form, then reveals Lucid, Nightmare and Eternal Slumber. */
export const DREAMWEAVER: FighterDef = {
  id: "psy", boss: "dreamweaver", name: "Dreamweaver", power: "The Loom of Sleep", role: "trickster",
  ability: "A god of sleep and illusion who spins dreams out of moonthread. Fifty-three core techniques bend the arena into a dream it controls. Four phases: Base, Lucid, Nightmare and Eternal Slumber.",
  color: VIOLET, body: NIGHT, outline: LAVENDER, glow: LAVENDER, hp: 2400, speed: 145,
  moves: DREAMWEAVER_DOMAINS.flatMap((domain) => domain.moves),
};

const lucid: Move[] = [
  move("Lucid Cascade", "rain", { id: "dreamweaver-lucid-cascade", anim: "raise", range: 820, cd: 4.8, dmg: 8, count: 14, radius: 310, shape: "disc", status: "blind", statusDur: 0.4 }),
  move("I Know I'm Dreaming", "blink", { id: "dreamweaver-lucid-step", anim: "kick", range: 900, minRange: 80, cd: 2.2, dmg: 18, lift: -420, status: "stun", statusDur: 0.3 }),
];
const nightmare: Move[] = [
  move("Night Mare Gallop", "dash", { id: "dreamweaver-mare", anim: "lunge", range: 820, dist: 800, cd: 3, dmg: 20, kb: 500, status: "blind", statusDur: 0.5 }),
  move("Dread Spiral", "zone", { id: "dreamweaver-dread", anim: "spin", range: 640, cd: 7.2, dmg: 8, radius: 300, dur: 4.8, pullIn: 320, status: "slow", statusDur: 0.8 }),
  move("Waking Scream", "burst", { id: "dreamweaver-scream", anim: "raise", range: 360, cd: 5.4, dmg: 19, radius: 360, kb: 620, lift: -380, status: "stun", statusDur: 0.4 }),
];
const slumber: Move[] = [
  move("Cocoon of Sleep", "zone", { id: "dreamweaver-cocoon", anim: "slam", range: 760, cd: 7.5, dmg: 8, radius: 340, dur: 5, pullIn: 340, erase: true, status: "freeze", statusDur: 0.4 }),
  move("Dream Without End", "rain", { id: "dreamweaver-endless", anim: "raise", range: 900, cd: 4.6, dmg: 9, count: 18, radius: 360, shape: "shard", status: "slow", statusDur: 0.6 }),
  move("The Final Lullaby", "burst", { id: "dreamweaver-final", anim: "raise", range: 2000, cd: 16, dmg: 27, radius: 2000, world: true, lift: -480, kb: 520, status: "freeze", statusDur: 0.5, wind: 0.7 }),
];

/** Four phases, with transformations at 75%, 50% and 25% health and escalating speed. */
export const DREAMWEAVER_PHASES: Form[] = [
  { kind: "phase", power: "psy", step: 2, title: "LUCID", blurb: "Its eyes open inside the dream. The threads tighten and every illusion starts to cut.", body: NIGHT, glow: STAR, a: LAVENDER, b: STAR, at: 0.75, dmg: 1.12, kb: 1.08, cd: 0.82, speed: 1.12, act: 1.12, dodge: 0.1, moves: lucid },
  { kind: "phase", power: "psy", step: 3, title: "NIGHTMARE", blurb: "The dream turns. Its loom bleeds red and the shadows under the bed climb out.", body: "hsl(330 40% 14%)", glow: CRIMSON, a: CRIMSON, b: ROSE, at: 0.5, dmg: 1.22, kb: 1.12, cd: 0.7, speed: 1.22, act: 1.25, drain: 0.08, moves: nightmare },
  { kind: "phase", power: "psy", step: 4, title: "ETERNAL SLUMBER", blurb: "The moon rises behind it and the whole arena falls asleep. Only the Dreamweaver is awake.", body: NIGHT, glow: MOON, a: MOON, b: LAVENDER, at: 0.25, dmg: 1.38, kb: 1.24, cd: 0.58, speed: 1.32, act: 1.4, guard: 0.82, regen: 3, moves: slumber },
];
export const DREAMWEAVER_FORM_NAMES = ["Base", "Lucid", "Nightmare", "Eternal Slumber"] as const;
export const DREAMWEAVER_ROSTER_ID = "secret:dreamweaver";
export const DREAMWEAVER_ALL_MOVES = [...DREAMWEAVER.moves, ...lucid, ...nightmare, ...slumber];
const CAST_SPEED = { wind: 0.6, rec: 0.6, cd: 0.74 };

const GLYPHS: OwnGlyph[] = ["crescent", "eye", "spiral", "star", "feather", "flower", "drop", "heart", "ring", "orb"];
const TRAILS: OwnTrail[] = ["ribbon", "sparkle", "echo", "dots", "streak"];
const MOTIONS: OwnMotion[] = ["wobble", "spin", "pulse", "steady"];
const BURSTS: OwnBurst[] = ["spiral", "scatter", "ring", "fountain", "crack"];
const SPARKS: PShape[] = ["star", "petal", "glyph", "dust", "ring", "spark"];
const ACCENTS = [MOON, ROSE, STAR, LAVENDER];
const NIGHTMARE_IDS = new Set(nightmare.map((m) => m.id));

for (const [i, m] of DREAMWEAVER_ALL_MOVES.entries()) {
  m.power = "psy";
  m.wind = Math.round(m.wind * CAST_SPEED.wind * 100) / 100;
  m.rec = Math.round(m.rec * CAST_SPEED.rec * 100) / 100;
  m.cd = Math.round(m.cd * CAST_SPEED.cd * 100) / 100;
  const nm = NIGHTMARE_IDS.has(m.id);
  designLook(m.id, nm ? CRIMSON : VIOLET, nm ? ROSE : ACCENTS[i % ACCENTS.length]!, SPARKS[i % SPARKS.length]!, {
    kind: m.kind,
    glyph: GLYPHS[i % GLYPHS.length]!,
    trail: TRAILS[(i + 1) % TRAILS.length]!,
    motion: MOTIONS[i % MOTIONS.length]!,
    burst: BURSTS[(i + 2) % BURSTS.length]!,
  });
}

/** A crescent moon centred on x, y, its horns turned by `angle`. */
function crescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, fill: string) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(-r * 0.35, 0, r * 0.82, Math.PI * 1.5, Math.PI * 0.5, true); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** A loose thread drifting from one point to another, waving with time. */
function thread(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, wave: number, t: number) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.bezierCurveTo(mx + Math.sin(t * 2) * wave, y1, mx - Math.sin(t * 2.4) * wave, my + wave, x2, y2);
  ctx.stroke();
}

/** Base: moonthread and a crescent halo. Lucid: an open third eye and star threads. Nightmare: red tatters and claws. Eternal Slumber: a full moon and loom. */
export function drawDreamweaver(ctx: CanvasRenderingContext2D, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean, phase = 1) {
  ctx.save();
  ctx.lineWidth = 2 * s; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const accent = phase === 2 ? STAR : phase === 3 ? CRIMSON : phase === 4 ? MOON : LAVENDER;
  if (layer === "back") {
    if (phase === 3) {
      // tattered nightmare cloak
      ctx.fillStyle = "hsl(330 40% 12% / 0.85)"; ctx.strokeStyle = CRIMSON;
      ctx.beginPath(); ctx.moveTo(p.neck.x - 10 * s, p.neck.y);
      for (let i = 0; i <= 6; i++) {
        const x = p.neck.x - 34 * s + i * 11 * s;
        ctx.lineTo(x, p.hip.y + (34 + (i % 2 ? 0 : 16) + Math.sin(t * 4 + i) * 5) * s);
      }
      ctx.lineTo(p.neck.x + 10 * s, p.neck.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // a flowing robe of night
      ctx.fillStyle = phase === 4 ? "hsl(252 48% 16% / 0.9)" : "hsl(252 48% 18% / 0.75)"; ctx.strokeStyle = accent;
      ctx.beginPath(); ctx.moveTo(p.neck.x - 8 * s, p.neck.y);
      ctx.quadraticCurveTo(p.hip.x - (34 + Math.sin(t * 1.4) * 4) * s, p.hip.y, p.hip.x - 26 * s, p.hip.y + 40 * s);
      ctx.lineTo(p.hip.x + 26 * s, p.hip.y + 40 * s);
      ctx.quadraticCurveTo(p.hip.x + (34 + Math.cos(t * 1.4) * 4) * s, p.hip.y, p.neck.x + 8 * s, p.neck.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // stars stitched into the robe
      ctx.fillStyle = STAR;
      for (let i = 0; i < 5; i++) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
        ctx.globalAlpha = 0.4 + tw * 0.6;
        ctx.beginPath(); ctx.arc(p.hip.x + (i - 2) * 10 * s, p.hip.y + (10 + (i % 2) * 14) * s, 1.4 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (phase === 1) {
      crescent(ctx, p.head.x, p.head.y - 4 * s, 22 * s, -Math.PI / 2 + Math.sin(t) * 0.08, "hsl(44 95% 80% / 0.8)");
      ctx.strokeStyle = LAVENDER; ctx.globalAlpha = 0.6;
      for (let i = 0; i < 3; i++) thread(ctx, p.shoulder.x, p.shoulder.y, p.shoulder.x - face * (40 + i * 12) * s, p.shoulder.y + (20 + i * 10) * s, 10 * s, t + i);
    } else if (phase === 2) {
      ctx.strokeStyle = STAR; ctx.globalAlpha = 0.7;
      for (let i = 0; i < 6; i++) {
        const a = t * 0.6 + i * Math.PI / 3;
        thread(ctx, p.shoulder.x, p.shoulder.y, p.shoulder.x + Math.cos(a) * 58 * s, p.shoulder.y + Math.sin(a) * 46 * s, 8 * s, t + i);
        ctx.fillStyle = STAR; ctx.beginPath(); ctx.arc(p.shoulder.x + Math.cos(a) * 58 * s, p.shoulder.y + Math.sin(a) * 46 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.85; ctx.strokeStyle = LAVENDER;
      ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y - 16 * s, 20 * s, 5 * s, Math.sin(t) * 0.15, 0, Math.PI * 2); ctx.stroke();
    } else if (phase === 3) {
      ctx.strokeStyle = CRIMSON; ctx.globalAlpha = 0.75;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.45;
        const len = (40 + Math.sin(t * 5 + i) * 6) * s;
        ctx.beginPath(); ctx.moveTo(p.neck.x, p.neck.y);
        ctx.quadraticCurveTo(p.neck.x + Math.cos(a) * len * 0.5 + 8 * s, p.neck.y + Math.sin(a) * len * 0.5, p.neck.x + Math.cos(a) * len, p.neck.y + Math.sin(a) * len);
        ctx.stroke();
      }
    } else if (phase === 4) {
      // the full moon rises behind it, with a ring of sleeping eyes
      ctx.fillStyle = "hsl(44 95% 80% / 0.28)"; ctx.strokeStyle = MOON;
      ctx.beginPath(); ctx.arc(p.shoulder.x, p.shoulder.y - 4 * s, 56 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = LAVENDER;
      for (let i = 0; i < 8; i++) {
        const a = t * 0.3 + i * Math.PI / 4;
        const x = p.shoulder.x + Math.cos(a) * 66 * s, y = p.shoulder.y - 4 * s + Math.sin(a) * 66 * s;
        ctx.beginPath(); ctx.arc(x, y - 2 * s, 5 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
      ctx.strokeStyle = MOON; ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) { const x = p.shoulder.x + (i - 2) * 18 * s; ctx.beginPath(); ctx.moveTo(x, p.shoulder.y - 50 * s); ctx.lineTo(x, p.hip.y + 30 * s); ctx.stroke(); }
    }
  } else {
    ctx.fillStyle = phase === 3 ? "hsl(330 40% 14%)" : NIGHT; ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // hood
    ctx.beginPath(); ctx.moveTo(p.head.x - 12 * s, p.head.y + 4 * s); ctx.quadraticCurveTo(p.head.x - face * 2 * s, p.head.y - 22 * s, p.head.x + 12 * s, p.head.y + 4 * s); ctx.stroke();
    if (phase === 1) {
      ctx.strokeStyle = LAVENDER;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.arc(p.head.x + dx * s, p.head.y - 1 * s, 2.6 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); }
      crescent(ctx, p.hF.x + face * 6 * s, p.hF.y, 9 * s, face > 0 ? 0 : Math.PI, MOON);
    } else if (phase === 2) {
      ctx.fillStyle = STAR;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.arc(p.head.x + dx * s, p.head.y, 1.8 * s, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = STAR; ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y - 6 * s, 3.5 * s, 1.8 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.head.x, p.head.y - 6 * s, 1 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = LAVENDER; thread(ctx, p.hF.x, p.hF.y, p.hB.x, p.hB.y, 14 * s, t);
    } else if (phase === 3) {
      ctx.fillStyle = CRIMSON;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(p.head.x + (dx - 2.5) * s, p.head.y - 2 * s); ctx.lineTo(p.head.x + (dx + 2.5) * s, p.head.y - 1 * s); ctx.lineTo(p.head.x + dx * s, p.head.y + 1.5 * s); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = ROSE;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(p.hF.x, p.hF.y); ctx.lineTo(p.hF.x + face * 14 * s, p.hF.y + (i * 6 - 4) * s); ctx.stroke(); }
    } else {
      ctx.strokeStyle = MOON;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(p.head.x + (dx - 2.5) * s, p.head.y); ctx.lineTo(p.head.x + (dx + 2.5) * s, p.head.y); ctx.stroke(); }
      crescent(ctx, p.head.x, p.head.y - 15 * s, 8 * s, -Math.PI / 2, MOON);
      // the spindle, held like a sceptre
      ctx.strokeStyle = LAVENDER; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(p.hF.x - face * 6 * s, p.hF.y + 22 * s); ctx.lineTo(p.hF.x + face * 10 * s, p.hF.y - 30 * s); ctx.stroke();
      ctx.fillStyle = MOON; ctx.beginPath(); ctx.ellipse(p.hF.x + face * 4 * s, p.hF.y - 8 * s, 4 * s, 8 * s, face * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    if (alive) {
      ctx.fillStyle = phase === 3 ? ROSE : STAR;
      for (let i = 0; i < phase + 2; i++) {
        const a = t * 1.4 + i * Math.PI * 2 / (phase + 2);
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
        ctx.beginPath(); ctx.arc(p.head.x + Math.cos(a) * 26 * s, p.head.y - 6 * s + Math.sin(a) * 14 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

export const DREAMWEAVER_STRINGS: Record<string, string> = {
  "arena.dreamweaver.eyebrow": "Dreamweaver · God of Sleep",
  "arena.dreamweaver.freed": "You woke up first. Dreamweaver joins your roster.",
  "arena.dreamweaver.won": "You broke the dream again.",
  "arena.dreamweaver.lost": "You never woke up. Dreamweaver waits in the next dream.",
  "roster.bossLocked.bodyDreamweaver": "Type Dreamweaver's name in the arena, then wake up through all four phases: Base, Lucid, Nightmare and Eternal Slumber.",
};
