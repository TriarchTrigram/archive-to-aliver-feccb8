// Astra, the Mother of Stars: Zenith's consort and Nadir's mother. Where Zenith is gold light on night blue, she is
// silver and star-white, and one side of her (front arm, front leg, front of the face) is the dark cosmic space Nadir
// carries too. Summoned by typing her name in the arena, like Aegis and Dreamweaver; beating her adds her to the roster.
//
// She fights like Zenith: two modes of 26 moves each, Light Mode and Judgement Mode, switching between them all
// through a fight and once at every new phase (`astraDecide` / `switchStance` in arena-engine.ts). Each mode opens
// with 17 of its moves and wakes 3 more at each of phases 2, 3 and 4. Low on health she gives in to her dark half for
// good: Eclipse Mode, her final desperate mode (ECLIPSE below). Her crown, cosmic half and the weapon of her mode are
// drawn in astra-look.ts.
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";

export const SILVER = "hsl(215 28% 86%)";
export const STARWHITE = "hsl(210 80% 97%)";
export const ICE = "hsl(205 100% 84%)";
export const COSMIC = "hsl(258 52% 12%)";
export const NEBULA = "hsl(276 72% 68%)";
const STEEL = "hsl(222 40% 70%)";

const M = (m: Omit<Move, "wind" | "act" | "rec"> & Partial<Pick<Move, "wind" | "act" | "rec">>): Move => ({
  wind: 0.2,
  act: 0.12,
  rec: 0.24,
  ...m,
});

