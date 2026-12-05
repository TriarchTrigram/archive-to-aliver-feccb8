// Primary, the Threefold God: browser-safe boss data, phases, art and copy.
// Not summoned by name: a Free-for-all with Magneto, Hydro and Electro (or Lux) calls it down (see callsPrimary).
import type { BossRig } from "./boss-designs";
import type { FighterDef, Move, Power, RosterId } from "./fighters";
import type { Form } from "./forms";
import { designLook, paintLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";
import { primaryPainter, type Arsenal, type Pal } from "./primary-fx";

const RED = "hsl(356 88% 54%)";
const EMBER = "hsl(14 100% 62%)";
const YELLOW = "hsl(48 100% 58%)";
const GOLD = "hsl(40 100% 74%)";
const BLUE = "hsl(218 92% 56%)";
const ABYSS = "hsl(228 80% 72%)";
const WHITE = "hsl(0 0% 98%)";
const INK = "hsl(240 24% 10%)";

const move = (name: string, kind: Move["kind"], extra: Partial<Move> = {}): Move => ({
  id: `primary-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name, kind, anim: "cast", range: 700, cd: 4.5, dmg: 12,
  wind: 0.26, act: 0.18, rec: 0.26, ...extra,
});

/** Red Primary, Obliteration: moves 1 to 25. Destruction and overwhelming force. */
export const PRIMARY_RED: Move[] = [
  move("Red Ruin", "projectile", { range: 760, cd: 2.2, dmg: 12, speed: 760, size: 15, shape: "orb", status: "burn", statusDur: 1.2 }),
  move("Obliteration Ray", "beam", { anim: "thrust", range: 1000, cd: 3.4, dmg: 20, act: 0.32, kb: 380, status: "burn", statusDur: 1 }),
  move("Crimson Collapse", "eruption", { anim: "slam", range: 720, radius: 110, count: 1, cd: 4.6, dmg: 22, lift: -720, kb: 420 }),
  move("Ruinfall", "rain", { anim: "raise", range: 800, radius: 300, count: 10, cd: 5.4, dmg: 9, shape: "orb", status: "burn", statusDur: 1 }),
  move("Annihilation Burst", "burst", { anim: "slam", range: 290, radius: 290, cd: 5.2, dmg: 17, kb: 600, lift: -320 }),
  move("Blood Moon", "projectile", { anim: "raise", range: 820, cd: 4.6, dmg: 19, speed: 420, size: 34, shape: "orb", pierce: true, kb: 460, status: "burn", statusDur: 1.6 }),
  move("Cataclysm", "eruption", { anim: "slam", range: 780, radius: 66, count: 6, cd: 5.8, dmg: 13, lift: -680, status: "burn", statusDur: 0.8 }),
  move("Red Judgment", "blink", { anim: "kick", range: 860, minRange: 80, cd: 2.6, dmg: 17, lift: -400, kb: 320, status: "burn", statusDur: 1 }),
  move("Ruinous Fist", "melee", { anim: "jab", range: 150, cd: 1.05, dmg: 19, kb: 460 }),
  move("Obliterator", "projectile", { anim: "thrust", range: 820, cd: 2.8, dmg: 6, count: 8, spread: 0.36, speed: 980, size: 9, shape: "orb" }),
  move("Crimson Crossfire", "projectile", { anim: "cast", range: 780, cd: 3.2, dmg: 9, count: 4, spread: 0.9, speed: 820, size: 14, shape: "blade", pierce: true, status: "burn", statusDur: 0.8 }),
  move("Destruction Wave", "projectile", { anim: "slam", range: 860, cd: 3.6, dmg: 15, speed: 620, size: 30, shape: "wave", ground: true, pierce: true, kb: 420 }),
  move("Red Singularity", "zone", { anim: "raise", range: 600, radius: 220, dur: 4.4, cd: 8, dmg: 7, pullIn: 280, status: "burn", statusDur: 0.8 }),
  move("Shattered Heaven", "rain", { anim: "raise", range: 860, radius: 320, count: 7, cd: 5.8, dmg: 14, size: 20, shape: "shard", kb: 320 }),
  move("Ruin Spiral", "burst", { anim: "spin", range: 260, radius: 260, cd: 4.8, dmg: 15, kb: 480, status: "burn", statusDur: 1 }),
  move("Oblivion Rain", "rain", { anim: "raise", range: 900, radius: 360, count: 16, cd: 6.4, dmg: 6, shape: "orb", status: "burn", statusDur: 0.6 }),
  move("Crimson Execution", "dash", { anim: "lunge", range: 720, dist: 700, cd: 3.4, dmg: 22, kb: 560, lift: -260 }),
  move("Red Dominion Breaker", "burst", { anim: "slam", range: 330, radius: 330, cd: 6.2, dmg: 18, kb: 680, lift: -380, status: "stun", statusDur: 0.25 }),
  move("World Ender", "eruption", { anim: "uppercut", range: 820, radius: 140, count: 1, cd: 7.2, dmg: 26, lift: -900, kb: 520, wind: 0.45 }),
  move("Absolute Ruination", "annihilate", { anim: "raise", range: 900, radius: 140, cd: 8, dmg: 26, kb: 520, status: "burn", statusDur: 1.4 }),
  move("Crimson Requiem", "beam", { anim: "thrust", range: 1050, cd: 4.6, dmg: 24, act: 0.6, kb: 300, status: "burn", statusDur: 1.4 }),
  move("Final Cataclysm", "eruption", { anim: "slam", range: 840, radius: 74, count: 8, cd: 7, dmg: 13, lift: -780, kb: 280, status: "burn", statusDur: 1 }),
  move("Obliteration Field", "zone", { anim: "slam", range: 640, radius: 270, dur: 4.8, cd: 8.8, dmg: 8, status: "burn", statusDur: 1 }),
  move("Last Remnant", "burst", { anim: "spin", range: 300, radius: 300, cd: 6.8, dmg: 20, kb: 640, lift: -300, status: "stun", statusDur: 0.3 }),
  move("RED: TOTAL OBLITERATION", "burst", { id: "primary-red-total", anim: "raise", range: 2000, radius: 2000, world: true, cd: 16, dmg: 26, kb: 560, lift: -460, status: "burn", statusDur: 2, wind: 0.7 }),
];

/** Yellow Primary, Dominion: moves 26 to 50. Control, authority and command. */
export const PRIMARY_YELLOW: Move[] = [
  move("Golden Decree", "projectile", { range: 780, cd: 2.2, dmg: 11, speed: 820, size: 14, shape: "disc", status: "slow", statusDur: 0.6 }),
  move("Absolute Command", "burst", { anim: "raise", range: 2000, world: true, cd: 13, dmg: 6, status: "freeze", statusDur: 0.6, wind: 0.6 }),
  move("Dominion Chains", "pull", { anim: "cast", range: 860, minRange: 90, cd: 3.8, dmg: 12, status: "stun", statusDur: 0.4 }),
  move("King's Judgment", "blink", { anim: "uppercut", range: 880, minRange: 80, cd: 2.6, dmg: 17, lift: -520, status: "stun", statusDur: 0.25 }),
  move("Golden Prison", "zone", { anim: "slam", range: 560, radius: 190, dur: 4.2, cd: 8.2, dmg: 5, pullIn: 260, status: "freeze", statusDur: 0.35 }),
  move("Sovereign Beam", "beam", { anim: "thrust", range: 1050, cd: 3.4, dmg: 20, act: 0.3, kb: 400, status: "blind", statusDur: 0.5 }),
  move("Royal Collapse", "zone", { anim: "raise", range: 640, radius: 260, dur: 4.4, cd: 8.4, dmg: 6, pullIn: 360, status: "slow", statusDur: 0.8 }),
  move("Decree of Silence", "burst", { anim: "raise", range: 320, radius: 320, cd: 6, dmg: 12, kb: 300, status: "stun", statusDur: 0.55 }),
  move("Crownfall", "rain", { anim: "raise", range: 840, radius: 320, count: 10, cd: 5.6, dmg: 9, shape: "disc", status: "stun", statusDur: 0.18 }),
  move("Imperial Grasp", "pull", { anim: "raise", range: 920, minRange: 80, cd: 4.2, dmg: 14, status: "slow", statusDur: 0.9 }),
  move("Dominion Wave", "projectile", { anim: "slam", range: 880, cd: 3.6, dmg: 13, speed: 640, size: 30, shape: "wave", ground: true, pierce: true, kb: 360, status: "slow", statusDur: 0.6 }),
  move("Golden Authority", "heal", { anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 85, below: 0.6, wind: 0.5 }),
  move("Absolute Territory", "zone", { anim: "slam", range: 680, radius: 300, dur: 5, cd: 9.2, dmg: 6, pullIn: 140, erase: true, status: "slow", statusDur: 0.7 }),
  move("Sovereign Spears", "projectile", { anim: "thrust", range: 840, cd: 3, dmg: 9, count: 5, spread: 0.32, speed: 960, size: 12, shape: "blade", pierce: true }),
  move("King's Wrath", "burst", { anim: "slam", range: 310, radius: 310, cd: 5.8, dmg: 18, kb: 620, lift: -340 }),
  move("Royal Reversal", "blink", { anim: "kick", range: 900, minRange: 70, cd: 2.4, dmg: 16, kb: 420, status: "stun", statusDur: 0.3 }),
  move("Commandment", "zone", { anim: "cast", range: 600, radius: 240, dur: 4.6, cd: 8.2, dmg: 5, status: "slow", statusDur: 1.1 }),
  move("Throne of Power", "zone", { anim: "raise", range: 520, radius: 230, dur: 5.2, cd: 9.4, dmg: 7, pullIn: 120, erase: true, status: "stun", statusDur: 0.2 }),
  move("Celestial Verdict", "rain", { anim: "raise", range: 900, radius: 340, count: 8, cd: 6, dmg: 14, size: 20, shape: "blade", kb: 300, status: "stun", statusDur: 0.2 }),
  move("Dominion Overdrive", "projectile", { anim: "cast", range: 880, cd: 2.8, dmg: 6, count: 9, spread: 0.5, speed: 940, size: 9, shape: "disc" }),
  move("Crown of Supremacy", "burst", { anim: "raise", range: 340, radius: 340, cd: 7, dmg: 14, kb: 460, status: "blind", statusDur: 0.7 }),
  move("The King's Will", "pull", { anim: "raise", range: 1050, minRange: 80, cd: 5, dmg: 18, status: "stun", statusDur: 0.5 }),
  move("Eternal Sovereignty", "zone", { anim: "raise", range: 760, radius: 340, dur: 5.4, cd: 9.8, dmg: 7, pullIn: 220, erase: true, status: "slow", statusDur: 0.9 }),
  move("Absolute Dominion", "rain", { anim: "raise", range: 960, radius: 400, count: 18, cd: 7.6, dmg: 7, shape: "disc", status: "stun", statusDur: 0.22 }),
  move("YELLOW: TOTAL DOMINION", "burst", { id: "primary-yellow-total", anim: "raise", range: 2000, radius: 2000, world: true, cd: 16, dmg: 22, kb: 420, status: "stun", statusDur: 0.8, wind: 0.7 }),
];

/** Blue Primary, Torment: moves 51 to 75. Cosmic pressure and torn space. */
export const PRIMARY_BLUE: Move[] = [
  move("Blue Rupture", "projectile", { range: 780, cd: 2.2, dmg: 11, speed: 720, size: 15, shape: "orb", status: "slow", statusDur: 0.7 }),
  move("Torment Ray", "beam", { anim: "thrust", range: 1000, cd: 3.4, dmg: 19, act: 0.34, status: "freeze", statusDur: 0.3 }),
  move("Abyssal Grasp", "pull", { anim: "cast", range: 880, minRange: 90, cd: 3.8, dmg: 13, status: "slow", statusDur: 1 }),
  move("Fractured Space", "eruption", { anim: "thrust", range: 760, radius: 56, count: 6, cd: 5.4, dmg: 12, lift: -640, shape: "shard" }),
  move("Tormenting Pulse", "burst", { anim: "spin", range: 280, radius: 280, cd: 5, dmg: 14, kb: 500, status: "slow", statusDur: 0.8 }),
  move("Deep Rift", "zone", { anim: "raise", range: 620, radius: 230, dur: 4.6, cd: 8.2, dmg: 6, pullIn: 300, status: "slow", statusDur: 0.7 }),
  move("Blue Cataclysm", "burst", { anim: "slam", range: 360, radius: 360, cd: 6.6, dmg: 19, kb: 640, lift: -400 }),
  move("Gravity Torment", "zone", { anim: "slam", range: 640, radius: 250, dur: 4.4, cd: 8.4, dmg: 7, pullIn: 200, status: "freeze", statusDur: 0.3 }),
  move("Abyssal Rain", "rain", { anim: "raise", range: 860, radius: 330, count: 12, cd: 5.8, dmg: 8, shape: "shard", status: "slow", statusDur: 0.5 }),
  move("Endless Agony", "beam", { anim: "thrust", range: 1050, cd: 4.6, dmg: 23, act: 0.62, status: "slow", statusDur: 1.2 }),
  move("Riftstorm", "eruption", { anim: "raise", range: 820, radius: 62, count: 7, cd: 6, dmg: 12, lift: -700, status: "slow", statusDur: 0.6 }),
  move("Voidless Abyss", "zone", { anim: "cast", range: 700, radius: 290, dur: 5, cd: 9, dmg: 6, pullIn: 180, erase: true, status: "blind", statusDur: 0.6 }),
  move("Spatial Rupture", "blink", { anim: "jab", range: 920, minRange: 70, cd: 2.3, dmg: 17, kb: 360, status: "slow", statusDur: 0.6 }),
  move("Torment Spiral", "projectile", { anim: "spin", range: 780, cd: 3.4, dmg: 13, speed: 640, size: 24, shape: "disc", pierce: true, kb: 320 }),
  move("Cosmic Pressure", "burst", { anim: "slam", range: 320, radius: 320, cd: 6, dmg: 16, kb: 260, status: "slow", statusDur: 1 }),
  move("Abyssal Prison", "zone", { anim: "slam", range: 560, radius: 190, dur: 4.2, cd: 8.4, dmg: 5, pullIn: 320, status: "freeze", statusDur: 0.4 }),
  move("Shattered Dimensions", "rain", { anim: "raise", range: 880, radius: 340, count: 9, cd: 6, dmg: 12, size: 18, shape: "shard", kb: 280 }),
  move("Blue Singularity", "zone", { anim: "raise", range: 660, radius: 260, dur: 4.6, cd: 8.8, dmg: 8, pullIn: 420, status: "slow", statusDur: 0.8 }),
  move("Eternal Torment", "rain", { anim: "raise", range: 940, radius: 380, count: 18, cd: 7.4, dmg: 6, shape: "orb", status: "slow", statusDur: 0.5 }),
  move("Riftbreaker", "dash", { anim: "lunge", range: 780, dist: 760, cd: 3.4, dmg: 20, kb: 600, lift: -300, status: "stun", statusDur: 0.25 }),
  move("Infinite Descent", "pull", { anim: "slam", range: 1000, minRange: 80, cd: 4.8, dmg: 16, status: "freeze", statusDur: 0.4 }),
  move("Cosmic Suffering", "projectile", { anim: "cast", range: 900, cd: 3.2, dmg: 6, count: 11, spread: 1.1, speed: 860, size: 10, shape: "shard", pierce: true, status: "slow", statusDur: 0.4 }),
  move("Absolute Torment", "eruption", { anim: "uppercut", range: 860, radius: 150, count: 1, cd: 7.4, dmg: 26, lift: -860, kb: 480, status: "freeze", statusDur: 0.4, wind: 0.45 }),
  move("The Final Rift", "annihilate", { anim: "raise", range: 900, radius: 140, cd: 8, dmg: 26, kb: 500, status: "slow", statusDur: 1.2 }),
  move("BLUE: TOTAL TORMENT", "burst", { id: "primary-blue-total", anim: "raise", range: 2000, radius: 2000, world: true, cd: 16, dmg: 24, kb: 380, lift: -380, status: "freeze", statusDur: 0.7, wind: 0.7 }),
];

export const PRIMARY_CAST_SPEED = { wind: 0.58, rec: 0.58, cd: 0.72 };
for (const [moves, power] of [[PRIMARY_RED, "magneto"], [PRIMARY_YELLOW, "electro"], [PRIMARY_BLUE, "hydro"]] as const) {
  for (const m of moves) {
    m.power = power;
    m.wind = Math.round(m.wind * PRIMARY_CAST_SPEED.wind * 100) / 100;
    m.rec = Math.round(m.rec * PRIMARY_CAST_SPEED.rec * 100) / 100;
    m.cd = Math.round(m.cd * PRIMARY_CAST_SPEED.cd * 100) / 100;
  }
}

/** All 75 in order, Red, Yellow, Blue. */
export const PRIMARY_ALL_MOVES = [...PRIMARY_RED, ...PRIMARY_YELLOW, ...PRIMARY_BLUE];
/** The same 75 as the Threefold Ascendancy fights with them: same moves, drawn in red, yellow and blue together. */
export const PRIMARY_ASCENDANT_MOVES: Move[] = PRIMARY_ALL_MOVES.map((m) => ({ ...m, id: `${m.id}-tri` }));

/** Primary opens with the Red arsenal alone; each phase swaps in the next (see `replace` on Form). */
export const PRIMARY: FighterDef = {
  id: "magneto", boss: "primary", name: "Primary", power: "The Threefold God", role: "attacker",
  ability: "The three primaries made one god. Seventy-five moves in three arsenals: Red Obliteration, Yellow Dominion and Blue Torment. Four phases: Obliteration, Dominion, Torment and the Threefold Ascendancy, where all three fight together.",
  color: WHITE, body: WHITE, outline: INK, glow: RED, hp: 2400, speed: 150,
  moves: PRIMARY_RED,
};

/** Phase 2 fights with Yellow only, phase 3 with Blue only, and the Threefold Ascendancy with all 75. */
export const PRIMARY_PHASES: Form[] = [
  { kind: "phase", power: "electro", step: 2, title: "DOMINION", blurb: "The red fades to gold. Primary stops breaking the arena and starts ruling it.", body: WHITE, glow: YELLOW, a: YELLOW, b: GOLD, at: 0.75, dmg: 1.12, kb: 1.06, cd: 0.82, speed: 1.1, act: 1.12, guard: 0.92, moves: PRIMARY_YELLOW, replace: true },
  { kind: "phase", power: "hydro", step: 3, title: "TORMENT", blurb: "Gold sinks into deep blue. Space bends around Primary and every step costs more.", body: WHITE, glow: BLUE, a: BLUE, b: ABYSS, at: 0.5, dmg: 1.2, kb: 1.1, cd: 0.72, speed: 1.2, act: 1.22, dodge: 0.1, moves: PRIMARY_BLUE, replace: true },
  { kind: "phase", power: "magneto", step: 4, title: "THE THREEFOLD ASCENDANCY", label: "Triarchal Convergence", blurb: "Red, yellow and blue halos lock around Primary. Destruction, control and torn space, all at once.", body: WHITE, glow: WHITE, a: RED, b: BLUE, dark: YELLOW, at: 0.25, dmg: 1.36, kb: 1.22, cd: 0.6, speed: 1.32, act: 1.38, guard: 0.85, regen: 3, moves: PRIMARY_ASCENDANT_MOVES, replace: true },
];
export const PRIMARY_FORM_NAMES = ["Obliteration", "Dominion", "Torment", "Threefold Ascendancy"] as const;
export const PRIMARY_ROSTER_ID = "secret:primary";

/** The three fighters who call Primary down in a Free-for-all: Magneto, Hydro, and Electro or Lux. */
export const PRIMARY_CALLERS: { red: Power; blue: Power; yellow: Power[] } = { red: "magneto", blue: "hydro", yellow: ["electro", "lux"] };
/** The three primaries in a Free-for-all pick list, or null when one is missing. */
export function primaryCallers(mode: string, picked: readonly RosterId[]): RosterId[] | null {
  if (mode !== "ffa") return null;
  const yellow = PRIMARY_CALLERS.yellow.find((id) => picked.includes(id));
  if (!yellow || !picked.includes(PRIMARY_CALLERS.red) || !picked.includes(PRIMARY_CALLERS.blue)) return null;
  return [PRIMARY_CALLERS.red, yellow, PRIMARY_CALLERS.blue];
}

const GLYPHS: OwnGlyph[] = ["orb", "star", "diamond", "spiral", "ring", "cross", "hex", "arrow"];
const TRAILS: OwnTrail[] = ["streak", "ribbon", "sparkle", "echo", "dots"];
const MOTIONS: OwnMotion[] = ["pulse", "spin", "steady", "wobble"];
const BURSTS: OwnBurst[] = ["crack", "ring", "scatter", "spiral", "fountain"];
/** Each arsenal's palette: the colours its effects cycle through, a hot centre and a dark depth. */
const PALS: Record<Arsenal, Pal> = {
  red: { cols: [RED, EMBER, "hsl(32 100% 60%)"], core: "hsl(44 100% 90%)", deep: "hsl(350 80% 20%)", tri: false },
  yellow: { cols: [YELLOW, GOLD, "hsl(36 100% 54%)"], core: "hsl(50 100% 94%)", deep: "hsl(32 70% 26%)", tri: false },
  blue: { cols: [BLUE, ABYSS, "hsl(196 100% 62%)"], core: "hsl(200 100% 92%)", deep: "hsl(232 70% 10%)", tri: false },
};
/** The Threefold Ascendancy: every effect in red, yellow and blue at once. */
const TRI: Pal = { cols: [RED, YELLOW, BLUE], core: WHITE, deep: "hsl(250 40% 10%)", tri: true };
const ARSENALS: { moves: Move[]; st: Arsenal; a: string; b: string; sparks: PShape[] }[] = [
  { moves: PRIMARY_RED, st: "red", a: RED, b: EMBER, sparks: ["ember", "spark", "shard", "ember"] },
  { moves: PRIMARY_YELLOW, st: "yellow", a: YELLOW, b: GOLD, sparks: ["star", "glyph", "spark", "star"] },
  { moves: PRIMARY_BLUE, st: "blue", a: BLUE, b: ABYSS, sparks: ["shard", "ring", "shard", "glyph"] },
];
let n = 0;
for (const { moves, st, a, b, sparks } of ARSENALS) {
  for (const [i, m] of moves.entries()) {
    const draw = { kind: m.kind, glyph: GLYPHS[i % GLYPHS.length]!, trail: TRAILS[i % TRAILS.length]!, motion: MOTIONS[i % MOTIONS.length]!, burst: BURSTS[i % BURSTS.length]! };
    designLook(m.id, a, i % 3 === 2 ? WHITE : b, sparks[i % sparks.length]!, draw);
    paintLook(m.id, primaryPainter(m, st, PALS[st]));
    const tri = PRIMARY_ASCENDANT_MOVES[n++]!;
    designLook(tri.id, [RED, YELLOW, BLUE][i % 3]!, [YELLOW, BLUE, RED][i % 3]!, sparks[i % sparks.length]!, draw);
    paintLook(tri.id, primaryPainter(tri, st, TRI));
  }
}

/** A tilted ring of light, drawn as the back or front half so it can pass behind and in front of the body. */
function halo(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, tilt: number, color: string, half: "back" | "front", w: number) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.shadowColor = color; ctx.shadowBlur = w * 3;
  ctx.beginPath();
  if (half === "back") ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
  else ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The three-part emblem on Primary's head: a triangle split red, yellow and blue. */
function emblem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number) {
  const cols = [RED, YELLOW, BLUE];
  for (let i = 0; i < 3; i++) {
    const a0 = spin + (i * Math.PI * 2) / 3 - Math.PI / 2;
    const a1 = a0 + (Math.PI * 2) / 3;
    ctx.fillStyle = cols[i]!;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r);
    ctx.lineTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r);
    ctx.closePath(); ctx.fill();
  }
}

/** Obliteration: a jagged red corona. Dominion: a gold crown of rays. Torment: bent blue rift rings. Ascendancy: three turning halos. */
export function drawPrimary(ctx: CanvasRenderingContext2D, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean, phase = 1) {
  ctx.save();
  ctx.lineWidth = 2 * s; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const cx = p.shoulder.x, cy = p.shoulder.y + 6 * s;
  const halos: [string, number, number][] = [[RED, 0.5, 1.1], [YELLOW, -0.5, -0.8], [BLUE, 1.35, 0.6]];
  if (layer === "back") {
    if (phase === 1) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "hsl(356 88% 54% / 0.28)"; ctx.strokeStyle = RED;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 2 + t * 0.6;
        const r = (i % 2 ? 30 : 50 + 6 * Math.sin(t * 9 + i)) * s;
        const x = p.head.x + Math.cos(a) * r, y = p.head.y + 4 * s + Math.sin(a) * r;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (phase === 2) {
      ctx.strokeStyle = YELLOW; ctx.globalAlpha = 0.85;
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.24;
        const r0 = 18 * s, r1 = (40 + (i % 2 ? 0 : 12) + 3 * Math.sin(t * 4 + i)) * s;
        ctx.beginPath(); ctx.moveTo(p.head.x + Math.cos(a) * r0, p.head.y + Math.sin(a) * r0); ctx.lineTo(p.head.x + Math.cos(a) * r1, p.head.y + Math.sin(a) * r1); ctx.stroke();
      }
      ctx.lineWidth = 3 * s; ctx.strokeStyle = GOLD;
      ctx.beginPath(); ctx.arc(cx, p.hip.y + 10 * s, 52 * s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    } else if (phase === 3) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 1 ? ABYSS : BLUE; ctx.globalAlpha = 0.6;
        ctx.beginPath();
        for (let q = 0; q <= 40; q++) {
          const a = (q / 40) * Math.PI * 2;
          const r = (40 + i * 11 + 5 * Math.sin(a * 3 + t * (2 + i))) * s;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8;
          if (q) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      ctx.globalCompositeOperation = "lighter";
      for (const [i, [col, tilt, sp]] of halos.entries()) halo(ctx, cx, cy, (58 + i * 4) * s, (16 + 4 * Math.sin(t * sp)) * s, tilt + t * sp * 0.4, col, "back", 3 * s);
    }
  } else {
    ctx.fillStyle = WHITE; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    emblem(ctx, p.head.x, p.head.y, 7 * s, phase === 4 ? t * 1.5 : 0);
    if (phase === 1) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "hsl(356 88% 54% / 0.6)";
      ctx.beginPath(); ctx.arc(p.hF.x, p.hF.y, (8 + 1.5 * Math.sin(t * 10)) * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "hsl(14 100% 62% / 0.6)";
      ctx.beginPath(); ctx.arc(p.hB.x, p.hB.y, 6 * s, 0, Math.PI * 2); ctx.fill();
    } else if (phase === 2) {
      ctx.strokeStyle = YELLOW; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(p.hF.x - face * 6 * s, p.hF.y + 24 * s); ctx.lineTo(p.hF.x + face * 8 * s, p.hF.y - 30 * s); ctx.stroke();
      ctx.fillStyle = GOLD; ctx.lineWidth = 1.5 * s;
      const tx = p.hF.x + face * 9 * s, ty = p.hF.y - 34 * s;
      ctx.beginPath(); ctx.moveTo(tx - 6 * s, ty + 3 * s); ctx.lineTo(tx - 6 * s, ty - 4 * s); ctx.lineTo(tx - 2 * s, ty); ctx.lineTo(tx, ty - 6 * s); ctx.lineTo(tx + 2 * s, ty); ctx.lineTo(tx + 6 * s, ty - 4 * s); ctx.lineTo(tx + 6 * s, ty + 3 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (phase === 3) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "hsl(218 92% 56% / 0.55)"; ctx.strokeStyle = ABYSS;
      const ox = p.hF.x + face * 8 * s, oy = p.hF.y - 4 * s;
      ctx.beginPath(); ctx.arc(ox, oy, 9 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ox, oy, 15 * s, 4 * s, t * 2, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.globalCompositeOperation = "lighter";
      for (const [i, [col, tilt, sp]] of halos.entries()) halo(ctx, cx, cy, (58 + i * 4) * s, (16 + 4 * Math.sin(t * sp)) * s, tilt + t * sp * 0.4, col, "front", 3 * s);
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = [RED, YELLOW, BLUE][i]!;
        ctx.beginPath(); ctx.arc(p.hF.x + Math.cos(a) * 12 * s, p.hF.y + Math.sin(a) * 12 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (alive && phase < 4) {
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 3; i++) {
        const a = t * 1.6 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = [RED, YELLOW, BLUE][i]!;
        ctx.globalAlpha = i === phase - 1 ? 1 : 0.35;
        ctx.beginPath(); ctx.arc(p.head.x + Math.cos(a) * 24 * s, p.head.y - 6 * s + Math.sin(a) * 10 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

export const PRIMARY_STRINGS: Record<string, string> = {
  "arena.primary.eyebrow": "Primary · The Threefold God",
  "arena.primary.freed": "Red, yellow and blue fall still. Primary joins your roster.",
  "arena.primary.won": "You have overcome the Threefold God again.",
  "arena.primary.lost": "The three primaries hold together. Primary waits for your next challenge.",
  "arena.primary.call": "Call Primary",
  "roster.bossLocked.bodyPrimary": "Put Magneto, Hydro and Electro (or Lux) in a Free-for-all, then beat what answers through all four phases.",
};
