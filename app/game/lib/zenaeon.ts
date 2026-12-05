// Zenaeon: Zenith and Aeon fused into one being, the highest light and the first. It exists only for the last fight of
// Legacy Mode's Chapter 6: when Carnael breaks Zenith's guard, Aeon comes down and the two old lights become one to
// take the reaper down (the "clash" scene in story-scene.tsx). It fights on the player's side of that stage alone.
// Its body is Aeon's (one great eye of white fire, boss-designs.ts) wearing Zenith's crown and gauntlets (zenaeon-look.ts).
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnDraw, type PShape } from "./move-looks";

const M = (m: Omit<Move, "wind" | "act" | "rec"> & Partial<Pick<Move, "wind" | "act" | "rec">>): Move => ({
  wind: 0.2,
  act: 0.12,
  rec: 0.24,
  ...m,
});

export const DAWN = "hsl(46 100% 72%)";
const DEEP = "hsl(226 48% 20%)";

export const ZENAEON: FighterDef = {
  id: "lux", boss: "zenaeon", name: "Zenaeon", power: "The Highest Light", role: "control",
  ability: "Zenith and Aeon as one being: the light that lit the first sky and the one that rules the top of it. It only exists while Carnael does, and it has one thing to do.",
  color: DEEP, glow: DAWN, hp: 1780, speed: 122,
  moves: [
    M({ id: "twin-dawn-strike", name: "Twin Dawn Strike", kind: "melee", anim: "jab", range: 108, cd: 0.78, dmg: 20, kb: 360 }),
    M({ id: "first-and-highest", name: "First and Highest", kind: "beam", anim: "cast", range: 760, minRange: 70, cd: 3.1, dmg: 24, act: 0.34, status: "blind", statusDur: 0.6, wind: 0.28 }),
    M({ id: "crown-of-stars", name: "Crown of Stars", kind: "rain", anim: "raise", range: 640, cd: 4.4, dmg: 13, count: 10, radius: 220, shape: "orb", wind: 0.3 }),
    M({ id: "sky-splitter", name: "Sky Splitter", kind: "projectile", anim: "thrust", range: 700, minRange: 80, cd: 2.2, dmg: 16, speed: 820, size: 20, pierce: true, shape: "disc", kb: 360 }),
    M({ id: "armillary-wheel", name: "Armillary Wheel", kind: "zone", anim: "raise", range: 460, cd: 7.8, dmg: 10, radius: 190, dur: 4.8, erase: true, status: "slow", statusDur: 0.7, wind: 0.32 }),
    M({ id: "ascension-step", name: "Ascension Step", kind: "blink", anim: "kick", range: 680, minRange: 100, cd: 3.2, dmg: 22, kb: 400, lift: -320 }),
    M({ id: "dawnfall", name: "Dawnfall", kind: "burst", anim: "slam", range: 210, cd: 5.8, dmg: 25, radius: 250, kb: 600, lift: -380, wind: 0.32, rec: 0.3 }),
    M({ id: "light-before-light", name: "Light Before Light", kind: "heal", anim: "raise", range: 2000, cd: 12, dmg: 0, heal: 85, below: 0.55, wind: 0.36, act: 0.28 }),
    M({ id: "eternal-meridian", name: "Eternal Meridian", kind: "beam", anim: "thrust", range: 900, minRange: 60, cd: 3.6, dmg: 26, act: 0.38, kb: 480, status: "stun", statusDur: 0.4, wind: 0.32 }),
    M({ id: "first-sky-judgment", name: "First Sky Judgment", kind: "burst", anim: "raise", range: 2000, cd: 10.5, dmg: 23, radius: 75, world: true, status: "blind", statusDur: 0.6, wind: 0.44, rec: 0.28 }),
  ],
};

const PH = { kind: "phase" as const, power: "lux" as const, body: DEEP, glow: DAWN, a: DAWN, b: "hsl(0 0% 100%)" };

