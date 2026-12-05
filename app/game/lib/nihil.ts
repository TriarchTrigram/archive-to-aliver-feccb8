import type { FighterDef, Move } from './fighters';
import type { Form } from './forms';
import { borrowLook, designLook, type Look, type OwnDraw, type PShape } from './move-looks';

export const NIHIL_INK = 'hsl(0 0% 0%)';
export const NIHIL_LIGHT = 'hsl(0 0% 100%)';
export const NIHIL_SAVE_KEY = 'npc-arena-nihil-unlocked';
export const NIHIL_ROSTER_ID = 'secret:nihil';

const move = (name: string, kind: Move['kind'], extra: Partial<Move> = {}): Move => ({
  id: `nihil-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name, kind, anim: 'cast', range: 700, cd: 5, dmg: 15,
  wind: 0.38, act: 0.2, rec: 0.3, ...extra,
});

export const NIHIL_DOMAINS = [
  { name: 'Cosmic energy', moves: [
    move('Starless Ray', 'beam', { act: 0.4, dmg: 19 }),
    move('Dead Star Volley', 'projectile', { count: 5, spread: 0.24, speed: 620, size: 12, shape: 'orb', dmg: 7 }),
    move('Galaxy Collapse', 'burst', { radius: 240, range: 240, kb: 500, cd: 8 }),
    move('Supernova Rain', 'rain', { count: 9, radius: 220, shape: 'shard', dmg: 9 }),
    move('Pulsar Lance', 'projectile', { speed: 900, size: 15, pierce: true, shape: 'shard', dmg: 21 }),
    move('Cosmic Tide', 'zone', { radius: 210, dur: 4, dmg: 5, cd: 9 }),
  ] },
  { name: 'Dark energy', moves: [
    move('Black Pulse', 'burst', { radius: 180, range: 180, cd: 4 }),
    move('Nightfall Spears', 'rain', { count: 7, radius: 180, dmg: 10, shape: 'shard' }),
    move('Shadow Pressure', 'zone', { radius: 160, dur: 4, dmg: 5, status: 'slow', statusDur: 0.8 }),
    move('Unlit Horizon', 'beam', { range: 950, act: 0.5, status: 'blind', statusDur: 1 }),
    move('Dark Matter Fangs', 'projectile', { count: 4, spread: 0.3, speed: 530, size: 15, shape: 'blade', dmg: 9 }),
    move('Total Darkness', 'burst', { world: true, eclipse: true, range: 2000, dmg: 8, status: 'blind', statusDur: 2, cd: 16, wind: 0.75 }),
  ] },
  { name: 'Voidkinesis', moves: [
    move('Empty Palm', 'melee', { range: 100, cd: 0.9, kb: 280, dmg: 12 }),
    move('Void Maw', 'zone', { radius: 180, dur: 4, pullIn: 180, erase: true, dmg: 5, cd: 10 }),
    move('Nothing Remains', 'annihilate', { radius: 95, dmg: 25, kb: 420, cd: 8 }),
    move('Hollow Rain', 'rain', { count: 10, radius: 240, shape: 'orb', dmg: 8 }),
    move('Silence Between Stars', 'burst', { world: true, range: 2000, dmg: 8, status: 'stun', statusDur: 0.5, cd: 14, wind: 0.8 }),
    move('Void Needle', 'projectile', { speed: 820, size: 8, pierce: true, count: 3, spread: 0.12, dmg: 10 }),
  ] },
  { name: 'Space manipulation', moves: [
    move('Folded Distance', 'blink', { kb: 320, dmg: 18, cd: 4 }),
    move('Spatial Severance', 'beam', { range: 900, dmg: 22, act: 0.35 }),
    move('Crushed Coordinate', 'eruption', { radius: 65, count: 3, lift: -600 }),
    move('Horizon Compression', 'pull', { range: 800, status: 'slow', statusDur: 1, cd: 6 }),
    move('Dimensional Wheel', 'burst', { radius: 270, range: 270, kb: 500, cd: 9 }),
    move('Fractured Sky', 'rain', { radius: 280, count: 12, shape: 'blade', dmg: 8, cd: 7 }),
  ] },
  { name: 'Portal manipulation', moves: [
    move('Gate Behind You', 'blink', { dmg: 16, lift: -300, cd: 3.5 }),
    move('Wormhole Volley', 'projectile', { count: 6, spread: 0.2, speed: 700, size: 10, dmg: 7 }),
    move('Rift Pillars', 'eruption', { count: 5, radius: 55, lift: -650, cd: 6 }),
    move('Open the Abyss', 'zone', { radius: 230, pullIn: 200, dur: 3.5, dmg: 6, cd: 10 }),
    move('Gatefall', 'rain', { radius: 220, count: 8, shape: 'orb', dmg: 11 }),
    move('Portal Guillotine', 'beam', { dmg: 26, act: 0.45, cd: 7, wind: 0.65 }),
  ] },
  { name: 'Gravity manipulation', moves: [
    move('Kneel to Nothing', 'burst', { world: true, range: 2000, status: 'slow', statusDur: 1.6, dmg: 9, cd: 13 }),
    move('Singularity', 'zone', { radius: 200, pullIn: 250, erase: true, dur: 4, dmg: 6, cd: 11 }),
    move('Orbital Hammer', 'eruption', { radius: 90, lift: -780, dmg: 22 }),
    move('Falling Moons', 'rain', { count: 5, radius: 250, shape: 'rock', size: 20, dmg: 15, cd: 8 }),
    move('Graviton Stream', 'beam', { act: 0.55, kb: 500 }),
    move('Reverse Orbit', 'pull', { range: 850, lift: -500, dmg: 12 }),
  ] },
  { name: 'Time manipulation', moves: [
    move('Stolen Second', 'blink', { status: 'freeze', statusDur: 0.6, dmg: 13 }),
    move('Clockless Realm', 'burst', { world: true, range: 2000, status: 'freeze', statusDur: 1.1, dmg: 6, cd: 18, wind: 0.85 }),
    move('Age of Dust', 'zone', { radius: 170, dur: 4.5, status: 'slow', statusDur: 1, dmg: 5 }),
    move('Future Fragments', 'projectile', { count: 5, spread: 0.16, speed: 850, shape: 'shard', size: 9, dmg: 8 }),
    move('Yesterday Falls', 'rain', { count: 7, radius: 190, status: 'freeze', statusDur: 0.3, dmg: 9 }),
    move('Rewind Wound', 'heal', { range: 2000, dmg: 0, heal: 90, below: 0.45, cd: 24, wind: 1 }),
  ] },
  { name: 'Antimatter', moves: [
    move('Opposite Touch', 'melee', { range: 110, dmg: 18, cd: 1.8, kb: 350 }),
    move('Pair Erasure', 'annihilate', { radius: 110, dmg: 28, cd: 9, wind: 0.65 }),
    move('Antistar', 'projectile', { speed: 420, size: 26, pierce: true, shape: 'orb', dmg: 25, cd: 7 }),
    move('Matterless Field', 'zone', { radius: 210, erase: true, dur: 5, dmg: 5, cd: 12 }),
    move('Annihilation Front', 'burst', { radius: 300, range: 300, dmg: 23, kb: 600, cd: 10, wind: 0.7 }),
  ] },
  { name: 'Reality manipulation', moves: [
    move('Rewrite the Realm', 'warp', { range: 2000, dmg: 0, cd: 20, wind: 0.9 }),
    move('Impossible Angle', 'blink', { dmg: 21, kb: 400, cd: 6 }),
    move('Broken Laws', 'eruption', { count: 6, radius: 60, lift: -700, dmg: 16, cd: 8 }),
    move('Unmake the Sky', 'rain', { count: 14, radius: 310, shape: 'shard', dmg: 10, cd: 10 }),
    move('The Final Absence', 'burst', { world: true, range: 2000, dmg: 24, kb: 450, status: 'blind', statusDur: 1, cd: 22, wind: 1.2, rec: 0.8 }),
  ] },
];

export const NIHIL: FighterDef = {
  id: 'umbra', boss: 'nihil', name: 'Nihil', power: 'The God Beyond the Rift', role: 'control',
  ability: 'A pitch-black god with white eyes, floating with its hands behind its back. Commands cosmic energy, dark energy, the void, space, portals, gravity, time, antimatter and reality through 52 techniques. Light in a Free For All draws its gaze.',
  color: NIHIL_INK, body: NIHIL_INK, outline: 'hsl(0 0% 25%)', glow: NIHIL_LIGHT,
  hp: 2400, speed: 116, moves: NIHIL_DOMAINS.flatMap((domain) => domain.moves),
};

export function canAwakenNihil(mode: string, fighters: readonly FighterDef[]): boolean {
  return mode === 'ffa' && fighters.some((fighter) =>
    fighter.id === 'lux' || fighter.boss === 'aeon' || fighter.boss === 'zenith' ||
    fighter.boss === 'zenaeon' || fighter.parents?.includes('lux') || fighter.custom?.powers.includes('lux'),
  );
}

const PH = { kind: 'phase' as const, power: 'umbra' as const, body: NIHIL_INK, glow: NIHIL_LIGHT, a: NIHIL_LIGHT, b: NIHIL_INK };

/** Nihil's four phases, like every other god boss (registered in BOSS_PHASES, bosses.ts). */
export const NIHIL_PHASES: Form[] = [
  { ...PH, step: 2, at: 0.75, dmg: 1.2, kb: 1.1, cd: 0.85, speed: 1.05, act: 1.05, dodge: 0.1,
    title: 'THE HANDS COME OUT', blurb: 'It finally takes its hands from behind its back. The void starts answering every gesture.',
    moves: [
      move('Void Haymaker', 'melee', { anim: 'jab', range: 115, cd: 1.6, dmg: 20, kb: 480 }),
      move('Event Horizon Kick', 'blink', { anim: 'kick', dmg: 22, kb: 520, lift: -420, cd: 5 }),
    ] },
  { ...PH, step: 3, at: 0.5, dmg: 1.4, kb: 1.2, cd: 0.72, speed: 1.12, act: 1.12, drain: 0.12, dark: 'hsl(0 0% 12%)',
    title: 'THE RIFT OPENS WIDER', blurb: 'The tear behind it splits open. Tendrils of nothing pour out, and what it hits feeds it.',
    moves: [
      move('Grasp of the Rift', 'pull', { range: 900, pullIn: 260, dmg: 16, status: 'stun', statusDur: 0.5, cd: 6 }),
      move('Collapse Every Star', 'rain', { count: 16, radius: 320, shape: 'orb', dmg: 11, cd: 8 }),
    ] },
  { ...PH, step: 4, at: 0.25, dmg: 1.65, kb: 1.3, cd: 0.6, speed: 1.2, act: 1.2, guard: 0.75, regen: 6,
    title: 'NOTHING', label: 'Absolute Void', blurb: 'The god stops pretending to be a shape. The arena itself starts to forget it ever existed.',
    moves: [
      move('Unwritten', 'annihilate', { radius: 150, dmg: 34, kb: 600, cd: 9, wind: 0.6 }),
      move('The End of Everything', 'burst', { world: true, eclipse: true, range: 2000, dmg: 28, kb: 500, status: 'stun', statusDur: 0.6, cd: 18, wind: 1.1, rec: 0.7 }),
    ] },
];

type NihilLook =
  | { sig: string; a: string; b: string; p?: PShape; hit?: Look['hit'] }
  | { a: string; b: string; p: PShape; draw: Omit<OwnDraw, 'kind'> };

const NIHIL_LOOKS: Record<string, NihilLook> = {
  // Cosmic energy
  'nihil-starless-ray': { sig: 'prism-beam', a: 'hsl(238 72% 28%)', b: 'hsl(210 100% 94%)', p: 'star', hit: 'starburst' },
  'nihil-dead-star-volley': { sig: 'dark-orb', a: 'hsl(228 38% 12%)', b: 'hsl(206 90% 82%)', p: 'star', hit: 'implode' },
  'nihil-galaxy-collapse': { sig: 'total-eclipse', a: 'hsl(252 65% 16%)', b: 'hsl(276 100% 88%)', p: 'star', hit: 'implode' },
  'nihil-supernova-rain': { sig: 'light-lances', a: 'hsl(46 100% 68%)', b: 'hsl(0 0% 100%)', p: 'ember', hit: 'flare' },
  'nihil-pulsar-lance': { sig: 'railgun', a: 'hsl(204 100% 62%)', b: 'hsl(195 100% 96%)', p: 'spark', hit: 'starburst' },
  'nihil-cosmic-tide': { sig: 'night-veil', a: 'hsl(242 58% 18%)', b: 'hsl(262 95% 84%)', p: 'star', hit: 'ripple' },
  // Dark energy
  'nihil-black-pulse': { sig: 'mind-crush', a: 'hsl(270 30% 6%)', b: 'hsl(278 60% 64%)', p: 'smoke', hit: 'ripple' },
  'nihil-nightfall-spears': { sig: 'bone-barrage', a: 'hsl(260 25% 10%)', b: 'hsl(268 45% 78%)', p: 'shard', hit: 'slash' },
  'nihil-shadow-pressure': { sig: 'graveyard', a: 'hsl(255 24% 8%)', b: 'hsl(265 40% 58%)', p: 'smoke', hit: 'implode' },
  'nihil-unlit-horizon': { sig: 'solar-flare', a: 'hsl(0 0% 6%)', b: 'hsl(352 72% 58%)', p: 'smoke', hit: 'flare' },
  'nihil-dark-matter-fangs': { a: 'hsl(272 35% 10%)', b: 'hsl(284 85% 68%)', p: 'smoke', draw: { glyph: 'fang', trail: 'streak', motion: 'wobble', burst: 'crack' } },
  'nihil-total-darkness': { sig: 'eclipse-disc', a: 'hsl(0 0% 3%)', b: 'hsl(42 65% 84%)', p: 'star', hit: 'starburst' },
  // Voidkinesis
  'nihil-empty-palm': { sig: 'heavy-palm', a: 'hsl(0 0% 6%)', b: 'hsl(0 0% 98%)', p: 'ring', hit: 'implode' },
  'nihil-void-maw': { sig: 'null-field', a: 'hsl(0 0% 2%)', b: 'hsl(210 18% 88%)', p: 'smoke', hit: 'bite' },
  'nihil-nothing-remains': { sig: 'annihilation', a: 'hsl(0 0% 4%)', b: 'hsl(0 0% 100%)', p: 'spark', hit: 'implode' },
  'nihil-hollow-rain': { a: 'hsl(0 0% 5%)', b: 'hsl(0 0% 96%)', p: 'dot', draw: { glyph: 'eye', trail: 'echo', motion: 'pulse', burst: 'ring' } },
  'nihil-silence-between-stars': { sig: 'wall-of-sound', a: 'hsl(240 12% 8%)', b: 'hsl(220 20% 90%)', p: 'ring', hit: 'ripple' },
  'nihil-void-needle': { a: 'hsl(0 0% 8%)', b: 'hsl(200 25% 95%)', p: 'shard', draw: { glyph: 'arrow', trail: 'streak', motion: 'steady', burst: 'scatter' } },
  // Space manipulation
  'nihil-folded-distance': { sig: 'fold-space', a: 'hsl(224 68% 22%)', b: 'hsl(188 100% 76%)', p: 'shard', hit: 'portal' },
  'nihil-spatial-severance': { sig: 'spatial-cut', a: 'hsl(232 65% 10%)', b: 'hsl(186 100% 82%)', p: 'shard', hit: 'slash' },
  'nihil-crushed-coordinate': { sig: 'spatial-prison', a: 'hsl(236 62% 24%)', b: 'hsl(192 100% 78%)', p: 'shard', hit: 'shatter' },
  'nihil-horizon-compression': { sig: 'psychic-lift', a: 'hsl(218 55% 26%)', b: 'hsl(184 95% 80%)', p: 'ring', hit: 'implode' },
  'nihil-dimensional-wheel': { a: 'hsl(208 72% 32%)', b: 'hsl(182 100% 84%)', p: 'glyph', draw: { glyph: 'hex', trail: 'ribbon', motion: 'spin', burst: 'spiral' } },
  'nihil-fractured-sky': { sig: 'mirror-shards', a: 'hsl(196 75% 76%)', b: 'hsl(0 0% 100%)', p: 'shard', hit: 'shatter' },
  // Portal manipulation
  'nihil-gate-behind-you': { sig: 'warp-kick', a: 'hsl(306 86% 48%)', b: 'hsl(180 100% 78%)', p: 'ring', hit: 'portal' },
  'nihil-wormhole-volley': { sig: 'phase-shot', a: 'hsl(286 82% 46%)', b: 'hsl(316 100% 80%)', p: 'pixel', hit: 'portal' },
  'nihil-rift-pillars': { sig: 'dimension-tear', a: 'hsl(268 64% 16%)', b: 'hsl(322 100% 72%)', p: 'shard', hit: 'portal' },
  'nihil-open-the-abyss': { sig: 'ring-gate', a: 'hsl(314 88% 42%)', b: 'hsl(176 100% 72%)', p: 'ring', hit: 'portal' },
  'nihil-gatefall': { a: 'hsl(296 78% 44%)', b: 'hsl(186 100% 80%)', p: 'ring', draw: { glyph: 'spiral', trail: 'dots', motion: 'spin', burst: 'ring' } },
  'nihil-portal-guillotine': { sig: 'rift-burst', a: 'hsl(290 60% 12%)', b: 'hsl(324 100% 82%)', p: 'shard', hit: 'cross' },
  // Gravity manipulation
  'nihil-kneel-to-nothing': { sig: 'quake-stomp', a: 'hsl(258 34% 24%)', b: 'hsl(264 78% 72%)', p: 'dust', hit: 'crater' },
  'nihil-singularity': { sig: 'singularity', a: 'hsl(264 55% 6%)', b: 'hsl(28 100% 62%)', p: 'ring', hit: 'implode' },
  'nihil-orbital-hammer': { sig: 'earth-spike', a: 'hsl(252 28% 18%)', b: 'hsl(34 95% 64%)', p: 'chunk', hit: 'crater' },
  'nihil-falling-moons': { sig: 'meteor-drop', a: 'hsl(230 18% 30%)', b: 'hsl(38 88% 76%)', p: 'chunk', hit: 'crater' },
  'nihil-graviton-stream': { a: 'hsl(262 64% 38%)', b: 'hsl(32 95% 74%)', p: 'ring', draw: { glyph: 'orb', trail: 'ribbon', motion: 'wobble', burst: 'fountain' } },
  'nihil-reverse-orbit': { sig: 'gravity-pull', a: 'hsl(246 58% 28%)', b: 'hsl(42 92% 72%)', p: 'ring', hit: 'implode' },
  // Time manipulation
  'nihil-stolen-second': { sig: 'rime-step', a: 'hsl(44 82% 58%)', b: 'hsl(194 92% 86%)', p: 'glyph', hit: 'clock' },
  'nihil-clockless-realm': { sig: 'time-stop', a: 'hsl(42 88% 60%)', b: 'hsl(0 0% 100%)', p: 'glyph', hit: 'clock' },
  'nihil-age-of-dust': { sig: 'stasis-field', a: 'hsl(36 48% 42%)', b: 'hsl(44 82% 80%)', p: 'dust', hit: 'clock' },
  'nihil-future-fragments': { sig: 'time-bolt', a: 'hsl(48 92% 62%)', b: 'hsl(188 100% 86%)', p: 'glyph', hit: 'clock' },
  'nihil-yesterday-falls': { sig: 'hourglass-icicles', a: 'hsl(44 68% 74%)', b: 'hsl(200 90% 94%)', p: 'flake', hit: 'shatter' },
  'nihil-rewind-wound': { sig: 'rewind', a: 'hsl(172 72% 52%)', b: 'hsl(46 95% 84%)', p: 'glyph', hit: 'clock' },
  // Antimatter
  'nihil-opposite-touch': { sig: 'positron-palm', a: 'hsl(186 100% 66%)', b: 'hsl(0 0% 100%)', p: 'ring', hit: 'implode' },
  'nihil-pair-erasure': { sig: 'pair-burst', a: 'hsl(0 0% 100%)', b: 'hsl(268 78% 32%)', p: 'spark', hit: 'starburst' },
  'nihil-antistar': { a: 'hsl(0 0% 98%)', b: 'hsl(184 100% 68%)', p: 'star', draw: { glyph: 'crescent', trail: 'sparkle', motion: 'spin', burst: 'spiral' } },
  'nihil-matterless-field': { sig: 'zero-point', a: 'hsl(268 74% 12%)', b: 'hsl(186 100% 74%)', p: 'spark', hit: 'implode' },
  'nihil-annihilation-front': { sig: 'antimatter-lance', a: 'hsl(0 0% 98%)', b: 'hsl(274 82% 48%)', p: 'spark', hit: 'starburst' },
  // Reality manipulation
  'nihil-rewrite-the-realm': { sig: 'reality-warp', a: 'hsl(324 100% 58%)', b: 'hsl(184 100% 78%)', p: 'pixel', hit: 'portal' },
  'nihil-impossible-angle': { sig: 'blink-barrage', a: 'hsl(0 0% 96%)', b: 'hsl(326 100% 66%)', p: 'pixel', hit: 'cross' },
  'nihil-broken-laws': { a: 'hsl(332 92% 58%)', b: 'hsl(0 0% 100%)', p: 'pixel', draw: { glyph: 'cube', trail: 'dots', motion: 'spin', burst: 'crack' } },
  'nihil-unmake-the-sky': { sig: 'blaster-storm', a: 'hsl(344 96% 62%)', b: 'hsl(0 0% 100%)', p: 'pixel', hit: 'starburst' },
  'nihil-the-final-absence': { sig: 'unmake', a: 'hsl(0 0% 2%)', b: 'hsl(0 0% 100%)', p: 'pixel', hit: 'implode' },
  // Phase 2-4 moves
  'nihil-void-haymaker': { sig: 'shade-slash', a: 'hsl(0 0% 4%)', b: 'hsl(0 0% 94%)', p: 'smoke', hit: 'slash' },
  'nihil-event-horizon-kick': { sig: 'shadow-step', a: 'hsl(240 20% 6%)', b: 'hsl(210 30% 92%)', p: 'ring', hit: 'implode' },
  'nihil-grasp-of-the-rift': { sig: 'soul-chains', a: 'hsl(0 0% 6%)', b: 'hsl(190 25% 92%)', p: 'smoke', hit: 'implode' },
  'nihil-collapse-every-star': { a: 'hsl(245 40% 10%)', b: 'hsl(48 100% 88%)', p: 'star', draw: { glyph: 'star', trail: 'sparkle', motion: 'spin', burst: 'fountain' } },
  'nihil-unwritten': { sig: 'annihilation', a: 'hsl(0 0% 100%)', b: 'hsl(0 0% 4%)', p: 'pixel', hit: 'cross' },
  'nihil-the-end-of-everything': { sig: 'total-eclipse', a: 'hsl(0 0% 0%)', b: 'hsl(0 0% 100%)', p: 'star', hit: 'starburst' },
};

/** Nihil casts quickly: shorter wind-up, recovery and cooldown on every technique. */
export const NIHIL_CAST_SPEED = { wind: 0.5, rec: 0.5, cd: 0.6 };

for (const m of [...NIHIL.moves, ...NIHIL_PHASES.flatMap((p) => p.moves)]) {
  m.power = 'umbra';
  m.wind = Math.round(m.wind * NIHIL_CAST_SPEED.wind * 100) / 100;
  m.rec = Math.round(m.rec * NIHIL_CAST_SPEED.rec * 100) / 100;
  m.cd = Math.round(m.cd * NIHIL_CAST_SPEED.cd * 100) / 100;
  const spec = NIHIL_LOOKS[m.id];
  if (!spec) continue;
  if ('sig' in spec) {
    borrowLook(m.id, spec.sig, spec.a, spec.b, {
      ...(spec.p ? { p: spec.p } : {}),
      ...(spec.hit ? { hit: spec.hit } : {}),
    });
  } else {
    designLook(m.id, spec.a, spec.b, spec.p, { kind: m.kind, ...spec.draw });
  }
}