// ---------- Light Mode: the light a mother gives ----------
// Reach and care: starlight thrown far, fields that hold, and the only mode that mends her.
const LIGHT: Move[][] = [
  [
    M({ id: "astra-starlit-palm", name: "Starlit Palm", kind: "melee", anim: "jab", range: 82, cd: 0.6, dmg: 9, kb: 180 }),
    M({ id: "astra-silver-arc", name: "Silver Arc", kind: "melee", anim: "spin", range: 96, cd: 1.2, dmg: 13, kb: 300 }),
    M({ id: "astra-moonrise-kick", name: "Moonrise Kick", kind: "melee", anim: "kick", range: 94, cd: 1.6, dmg: 14, kb: 240, lift: -500 }),
    M({ id: "astra-comet-thread", name: "Comet Thread", kind: "projectile", anim: "thrust", range: 620, minRange: 70, cd: 2.4, dmg: 7, speed: 760, size: 10, count: 5, spread: 0.28, shape: "orb" }),
    M({ id: "astra-polaris-bolt", name: "Polaris Bolt", kind: "projectile", anim: "thrust", range: 680, minRange: 80, cd: 2.8, dmg: 15, speed: 820, size: 16, pierce: true, shape: "shard" }),
    M({ id: "astra-shooting-stars", name: "Shooting Stars", kind: "projectile", anim: "spin", range: 640, minRange: 70, cd: 3.2, dmg: 6, speed: 880, size: 9, count: 8, spread: 0.5, shape: "shard" }),
    M({ id: "astra-silver-lance", name: "Silver Lance", kind: "beam", anim: "cast", range: 680, minRange: 70, cd: 3.6, dmg: 16, act: 0.34, status: "blind", statusDur: 0.6, wind: 0.32 }),
    M({ id: "astra-lullaby-of-stars", name: "Lullaby of Stars", kind: "rain", anim: "raise", range: 600, cd: 5, dmg: 9, count: 9, radius: 190, shape: "shard", status: "slow", statusDur: 0.5, wind: 0.36 }),
    M({ id: "astra-constellation-net", name: "Constellation Net", kind: "zone", anim: "raise", range: 460, cd: 8.6, dmg: 6, radius: 170, dur: 4.5, pullIn: 170, status: "slow", statusDur: 0.6, wind: 0.36 }),
    M({ id: "astra-aurora-veil", name: "Aurora Veil", kind: "zone", anim: "cast", range: 520, cd: 9, dmg: 5, radius: 200, dur: 4.4, status: "blind", statusDur: 0.6, wind: 0.34 }),
    M({ id: "astra-starbloom", name: "Starbloom", kind: "eruption", anim: "slam", range: 600, minRange: 40, cd: 5.6, dmg: 13, radius: 46, count: 4, lift: -660, wind: 0.34 }),
    M({ id: "astra-nebula-bloom", name: "Nebula Bloom", kind: "burst", anim: "raise", range: 170, cd: 6, dmg: 15, radius: 190, kb: 460, lift: -320, wind: 0.32, rec: 0.32 }),
    M({ id: "astra-silver-tide", name: "Silver Tide", kind: "burst", anim: "spin", range: 160, cd: 5.2, dmg: 13, radius: 180, kb: 560, wind: 0.3 }),
    M({ id: "astra-gentle-gravity", name: "Gentle Gravity", kind: "pull", anim: "cast", range: 520, minRange: 110, cd: 4.2, dmg: 10, status: "slow", statusDur: 0.8, wind: 0.26 }),
    M({ id: "astra-wandering-star", name: "Wandering Star", kind: "blink", anim: "kick", range: 660, minRange: 110, cd: 3.8, dmg: 15, kb: 320, lift: -320 }),
    M({ id: "astra-halo-glide", name: "Halo Glide", kind: "dash", anim: "lunge", range: 420, cd: 3.8, dmg: 14, dist: 420, act: 0.24, kb: 340 }),
    M({ id: "astra-starlight-embrace", name: "Starlight Embrace", kind: "heal", anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 45, below: 0.4, wind: 0.45 }),
  ],
  [
    M({ id: "astra-twin-moons", name: "Twin Moons", kind: "projectile", anim: "spin", range: 640, minRange: 80, cd: 3.4, dmg: 13, speed: 560, size: 20, count: 2, spread: 0.3, pierce: true, shape: "disc", kb: 320 }),
    M({ id: "astra-meteor-shower", name: "Meteor Shower", kind: "rain", anim: "raise", range: 620, cd: 5.4, dmg: 11, count: 8, radius: 210, size: 16, shape: "rock", status: "stun", statusDur: 0.2, wind: 0.38 }),
    M({ id: "astra-morningstar-step", name: "Morningstar Step", kind: "blink", anim: "uppercut", range: 700, minRange: 90, cd: 3.4, dmg: 18, kb: 360, lift: -480 }),
  ],
  [
    M({ id: "astra-galaxy-spiral", name: "Galaxy Spiral", kind: "zone", anim: "spin", range: 480, cd: 8.4, dmg: 7, radius: 200, dur: 4.6, pullIn: 220, status: "slow", statusDur: 0.7, wind: 0.34 }),
    M({ id: "astra-starfall-lance", name: "Starfall Lance", kind: "beam", anim: "thrust", range: 900, minRange: 60, cd: 4.4, dmg: 21, act: 0.4, kb: 420, status: "blind", statusDur: 0.7, wind: 0.38 }),
    M({ id: "astra-supernova-kiss", name: "Supernova Kiss", kind: "burst", anim: "raise", range: 210, cd: 6.4, dmg: 19, radius: 230, kb: 600, lift: -380, status: "blind", statusDur: 0.6, wind: 0.36 }),
  ],
  [
    M({ id: "astra-mother-of-stars", name: "Mother of Stars", kind: "burst", anim: "raise", range: 2000, cd: 13, dmg: 14, radius: 60, world: true, status: "blind", statusDur: 0.9, wind: 0.55, rec: 0.3 }),
    M({ id: "astra-celestial-cradle", name: "Celestial Cradle", kind: "heal", anim: "raise", range: 2000, cd: 20, dmg: 0, heal: 55, below: 0.3, wind: 0.5 }),
    M({ id: "astra-last-light-of-home", name: "Last Light of Home", kind: "dash", anim: "lunge", range: 620, cd: 5, dmg: 26, dist: 620, act: 0.3, kb: 660, lift: -280, status: "stun", statusDur: 0.35, wind: 0.3 }),
  ],
];