/** The fusion keeps its first ten moves and gains two more at each health threshold. */
export const ZENAEON_PHASES: Form[] = [
  {
    ...PH, step: 2, at: 0.75, dmg: 1.12, kb: 1.08, cd: 0.88, speed: 1.05, act: 1.05,
    title: "THE TWO DAWNS", blurb: "The first light and the highest light turn together. Twin stars orbit its crown, and every gesture carries both gods' strength.",
    moves: [
      M({ id: "zenaeon-convergent-stars", name: "Convergent Stars", kind: "projectile", anim: "thrust", range: 800, minRange: 80, cd: 3.4, dmg: 14, speed: 740, size: 17, count: 2, spread: 0.18, pierce: true, shape: "orb", kb: 340 }),
      M({ id: "zenaeon-dawn-thread", name: "Dawn Thread", kind: "pull", anim: "cast", range: 680, minRange: 120, cd: 5.8, dmg: 16, status: "blind", statusDur: 0.7, wind: 0.3 }),
    ],
  },
  {
    ...PH, step: 3, at: 0.5, dmg: 1.24, kb: 1.15, cd: 0.78, speed: 1.1, act: 1.1,
    body: "hsl(218 48% 30%)", glow: "hsl(46 100% 86%)",
    title: "THE UNBROKEN MERIDIAN", blurb: "Its armillary rings open around the crown. Columns of dawn stitch earth to sky, and the fusion crosses their light in a single step.",
    moves: [
      M({ id: "zenaeon-meridian-pillars", name: "Meridian Pillars", kind: "eruption", anim: "raise", range: 780, minRange: 40, cd: 6.4, dmg: 19, radius: 48, count: 5, lift: -640, status: "blind", statusDur: 0.5, wind: 0.4 }),
      M({ id: "zenaeon-apex-crossing", name: "Apex Crossing", kind: "blink", anim: "kick", range: 820, minRange: 130, cd: 4.8, dmg: 25, kb: 480, lift: -360, status: "stun", statusDur: 0.35 }),
    ],
  },
  {
    ...PH, step: 4, at: 0.25, dmg: 1.38, kb: 1.25, cd: 0.68, speed: 1.18, act: 1.18,
    body: "hsl(46 45% 44%)", glow: "hsl(0 0% 100%)", guard: 0.85,
    title: "FIRST AND LAST LIGHT", blurb: "The two gods burn as one white sun. The first sky closes around the reaper, and a final horizon of light leaves nowhere for the harvest to hide.",
    moves: [
      M({ id: "zenaeon-first-sky-sanctum", name: "First Sky Sanctum", kind: "zone", anim: "raise", range: 600, cd: 10, dmg: 13, radius: 250, dur: 5, pullIn: 180, erase: true, status: "slow", statusDur: 0.7, wind: 0.45 }),
      M({ id: "zenaeon-last-horizon", name: "Last Horizon", kind: "burst", anim: "raise", range: 2000, cd: 14, dmg: 32, radius: 100, world: true, kb: 620, lift: -400, status: "blind", statusDur: 0.8, wind: 0.7, rec: 0.4 }),
    ],
  },
];

export const ZENAEON_ALL_MOVES = [...ZENAEON.moves, ...ZENAEON_PHASES.flatMap((phase) => phase.moves)];

// ---------- move looks ----------
const looks: [string, string, string, PShape, Omit<OwnDraw, "kind">][] = [
  ["twin-dawn-strike", DAWN, "hsl(0 0% 100%)", "star", { glyph: "star", trail: "echo", motion: "steady", burst: "crack" }],
  ["first-and-highest", "hsl(0 0% 100%)", DAWN, "spark", { glyph: "eye", trail: "streak", motion: "steady", burst: "ring" }],
  ["crown-of-stars", DAWN, "hsl(210 100% 86%)", "star", { glyph: "star", trail: "sparkle", motion: "spin", burst: "scatter" }],
  ["sky-splitter", "hsl(210 100% 80%)", DAWN, "spark", { glyph: "ring", trail: "ribbon", motion: "spin", burst: "crack" }],
  ["armillary-wheel", DAWN, "hsl(226 60% 50%)", "star", { glyph: "ring", trail: "none", motion: "spin", burst: "spiral" }],
  ["ascension-step", "hsl(0 0% 100%)", DAWN, "star", { glyph: "arrow", trail: "echo", motion: "steady", burst: "fountain" }],
  ["dawnfall", DAWN, "hsl(0 0% 100%)", "star", { glyph: "eye", trail: "none", motion: "pulse", burst: "ring" }],
  ["light-before-light", "hsl(0 0% 100%)", DAWN, "star", { glyph: "star", trail: "sparkle", motion: "pulse", burst: "fountain" }],
  ["eternal-meridian", "hsl(0 0% 100%)", "hsl(210 100% 82%)", "spark", { glyph: "diamond", trail: "ribbon", motion: "steady", burst: "crack" }],
  ["first-sky-judgment", DAWN, "hsl(0 0% 100%)", "star", { glyph: "star", trail: "none", motion: "pulse", burst: "ring" }],
  ["zenaeon-convergent-stars", DAWN, "hsl(0 0% 100%)", "star", { glyph: "star", trail: "echo", motion: "spin", burst: "crack" }],
  ["zenaeon-dawn-thread", "hsl(0 0% 100%)", DAWN, "spark", { glyph: "ring", trail: "ribbon", motion: "steady", burst: "spiral" }],
  ["zenaeon-meridian-pillars", DAWN, "hsl(210 100% 86%)", "spark", { glyph: "diamond", trail: "streak", motion: "steady", burst: "fountain" }],
  ["zenaeon-apex-crossing", "hsl(0 0% 100%)", DAWN, "star", { glyph: "arrow", trail: "echo", motion: "steady", burst: "crack" }],
  ["zenaeon-first-sky-sanctum", DAWN, "hsl(210 100% 86%)", "star", { glyph: "ring", trail: "sparkle", motion: "spin", burst: "spiral" }],
  ["zenaeon-last-horizon", "hsl(0 0% 100%)", DAWN, "star", { glyph: "eye", trail: "none", motion: "pulse", burst: "ring" }],
];
const kindOf = new Map(ZENAEON_ALL_MOVES.map((m) => [m.id, m.kind]));
for (const [id, a, b, p, d] of looks) designLook(id, a, b, p, { kind: kindOf.get(id) ?? "projectile", ...d });
