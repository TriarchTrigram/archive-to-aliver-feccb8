// Lucky, The Luck Sovereign: a secret god of fortune. Browser-safe boss data, phases, art and copy.
// Never summoned by name in the arena: typing his name as an answer to Deceit Emperor's riddles unlocks him
// (deceit-riddles.tsx), and after that the same panel offers a fight against him.
import type { BossRig } from "./boss-designs";
import type { FighterDef, Move } from "./fighters";
import type { Form } from "./forms";
import { designLook, type OwnBurst, type OwnGlyph, type OwnMotion, type OwnTrail, type PShape } from "./move-looks";

const CLOVER = "hsl(134 62% 42%)";
const DEEP = "hsl(146 58% 16%)";
const MINT = "hsl(128 70% 74%)";
const GOLD = "hsl(46 96% 58%)";
const CREAM = "hsl(48 70% 92%)";
const STEEL = "hsl(150 18% 86%)";
const RUBY = "hsl(352 76% 52%)";
const INK = "hsl(150 40% 7%)";

/** Every one of his moves can land lucky: a share of hits that strike far harder (the engine's `crit`). */
const LUCK = 0.18;

const move = (name: string, kind: Move["kind"], extra: Partial<Move> = {}): Move => ({
  id: `lucky-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name, kind, anim: "cast", range: 700, cd: 4.5, dmg: 12, crit: LUCK,
  wind: 0.26, act: 0.18, rec: 0.26, ...extra,
});

/** Six fortunes of luck, eight techniques each: 48 core moves. */
export const LUCKY_DOMAINS = [
  { name: "The Luck Sword", moves: [
    move("Clover Cut", "melee", { anim: "jab", range: 150, cd: 1, dmg: 15, kb: 320 }),
    move("Lucky Thrust", "melee", { anim: "thrust", range: 170, cd: 1.2, dmg: 17, kb: 380, crit: 0.3 }),
    move("Seventh Leaf Slash", "melee", { anim: "spin", range: 160, cd: 1.3, dmg: 18, kb: 360, lift: -180 }),
    move("Sovereign's Rise", "melee", { anim: "uppercut", range: 150, cd: 1.4, dmg: 16, lift: -520, kb: 220 }),
    move("Fortune's Edge", "beam", { anim: "thrust", range: 980, cd: 3.6, dmg: 19, act: 0.3, kb: 400 }),
    move("Charmed Lunge", "dash", { anim: "lunge", range: 660, dist: 640, cd: 3.1, dmg: 17, kb: 420 }),
    move("Sword of Chance", "blink", { anim: "kick", range: 880, minRange: 80, cd: 2.5, dmg: 16, lift: -380, kb: 300 }),
    move("Flourish of Leaves", "burst", { anim: "spin", range: 270, radius: 270, cd: 5, dmg: 14, kb: 460 }),
  ] },
  { name: "Clover field", moves: [
    move("Four Leaf Toss", "projectile", { anim: "cast", range: 780, cd: 2.5, dmg: 8, count: 4, spread: 0.4, speed: 760, size: 12, shape: "disc", pierce: true }),
    move("Clover Bloom", "eruption", { anim: "slam", range: 760, radius: 70, count: 4, cd: 5.2, dmg: 14, lift: -660 }),
    move("Field of Shamrocks", "zone", { anim: "raise", range: 580, radius: 240, dur: 4.6, cd: 8, dmg: 5, pullIn: 120, status: "slow", statusDur: 0.6 }),
    move("Six Leaf Sigil", "burst", { anim: "raise", range: 300, radius: 300, cd: 5.6, dmg: 13, kb: 440, status: "stun", statusDur: 0.3 }),
    move("Leaf Storm", "rain", { anim: "raise", range: 840, radius: 330, count: 12, cd: 5.8, dmg: 7, shape: "blade" }),
    move("Root of Fortune", "pull", { anim: "slam", range: 800, minRange: 90, cd: 4, dmg: 12, status: "stun", statusDur: 0.35 }),
    move("Green Thumb", "heal", { anim: "raise", range: 2000, cd: 18, dmg: 0, heal: 80, below: 0.58, wind: 0.5 }),
    move("Shamrock Spiral", "projectile", { anim: "spin", range: 760, cd: 3, dmg: 9, count: 3, spread: 0.3, speed: 680, size: 18, shape: "orb" }),
  ] },
  { name: "Coin and dice", moves: [
    move("Coin Flip", "projectile", { anim: "jab", range: 820, cd: 2.2, dmg: 13, speed: 900, size: 12, shape: "disc", crit: 0.5 }),
    move("Heads I Win", "burst", { anim: "raise", range: 280, radius: 280, cd: 5, dmg: 15, kb: 460, crit: 0.4 }),
    move("Tails You Lose", "dash", { anim: "lunge", range: 700, dist: 680, cd: 3.3, dmg: 15, kb: 380, status: "slow", statusDur: 0.6 }),
    move("Loaded Luck", "rain", { anim: "raise", range: 800, radius: 300, count: 8, cd: 5.6, dmg: 10, size: 18, shape: "rock", kb: 280 }),
    move("Snake Eyes", "projectile", { anim: "thrust", range: 840, cd: 3, dmg: 11, count: 2, spread: 0.12, speed: 940, size: 14, shape: "rock", status: "blind", statusDur: 0.5 }),
    move("Lucky Seven", "projectile", { anim: "cast", range: 820, cd: 3.4, dmg: 6, count: 7, spread: 0.55, speed: 860, size: 10, shape: "disc", pierce: true }),
    move("Rolling Dice", "projectile", { anim: "slam", range: 720, cd: 3.2, dmg: 13, speed: 560, size: 22, shape: "rock", ground: true, kb: 340 }),
    move("Double Down", "melee", { anim: "slam", range: 160, cd: 1.5, dmg: 20, kb: 440, lift: -200, crit: 0.25 }),
  ] },
  { name: "Horseshoe and charm", moves: [
    move("Horseshoe Hurl", "projectile", { anim: "spin", range: 800, cd: 2.8, dmg: 12, speed: 720, size: 20, shape: "disc", arc: true, kb: 320 }),
    move("Iron Horseshoe", "eruption", { anim: "uppercut", range: 760, radius: 64, count: 5, cd: 5.6, dmg: 12, lift: -720 }),
    move("Wishbone Snap", "melee", { anim: "kick", range: 150, cd: 1.1, dmg: 16, kb: 340, status: "stun", statusDur: 0.2 }),
    move("Rabbit's Foot", "blink", { anim: "uppercut", range: 900, minRange: 80, cd: 2.4, dmg: 14, lift: -520, status: "stun", statusDur: 0.25 }),
    move("Charm Bracelet", "zone", { anim: "cast", range: 600, radius: 230, dur: 4.4, cd: 8.4, dmg: 6, erase: true, status: "slow", statusDur: 0.5 }),
    move("Ladybird Swarm", "rain", { anim: "raise", range: 820, radius: 320, count: 14, cd: 6, dmg: 6, shape: "orb", status: "slow", statusDur: 0.4 }),
    move("Wishing Well", "zone", { anim: "slam", range: 580, radius: 220, dur: 4.6, cd: 8.6, dmg: 6, pullIn: 240 }),
    move("Knock on Wood", "pull", { anim: "raise", range: 860, minRange: 80, cd: 4.4, dmg: 13, status: "stun", statusDur: 0.4 }),
  ] },
  { name: "The top hat", moves: [
    move("Hat Trick", "blink", { anim: "jab", range: 900, minRange: 70, cd: 2.3, dmg: 17, kb: 340 }),
    move("Brim Toss", "projectile", { anim: "spin", range: 780, cd: 2.6, dmg: 12, speed: 700, size: 22, shape: "disc", pierce: true }),
    move("Pulled From the Hat", "burst", { anim: "raise", range: 300, radius: 300, cd: 5.4, dmg: 14, kb: 420, status: "blind", statusDur: 0.5 }),
    move("Tip of the Hat", "beam", { anim: "cast", range: 940, cd: 3.6, dmg: 17, act: 0.3, status: "slow", statusDur: 0.5 }),
    move("Gentleman's Wager", "dash", { anim: "lunge", range: 620, dist: 600, cd: 3.2, dmg: 16, kb: 400, crit: 0.3 }),
    move("Cape Swirl", "burst", { anim: "spin", range: 260, radius: 260, cd: 4.8, dmg: 13, kb: 500, lift: -240 }),
    move("Emerald Curtain", "zone", { anim: "cast", range: 620, radius: 250, dur: 4.6, cd: 8.8, dmg: 5, pullIn: 160, status: "blind", statusDur: 0.5 }),
    move("Dapper Escape", "heal", { anim: "raise", range: 2000, cd: 20, dmg: 0, heal: 95, below: 0.45, wind: 0.55 }),
  ] },
  { name: "Fortune's wheel", moves: [
    move("Spin the Wheel", "burst", { anim: "spin", range: 320, radius: 320, cd: 6, dmg: 15, kb: 520, crit: 0.35 }),
    move("Rainbow's End", "beam", { anim: "thrust", range: 1060, cd: 3.9, dmg: 20, act: 0.34, kb: 420 }),
    move("Pot of Gold", "rain", { anim: "raise", range: 880, radius: 340, count: 14, cd: 6.2, dmg: 7, shape: "disc", kb: 240 }),
    move("Shooting Star Wish", "projectile", { anim: "cast", range: 900, cd: 2.9, dmg: 14, speed: 1000, size: 14, shape: "shard", pierce: true }),
    move("Fate's Favour", "eruption", { anim: "slam", range: 780, radius: 60, count: 7, cd: 5.9, dmg: 11, lift: -740 }),
    move("Turn of Fortune", "pull", { anim: "raise", range: 960, minRange: 80, cd: 4.6, dmg: 14, status: "stun", statusDur: 0.4 }),
    move("Jinx", "zone", { anim: "raise", range: 600, radius: 240, dur: 4.4, cd: 8.6, dmg: 6, status: "poison", statusDur: 1 }),
    move("Bad Luck Bolt", "beam", { anim: "cast", range: 980, cd: 4.2, dmg: 17, act: 0.32, status: "stun", statusDur: 0.3, crit: 0.08 }),
  ] },
];

/** Lucky begins in his base form, then reveals Double or Nothing, Seven Leaves and Jackpot. */
export const LUCKY: FighterDef = {
  id: "vita", boss: "lucky", name: "Lucky", power: "The Luck Sovereign", role: "trickster",
  ability: "The god of fortune, in a green top hat and a long green cape, wielding the Luck Sword. Sixty techniques of clovers, coins, dice and charms, and any one of them can land lucky. Four phases: Base, Double or Nothing, Seven Leaves and Jackpot.",
  color: CLOVER, body: DEEP, outline: GOLD, glow: MINT, hp: 2400, speed: 155,
  moves: LUCKY_DOMAINS.flatMap((domain) => domain.moves),
};

const doubleOrNothing: Move[] = [
  move("Double or Nothing", "melee", { id: "lucky-double-or-nothing", anim: "slam", range: 170, cd: 1.6, dmg: 22, kb: 480, crit: 0.5 }),
  move("Coin Fountain", "rain", { id: "lucky-coin-fountain", anim: "raise", range: 860, cd: 4.8, dmg: 8, count: 16, radius: 330, shape: "disc", crit: 0.3 }),
  move("All In", "dash", { id: "lucky-all-in", anim: "lunge", range: 820, dist: 800, cd: 3, dmg: 20, kb: 500, crit: 0.35 }),
  move("Call the Bluff", "blink", { id: "lucky-call-the-bluff", anim: "kick", range: 900, minRange: 80, cd: 2.2, dmg: 18, lift: -420, status: "stun", statusDur: 0.3 }),
];
const sevenLeaves: Move[] = [
  move("Seven Leaf Crown", "burst", { id: "lucky-seven-leaf-crown", anim: "raise", range: 340, cd: 5.2, dmg: 17, radius: 340, kb: 520, status: "stun", statusDur: 0.35 }),
  move("Clover Gale", "zone", { id: "lucky-clover-gale", anim: "spin", range: 640, cd: 7.2, dmg: 8, radius: 300, dur: 4.8, pullIn: 320, status: "slow", statusDur: 0.8 }),
  move("Leaf Blade Rain", "rain", { id: "lucky-leaf-blade-rain", anim: "raise", range: 880, cd: 5, dmg: 9, count: 18, radius: 340, shape: "blade" }),
  move("Sovereign's Verdure", "heal", { id: "lucky-sovereigns-verdure", anim: "raise", range: 2000, cd: 22, dmg: 0, heal: 120, below: 0.35, wind: 0.65 }),
];
const jackpot: Move[] = [
  move("Jackpot", "rain", { id: "lucky-jackpot", anim: "raise", range: 920, cd: 4.6, dmg: 9, count: 22, radius: 380, shape: "disc", crit: 0.4 }),
  move("Golden Horseshoe", "eruption", { id: "lucky-golden-horseshoe", anim: "slam", range: 800, cd: 5.2, dmg: 13, radius: 70, count: 8, lift: -760 }),
  move("Rainbow Cleave", "beam", { id: "lucky-rainbow-cleave", anim: "thrust", range: 1140, cd: 3.6, dmg: 23, act: 0.34, kb: 480, crit: 0.35 }),
  move("Luck Runs Out", "burst", { id: "lucky-luck-runs-out", anim: "raise", range: 2000, cd: 16, dmg: 26, radius: 2000, world: true, lift: -480, kb: 520, status: "stun", statusDur: 0.4, wind: 0.7, crit: 0.25 }),
];

/** Four phases, with transformations at 75%, 50% and 25% health; every phase makes his luck run hotter. */
export const LUCKY_PHASES: Form[] = [
  { kind: "phase", power: "vita", step: 2, title: "DOUBLE OR NOTHING", blurb: "He tips his hat and flips a coin. Gold coins circle him, and every one of them lands his way.", body: DEEP, glow: GOLD, a: GOLD, b: CREAM, at: 0.75, dmg: 1.12, kb: 1.08, cd: 0.82, speed: 1.14, act: 1.12, dodge: 0.16, moves: doubleOrNothing },
  { kind: "phase", power: "vita", step: 3, title: "SEVEN LEAVES", blurb: "The seven leaves of his sword's handle break loose and turn around him. Luck itself starts to blow like a wind.", body: DEEP, glow: MINT, a: CLOVER, b: MINT, at: 0.5, dmg: 1.22, kb: 1.12, cd: 0.7, speed: 1.22, act: 1.25, dodge: 0.2, regen: 2, moves: sevenLeaves },
  { kind: "phase", power: "vita", step: 4, title: "JACKPOT", blurb: "A golden horseshoe rises behind his hat and the whole arena rains gold. The Luck Sovereign never loses a bet.", body: DEEP, glow: GOLD, a: GOLD, b: RUBY, at: 0.25, dmg: 1.38, kb: 1.24, cd: 0.58, speed: 1.32, act: 1.4, dodge: 0.24, guard: 0.84, moves: jackpot },
];
export const LUCKY_FORM_NAMES = ["Base", "Double or Nothing", "Seven Leaves", "Jackpot"] as const;
export const LUCKY_ROSTER_ID = "secret:lucky";
export const LUCKY_ALL_MOVES = [...LUCKY.moves, ...doubleOrNothing, ...sevenLeaves, ...jackpot];
const CAST_SPEED = { wind: 0.6, rec: 0.6, cd: 0.74 };

const GLYPHS: OwnGlyph[] = ["flower", "star", "ring", "diamond", "heart", "spiral", "crescent", "cube", "orb", "feather"];
const TRAILS: OwnTrail[] = ["sparkle", "ribbon", "dots", "streak", "echo"];
const MOTIONS: OwnMotion[] = ["spin", "steady", "wobble", "pulse"];
const BURSTS: OwnBurst[] = ["fountain", "scatter", "ring", "spiral", "crack"];
const SPARKS: PShape[] = ["leaf", "star", "spark", "ring", "dust", "glyph"];
const ACCENTS = [GOLD, MINT, CREAM, GOLD];
const GOLDEN = new Set([...doubleOrNothing, ...jackpot].map((m) => m.id));

for (const [i, m] of LUCKY_ALL_MOVES.entries()) {
  m.power = "vita";
  m.wind = Math.round(m.wind * CAST_SPEED.wind * 100) / 100;
  m.rec = Math.round(m.rec * CAST_SPEED.rec * 100) / 100;
  m.cd = Math.round(m.cd * CAST_SPEED.cd * 100) / 100;
  const gold = GOLDEN.has(m.id) || /coin|gold|jackpot|pot|horseshoe|dice|seven|wager|double/i.test(m.name);
  designLook(m.id, gold ? GOLD : CLOVER, gold ? CREAM : ACCENTS[i % ACCENTS.length]!, gold ? "star" : SPARKS[i % SPARKS.length]!, {
    kind: m.kind,
    glyph: gold ? (i % 2 ? "ring" : "star") : GLYPHS[i % GLYPHS.length]!,
    trail: TRAILS[(i + 1) % TRAILS.length]!,
    motion: MOTIONS[i % MOTIONS.length]!,
    burst: BURSTS[(i + 2) % BURSTS.length]!,
  });
}

/** A clover of `leaves` heart-shaped leaves around x, y. */
function clover(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, leaves: number, spin: number, fill: string, line: string) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(spin);
  ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(0.8, r * 0.14);
  for (let i = 0; i < leaves; i++) {
    const a = (i * Math.PI * 2) / leaves;
    const lx = Math.cos(a) * r * 0.55, ly = Math.sin(a) * r * 0.55;
    const side = Math.cos(a + Math.PI / 2) * r * 0.2, up = Math.sin(a + Math.PI / 2) * r * 0.2;
    ctx.beginPath(); ctx.arc(lx + side, ly + up, r * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(lx - side, ly - up, r * 0.32, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** A gold coin seen edge-on as it turns. */
function coin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number) {
  ctx.fillStyle = GOLD; ctx.strokeStyle = "hsl(40 80% 34%)";
  ctx.beginPath(); ctx.ellipse(x, y, r * Math.max(0.15, Math.abs(Math.cos(turn))), r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

/**
 * Base: a green top hat with a six leaf clover on its gold band, a long flowing green cape, and the Luck Sword with a
 * seven leaf clover for its handle. Double or Nothing: gold coins orbit him. Seven Leaves: seven clover leaves turn
 * round him. Jackpot: a golden horseshoe behind his hat and a gold-trimmed hat.
 */
export function drawLucky(ctx: CanvasRenderingContext2D, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean, phase = 1) {
  ctx.save();
  ctx.lineWidth = 2 * s; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const accent = phase === 2 || phase === 4 ? GOLD : MINT;
  if (layer === "back") {
    if (phase === 4) {
      // the golden horseshoe rising behind him, open end up
      ctx.strokeStyle = GOLD; ctx.lineWidth = 6 * s;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3);
      ctx.beginPath(); ctx.arc(p.head.x, p.head.y - 4 * s, 30 * s, 0.15 * Math.PI, 0.85 * Math.PI, true); ctx.stroke();
      ctx.fillStyle = "hsl(40 80% 34%)"; ctx.globalAlpha = 1;
      for (let i = 0; i < 7; i++) {
        const a = 0.15 * Math.PI - ((i + 0.5) / 7) * 1.3 * Math.PI;
        ctx.beginPath(); ctx.arc(p.head.x + Math.cos(a) * 30 * s, p.head.y - 4 * s + Math.sin(a) * 30 * s, 1.3 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineWidth = 2 * s;
    }
    // the long green cape, flowing out behind and down past his knees
    const back = -face;
    const flow = Math.sin(t * 2.2) * 6 * s;
    const lowY = Math.max(p.fF.y, p.fB.y) - 6 * s;
    ctx.fillStyle = "hsl(140 56% 24% / 0.95)"; ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(p.neck.x - 9 * s, p.neck.y + 1 * s);
    ctx.quadraticCurveTo(p.hip.x + back * (30 * s + flow), p.hip.y - 10 * s, p.hip.x + back * (44 * s + flow * 1.6), lowY);
    for (let i = 1; i <= 4; i++) {
      const k = i / 4;
      ctx.lineTo(p.hip.x + back * (44 * s + flow * 1.6) * (1 - k) + face * 8 * s * k + Math.sin(t * 5 + i) * 2 * s, lowY + (i % 2 ? -5 : 1) * s);
    }
    ctx.quadraticCurveTo(p.hip.x + face * 10 * s, p.hip.y, p.neck.x + 9 * s, p.neck.y + 1 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // the cape's lining, a gold seam down its inside edge
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(p.neck.x, p.neck.y + 3 * s);
    ctx.quadraticCurveTo(p.hip.x + back * (22 * s + flow), p.hip.y, p.hip.x + back * (34 * s + flow * 1.4), lowY - 4 * s); ctx.stroke();
    ctx.lineWidth = 2 * s;
    if (phase === 2) {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.1 + (i * Math.PI * 2) / 6;
        coin(ctx, p.shoulder.x + Math.cos(a) * 52 * s, p.shoulder.y - 4 * s + Math.sin(a) * 30 * s, 4.5 * s, t * 4 + i);
      }
    } else if (phase === 3) {
      for (let i = 0; i < 7; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 7;
        clover(ctx, p.shoulder.x + Math.cos(a) * 56 * s, p.shoulder.y - 6 * s + Math.sin(a) * 34 * s, 5 * s, 1, a + t * 2, CLOVER, INK);
      }
    }
  } else {
    // head and a sly grin
    ctx.fillStyle = DEEP; ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = phase === 4 ? GOLD : MINT;
    ctx.beginPath(); ctx.ellipse(p.head.x + face * 4.5 * s, p.head.y - 1 * s, 1.8 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    // the other eye winks
    ctx.strokeStyle = phase === 4 ? GOLD : MINT; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(p.head.x - face * 6 * s, p.head.y - 1.4 * s); ctx.lineTo(p.head.x - face * 2.5 * s, p.head.y - 0.6 * s); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.head.x + face * 2.5 * s, p.head.y + 3 * s, 3.4 * s, 0.1 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    ctx.lineWidth = 2 * s;
    // the green top hat with a gold band and a six leaf clover on it
    const brimY = p.head.y - 7 * s;
    ctx.fillStyle = "hsl(138 60% 26%)"; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.ellipse(p.head.x, brimY, 15 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const tilt = face * 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(p.head.x - 9 * s, brimY);
    ctx.lineTo(p.head.x - 8 * s + tilt, brimY - 22 * s);
    ctx.lineTo(p.head.x + 8 * s + tilt, brimY - 22 * s);
    ctx.lineTo(p.head.x + 9 * s, brimY);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = phase === 4 ? GOLD : "hsl(138 60% 32%)";
    ctx.beginPath(); ctx.ellipse(p.head.x + tilt, brimY - 22 * s, 8 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(p.head.x - 8.8 * s + tilt * 0.15, brimY - 7 * s, 17.6 * s, 4 * s);
    clover(ctx, p.head.x + face * 1 * s + tilt * 0.4, brimY - 12 * s, 5.4 * s, 6, t * 0.6, CLOVER, GOLD);
    // the Luck Sword: a seven leaf clover handle in his front hand, the blade running on along the forearm
    const dx = p.hF.x - p.eF.x, dy = p.hF.y - p.eF.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const tipX = p.hF.x + ux * 46 * s, tipY = p.hF.y + uy * 46 * s;
    const nx = -uy, ny = ux;
    ctx.fillStyle = phase === 4 ? CREAM : STEEL; ctx.strokeStyle = phase === 4 ? GOLD : CLOVER;
    ctx.beginPath();
    ctx.moveTo(p.hF.x + ux * 6 * s + nx * 3 * s, p.hF.y + uy * 6 * s + ny * 3 * s);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(p.hF.x + ux * 6 * s - nx * 3 * s, p.hF.y + uy * 6 * s - ny * 3 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // a green fuller down the blade
    ctx.strokeStyle = CLOVER; ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(p.hF.x + ux * 9 * s, p.hF.y + uy * 9 * s); ctx.lineTo(p.hF.x + ux * 36 * s, p.hF.y + uy * 36 * s); ctx.stroke();
    ctx.lineWidth = 2 * s;
    // the grip, back past the hand
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(p.hF.x - ux * 7 * s, p.hF.y - uy * 7 * s); ctx.lineTo(p.hF.x + ux * 3 * s, p.hF.y + uy * 3 * s); ctx.stroke();
    ctx.lineWidth = 2 * s;
    clover(ctx, p.hF.x + ux * 4 * s, p.hF.y + uy * 4 * s, 7 * s, 7, Math.atan2(uy, ux), CLOVER, GOLD);
    if (alive) {
      // a few lucky sparkles drifting round his hat
      ctx.fillStyle = phase === 2 || phase === 4 ? GOLD : MINT;
      for (let i = 0; i < phase + 2; i++) {
        const a = t * 1.3 + (i * Math.PI * 2) / (phase + 2);
        ctx.globalAlpha = 0.4 + 0.6 * Math.sin(t * 4 + i);
        const sx = p.head.x + Math.cos(a) * 24 * s, sy = p.head.y - 18 * s + Math.sin(a) * 10 * s;
        ctx.beginPath(); ctx.moveTo(sx, sy - 2.4 * s); ctx.lineTo(sx + 0.8 * s, sy); ctx.lineTo(sx, sy + 2.4 * s); ctx.lineTo(sx - 0.8 * s, sy); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** Whether a typed riddle answer is his name. */
export function saysLucky(typed: string): boolean {
  return typed.toLowerCase().replace(/[^a-z]/g, "") === "lucky";
}

export const LUCKY_STRINGS: Record<string, string> = {
  "arena.lucky.eyebrow": "Lucky · The Luck Sovereign",
  "arena.lucky.freed": "He tips his hat. Lucky joins your roster.",
  "arena.lucky.won": "Your luck held against his. Lucky tips his hat.",
  "arena.lucky.lost": "Luck was on his side. Lucky flips a coin and waits.",
  "lucky.silence": ".....",
  "lucky.knows": ".....how do you know that name?",
  "lucky.joined": "Something green stirs behind the mask. Lucky, The Luck Sovereign, joins your roster.",
  "lucky.alreadyServes": "Lucky already serves you. You can still face him in a fight.",
  "lucky.fight": "Fight Lucky",
  "lucky.whisperLabel": "Say something to the voice",
  "roster.bossLocked.bodyLucky": "The Emperor's riddles have one wrong answer that is right. It is a name.",
};
