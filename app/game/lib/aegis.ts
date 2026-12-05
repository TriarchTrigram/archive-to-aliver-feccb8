// Aegis, the fifth major god: browser-safe boss data, forms, art and story copy for Aegis' Chapter.
import type { BossRig } from "./boss-designs";
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";

const GOLD = "hsl(46 100% 72%)";
const WHITE = "hsl(0 0% 100%)";
const SILVER = "hsl(210 24% 86%)";
const ICE = "hsl(190 100% 88%)";
const BODY = WHITE;

const move = (name: string, kind: Move["kind"], extra: Partial<Move> = {}): Move => ({
  id: `aegis-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name, kind, anim: "cast", range: 700, cd: 4.5, dmg: 12,
  wind: 0.26, act: 0.18, rec: 0.26, ...extra,
});

/** Eight original schools of wardcraft: 52 core techniques, matching Nihil's core arsenal. */
export const AEGIS_DOMAINS = [
  { name: "Wardcraft", moves: [
    move("Sixfold Wingcut", "melee", { id: "aegis-wingcut", anim: "spin", range: 144, cd: 1.05, dmg: 16, kb: 340 }),
    move("Seraph Quills", "projectile", { id: "aegis-feathers", range: 700, cd: 2.3, dmg: 7, count: 7, spread: 0.42, speed: 760, size: 11, shape: "blade", pierce: true }),
    move("Bulwark Rush", "dash", { id: "aegis-bulwark", anim: "lunge", range: 520, cd: 3.1, dmg: 17, dist: 500, kb: 480, status: "stun", statusDur: 0.25 }),
    move("Sanctum Ward", "heal", { id: "aegis-sanctum", anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 80, below: 0.58, wind: 0.5 }),
    move("Wings Close", "pull", { id: "aegis-verdict", anim: "raise", range: 650, minRange: 100, cd: 4.2, dmg: 12, status: "stun", statusDur: 0.35 }),
    move("Aegis Shockwave", "burst", { anim: "slam", range: 270, radius: 270, cd: 5.2, dmg: 14, kb: 520, lift: -280 }),
    move("Rampart Field", "zone", { anim: "raise", range: 480, radius: 190, dur: 4.5, cd: 7.5, dmg: 5, erase: true, status: "slow", statusDur: 0.65 }),
  ] },
  { name: "Celestial pinions", moves: [
    move("Featherburst", "rain", { anim: "raise", range: 760, radius: 270, count: 11, cd: 5.5, dmg: 7, shape: "blade", status: "blind", statusDur: 0.45 }),
    move("Pinion Cyclone", "zone", { anim: "spin", range: 440, radius: 205, dur: 4.2, cd: 7.2, dmg: 6, pullIn: 230, status: "slow", statusDur: 0.55 }),
    move("Heaven's Pinwheel", "projectile", { anim: "spin", range: 720, cd: 3.8, dmg: 13, speed: 680, size: 23, shape: "disc", pierce: true, kb: 320 }),
    move("Wingbeat Repulse", "burst", { anim: "spin", range: 310, radius: 310, cd: 6.2, dmg: 13, kb: 680, lift: -340 }),
    move("Quill Crossing", "eruption", { anim: "thrust", range: 700, radius: 58, count: 6, cd: 5.6, dmg: 12, lift: -650, shape: "blade" }),
    move("Falcon's Edict", "blink", { anim: "kick", range: 760, minRange: 90, cd: 2.8, dmg: 17, lift: -390, kb: 330 }),
    move("Plumage Labyrinth", "zone", { anim: "raise", range: 600, radius: 240, dur: 4.8, cd: 8.5, dmg: 5, pullIn: 150, status: "blind", statusDur: 0.7 }),
  ] },
  { name: "Radiant geometry", moves: [
    move("White Angle", "beam", { anim: "thrust", range: 900, cd: 3.2, dmg: 19, act: 0.3, status: "blind", statusDur: 0.65 }),
    move("Parhelion Field", "zone", { anim: "raise", range: 560, radius: 230, dur: 4.4, cd: 7.8, dmg: 6, status: "blind", statusDur: 0.7 }),
    move("Refraction Garden", "rain", { anim: "raise", range: 740, radius: 260, count: 10, cd: 5.7, dmg: 8, shape: "shard", status: "stun", statusDur: 0.2 }),
    move("Halo Press", "burst", { anim: "slam", range: 250, radius: 250, cd: 4.8, dmg: 16, kb: 260, lift: -520, status: "slow", statusDur: 0.8 }),
    move("Specular Prison", "zone", { anim: "cast", range: 540, radius: 175, dur: 4, cd: 8.2, dmg: 5, pullIn: 300, erase: true, status: "freeze", statusDur: 0.35 }),
    move("Sevenfold Ricochet", "projectile", { anim: "thrust", range: 820, cd: 3.4, dmg: 8, count: 7, spread: 0.58, speed: 860, size: 9, shape: "shard", pierce: true }),
    move("Whiteout Horizon", "burst", { anim: "raise", range: 2000, world: true, cd: 12, dmg: 7, status: "blind", statusDur: 0.8, wind: 0.5 }),
  ] },
  { name: "Kinetic law", moves: [
    move("Peacekeeper's Arc", "dash", { anim: "lunge", range: 620, dist: 600, cd: 3.5, dmg: 18, kb: 450, lift: -250 }),
    move("Stillness Decree", "burst", { anim: "raise", range: 2000, world: true, cd: 14, dmg: 6, status: "freeze", statusDur: 0.65, wind: 0.6 }),
    move("Vector Tithe", "pull", { anim: "cast", range: 850, minRange: 90, cd: 3.8, dmg: 13, status: "slow", statusDur: 0.9 }),
    move("Terminal Ward", "zone", { anim: "slam", range: 580, radius: 260, dur: 4.2, cd: 8, dmg: 6, pullIn: 180, status: "slow", statusDur: 1 }),
    move("Falling Sentinel", "eruption", { anim: "slam", range: 760, radius: 82, count: 4, cd: 5.4, dmg: 16, lift: -760, kb: 300 }),
    move("Zero Distance", "blink", { anim: "uppercut", range: 820, minRange: 80, cd: 2.6, dmg: 16, lift: -570, status: "stun", statusDur: 0.25 }),
  ] },
  { name: "Sanctuary", moves: [
    move("Candlelight Bastion", "zone", { anim: "raise", range: 500, radius: 220, dur: 5, cd: 8.6, dmg: 5, pullIn: 100, erase: true, status: "blind", statusDur: 0.5 }),
    move("Procession of Shields", "projectile", { anim: "cast", range: 760, cd: 4, dmg: 10, count: 5, spread: 0.3, speed: 520, size: 18, shape: "disc", pierce: true, kb: 340 }),
    move("High Choir", "rain", { anim: "raise", range: 780, radius: 300, count: 12, cd: 6, dmg: 7, shape: "orb", status: "stun", statusDur: 0.18 }),
    move("Cathedral Step", "dash", { anim: "lunge", range: 700, dist: 680, cd: 3.4, dmg: 16, kb: 380, status: "blind", statusDur: 0.45 }),
    move("Apse of Thorns", "eruption", { anim: "raise", range: 720, radius: 52, count: 7, cd: 5.8, dmg: 11, lift: -620, shape: "shard" }),
    move("Nave of Silence", "zone", { anim: "cast", range: 620, radius: 250, dur: 4.5, cd: 8.8, dmg: 5, pullIn: 120, status: "stun", statusDur: 0.22 }),
  ] },
  { name: "Sky judgment", moves: [
    move("Sword of the Firmament", "rain", { anim: "raise", range: 850, radius: 320, count: 9, cd: 6.2, dmg: 11, size: 18, shape: "blade", kb: 300 }),
    move("Cloudburst Verdict", "burst", { anim: "slam", range: 340, radius: 340, cd: 6.5, dmg: 17, kb: 560, lift: -360 }),
    move("Aether Lattice", "zone", { anim: "raise", range: 680, radius: 280, dur: 4.4, cd: 8.4, dmg: 6, pullIn: 210, erase: true, status: "slow", statusDur: 0.7 }),
    move("Horizon Edict", "beam", { anim: "thrust", range: 1050, cd: 4.2, dmg: 22, act: 0.36, kb: 440, status: "blind", statusDur: 0.6 }),
    move("Levin Feather", "projectile", { anim: "cast", range: 850, cd: 2.7, dmg: 12, speed: 980, size: 13, shape: "shard", pierce: true, status: "stun", statusDur: 0.25 }),
    move("Orbiting Aegis", "burst", { anim: "spin", range: 290, radius: 290, cd: 5.2, dmg: 14, kb: 430, status: "stun", statusDur: 0.3 }),
  ] },
  { name: "Godhead authority", moves: [
    move("Throne Without Walls", "zone", { anim: "raise", range: 700, radius: 310, dur: 5, cd: 9.5, dmg: 7, pullIn: 240, erase: true, status: "slow", statusDur: 0.8 }),
    move("Uncountable Wings", "rain", { anim: "raise", range: 900, radius: 360, count: 18, cd: 7.5, dmg: 6, shape: "blade", status: "blind", statusDur: 0.4 }),
    move("Eden Barricade", "zone", { anim: "slam", range: 620, radius: 265, dur: 5.2, cd: 9.2, dmg: 6, erase: true, status: "freeze", statusDur: 0.3 }),
    move("Crown of Wards", "burst", { anim: "raise", range: 2000, world: true, cd: 15, dmg: 10, kb: 300, status: "stun", statusDur: 0.4, wind: 0.65 }),
    move("White Dominion", "pull", { anim: "raise", range: 1000, minRange: 80, cd: 4.8, dmg: 15, status: "stun", statusDur: 0.45 }),
    move("Last Safe Place", "heal", { anim: "raise", range: 2000, cd: 22, dmg: 0, heal: 120, below: 0.35, wind: 0.65 }),
  ] },
  { name: "Godspeed", moves: [
    move("Instant Aegis", "blink", { anim: "jab", range: 900, minRange: 70, cd: 2.2, dmg: 14, kb: 280, status: "blind", statusDur: 0.35 }),
    move("Comet Guard", "dash", { anim: "lunge", range: 780, dist: 760, cd: 3, dmg: 18, kb: 440, lift: -280 }),
    move("Afterimage Choir", "projectile", { anim: "cast", range: 900, cd: 2.9, dmg: 7, count: 9, spread: 0.45, speed: 940, size: 9, shape: "disc", pierce: true }),
    move("Light Without Delay", "beam", { anim: "thrust", range: 1100, cd: 3.6, dmg: 20, act: 0.28, status: "stun", statusDur: 0.25 }),
    move("Meteoric Intercession", "rain", { anim: "slam", range: 900, radius: 330, count: 8, cd: 5.2, dmg: 13, size: 19, shape: "disc", lift: -300 }),
    move("Blinding Intercept", "burst", { anim: "spin", range: 360, radius: 360, cd: 5.8, dmg: 15, kb: 600, status: "blind", statusDur: 0.8 }),
    move("Everywhere at Once", "annihilate", { anim: "raise", range: 900, radius: 135, cd: 7.8, dmg: 25, kb: 480, status: "stun", statusDur: 0.35 }),
  ] },
];

/** Aegis begins in his base form, then reveals Seraphim, Pure Light and Deity. */
export const AEGIS: FighterDef = {
  id: "lux", boss: "aegis", name: "Aegis", power: "The Unbroken Ward", role: "control",
  ability: "The fifth major god, a pure-white figure moving faster than sight. Fifty-two core techniques turn wings, shields and sacred geometry into arena-wide control. Four phases: Base, Seraphim, Pure Light and Deity.",
  color: BODY, body: WHITE, outline: SILVER, glow: GOLD, hp: 2400, speed: 150,
  moves: AEGIS_DOMAINS.flatMap((domain) => domain.moves),
};

const seraphim: Move[] = [
  move("Six-Wing Storm", "rain", { id: "aegis-wingstorm", anim: "raise", range: 820, cd: 4.8, dmg: 8, count: 14, radius: 310, shape: "blade", status: "blind", statusDur: 0.4 }),
  move("Guardian Choir", "burst", { id: "aegis-choir", anim: "spin", range: 330, cd: 5.6, dmg: 18, radius: 330, kb: 480, status: "stun", statusDur: 0.4 }),
];
const pureLight: Move[] = [
  move("Prism Lance", "beam", { id: "aegis-prism", anim: "thrust", range: 1000, cd: 2.7, dmg: 21, act: 0.3, status: "blind", statusDur: 0.7 }),
  move("Dawnfall", "rain", { id: "aegis-dawnfall", anim: "raise", range: 850, cd: 4.5, dmg: 9, count: 16, radius: 340, shape: "shard", status: "stun", statusDur: 0.25 }),
  move("Lightstep", "blink", { id: "aegis-step", anim: "kick", range: 900, minRange: 80, cd: 2.1, dmg: 18, lift: -420, status: "blind", statusDur: 0.35 }),
];
const deity: Move[] = [
  move("Dome of Heaven", "zone", { id: "aegis-dome", anim: "slam", range: 760, cd: 7.5, dmg: 8, radius: 340, dur: 5, pullIn: 340, erase: true, status: "slow", statusDur: 0.8 }),
  move("Pillars of the Ward", "eruption", { id: "aegis-ascend", anim: "uppercut", range: 850, cd: 3.8, dmg: 15, count: 8, radius: 64, lift: -760, status: "stun", statusDur: 0.25 }),
  move("The Last Shield Breaks", "burst", { id: "aegis-final", anim: "raise", range: 2000, cd: 16, dmg: 27, radius: 2000, world: true, lift: -480, kb: 520, status: "stun", statusDur: 0.5, wind: 0.7 }),
];

/** Four phases, with transformations at 75%, 50% and 25% health and escalating speed. */
export const AEGIS_PHASES: Form[] = [
  { kind: "phase", power: "lux", step: 2, title: "SERAPHIM", blurb: "Six blade-wings unfold around three orbiting halos. Every feather becomes a flying ward.", body: WHITE, glow: GOLD, a: WHITE, b: GOLD, at: 0.75, dmg: 1.12, kb: 1.08, cd: 0.82, speed: 1.12, act: 1.12, dodge: 0.08, moves: seraphim },
  { kind: "phase", power: "lux", step: 3, title: "PURE LIGHT", blurb: "The solid ward becomes weightless radiance. Aegis crosses the arena before its afterimages fade.", body: WHITE, glow: ICE, a: WHITE, b: ICE, at: 0.5, dmg: 1.2, kb: 1.1, cd: 0.7, speed: 1.24, act: 1.25, guard: 0.9, dodge: 0.14, moves: pureLight },
  { kind: "phase", power: "lux", step: 4, title: "DEITY", blurb: "The crown opens and the great ward surrounds the whole god. Nothing moves unless Aegis permits it.", body: WHITE, glow: WHITE, a: WHITE, b: GOLD, at: 0.25, dmg: 1.38, kb: 1.24, cd: 0.58, speed: 1.34, act: 1.4, guard: 0.82, regen: 3, moves: deity },
];
export const AEGIS_FORM_NAMES = ["Base", "Seraphim", "Pure Light", "Deity"] as const;
export const AEGIS_ROSTER_ID = "secret:aegis";
export const AEGIS_ALL_MOVES = [...AEGIS.moves, ...seraphim, ...pureLight, ...deity];
export const AEGIS_CAST_SPEED = { wind: 0.58, rec: 0.58, cd: 0.72 };

const GLYPHS: OwnGlyph[] = ["diamond", "feather", "ring", "star", "cross", "hex", "crescent", "orb"];
const TRAILS: OwnTrail[] = ["ribbon", "sparkle", "echo", "streak", "dots"];
const MOTIONS: OwnMotion[] = ["spin", "pulse", "steady", "wobble"];
const BURSTS: OwnBurst[] = ["ring", "scatter", "spiral", "fountain", "crack"];
const SPARKS: PShape[] = ["spark", "star", "glyph", "shard", "ring"];
const ACCENTS = [GOLD, ICE, SILVER, WHITE];

for (const [i, m] of AEGIS_ALL_MOVES.entries()) {
  m.power = "lux";
  m.wind = Math.round(m.wind * AEGIS_CAST_SPEED.wind * 100) / 100;
  m.rec = Math.round(m.rec * AEGIS_CAST_SPEED.rec * 100) / 100;
  m.cd = Math.round(m.cd * AEGIS_CAST_SPEED.cd * 100) / 100;
  designLook(m.id, WHITE, ACCENTS[i % ACCENTS.length]!, SPARKS[i % SPARKS.length]!, {
    kind: m.kind,
    glyph: GLYPHS[i % GLYPHS.length]!,
    trail: TRAILS[i % TRAILS.length]!,
    motion: MOTIONS[i % MOTIONS.length]!,
    burst: BURSTS[i % BURSTS.length]!,
  });
}

function wardPlate(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, accent: string) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = WHITE; ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.78, -r * 0.45); ctx.lineTo(r * 0.65, r * 0.48); ctx.lineTo(0, r); ctx.lineTo(-r * 0.65, r * 0.48); ctx.lineTo(-r * 0.78, -r * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0); ctx.moveTo(0, -r * 0.65); ctx.lineTo(0, r * 0.65); ctx.stroke();
  ctx.restore();
}

function bladeWing(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, angle: number, len: number, width: number, accent: string) {
  const dx = side * Math.cos(angle), dy = Math.sin(angle);
  const nx = -dy, ny = side * Math.cos(angle);
  ctx.fillStyle = WHITE; ctx.strokeStyle = accent; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * len * 0.45 + nx * width, y + dy * len * 0.45 + ny * width, x + dx * len, y + dy * len);
  ctx.quadraticCurveTo(x + dx * len * 0.55 - nx * width * 0.65, y + dy * len * 0.55 - ny * width * 0.65, x, y);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len * 0.88, y + dy * len * 0.88); ctx.stroke();
}

/** Base: floating ward plates. Seraphim: six blade-wings. Pure Light: ribbons and halos. Deity: crown and orbiting great ward. */
export function drawAegis(ctx: CanvasRenderingContext2D, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean, phase = 1) {
  ctx.save();
  ctx.lineWidth = 2 * s; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const accent = phase === 3 ? ICE : GOLD;
  if (layer === "back") {
    if (phase === 1) {
      for (let i = 0; i < 4; i++) {
        const a = t * 0.8 + i * Math.PI / 2;
        wardPlate(ctx, p.shoulder.x + Math.cos(a) * 34 * s, p.shoulder.y + Math.sin(a) * 24 * s, 6 * s, a, accent);
      }
      ctx.strokeStyle = accent; ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y - 16 * s, 18 * s, 5 * s, -0.18, 0, Math.PI * 2); ctx.stroke();
    } else if (phase === 2) {
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const a = -0.82 + i * 0.7 + Math.sin(t * 3 + i) * 0.05;
        bladeWing(ctx, p.neck.x, p.neck.y + 8 * s, side, a, (62 - i * 7) * s, 13 * s, accent);
      }
      ctx.strokeStyle = accent; ctx.globalAlpha = 0.8;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y - (15 + i * 5) * s, (17 + i * 5) * s, (4 + i) * s, t * 0.3 + i * 0.4, 0, Math.PI * 2); ctx.stroke(); }
    } else if (phase === 3) {
      ctx.strokeStyle = WHITE; ctx.globalAlpha = 0.48;
      for (let i = 0; i < 6; i++) {
        const a = t * (i % 2 ? -0.7 : 0.7) + i * Math.PI / 3;
        ctx.beginPath(); ctx.moveTo(p.neck.x, p.neck.y + 8 * s);
        ctx.quadraticCurveTo(p.neck.x + Math.cos(a) * 34 * s, p.neck.y + Math.sin(a) * 34 * s, p.hip.x + Math.cos(a + 1.2) * 58 * s, p.hip.y + Math.sin(a + 1.2) * 58 * s); ctx.stroke();
      }
      ctx.globalAlpha = 0.9; ctx.strokeStyle = ICE;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.head.x, p.head.y, (20 + i * 8 + Math.sin(t * 3 + i) * 2) * s, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = 0; i < 12; i++) {
        const a = t * 0.5 + i * Math.PI / 6;
        ctx.beginPath(); ctx.moveTo(p.head.x + Math.cos(a) * 38 * s, p.head.y + Math.sin(a) * 38 * s); ctx.lineTo(p.head.x + Math.cos(a) * 52 * s, p.head.y + Math.sin(a) * 52 * s); ctx.stroke();
      }
    } else {
      ctx.fillStyle = "hsl(0 0% 100% / 0.12)"; ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(p.shoulder.x, p.shoulder.y + 8 * s, 55 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.shoulder.x, p.shoulder.y + 8 * s, 45 * s, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(p.shoulder.x + Math.cos(a) * 46 * s, p.shoulder.y + 8 * s + Math.sin(a) * 46 * s); ctx.lineTo(p.shoulder.x + Math.cos(a) * 62 * s, p.shoulder.y + 8 * s + Math.sin(a) * 62 * s); ctx.stroke();
      }
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) bladeWing(ctx, p.neck.x, p.neck.y + 8 * s, side, -0.65 + i * 0.72, (54 - i * 6) * s, 10 * s, WHITE);
      for (let i = 0; i < 4; i++) {
        const a = -t * 0.9 + i * Math.PI / 2;
        wardPlate(ctx, p.shoulder.x + Math.cos(a) * 55 * s, p.shoulder.y + 8 * s + Math.sin(a) * 55 * s, 7 * s, a, GOLD);
      }
    }
  } else {
    ctx.fillStyle = WHITE; ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (phase === 1) {
      ctx.beginPath(); ctx.moveTo(p.head.x - 6 * s, p.head.y); ctx.quadraticCurveTo(p.head.x, p.head.y + 4 * s, p.head.x + 6 * s, p.head.y); ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(p.head.x, p.head.y - 8 * s); ctx.lineTo(p.head.x + 3 * s, p.head.y - 4 * s); ctx.lineTo(p.head.x, p.head.y); ctx.lineTo(p.head.x - 3 * s, p.head.y - 4 * s); ctx.closePath(); ctx.fill();
      wardPlate(ctx, p.hF.x + face * 7 * s, p.hF.y, 15 * s, face * -0.12, accent);
    } else if (phase === 2) {
      for (const y of [-3, 2]) { ctx.beginPath(); ctx.moveTo(p.head.x - 6 * s, p.head.y + y * s); ctx.lineTo(p.head.x, p.head.y + (y + 2) * s); ctx.lineTo(p.head.x + 6 * s, p.head.y + y * s); ctx.stroke(); }
      wardPlate(ctx, p.hF.x + face * 7 * s, p.hF.y, 17 * s, face * -0.18, accent);
      ctx.strokeStyle = WHITE; ctx.beginPath(); ctx.moveTo(p.hB.x, p.hB.y); ctx.lineTo(p.hB.x - face * 30 * s, p.hB.y - 20 * s); ctx.stroke();
    } else if (phase === 3) {
      ctx.strokeStyle = ICE; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(p.head.x, p.head.y - 6 * s); ctx.lineTo(p.head.x, p.head.y + 6 * s); ctx.stroke();
      ctx.globalAlpha = 0.55;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(p.head.x - face * i * 7 * s, p.head.y, 9 * s, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = WHITE;
      ctx.beginPath(); ctx.moveTo(p.hF.x - face * 16 * s, p.hF.y + 14 * s); ctx.lineTo(p.hF.x + face * 48 * s, p.hF.y - 26 * s); ctx.stroke();
      ctx.strokeStyle = ICE; ctx.beginPath(); ctx.arc(p.hF.x + face * 48 * s, p.hF.y - 26 * s, 5 * s, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = WHITE; ctx.strokeStyle = GOLD;
      for (let i = -2; i <= 2; i++) {
        const x = p.head.x + i * 5 * s;
        ctx.beginPath(); ctx.moveTo(x - 3 * s, p.head.y - 8 * s); ctx.lineTo(x, p.head.y - (20 + (2 - Math.abs(i)) * 4) * s); ctx.lineTo(x + 3 * s, p.head.y - 8 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(p.head.x - 7 * s, p.head.y); ctx.lineTo(p.head.x + 7 * s, p.head.y); ctx.moveTo(p.head.x, p.head.y - 6 * s); ctx.lineTo(p.head.x, p.head.y + 6 * s); ctx.stroke();
      wardPlate(ctx, p.hF.x + face * 8 * s, p.hF.y, 21 * s, face * -0.1, GOLD);
      ctx.strokeStyle = WHITE; ctx.beginPath(); ctx.arc(p.hF.x + face * 8 * s, p.hF.y, 13 * s, 0, Math.PI * 2); ctx.stroke();
    }
    if (alive) {
      ctx.fillStyle = WHITE;
      for (let i = 0; i < phase + 2; i++) { const a = t * 2 + i * Math.PI * 2 / (phase + 2); ctx.beginPath(); ctx.arc(p.head.x + Math.cos(a) * 29 * s, p.head.y + Math.sin(a) * 22 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  ctx.restore();
}

const STAGES = ["The Word That Isn't Zenith", "Wardens of the Threshold", "The Feathered Gate", "Hall of Unlit Candles", "Bastion Choir", "The Shield Wall", "Where Light Is Sharpened", "The Quiet Rampart", "Echoes of the Four", "Sanctum Steps", "The Last Guardians", "Aegis, the Fifth"];
const FOES = [
  "Who spoke that name? It has not been said since before the sky.", "The ward does not open for the curious.", "Every feather here was a promise kept.",
  "These candles burned for the four gods. Not one was ever lit for him.", "We sing so the ward never sleeps.", "Behind this wall, the world is still safe.",
  "Light cuts, if you hold it right.", "Hush. He is listening.", "Zenith, Carnael, the Pentarch, Nihil... they were the sword. He was the shield.",
  "Climb, then. The sanctum remembers every step.", "We are the last. After us, only him.",
];
export const AEGIS_STRINGS: Record<string, string> = {
  "arena.mode.aegis": "Aegis' Chapter",
  "title.modes.aegis": "The fifth major god. Twelve stages to his ward.",
  "story.aegis.title": "Aegis' Chapter",
  "story.books.b8": "Aegis' Chapter",
  "story.books.b8Locked": "Some names open more than one door.",
  "arena.aegis.unlocked": "A name long unspoken. Aegis' Chapter is open.",
  "arena.winner.aegisComplete": "Aegis, the fifth major god, stands with you. Aegis' Chapter complete!",
  "roster.bossLocked.bodyAegis": "Speak Aegis' name in the arena, then overcome all four phases: Base, Seraphim, Pure Light and Deity.",
  "arena.aegis.eyebrow": "Aegis · The Fifth Major God",
  "arena.aegis.freed": "The ward opens. Aegis joins your roster.",
  "arena.aegis.won": "You have overcome the fifth major god again.",
  "arena.aegis.lost": "The unbroken ward holds. Aegis awaits your next challenge.",
  "story.ch38.title": "Aegis' Chapter",
  "story.script.c38.intro.l1": "Everyone knows the four: Zenith, Carnael, the Pentarch and Nihil.",
  "story.script.c38.intro.l2": "No one remembers the fifth. Aegis took no throne. He stood between the world and everything that would end it.",
  "story.script.c38.intro.l3": "You spoke his name. Somewhere above the sky, six wings unfold.",
  "story.script.c38.s12.l1": "You called me by name. Few have earned that. Fewer have survived it.",
  "story.script.c38.s12.l2": "We came to see what the gods were hiding behind.",
  "story.script.c38.s12.l3": "Then see it. My base ward, Seraphim, Pure Light, Deity. Break all four layers, if you can.",
  "story.script.c38.outro.l1": "The shield was never meant to stand alone. I see that now.",
  "story.script.c38.outro.l2": "Then stand with us.",
  "story.script.c38.outro.l3": "Aegis lowers his ward and joins you. The fifth major god walks the world again.",
  "story.aegis.ending.title": "The Fifth Major God",
  "story.aegis.ending.l1": "Four gods made the world tremble. One kept it from breaking.",
  "story.aegis.ending.l2": "Aegis folds his six wings, and for the first time in an age, sets down his shield.",
  "story.aegis.ending.l3": "Pure light gathers in the ruins of every old war, and the ruins heal.",
  "story.aegis.ending.l4": "The Deity does not take a throne. It takes a place beside you.",
  "story.aegis.ending.l5": "Then the world has a shield again.",
  "story.aegis.ending.l6": "And somewhere far above, Zenith feels the ward close around it, too.",
};
for (const [i, name] of STAGES.entries()) AEGIS_STRINGS[`story.ch38.stages.s${i + 1}`] = name;
for (const [i, line] of FOES.entries()) {
  AEGIS_STRINGS[`story.script.c38.s${i + 1}.l1`] = line;
  AEGIS_STRINGS[`story.script.c38.s${i + 1}.l2`] = "We spoke his name. We are going to meet him.";
}