// ---------- Judgement Mode: a sword of starlight and the scales of the sky ----------
// Close and final: verdicts that stun and hold, a gavel that falls, and no mercy, so it never heals her.
const JUDGEMENT: Move[][] = [
  [
    M({ id: "astra-verdict-slash", name: "Verdict Slash", kind: "melee", anim: "spin", range: 118, cd: 0.9, dmg: 13, kb: 280 }),
    M({ id: "astra-scale-tip", name: "Scale Tip", kind: "melee", anim: "thrust", range: 124, cd: 0.7, dmg: 10, kb: 200 }),
    M({ id: "astra-gavel-strike", name: "Gavel Strike", kind: "melee", anim: "slam", range: 122, cd: 1.8, dmg: 17, kb: 400, lift: -240, status: "stun", statusDur: 0.3 }),
    M({ id: "astra-oath-breaker", name: "Oath Breaker", kind: "melee", anim: "slam", range: 130, cd: 3, dmg: 22, kb: 620, status: "stun", statusDur: 0.4, wind: 0.32 }),
    M({ id: "astra-sentence-bolt", name: "Sentence Bolt", kind: "projectile", anim: "thrust", range: 640, minRange: 80, cd: 2.6, dmg: 12, speed: 780, size: 15, pierce: true, shape: "blade" }),
    M({ id: "astra-witness-stars", name: "Witness Stars", kind: "projectile", anim: "cast", range: 600, minRange: 80, cd: 2.6, dmg: 7, speed: 640, size: 11, count: 4, spread: 0.22, shape: "disc" }),
    M({ id: "astra-edict-beam", name: "Edict Beam", kind: "beam", anim: "thrust", range: 660, minRange: 70, cd: 3.8, dmg: 16, act: 0.34, status: "stun", statusDur: 0.25, wind: 0.32 }),
    M({ id: "astra-weighing-field", name: "Weighing Field", kind: "zone", anim: "slam", range: 420, cd: 8.8, dmg: 6, radius: 160, dur: 4.4, pullIn: 160, status: "slow", statusDur: 0.7, wind: 0.36 }),
    M({ id: "astra-hall-of-trial", name: "Hall of Trial", kind: "zone", anim: "raise", range: 480, cd: 9.4, dmg: 6, radius: 190, dur: 4.6, erase: true, status: "stun", statusDur: 0.2, wind: 0.38 }),
    M({ id: "astra-chains-of-law", name: "Chains of Law", kind: "pull", anim: "cast", range: 500, minRange: 110, cd: 4, dmg: 11, status: "stun", statusDur: 0.35, wind: 0.26 }),
    M({ id: "astra-feather-and-heart", name: "Feather and Heart", kind: "pull", anim: "raise", range: 560, minRange: 110, cd: 4.8, dmg: 12, status: "slow", statusDur: 1, wind: 0.28 }),
    M({ id: "astra-sudden-sentence", name: "Sudden Sentence", kind: "blink", anim: "slam", range: 680, minRange: 100, cd: 3.6, dmg: 17, kb: 380, lift: -300 }),
    M({ id: "astra-righteous-charge", name: "Righteous Charge", kind: "dash", anim: "lunge", range: 440, cd: 4, dmg: 16, dist: 440, act: 0.24, kb: 380, status: "stun", statusDur: 0.25 }),
    M({ id: "astra-pillars-of-law", name: "Pillars of Law", kind: "eruption", anim: "slam", range: 600, minRange: 40, cd: 5.8, dmg: 14, radius: 48, count: 4, lift: -700, wind: 0.36 }),
    M({ id: "astra-balance-shock", name: "Balance Shock", kind: "burst", anim: "slam", range: 160, cd: 5.6, dmg: 16, radius: 190, kb: 480, lift: -280, status: "stun", statusDur: 0.3, wind: 0.32 }),
    M({ id: "astra-falling-gavels", name: "Falling Gavels", kind: "rain", anim: "raise", range: 580, cd: 5.2, dmg: 10, count: 7, radius: 180, size: 15, shape: "rock", status: "stun", statusDur: 0.25, wind: 0.36 }),
    M({ id: "astra-mercy-denied", name: "Mercy Denied", kind: "burst", anim: "uppercut", range: 150, cd: 6.4, dmg: 18, radius: 170, kb: 300, lift: -620, wind: 0.34 }),
  ],
  [
    M({ id: "astra-grand-jury", name: "Grand Jury", kind: "rain", anim: "raise", range: 620, cd: 5.4, dmg: 9, count: 12, radius: 220, shape: "blade", status: "slow", statusDur: 0.5, wind: 0.38 }),
    M({ id: "astra-cross-examination", name: "Cross-Examination", kind: "beam", anim: "cast", range: 760, minRange: 70, cd: 4.4, dmg: 18, act: 0.38, kb: 360, status: "blind", statusDur: 0.6, wind: 0.36 }),
    M({ id: "astra-contempt", name: "Contempt", kind: "blink", anim: "kick", range: 720, minRange: 90, cd: 3.4, dmg: 19, kb: 420, lift: -360, status: "stun", statusDur: 0.3 }),
  ],
  [
    M({ id: "astra-final-appeal", name: "Final Appeal", kind: "pull", anim: "raise", range: 820, minRange: 90, cd: 4.6, dmg: 15, status: "stun", statusDur: 0.45, wind: 0.3 }),
    M({ id: "astra-tribunal-of-stars", name: "Tribunal of Stars", kind: "zone", anim: "slam", range: 520, cd: 9, dmg: 7, radius: 220, dur: 4.8, pullIn: 200, erase: true, status: "slow", statusDur: 0.8, wind: 0.38 }),
    M({ id: "astra-starblade-sentence", name: "Starblade Sentence", kind: "dash", anim: "lunge", range: 560, cd: 4.6, dmg: 22, dist: 560, act: 0.28, kb: 520, status: "stun", statusDur: 0.35 }),
  ],
  [
    M({ id: "astra-judgement-day", name: "Judgement Day", kind: "burst", anim: "slam", range: 2000, cd: 13, dmg: 16, radius: 60, world: true, status: "stun", statusDur: 0.45, wind: 0.6, rec: 0.3 }),
    M({ id: "astra-the-last-verdict", name: "The Last Verdict", kind: "beam", anim: "thrust", range: 1100, minRange: 60, cd: 5, dmg: 26, act: 0.44, kb: 560, status: "stun", statusDur: 0.35, wind: 0.44 }),
    M({ id: "astra-the-scales-fall", name: "The Scales Fall", kind: "eruption", anim: "slam", range: 720, minRange: 40, cd: 5.6, dmg: 17, radius: 70, count: 5, lift: -780, kb: 320, wind: 0.38 }),
  ],
];

