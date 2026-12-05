// Deceit Emperor, a god of lies and masks: browser-safe boss data, phases, art, riddles and copy.
// Not summoned by name: a hidden key in the arena sky opens his riddles, and answering them all unlocks him.
import type { BossRig } from "./boss-designs";
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";

const PLUM = "hsl(286 42% 18%)";
const GOLD = "hsl(44 92% 62%)";
const PALE = "hsl(40 60% 92%)";
const VENOM = "hsl(146 72% 46%)";
const JADE = "hsl(160 60% 70%)";
const WINE = "hsl(338 70% 44%)";
const INK = "hsl(286 30% 8%)";

const move = (name: string, kind: Move["kind"], extra: Partial<Move> = {}): Move => ({
  id: `deceit-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name, kind, anim: "cast", range: 700, cd: 4.5, dmg: 12,
  wind: 0.26, act: 0.18, rec: 0.26, ...extra,
});

/** Eight courts of deceit: 53 core techniques. */
export const DECEIT_DOMAINS = [
  { name: "Silver tongue", moves: [
    move("Forked Word", "melee", { anim: "jab", range: 140, cd: 1, dmg: 15, kb: 320 }),
    move("Honeyed Lie", "projectile", { anim: "cast", range: 760, cd: 2.6, dmg: 11, speed: 620, size: 16, shape: "orb", status: "slow", statusDur: 0.6 }),
    move("Flattery's Hook", "pull", { anim: "cast", range: 780, minRange: 90, cd: 3.9, dmg: 11, status: "stun", statusDur: 0.3 }),
    move("Whispered Rumour", "zone", { anim: "raise", range: 560, radius: 220, dur: 4.6, cd: 8, dmg: 5, pullIn: 120, status: "blind", statusDur: 0.6 }),
    move("Sweet Nothing", "beam", { anim: "thrust", range: 940, cd: 3.4, dmg: 18, act: 0.3, status: "slow", statusDur: 0.5 }),
    move("Courtly Bow", "dash", { anim: "lunge", range: 580, dist: 560, cd: 3.2, dmg: 17, kb: 420 }),
    move("False Pardon", "heal", { anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 80, below: 0.58, wind: 0.5 }),
  ] },
  { name: "The masquerade", moves: [
    move("Mask Toss", "projectile", { anim: "spin", range: 760, cd: 2.8, dmg: 9, count: 3, spread: 0.3, speed: 700, size: 20, shape: "disc", pierce: true }),
    move("Swapped Faces", "blink", { anim: "kick", range: 860, minRange: 80, cd: 2.6, dmg: 15, lift: -380, kb: 300 }),
    move("Grinning Mask", "burst", { anim: "raise", range: 280, radius: 280, cd: 5.2, dmg: 14, kb: 420, status: "blind", statusDur: 0.6 }),
    move("Veil of Masks", "zone", { anim: "cast", range: 600, radius: 240, dur: 4.6, cd: 8.4, dmg: 5, pullIn: 140, erase: true, status: "blind", statusDur: 0.5 }),
    move("Porcelain Shards", "projectile", { anim: "thrust", range: 820, cd: 3.1, dmg: 7, count: 7, spread: 0.5, speed: 880, size: 9, shape: "shard", pierce: true }),
    move("Ball of Thieves", "rain", { anim: "raise", range: 820, radius: 320, count: 11, cd: 5.8, dmg: 8, shape: "disc", status: "stun", statusDur: 0.18 }),
    move("Unmasking", "eruption", { anim: "slam", range: 740, radius: 70, count: 4, cd: 5.4, dmg: 15, lift: -700, kb: 280 }),
  ] },
  { name: "Sleight of hand", moves: [
    move("Palmed Dagger", "melee", { anim: "thrust", range: 150, cd: 1.1, dmg: 16, kb: 300, status: "poison", statusDur: 1.2 }),
    move("Card Fan", "projectile", { anim: "cast", range: 800, cd: 2.5, dmg: 7, count: 5, spread: 0.45, speed: 900, size: 11, shape: "blade", pierce: true }),
    move("Shell Game", "eruption", { anim: "slam", range: 760, radius: 80, count: 3, cd: 5, dmg: 17, lift: -660 }),
    move("Vanishing Act", "blink", { anim: "uppercut", range: 900, minRange: 80, cd: 2.4, dmg: 14, lift: -540, status: "stun", statusDur: 0.25 }),
    move("Pickpocket", "dash", { anim: "lunge", range: 680, dist: 660, cd: 3.3, dmg: 15, kb: 360, status: "slow", statusDur: 0.6 }),
    move("Loaded Dice", "rain", { anim: "raise", range: 780, radius: 290, count: 8, cd: 5.6, dmg: 10, size: 18, shape: "rock", kb: 280 }),
    move("Misdirection", "burst", { anim: "spin", range: 260, radius: 260, cd: 5, dmg: 13, kb: 460, status: "stun", statusDur: 0.3 }),
  ] },
  { name: "Gilded throne", moves: [
    move("Royal Decree", "beam", { anim: "thrust", range: 1020, cd: 3.9, dmg: 20, act: 0.34, kb: 420 }),
    move("Sceptre Blow", "melee", { anim: "slam", range: 160, cd: 1.3, dmg: 19, kb: 420, lift: -200 }),
    move("Tax of Tears", "zone", { anim: "raise", range: 580, radius: 250, dur: 4.4, cd: 8.6, dmg: 6, pullIn: 220, status: "slow", statusDur: 0.8 }),
    move("Crown Jewels", "rain", { anim: "raise", range: 860, radius: 340, count: 10, cd: 6, dmg: 9, shape: "orb", kb: 260 }),
    move("Throne Room Quake", "burst", { anim: "slam", range: 330, radius: 330, cd: 6.2, dmg: 15, kb: 600, lift: -340 }),
    move("Kneel", "pull", { anim: "slam", range: 820, minRange: 90, cd: 4.2, dmg: 13, status: "stun", statusDur: 0.4 }),
  ] },
  { name: "Serpent court", moves: [
    move("Viper Coil", "pull", { anim: "raise", range: 880, minRange: 80, cd: 4.4, dmg: 12, status: "poison", statusDur: 1.4 }),
    move("Vizier's Fang", "projectile", { anim: "thrust", range: 840, cd: 2.7, dmg: 12, speed: 980, size: 12, shape: "blade", pierce: true, status: "poison", statusDur: 1.2 }),
    move("Poisoned Chalice", "zone", { anim: "cast", range: 560, radius: 210, dur: 5, cd: 8.2, dmg: 6, status: "poison", statusDur: 1 }),
    move("Asp Strike", "dash", { anim: "lunge", range: 760, dist: 740, cd: 3.1, dmg: 17, kb: 400, status: "poison", statusDur: 1 }),
    move("Shed Skin", "heal", { anim: "raise", range: 2000, cd: 20, dmg: 0, heal: 95, below: 0.45, wind: 0.55 }),
    move("Hiss of Doubt", "burst", { anim: "raise", range: 300, radius: 300, cd: 5.6, dmg: 13, kb: 400, status: "blind", statusDur: 0.6 }),
    move("Basilisk Glare", "beam", { anim: "thrust", range: 980, cd: 4.2, dmg: 17, act: 0.32, status: "freeze", statusDur: 0.35 }),
  ] },
  { name: "Broken oaths", moves: [
    move("Oathbreaker", "melee", { anim: "spin", range: 150, cd: 1.1, dmg: 17, kb: 360 }),
    move("Severed Contract", "beam", { anim: "thrust", range: 1000, cd: 3.6, dmg: 19, act: 0.28, kb: 380 }),
    move("Forged Seal", "eruption", { anim: "uppercut", range: 760, radius: 60, count: 6, cd: 5.7, dmg: 12, lift: -720 }),
    move("Knife in the Back", "blink", { anim: "jab", range: 900, minRange: 70, cd: 2.3, dmg: 18, kb: 340, status: "poison", statusDur: 1 }),
    move("Turncoat", "dash", { anim: "lunge", range: 700, dist: 680, cd: 3.4, dmg: 16, kb: 440, lift: -220 }),
    move("Hollow Promise", "burst", { anim: "raise", range: 320, radius: 320, cd: 6, dmg: 14, kb: 520, status: "slow", statusDur: 0.7 }),
    move("Ledger of Debts", "rain", { anim: "raise", range: 860, radius: 340, count: 14, cd: 6.2, dmg: 6, shape: "shard", status: "slow", statusDur: 0.5 }),
  ] },
  { name: "Hall of mirrors", moves: [
    move("Mirror Lie", "projectile", { anim: "cast", range: 800, cd: 3, dmg: 8, count: 6, spread: 0.55, speed: 820, size: 13, shape: "disc", pierce: true }),
    move("Reflected Blow", "burst", { anim: "spin", range: 270, radius: 270, cd: 5.2, dmg: 15, kb: 480, lift: -240 }),
    move("Endless Corridor", "zone", { anim: "cast", range: 640, radius: 260, dur: 4.6, cd: 8.8, dmg: 6, pullIn: 200, status: "blind", statusDur: 0.6 }),
    move("Glass Prison", "zone", { anim: "slam", range: 600, radius: 230, dur: 4.2, cd: 8.4, dmg: 6, status: "freeze", statusDur: 0.3 }),
    move("Shatterglass", "eruption", { anim: "slam", range: 780, radius: 56, count: 8, cd: 5.9, dmg: 11, lift: -760, shape: "shard" }),
    move("Double Image", "blink", { anim: "kick", range: 880, minRange: 80, cd: 2.5, dmg: 15, lift: -420, status: "blind", statusDur: 0.3 }),
  ] },
  { name: "The great lie", moves: [
    move("Gaslight", "burst", { anim: "raise", range: 2000, world: true, cd: 14, dmg: 8, status: "blind", statusDur: 0.8, wind: 0.6 }),
    move("Rewritten History", "rain", { anim: "raise", range: 920, radius: 360, count: 16, cd: 7.2, dmg: 6, shape: "blade", status: "stun", statusDur: 0.2 }),
    move("Puppet Strings", "pull", { anim: "raise", range: 1000, minRange: 80, cd: 4.8, dmg: 15, status: "stun", statusDur: 0.45 }),
    move("The Throne Was Always Mine", "beam", { anim: "thrust", range: 1100, cd: 3.8, dmg: 21, act: 0.3, kb: 460 }),
    move("Kingdom of Ash", "annihilate", { anim: "raise", range: 900, radius: 135, cd: 7.8, dmg: 25, kb: 480, status: "stun", statusDur: 0.35 }),
    move("Last Laugh", "heal", { anim: "raise", range: 2000, cd: 22, dmg: 0, heal: 120, below: 0.35, wind: 0.65 }),
  ] },
];

/** Deceit Emperor begins in his base form, then reveals Masquerade, Betrayal and Empire of Lies. */
export const DECEIT_EMPEROR: FighterDef = {
  id: "umbra", boss: "deceit", name: "Deceit Emperor", power: "The Crown of Lies", role: "trickster",
  ability: "A god of lies who rules from behind a smiling mask. Fifty-three core techniques of tricks, poison and broken oaths. Four phases: Base, Masquerade, Betrayal and Empire of Lies.",
  color: GOLD, body: PLUM, outline: GOLD, glow: GOLD, hp: 2400, speed: 150,
  moves: DECEIT_DOMAINS.flatMap((domain) => domain.moves),
};

const masquerade: Move[] = [
  move("Thousand Masks", "rain", { id: "deceit-thousand-masks", anim: "raise", range: 820, cd: 4.8, dmg: 8, count: 14, radius: 310, shape: "disc", status: "blind", statusDur: 0.4 }),
  move("Which One Is Real", "blink", { id: "deceit-which-real", anim: "kick", range: 900, minRange: 80, cd: 2.2, dmg: 18, lift: -420, status: "stun", statusDur: 0.3 }),
];
const betrayal: Move[] = [
  move("Et Tu", "dash", { id: "deceit-et-tu", anim: "lunge", range: 820, dist: 800, cd: 3, dmg: 20, kb: 500, status: "poison", statusDur: 1.4 }),
  move("Coiled Court", "zone", { id: "deceit-coiled-court", anim: "spin", range: 640, cd: 7.2, dmg: 8, radius: 300, dur: 4.8, pullIn: 320, status: "poison", statusDur: 1 }),
  move("Dagger Rain", "rain", { id: "deceit-dagger-rain", anim: "raise", range: 880, cd: 5, dmg: 9, count: 16, radius: 340, shape: "blade", status: "slow", statusDur: 0.5 }),
];
const empire: Move[] = [
  move("Court of Puppets", "zone", { id: "deceit-puppets", anim: "slam", range: 760, cd: 7.5, dmg: 8, radius: 340, dur: 5, pullIn: 340, erase: true, status: "stun", statusDur: 0.3 }),
  move("Gilded Lies", "rain", { id: "deceit-gilded", anim: "raise", range: 900, cd: 4.6, dmg: 9, count: 18, radius: 360, shape: "orb", status: "blind", statusDur: 0.5 }),
  move("The Last Deception", "burst", { id: "deceit-last", anim: "raise", range: 2000, cd: 16, dmg: 27, radius: 2000, world: true, lift: -480, kb: 520, status: "poison", statusDur: 1.6, wind: 0.7 }),
];

/** Four phases, with transformations at 75%, 50% and 25% health and escalating speed. */
export const DECEIT_PHASES: Form[] = [
  { kind: "phase", power: "umbra", step: 2, title: "MASQUERADE", blurb: "His mask splits into a hundred faces. Every one of them is smiling, and none of them is him.", body: PLUM, glow: PALE, a: PALE, b: GOLD, at: 0.75, dmg: 1.12, kb: 1.08, cd: 0.82, speed: 1.14, act: 1.12, dodge: 0.14, moves: masquerade },
  { kind: "phase", power: "umbra", step: 3, title: "BETRAYAL", blurb: "The smile drops. A serpent slides out of his sleeve and the dagger was behind his back all along.", body: "hsl(150 30% 10%)", glow: VENOM, a: VENOM, b: JADE, at: 0.5, dmg: 1.22, kb: 1.12, cd: 0.7, speed: 1.22, act: 1.25, drain: 0.08, moves: betrayal },
  { kind: "phase", power: "umbra", step: 4, title: "EMPIRE OF LIES", blurb: "A golden throne rises behind him. The whole arena kneels, and it was never yours to begin with.", body: PLUM, glow: GOLD, a: GOLD, b: WINE, at: 0.25, dmg: 1.38, kb: 1.24, cd: 0.58, speed: 1.32, act: 1.4, guard: 0.82, regen: 3, moves: empire },
];
export const DECEIT_FORM_NAMES = ["Base", "Masquerade", "Betrayal", "Empire of Lies"] as const;
export const DECEIT_ROSTER_ID = "secret:deceit";
export const DECEIT_ALL_MOVES = [...DECEIT_EMPEROR.moves, ...masquerade, ...betrayal, ...empire];
const CAST_SPEED = { wind: 0.6, rec: 0.6, cd: 0.74 };

const GLYPHS: OwnGlyph[] = ["diamond", "fang", "eye", "crescent", "cross", "arrow", "hex", "drop", "cube", "ring"];
const TRAILS: OwnTrail[] = ["echo", "streak", "sparkle", "ribbon", "dots"];
const MOTIONS: OwnMotion[] = ["spin", "wobble", "steady", "pulse"];
const BURSTS: OwnBurst[] = ["crack", "scatter", "spiral", "ring", "fountain"];
const SPARKS: PShape[] = ["glyph", "star", "shard", "ring", "dust", "spark"];
const ACCENTS = [PALE, WINE, JADE, GOLD];
const BETRAYAL_IDS = new Set(betrayal.map((m) => m.id));

for (const [i, m] of DECEIT_ALL_MOVES.entries()) {
  m.power = "umbra";
  m.wind = Math.round(m.wind * CAST_SPEED.wind * 100) / 100;
  m.rec = Math.round(m.rec * CAST_SPEED.rec * 100) / 100;
  m.cd = Math.round(m.cd * CAST_SPEED.cd * 100) / 100;
  const venom = BETRAYAL_IDS.has(m.id) || m.status === "poison";
  designLook(m.id, venom ? VENOM : GOLD, venom ? JADE : ACCENTS[i % ACCENTS.length]!, SPARKS[i % SPARKS.length]!, {
    kind: m.kind,
    glyph: GLYPHS[i % GLYPHS.length]!,
    trail: TRAILS[(i + 2) % TRAILS.length]!,
    motion: MOTIONS[i % MOTIONS.length]!,
    burst: BURSTS[(i + 1) % BURSTS.length]!,
  });
}

/** A small theatre mask, half smiling, centred on x, y. */
function mask(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tilt: number, fill: string, line: string) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = fill; ctx.strokeStyle = line;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = line;
  for (const dx of [-0.32, 0.32]) { ctx.beginPath(); ctx.ellipse(dx * r, -0.2 * r, 0.16 * r, 0.1 * r, dx > 0 ? -0.3 : 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0.2 * r, 0.38 * r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}

/** A pointed crown sitting on the head, `tall` scaling its points. */
function crown(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, tall: number, fill: string) {
  ctx.fillStyle = fill; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(x - 11 * s, y);
  const pts = 5;
  for (let i = 0; i <= pts; i++) {
    const px = x - 11 * s + (22 * s * i) / pts;
    ctx.lineTo(px, y - (i % 2 ? 6 : 13 * tall) * s);
  }
  ctx.lineTo(x + 11 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
}

/** Base: a gold crown, a split mask and a plum cloak. Masquerade: masks orbit him. Betrayal: a serpent and a hidden dagger. Empire of Lies: a golden throne and a tall crown. */
export function drawDeceitEmperor(ctx: CanvasRenderingContext2D, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean, phase = 1) {
  ctx.save();
  ctx.lineWidth = 2 * s; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const accent = phase === 2 ? PALE : phase === 3 ? VENOM : GOLD;
  if (layer === "back") {
    if (phase === 4) {
      // the throne rising behind him
      ctx.fillStyle = "hsl(44 92% 62% / 0.22)"; ctx.strokeStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(p.hip.x - 40 * s, p.hip.y + 40 * s);
      ctx.lineTo(p.hip.x - 40 * s, p.shoulder.y - 40 * s);
      ctx.quadraticCurveTo(p.shoulder.x, p.shoulder.y - 80 * s, p.hip.x + 40 * s, p.shoulder.y - 40 * s);
      ctx.lineTo(p.hip.x + 40 * s, p.hip.y + 40 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = GOLD;
      for (let i = 0; i < 6; i++) {
        const a = t * 0.5 + (i * Math.PI) / 3;
        const x = p.shoulder.x + Math.cos(a) * 62 * s, y = p.shoulder.y - 20 * s + Math.sin(a) * 30 * s;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.beginPath(); ctx.ellipse(x, y, 4 * s, 4 * s * Math.abs(Math.cos(t * 2 + i)) + 0.5 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // the imperial cloak, torn and green in Betrayal
    ctx.fillStyle = phase === 3 ? "hsl(150 30% 10% / 0.85)" : "hsl(286 42% 16% / 0.85)"; ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.moveTo(p.neck.x - 10 * s, p.neck.y);
    if (phase === 3) {
      for (let i = 0; i <= 6; i++) ctx.lineTo(p.neck.x - 34 * s + i * 11 * s, p.hip.y + (32 + (i % 2 ? 0 : 14) + Math.sin(t * 4 + i) * 4) * s);
    } else {
      ctx.quadraticCurveTo(p.hip.x - (36 + Math.sin(t * 1.3) * 4) * s, p.hip.y, p.hip.x - 28 * s, p.hip.y + 42 * s);
      ctx.lineTo(p.hip.x + 28 * s, p.hip.y + 42 * s);
      ctx.quadraticCurveTo(p.hip.x + (36 + Math.cos(t * 1.3) * 4) * s, p.hip.y, p.neck.x + 10 * s, p.neck.y);
    }
    ctx.lineTo(p.neck.x + 10 * s, p.neck.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    // ermine-style gold collar
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(p.neck.x, p.neck.y + 2 * s, 12 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.lineWidth = 2 * s;
    if (phase === 2) {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.8 + (i * Math.PI * 2) / 5;
        mask(ctx, p.shoulder.x + Math.cos(a) * 54 * s, p.shoulder.y - 6 * s + Math.sin(a) * 34 * s, 7 * s, Math.sin(t * 2 + i) * 0.4, i % 2 ? PALE : INK, i % 2 ? INK : PALE);
      }
    } else if (phase === 3) {
      // the dagger he kept behind his back
      ctx.strokeStyle = JADE; ctx.fillStyle = "hsl(160 20% 88%)";
      const bx = p.hB.x, by = p.hB.y;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - face * 4 * s, by - 26 * s); ctx.lineTo(bx + face * 3 * s, by - 2 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    // head, with a mask split pale and dark
    ctx.fillStyle = PLUM; ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (phase !== 3) {
      ctx.fillStyle = PALE;
      ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 8.5 * s, face > 0 ? -Math.PI / 2 : Math.PI / 2, face > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.arc(p.head.x + face * 3.5 * s, p.head.y + 2 * s, 3.2 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.strokeStyle = GOLD;
      ctx.beginPath(); ctx.arc(p.head.x - face * 3.5 * s, p.head.y + 4.5 * s, 3 * s, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
      ctx.fillStyle = phase === 4 ? WINE : INK;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.ellipse(p.head.x + dx * s, p.head.y - 2 * s, 1.8 * s, 1.1 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    } else {
      // Betrayal: the mask is gone, a serpent's slit eyes and forked tongue
      ctx.fillStyle = VENOM;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.ellipse(p.head.x + dx * s, p.head.y - 1 * s, 2.2 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = INK;
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(p.head.x + dx * s, p.head.y - 2.4 * s); ctx.lineTo(p.head.x + dx * s, p.head.y + 0.4 * s); ctx.stroke(); }
      ctx.strokeStyle = WINE; const fl = (4 + Math.sin(t * 9) * 2) * s;
      ctx.beginPath(); ctx.moveTo(p.head.x + face * 6 * s, p.head.y + 5 * s); ctx.lineTo(p.head.x + face * (6 * s + fl), p.head.y + 5 * s);
      ctx.lineTo(p.head.x + face * (8 * s + fl), p.head.y + 3 * s); ctx.moveTo(p.head.x + face * (6 * s + fl), p.head.y + 5 * s); ctx.lineTo(p.head.x + face * (8 * s + fl), p.head.y + 7 * s); ctx.stroke();
      // the serpent coiled round the front arm
      ctx.strokeStyle = VENOM; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(p.shoulder.x, p.shoulder.y);
      for (let i = 1; i <= 6; i++) {
        const k = i / 6;
        ctx.lineTo(p.shoulder.x + (p.hF.x - p.shoulder.x) * k + Math.sin(t * 6 + i) * 4 * s, p.shoulder.y + (p.hF.y - p.shoulder.y) * k + Math.cos(t * 6 + i) * 4 * s);
      }
      ctx.stroke(); ctx.lineWidth = 2 * s;
      ctx.fillStyle = VENOM; ctx.beginPath(); ctx.ellipse(p.hF.x + face * 5 * s, p.hF.y, 4 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    crown(ctx, p.head.x, p.head.y - 8 * s, s, phase === 4 ? 1.7 : 1, phase === 3 ? "hsl(146 40% 40%)" : GOLD);
    if (phase === 4) {
      ctx.fillStyle = WINE; ctx.beginPath(); ctx.arc(p.head.x, p.head.y - 16 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      // the sceptre, topped with an eye
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(p.hF.x - face * 6 * s, p.hF.y + 22 * s); ctx.lineTo(p.hF.x + face * 10 * s, p.hF.y - 30 * s); ctx.stroke();
      ctx.lineWidth = 2 * s; ctx.fillStyle = PALE;
      ctx.beginPath(); ctx.ellipse(p.hF.x + face * 11 * s, p.hF.y - 33 * s, 6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = WINE; ctx.beginPath(); ctx.arc(p.hF.x + face * 11 * s, p.hF.y - 33 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
    } else if (phase === 1) {
      // a hand mask held on a stick
      ctx.strokeStyle = GOLD;
      ctx.beginPath(); ctx.moveTo(p.hF.x, p.hF.y); ctx.lineTo(p.hF.x + face * 4 * s, p.hF.y - 14 * s); ctx.stroke();
      mask(ctx, p.hF.x + face * 5 * s, p.hF.y - 20 * s, 6 * s, face * 0.2, INK, GOLD);
    }
    if (alive) {
      ctx.fillStyle = phase === 3 ? JADE : GOLD;
      for (let i = 0; i < phase + 2; i++) {
        const a = t * 1.2 + (i * Math.PI * 2) / (phase + 2);
        ctx.globalAlpha = 0.45 + 0.55 * Math.sin(t * 4 + i);
        ctx.beginPath(); ctx.rect(p.head.x + Math.cos(a) * 26 * s - 1.2 * s, p.head.y - 6 * s + Math.sin(a) * 14 * s - 1.2 * s, 2.4 * s, 2.4 * s); ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** The riddles behind the key in the arena sky. Answers are matched loosely: case, spaces and a leading "a", "an" or "the" are ignored. */
export const DECEIT_RIDDLES: { q: string; answers: string[] }[] = [
  { q: "deceit.riddle1", answers: ["promise", "promises", "a promise", "an oath", "oath", "your word", "word"] },
  { q: "deceit.riddle2", answers: ["mask", "masks"] },
  { q: "deceit.riddle3", answers: ["lie", "lies", "a lie"] },
  { q: "deceit.riddle4", answers: ["truth", "the truth"] },
];

/** Whether a typed answer solves riddle `i`. */
export function solvesRiddle(i: number, typed: string): boolean {
  const clean = typed.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim().replace(/^(a|an|the) /, "");
  return (DECEIT_RIDDLES[i]?.answers ?? []).some((a) => a.replace(/^(a|an|the) /, "") === clean);
}

export const DECEIT_STRINGS: Record<string, string> = {
  "arena.deceit.eyebrow": "Deceit Emperor · God of Lies",
  "arena.deceit.freed": "He bowed, and meant it this time. Deceit Emperor joins your roster.",
  "arena.deceit.won": "You saw through every mask again.",
  "arena.deceit.lost": "You believed him. Deceit Emperor smiles and waits.",
  "deceit.keyLabel": "A golden key glinting in the sky",
  "deceit.title": "The Emperor's riddles",
  "deceit.intro": "A voice behind a smiling mask: answer my riddles and I will serve you. Answer wrong and I will only laugh.",
  "deceit.progress": "Riddle {{n}} of {{total}}",
  "deceit.riddle1": "I can be broken without ever being touched, and kept without ever being held. What am I?",
  "deceit.riddle2": "I have a face but no feelings. Wear me and nobody knows who you are. What am I?",
  "deceit.riddle3": "The more of me you tell, the more of me you have to remember. What am I?",
  "deceit.riddle4": "The one thing the Emperor never tells. What is it?",
  "deceit.answerLabel": "Your answer",
  "deceit.answerPlaceholder": "Type one word",
  "deceit.submit": "Answer",
  "deceit.wrong": "The Emperor laughs. That is not it.",
  "deceit.right": "Correct. The mask tilts, almost impressed.",
  "deceit.solved": "All four answered. Deceit Emperor bows and joins your roster.",
  "deceit.alreadyServes": "Deceit Emperor already serves you. You can still face him in a fight.",
  "deceit.fight": "Fight Deceit Emperor",
  "roster.bossLocked.bodyDeceit": "Look for a hidden key in the arena sky, then answer the Emperor's riddles.",
};
