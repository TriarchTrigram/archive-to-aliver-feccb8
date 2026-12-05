// Browser-safe boss data; use the existing combat primitives and hand-drawn move renderer.
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnGlyph } from "./move-looks";

export const CELESTIAL_IDS = ["vespera", "palimpsest", "thalune", "meridion"] as const;
export type CelestialId = typeof CELESTIAL_IDS[number];
const M = (m: Omit<Move, "wind" | "act" | "rec"> & Partial<Pick<Move, "wind" | "act" | "rec">>): Move => ({ wind: 0.3, act: 0.16, rec: 0.3, ...m });

export const CELESTIAL_BOSSES: Record<CelestialId, FighterDef> = {
  vespera: {
    id: "gravi", boss: "vespera", name: "Vespera", power: "Orbit Weaving", role: "control",
    ability: "The god who stitches wandering worlds into their orbits. An open crescent face, three tilted orbital hoops and a needle of comet bone. Carnael's fall snapped the thread holding heaven together.",
    color: "hsl(164 48% 26%)", glow: "hsl(48 100% 76%)", hp: 920, speed: 106,
    moves: [
      M({ id: "vespera-needle", name: "Comet Needle", kind: "melee", anim: "thrust", range: 126, cd: 1.2, dmg: 14, kb: 250 }),
      M({ id: "vespera-orbits", name: "Unstitched Orbits", kind: "projectile", anim: "cast", range: 640, cd: 3, dmg: 8, speed: 420, size: 18, count: 3, spread: 0.45, shape: "disc", pierce: true }),
      M({ id: "vespera-tether", name: "Periapsis Tether", kind: "pull", anim: "thrust", range: 520, minRange: 120, cd: 5, dmg: 11, status: "slow", statusDur: 1.2 }),
      M({ id: "vespera-lattice", name: "Orbital Loom", kind: "zone", anim: "raise", range: 440, cd: 9, dmg: 5, radius: 170, dur: 4, pullIn: 190, erase: true }),
      M({ id: "vespera-return", name: "Slingshot Return", kind: "dash", anim: "spin", range: 410, cd: 4.5, dmg: 16, dist: 340, kb: 440, lift: -180 }),
    ],
  },
  palimpsest: {
    id: "paper", boss: "palimpsest", name: "Palimpsest", power: "Unwritten Names", role: "trickster",
    ability: "A faceless god of erased possibilities. Folded white tablets replace its head; a floating fan of ink-black pages records names that never existed. It fights by crossing out the space you stand in.",
    color: "hsl(344 42% 30%)", glow: "hsl(188 90% 80%)", hp: 980, speed: 112,
    moves: [
      M({ id: "palimpsest-redact", name: "Redaction Stroke", kind: "beam", anim: "thrust", range: 640, cd: 4, dmg: 18, act: 0.3, status: "blind", statusDur: 0.8 }),
      M({ id: "palimpsest-margin", name: "Margin Cut", kind: "melee", anim: "spin", range: 112, cd: 1.3, dmg: 13, kb: 310 }),
      M({ id: "palimpsest-footnote", name: "Fatal Footnote", kind: "blink", anim: "kick", range: 610, minRange: 110, cd: 4.8, dmg: 17, lift: -260 }),
      M({ id: "palimpsest-pages", name: "Discarded Futures", kind: "rain", anim: "raise", range: 580, cd: 6, dmg: 9, count: 6, radius: 210, shape: "blade", status: "slow", statusDur: 0.7 }),
      M({ id: "palimpsest-blank", name: "The Blank Between", kind: "zone", anim: "cast", range: 420, cd: 9, dmg: 6, radius: 145, dur: 4, erase: true, status: "blind", statusDur: 0.4 }),
    ],
  },
  thalune: {
    id: "crys", boss: "thalune", name: "Thalune", power: "Pressure Pearls", role: "tank",
    ability: "The god of oceans that float above the stars. A shell-fan collar encloses a luminous pearl face; glass diving weights hang from its wrists. It compresses skywater until the smallest bead weighs as much as a sea.",
    color: "hsl(196 55% 30%)", glow: "hsl(14 100% 77%)", hp: 1060, speed: 92,
    moves: [
      M({ id: "thalune-weight", name: "Abyssal Knuckle", kind: "melee", anim: "slam", range: 120, cd: 1.5, dmg: 17, kb: 420 }),
      M({ id: "thalune-pearl", name: "Ocean in a Bead", kind: "projectile", anim: "thrust", range: 650, cd: 3.4, dmg: 20, speed: 350, size: 23, shape: "orb", kb: 540 }),
      M({ id: "thalune-pressure", name: "Crushing Isobar", kind: "burst", anim: "raise", range: 205, cd: 6.4, dmg: 16, radius: 220, status: "slow", statusDur: 1.1, kb: 380 }),
      M({ id: "thalune-wells", name: "Inverted Wells", kind: "eruption", anim: "uppercut", range: 590, cd: 5.2, dmg: 13, count: 3, radius: 48, lift: -660 }),
      M({ id: "thalune-shell", name: "Closed Ocean", kind: "heal", anim: "raise", range: 2000, cd: 16, dmg: 0, heal: 65, below: 0.6, wind: 0.65 }),
    ],
  },
  meridion: {
    id: "magneto", boss: "meridion", name: "Meridion", power: "Living Directions", role: "attacker",
    ability: "The first compass, a god with four floating arrowhead shoulders and a compass-rose face. It carries no crown: north, south, east and west answer its spear. It would rather break heaven than let its gods choose their own path.",
    color: "hsl(42 64% 36%)", glow: "hsl(156 100% 76%)", hp: 1160, speed: 118,
    moves: [
      M({ id: "meridion-north", name: "North Has Teeth", kind: "melee", anim: "thrust", range: 140, cd: 1.2, dmg: 16, kb: 340 }),
      M({ id: "meridion-west", name: "Westward Verdict", kind: "dash", anim: "lunge", range: 490, cd: 4, dmg: 19, dist: 420, kb: 510 }),
      M({ id: "meridion-east", name: "East Divides", kind: "projectile", anim: "cast", range: 680, cd: 3, dmg: 9, count: 4, spread: 0.3, speed: 660, size: 14, shape: "shard", pierce: true }),
      M({ id: "meridion-south", name: "South Unmoored", kind: "pull", anim: "raise", range: 580, minRange: 120, cd: 5.5, dmg: 13, status: "stun", statusDur: 0.3 }),
      M({ id: "meridion-nowhere", name: "Road to Nowhere", kind: "zone", anim: "slam", range: 480, cd: 10, dmg: 7, radius: 190, dur: 4.5, pullIn: 230, status: "slow", statusDur: 0.6 }),
    ],
  },
};