// ---------- Eclipse Mode: the dark half takes her ----------
const ECLIPSE_MOVES: Move[] = [
  M({ id: "astra-dark-side-rising", name: "Dark Side Rising", kind: "zone", anim: "raise", range: 560, cd: 7.6, dmg: 8, radius: 240, dur: 4.8, pullIn: 260, status: "blind", statusDur: 0.7, wind: 0.36 }),
  M({ id: "astra-event-horizon", name: "Event Horizon", kind: "pull", anim: "cast", range: 900, minRange: 80, cd: 3.8, dmg: 16, status: "stun", statusDur: 0.4, wind: 0.28 }),
  M({ id: "astra-cosmic-maw", name: "Cosmic Maw", kind: "annihilate", anim: "raise", range: 860, cd: 7, dmg: 24, radius: 130, kb: 480, status: "stun", statusDur: 0.35, wind: 0.4 }),
  M({ id: "astra-black-star-rain", name: "Black Star Rain", kind: "rain", anim: "raise", range: 760, cd: 4.8, dmg: 10, count: 14, radius: 300, shape: "shard", status: "blind", statusDur: 0.4, wind: 0.38 }),
  M({ id: "astra-night-without-stars", name: "Night Without Stars", kind: "beam", anim: "thrust", range: 1100, minRange: 60, cd: 4.2, dmg: 24, act: 0.42, kb: 480, status: "blind", statusDur: 0.9, wind: 0.4 }),
  M({ id: "astra-collapse", name: "Collapse", kind: "burst", anim: "slam", range: 2000, cd: 12, dmg: 18, radius: 60, world: true, lift: -420, status: "stun", statusDur: 0.4, wind: 0.6, rec: 0.3 }),
];

