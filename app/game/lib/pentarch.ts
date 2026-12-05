// The Pentarch, a secret god boss. It is in no Story chapter: its five weapons (katana, scepter, scythe, spear and
// twin sickles) lie hidden in five places in the game (pentarch-weapons.ts, hidden-weapon.tsx), and only once all five
// are found can it be called down to the arena (index.tsx). Beating it adds it to the roster. Every move is one of its
// five weapons; its phases sit in BOSS_PHASES (bosses.ts) and its top hat, robe, monocle and five floating weapons are
// its second layer (pentarch-look.ts, used by boss-looks.ts).
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnDraw, type PShape } from "./move-looks";

const M = (m: Omit<Move, "wind" | "act" | "rec"> & Partial<Pick<Move, "wind" | "act" | "rec">>): Move => ({
  wind: 0.2,
  act: 0.12,
  rec: 0.24,
  ...m,
});

export const CRIMSON = "hsl(352 82% 58%)";
export const SILVER = "hsl(210 24% 90%)";
export const GILT = "hsl(44 90% 64%)";
const NIGHT = "hsl(270 30% 10%)";

export const PENTARCH: FighterDef = {
  id: "umbra", boss: "pentarch", name: "The Pentarch", power: "The Five Ends", role: "attacker",
  ability: "A god in a top hat and a long night robe, who keeps an end for everything: the katana, the scepter, the scythe, the spear and the twin sickles. It lost all five once and has been waiting, very politely, for someone to bring them back.",
  color: NIGHT, glow: CRIMSON, hp: 2200, speed: 138,
  moves: [
    // the katana
    M({ id: "pentarch-iai", name: "Iaido Draw", kind: "melee", anim: "spin", range: 98, cd: 0.8, dmg: 12, kb: 240, crit: 0.2 }),
    M({ id: "pentarch-moon-cut", name: "Moon Cut", kind: "projectile", anim: "thrust", range: 620, minRange: 80, cd: 2.6, dmg: 13, speed: 760, size: 16, pierce: true, shape: "blade" }),
    M({ id: "pentarch-flash-step", name: "Flash Step", kind: "dash", anim: "lunge", range: 440, cd: 3.6, dmg: 15, dist: 440, act: 0.22, kb: 320 }),
    // the scepter
    M({ id: "pentarch-decree", name: "Top Hat Decree", kind: "beam", anim: "cast", range: 640, minRange: 70, cd: 3.8, dmg: 15, act: 0.34, status: "slow", statusDur: 0.8, wind: 0.3 }),
    M({ id: "pentarch-orb", name: "Scepter Orb", kind: "projectile", anim: "cast", range: 580, minRange: 80, cd: 3.2, dmg: 14, speed: 520, size: 18, pierce: true, shape: "orb" }),
    // the scythe
    M({ id: "pentarch-reap", name: "Gentle Reaping", kind: "melee", anim: "slam", range: 124, cd: 1.6, dmg: 17, kb: 420, lift: -260, status: "slow", statusDur: 0.5 }),
    M({ id: "pentarch-harvest", name: "Harvest Ring", kind: "burst", anim: "spin", range: 210, cd: 4.8, dmg: 17, radius: 245, kb: 460, wind: 0.3 }),
    // the spear
    M({ id: "pentarch-lance", name: "Lance of Last Words", kind: "dash", anim: "lunge", range: 520, cd: 4.2, dmg: 17, dist: 520, act: 0.26, kb: 460, status: "stun", statusDur: 0.25 }),
    M({ id: "pentarch-spear-rain", name: "Spear Rain", kind: "rain", anim: "raise", range: 600, cd: 4.5, dmg: 11, count: 10, radius: 230, shape: "shard", status: "stun", statusDur: 0.2, wind: 0.34 }),
    // the sickles
    M({ id: "pentarch-twin-hook", name: "Twin Hook", kind: "pull", anim: "cast", range: 500, minRange: 110, cd: 4.2, dmg: 12, status: "stun", statusDur: 0.3, wind: 0.26 }),
    M({ id: "pentarch-sickle-storm", name: "Sickle Storm", kind: "projectile", anim: "jab", range: 560, minRange: 70, cd: 2.4, dmg: 7, speed: 720, size: 11, count: 8, spread: 0.38, shape: "blade" }),
    M({ id: "pentarch-bow", name: "A Polite Bow", kind: "blink", anim: "kick", range: 660, minRange: 110, cd: 3.8, dmg: 15, kb: 340, lift: -260 }),
    // additional katana techniques
    M({ id: "pentarch-silk-sever", name: "Silk Sever", kind: "melee", anim: "uppercut", range: 108, cd: 2.8, dmg: 16, kb: 220, lift: -480, wind: 0.24 }),
    M({ id: "pentarch-mirror-draw", name: "Mirror Draw", kind: "blink", anim: "thrust", range: 560, minRange: 130, cd: 6.2, dmg: 18, kb: 280, wind: 0.32, rec: 0.32 }),
    // additional scepter decrees
    M({ id: "pentarch-royal-seal", name: "Royal Seal", kind: "zone", anim: "cast", range: 480, cd: 7.5, dmg: 5, radius: 150, dur: 3.8, status: "slow", statusDur: 0.6, wind: 0.4 }),
    M({ id: "pentarch-crown-stars", name: "Crown of Stars", kind: "projectile", anim: "raise", range: 600, minRange: 100, cd: 4.8, dmg: 6, speed: 620, size: 10, count: 7, spread: 0.26, shape: "orb", wind: 0.32 }),
    // additional scythe harvests
    M({ id: "pentarch-grave-bloom", name: "Grave Bloom", kind: "eruption", anim: "slam", range: 500, minRange: 60, cd: 5.6, dmg: 18, radius: 74, count: 4, lift: -520, wind: 0.42, rec: 0.32 }),
    M({ id: "pentarch-reapers-waltz", name: "Reaper's Waltz", kind: "dash", anim: "spin", range: 310, cd: 5.2, dmg: 18, dist: 310, act: 0.3, kb: 380, wind: 0.28 }),
    // additional spear thrusts
    M({ id: "pentarch-horizon-pin", name: "Horizon Pin", kind: "projectile", anim: "thrust", range: 760, minRange: 150, cd: 5.4, dmg: 19, speed: 880, size: 10, pierce: true, shape: "shard", kb: 360, wind: 0.4 }),
    M({ id: "pentarch-skyward-skewer", name: "Skyward Skewer", kind: "melee", anim: "uppercut", range: 132, cd: 3.6, dmg: 17, kb: 180, lift: -600, wind: 0.3 }),
    // additional sickle patterns
    M({ id: "pentarch-crimson-snare", name: "Crimson Snare", kind: "zone", anim: "spin", range: 420, cd: 8.2, dmg: 5, radius: 160, dur: 3.6, pullIn: 140, status: "slow", statusDur: 0.5, wind: 0.42 }),
    M({ id: "pentarch-hooked-moon", name: "Hooked Moon", kind: "projectile", anim: "jab", range: 540, minRange: 90, cd: 4.4, dmg: 8, speed: 590, size: 15, count: 2, spread: 0.22, pierce: true, shape: "blade", wind: 0.28 }),
    // two ceremonies joining all five weapons
    M({ id: "pentarch-fivefold-salute", name: "Fivefold Salute", kind: "rain", anim: "raise", range: 600, cd: 6.4, dmg: 14, count: 7, radius: 215, shape: "blade", kb: 240, wind: 0.48, rec: 0.34 }),
    M({ id: "pentarch-last-dance", name: "The Last Dance", kind: "burst", anim: "spin", range: 220, cd: 7.2, dmg: 23, radius: 265, kb: 540, lift: -300, wind: 0.46, rec: 0.38 }),
  ],
};