const finales: Record<CelestialId, Move> = {
  vespera: M({ id: "vespera-syzygy", name: "Impossible Syzygy", kind: "rain", anim: "raise", range: 620, cd: 8, dmg: 13, count: 7, radius: 220, shape: "disc", wind: 0.6 }),
  palimpsest: M({ id: "palimpsest-last", name: "Last Unwritten Word", kind: "burst", anim: "raise", range: 2000, cd: 14, dmg: 18, radius: 60, world: true, status: "blind", statusDur: 1, wind: 0.7 }),
  thalune: M({ id: "thalune-skysea", name: "Skysea Implosion", kind: "zone", anim: "slam", range: 540, cd: 11, dmg: 10, radius: 230, dur: 3, pullIn: 320, wind: 0.6 }),
  meridion: M({ id: "meridion-fifth", name: "The Fifth Direction", kind: "burst", anim: "raise", range: 2000, cd: 13, dmg: 21, radius: 80, world: true, lift: -400, wind: 0.75 }),
};
const titles: Record<CelestialId, [string, string]> = {
  vespera: ["THE LOOM UNRAVELS", "WORLDS IN ALIGNMENT"],
  palimpsest: ["THE NAMELESS MARGIN", "A FUTURE WITHOUT YOU"],
  thalune: ["A THOUSAND ATMOSPHERES", "THE SEA ABOVE HEAVEN"],
  meridion: ["ALL ROADS BEND", "BEYOND THE COMPASS"],
};
export const CELESTIAL_PHASES = Object.fromEntries(CELESTIAL_IDS.map((id) => {
  const b = CELESTIAL_BOSSES[id];
  const phases: Form[] = [
    { kind: "phase", power: b.id, step: 2, title: titles[id][0], blurb: `${b.name}'s divine seal opens. Its attacks accelerate.`, body: b.color, glow: b.glow, a: b.color, b: b.glow, at: 0.66, dmg: 1.14, kb: 1.1, cd: 0.86, speed: 1.06, act: 1.08, guard: 0.9, moves: [] },
    { kind: "phase", power: b.id, step: 3, title: titles[id][1], blurb: `${b.name} unleashes ${finales[id].name}.`, body: b.glow, glow: b.glow, a: b.color, b: b.glow, at: 0.33, dmg: 1.3, kb: 1.2, cd: 0.74, speed: 1.12, act: 1.14, moves: [finales[id]] },
  ];
  return [id, phases];
})) as Record<CelestialId, Form[]>;
const glyphs: Record<CelestialId, OwnGlyph> = { vespera: "ring", palimpsest: "diamond", thalune: "ring", meridion: "arrow" };
for (const id of CELESTIAL_IDS) {
  const b = CELESTIAL_BOSSES[id];
  for (const m of [...b.moves, finales[id]]) designLook(m.id, b.color, b.glow, id === "palimpsest" ? "shard" : "spark", { kind: m.kind, glyph: glyphs[id], trail: id === "vespera" ? "ribbon" : "echo", motion: id === "thalune" ? "pulse" : "spin", burst: id === "meridion" ? "crack" : "ring" });
}