export type AstraStance = "light" | "judgement" | "eclipse";

/** Astra's modes: the name shown when she changes, the short tag beside her health bar, and her moves by phase. */
export const ASTRA_STANCES: Record<AstraStance, { name: string; tag: string; tiers: Move[][] }> = {
  light: { name: "Light Mode", tag: "LIGHT MODE", tiers: LIGHT },
  judgement: { name: "Judgement Mode", tag: "JUDGEMENT MODE", tiers: JUDGEMENT },
  eclipse: { name: "Eclipse Mode", tag: "ECLIPSE MODE", tiers: [ECLIPSE_MOVES] },
};

/**
 * Eclipse Mode, her final desperate mode. Once her health runs low, the cosmic dark of her one side spreads over the
 * rest of her and she never comes back out of it. Her own six eclipse moves join the far-reaching moves of both other
 * modes, and for the first seconds of it every hit on her lands at half strength.
 */
export const ECLIPSE = {
  /** The share of health at or below which she gives in to it. */
  at: 0.3,
  /** Seconds the dark shields her once it takes hold, and what a hit is worth meanwhile. */
  wardFor: 10,
  ward: 0.5,
};

const FAR_KINDS: Move["kind"][] = ["projectile", "beam", "rain", "zone", "eruption", "pull"];

/** The moves Astra fights with in a mode at a phase step (1 before her first phase). */
export function astraMovesAt(stance: AstraStance, step: number): Move[] {
  if (stance === "eclipse") {
    const both = [...astraMovesAt("light", step), ...astraMovesAt("judgement", step)];
    return [...ECLIPSE_MOVES, ...both.filter((m, i) => FAR_KINDS.includes(m.kind) && both.findIndex((x) => x.id === m.id) === i)];
  }
  const tiers = ASTRA_STANCES[stance].tiers;
  return tiers.slice(0, Math.min(tiers.length, Math.max(1, step))).flat();
}

export const ASTRA: FighterDef = {
  id: "lux", boss: "astra", name: "Astra", power: "The Mother of Stars", role: "control",
  ability: "Zenith's consort and Nadir's mother. Silver and star-white under a crown of stars, with one side of her made of the same dark cosmic space her son carries. She fights in Light Mode or Judgement Mode, whichever the fight calls for, and when she is close to falling the dark half takes her: Eclipse Mode.",
  color: SILVER, body: STARWHITE, outline: "hsl(225 30% 52%)", glow: ICE, hp: 1100, speed: 110,
  // the fight starts her in a mode she picks herself (see the engine); Light Mode's opening moves stand in until then
  moves: LIGHT[0],
};

const P2 = { kind: "phase" as const, step: 2, at: 0.75, dmg: 1.2, kb: 1.12, cd: 0.84, speed: 1.08, act: 1.08 };
const P3 = { kind: "phase" as const, step: 3, at: 0.5, dmg: 1.36, kb: 1.2, cd: 0.74, speed: 1.14, act: 1.14 };
const P4 = { kind: "phase" as const, step: 4, at: 0.25, dmg: 1.55, kb: 1.3, cd: 0.62, speed: 1.22, act: 1.22 };