const P2 = { kind: "phase" as const, step: 2, at: 0.75, dmg: 1.32, kb: 1.15, cd: 0.75, speed: 1.1, act: 1.1 };
const P3 = { kind: "phase" as const, step: 3, at: 0.5, dmg: 1.55, kb: 1.25, cd: 0.64, speed: 1.18, act: 1.18 };
const P4 = { kind: "phase" as const, step: 4, at: 0.25, dmg: 1.8, kb: 1.35, cd: 0.52, speed: 1.28, act: 1.28 };

export const PENTARCH_PHASES: Form[] = [
  {
    ...P2, power: "umbra", title: "THE HAT COMES OFF", dodge: 0.18,
    blurb: "It tips its top hat, and all five weapons wake up and circle it faster. It slips some hits like a gentleman stepping round a puddle.",
    body: "hsl(270 30% 14%)", glow: CRIMSON, a: "hsl(352 70% 50%)", b: SILVER,
    moves: [
      M({ id: "pentarch-crosscut", name: "Katana and Scythe", kind: "melee", anim: "spin", range: 120, cd: 2, dmg: 21, kb: 520, lift: -280, status: "stun", statusDur: 0.3, wind: 0.26 }),
      M({ id: "pentarch-sickle-wheel", name: "Sickle Wheel", kind: "zone", anim: "slam", range: 460, cd: 7.8, dmg: 7, radius: 185, dur: 4.5, pullIn: 180, status: "slow", statusDur: 0.6, wind: 0.36 }),
    ],
  },
  {
    ...P3, power: "umbra", title: "FIVE ENDS AT ONCE", drain: 0.16, dodge: 0.12,
    blurb: "It stops choosing. Every weapon fights at once, and every hit it lands takes a little of your health for its collection.",
    body: "hsl(352 30% 16%)", glow: GILT, a: CRIMSON, b: GILT,
    moves: [
      M({ id: "pentarch-spear-pillars", name: "Spear Pillars", kind: "eruption", anim: "slam", range: 620, minRange: 40, cd: 5, dmg: 16, radius: 62, count: 6, lift: -700, wind: 0.36 }),
      M({ id: "pentarch-verdict", name: "The Scepter's Verdict", kind: "beam", anim: "cast", range: 900, minRange: 60, cd: 4.6, dmg: 22, act: 0.4, kb: 480, status: "blind", statusDur: 0.7, wind: 0.36 }),
    ],
  },
  {
    ...P4, power: "umbra", title: "CURTAIN CALL", guard: 0.65, regen: 5, dodge: 0.1,
    blurb: "The robe opens onto a night full of blades. It takes its final bow, and all five ends fall on the arena together.",
    body: "hsl(0 0% 96%)", glow: CRIMSON, a: "hsl(352 90% 60%)", b: "hsl(0 0% 100%)", dark: "hsl(270 50% 5%)",
    moves: [
      M({ id: "pentarch-curtain-call", name: "Curtain Call", kind: "burst", anim: "raise", range: 2000, cd: 11.5, dmg: 20, radius: 60, world: true, status: "stun", statusDur: 0.4, wind: 0.55, rec: 0.3 }),
      M({ id: "pentarch-final-bow", name: "Final Bow", kind: "rain", anim: "raise", range: 640, cd: 5.2, dmg: 16, count: 13, radius: 265, shape: "blade", status: "stun", statusDur: 0.3, wind: 0.4 }),
    ],
  },
];

/** Every move the Pentarch can use, in any phase (for the boss looks that mark its hits). */
export const PENTARCH_ALL_MOVES: Move[] = [...PENTARCH.moves, ...PENTARCH_PHASES.flatMap((p) => p.moves)];

// ---------- move looks ----------
const looks: [string, string, string, PShape, Omit<OwnDraw, "kind">][] = [
  ["pentarch-iai", SILVER, CRIMSON, "spark", { glyph: "crescent", trail: "echo", motion: "spin", burst: "crack" }],
  ["pentarch-moon-cut", SILVER, "hsl(220 80% 80%)", "spark", { glyph: "crescent", trail: "streak", motion: "steady", burst: "crack" }],
  ["pentarch-flash-step", "hsl(0 0% 100%)", CRIMSON, "spark", { glyph: "arrow", trail: "ribbon", motion: "steady", burst: "scatter" }],
  ["pentarch-decree", GILT, CRIMSON, "star", { glyph: "diamond", trail: "ribbon", motion: "steady", burst: "ring" }],
  ["pentarch-orb", GILT, "hsl(0 0% 100%)", "star", { glyph: "orb", trail: "sparkle", motion: "pulse", burst: "ring" }],
  ["pentarch-reap", CRIMSON, "hsl(270 40% 40%)", "smoke", { glyph: "crescent", trail: "echo", motion: "spin", burst: "spiral" }],
  ["pentarch-harvest", CRIMSON, SILVER, "smoke", { glyph: "crescent", trail: "none", motion: "spin", burst: "ring" }],
  ["pentarch-lance", SILVER, GILT, "shard", { glyph: "arrow", trail: "streak", motion: "steady", burst: "crack" }],
  ["pentarch-spear-rain", SILVER, CRIMSON, "shard", { glyph: "arrow", trail: "streak", motion: "steady", burst: "scatter" }],
  ["pentarch-twin-hook", CRIMSON, SILVER, "spark", { glyph: "fang", trail: "ribbon", motion: "wobble", burst: "spiral" }],
  ["pentarch-sickle-storm", SILVER, CRIMSON, "spark", { glyph: "fang", trail: "dots", motion: "spin", burst: "scatter" }],
  ["pentarch-bow", CRIMSON, "hsl(0 0% 100%)", "smoke", { glyph: "ring", trail: "echo", motion: "steady", burst: "spiral" }],
  ["pentarch-silk-sever", SILVER, CRIMSON, "spark", { glyph: "crescent", trail: "streak", motion: "steady", burst: "crack" }],
  ["pentarch-mirror-draw", SILVER, GILT, "spark", { glyph: "cross", trail: "echo", motion: "pulse", burst: "scatter" }],
  ["pentarch-royal-seal", GILT, CRIMSON, "star", { glyph: "diamond", trail: "none", motion: "pulse", burst: "ring" }],
  ["pentarch-crown-stars", GILT, SILVER, "star", { glyph: "star", trail: "sparkle", motion: "spin", burst: "scatter" }],
  ["pentarch-grave-bloom", CRIMSON, SILVER, "smoke", { glyph: "crescent", trail: "none", motion: "pulse", burst: "fountain" }],
  ["pentarch-reapers-waltz", CRIMSON, SILVER, "smoke", { glyph: "crescent", trail: "ribbon", motion: "spin", burst: "spiral" }],
  ["pentarch-horizon-pin", SILVER, GILT, "shard", { glyph: "arrow", trail: "streak", motion: "steady", burst: "crack" }],
  ["pentarch-skyward-skewer", GILT, SILVER, "shard", { glyph: "arrow", trail: "echo", motion: "steady", burst: "fountain" }],
  ["pentarch-crimson-snare", CRIMSON, GILT, "spark", { glyph: "fang", trail: "none", motion: "spin", burst: "spiral" }],
  ["pentarch-hooked-moon", SILVER, CRIMSON, "spark", { glyph: "fang", trail: "ribbon", motion: "spin", burst: "crack" }],
  ["pentarch-fivefold-salute", SILVER, GILT, "star", { glyph: "star", trail: "streak", motion: "spin", burst: "scatter" }],
  ["pentarch-last-dance", CRIMSON, GILT, "star", { glyph: "cross", trail: "echo", motion: "spin", burst: "ring" }],
  ["pentarch-crosscut", SILVER, CRIMSON, "spark", { glyph: "cross", trail: "echo", motion: "spin", burst: "crack" }],
  ["pentarch-sickle-wheel", CRIMSON, SILVER, "spark", { glyph: "fang", trail: "none", motion: "spin", burst: "spiral" }],
  ["pentarch-spear-pillars", SILVER, GILT, "shard", { glyph: "arrow", trail: "none", motion: "pulse", burst: "fountain" }],
  ["pentarch-verdict", GILT, "hsl(0 0% 100%)", "star", { glyph: "diamond", trail: "ribbon", motion: "steady", burst: "crack" }],
  ["pentarch-curtain-call", CRIMSON, GILT, "star", { glyph: "star", trail: "none", motion: "spin", burst: "ring" }],
  ["pentarch-final-bow", SILVER, CRIMSON, "spark", { glyph: "crescent", trail: "sparkle", motion: "spin", burst: "scatter" }],
];
const kindOf = new Map(PENTARCH_ALL_MOVES.map((m) => [m.id, m.kind]));
for (const [id, a, b, p, d] of looks) designLook(id, a, b, p, { kind: kindOf.get(id) ?? "projectile", ...d });