// A phase's new moves come from the mode Astra is in (ASTRA_STANCES), so the phases themselves carry none.
export const ASTRA_PHASES: Form[] = [
  {
    ...P2, power: "lux", title: "THE CROWN WAKES", guard: 0.9,
    blurb: "Every star in her crown opens at once. Three more moves of her mode wake up.",
    body: "hsl(215 30% 84%)", glow: ICE, a: STARWHITE, b: NEBULA,
    moves: [],
  },
  {
    ...P3, power: "lux", title: "THE SCALES TIP", drain: 0.12, guard: 0.85,
    blurb: "The dark side of her grows brighter with stars. Every hit she lands takes a little light back.",
    body: "hsl(240 30% 70%)", glow: STARWHITE, a: ICE, b: NEBULA, dark: COSMIC,
    moves: [],
  },
  {
    ...P4, power: "lux", title: "MOTHER OF STARS", drain: 0.14, guard: 0.72,
    blurb: "The night sky behind the arena leans in to protect her. Every star she ever named fights on her side.",
    body: STARWHITE, glow: NEBULA, a: STARWHITE, b: ICE, dark: COSMIC,
    moves: [],
  },
];

export const ASTRA_ROSTER_ID = "secret:astra";
/** Every move Astra can use, in any mode and any phase (for the boss looks that mark her hits). */
export const ASTRA_ALL_MOVES: Move[] = [...LIGHT.flat(), ...JUDGEMENT.flat(), ...ECLIPSE_MOVES];

// ---------- move looks ----------
// Light Mode in silver and pale blue, Judgement Mode in star-white and steel, Eclipse Mode in cosmic dark and violet.
const GLYPHS: OwnGlyph[] = ["star", "crescent", "diamond", "ring", "orb", "cross", "flower", "eye", "hex"];
const TRAILS: OwnTrail[] = ["sparkle", "ribbon", "echo", "streak", "dots"];
const MOTIONS: OwnMotion[] = ["spin", "steady", "pulse"];
const BURSTS: OwnBurst[] = ["ring", "scatter", "spiral", "fountain", "crack"];
const SPARKS: PShape[] = ["star", "spark", "ring", "shard"];
const paint = (moves: Move[], a: string[], b: string[], offset: number) => {
  for (const [j, m] of moves.entries()) {
    const i = j + offset;
    designLook(m.id, a[i % a.length]!, b[i % b.length]!, SPARKS[i % SPARKS.length]!, {
      kind: m.kind,
      glyph: GLYPHS[i % GLYPHS.length]!,
      trail: TRAILS[(i + 1) % TRAILS.length]!,
      motion: MOTIONS[i % MOTIONS.length]!,
      burst: BURSTS[(i + 2) % BURSTS.length]!,
    });
  }
};
paint(LIGHT.flat(), [SILVER, STARWHITE, ICE], [ICE, NEBULA, STARWHITE, "hsl(46 100% 80%)"], 0);
paint(JUDGEMENT.flat(), [STARWHITE, STEEL, "hsl(0 0% 100%)"], [STEEL, ICE, NEBULA], 3);
paint(ECLIPSE_MOVES, [NEBULA, "hsl(258 60% 40%)"], [STARWHITE, "hsl(300 80% 70%)"], 5);

export const ASTRA_STRINGS: Record<string, string> = {
  "arena.astra.eyebrow": "Astra · Mother of Stars",
  "arena.astra.freed": "Astra lowers her sword. Nadir's mother joins your roster.",
  "arena.astra.won": "You beat the Mother of Stars again.",
  "arena.astra.lost": "Her judgement stands. Astra goes back up into the night.",
  "roster.bossLocked.bodyAstra": "Type Astra's name in the arena, then beat her through Light Mode, Judgement Mode and her final Eclipse Mode.",
};
