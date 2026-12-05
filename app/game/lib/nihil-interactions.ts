import type { FighterDef } from "./fighters";
import { NIHIL_INK, NIHIL_LIGHT } from "./nihil";
import type { PreFight, PrePose } from "./pre-fight";

/** [opponentLine, nihilReply, optionalCloser (spoken by opponent, or by 2nd Nihil in mirror), opponentPose?, nihilPose?] */
type Ix = readonly [string, string, string?, PrePose?, PrePose?];

export const NIHIL_INTERACTIONS: Record<string, Ix> = {
  // Original 17 fighters
  pyro: ["You're not putting my fire out, whatever you are.", "Every star thought the same. None of them are still burning.", "Then watch me burn brighter!", "flex", "fold"],
  cryo: ["Even the cold freezes around you.", "Cold is only slow motion. I am the stop.", undefined, "fold", "raise"],
  electro: ["Whoa, zero static! You're a walking blackout!", "Lightning needs air to cross. I left none.", undefined, "raise", "beckon"],
  terra: ["Heavy as a dead world. Let's see if you crack.", "Planets are just dust that forgot to scatter.", undefined, "flex", "fold"],
  aero: ["The wind dies ten feet from you. That's a first.", "Nothing breathes beyond the rift.", undefined, "beckon", "fold"],
  hydro: ["You're drinking the whole tide just standing there.", "Oceans boil away when their sun goes dark.", undefined, "beckon", "raise"],
  umbra: ["I walk in shadow, yet you feel deeper than night.", "Shadows still need a lamp. I am what precedes it.", undefined, "fold", "point"],
  lux: ["So it was my light that woke you. I won't dim it.", "Light is a crack in the quiet. I came to seal it.", "Not while I'm still shining!", "raise", "point"],
  gravi: ["My pull bends right off you. What mass are you?", "I am the hollow at the centre of every well.", undefined, "point", "fold"],
  tele: ["I tried blinking behind you and hit a wall of nothing.", "Every shortcut crosses my floor. Mind your step.", undefined, "shrug", "beckon"],
  vita: ["Nothing grows where your shadow falls. That ends here.", "Even the world tree turns to ash when time runs dry.", undefined, "wave", "fold"],
  toxi: ["Can't poison what isn't alive? Bet I can try!", "Rot requires matter. Bring all the venom you like.", undefined, "laugh", "shrug"],
  chrono: ["My clocks stopped the second you stepped through.", "You count seconds. I outlived the concept.", undefined, "point", "raise"],
  magneto: ["No iron, no charge... just pure dead weight.", "Fields collapse when there is nothing left to hold them.", undefined, "flex", "fold"],
  psy: ["I looked into your mind and saw an empty sky.", "Look longer and you will forget your own name.", undefined, "raise", "point"],
  shift: ["Let's see if I can copy a god of nothing!", "Wear my shape if you wish. You will not survive the weight.", undefined, "shrug", "beckon"],
  nova: ["You're the dark between the constellations. I know you.", "Starborn child, your little sparks are overdue.", "I'll light up your whole void!", "offer", "raise"],
  // Quest fighters
  spatio: ["I cut space for a living, and you're already torn.", "You fold paper. I erased the desk.", undefined, "point", "fold"],
  hexizon: ["Whoa, final secret boss energy! Are you even in the code?", "Your little game ends when the screen goes black.", "Not while I've got extra lives!", "raise", "beckon"],
  gamma: ["Geiger counter just flatlined. That's never good.", "Radiation fades to background noise. I am the silence after.", undefined, "flex", "fold"],
  velo: ["Bet I can lap you before you blink!", "Run as fast as you like. There is nowhere left to arrive.", undefined, "beckon", "shrug"],
  portal: ["That rift behind you isn't one of mine.", "You borrow doors. I own the hallway outside reality.", undefined, "beckon", "raise"],
  sono: ["No echo at all. Like shouting into deep space.", "Sound dies in the vacuum. Play your last chord.", undefined, "raise", "fold"],
  paper: ["My folds won't tear, not even for a god.", "Unwritten pages are my favourite kind.", undefined, "bow", "point"],
  crys: ["Every facet reflects nothing when it points at you.", "Clear glass breaks cleanest in the dark.", undefined, "fold", "raise"],
  sand: ["Empires turn to sand. What turns to you?", "The sand itself, once the wind stops.", undefined, "beckon", "fold"],
  pastrift: ["You're what waits past the deepest rift I ever opened.", "You peered through the keyhole once. Now the door is open.", "Then I'll shut it myself!", "point", "raise"],
  merc: ["Liquid silver doesn't rust or break. Try me.", "Even mercury stills when heat leaves the universe.", undefined, "beckon", "fold"],
  alch: ["Lead to gold, matter to nothing... what's your formula?", "No formula. Just subtraction.", undefined, "offer", "shrug"],
  nadir: ["People call me the lowest point. Guess you're lower.", "You are a shadow of a fall. I am the bottomless pit.", undefined, "fold", "point"],
  // New generation
  plasma: ["Superheated plasma vs pure void—let's light it up!", "A bright spark in an endless night. Brief.", undefined, "raise", "fold"],
  flora: ["Even after a wildfire, one seed always comes back.", "Not in soil that no longer exists.", undefined, "wave", "fold"],
  chaos: ["Seven emeralds versus the god of nothing? Best day ever!", "Chaos is still noise. I prefer quiet.", "Too bad—I'm loud!", "beckon", "raise"],
  // Fourth generation
  smoke: ["Try grabbing smoke, big guy. I'm already gone.", "Smoke thins into empty air. You are halfway mine.", undefined, "shrug", "beckon"],
  aurora: ["Northern lights against the pitch black. Pretty match.", "A ribbon of colour over an abyss. It will fade.", undefined, "raise", "fold"],
  glass: ["My mirrors show everything—except you.", "There is nothing behind my eyes to reflect.", undefined, "point", "raise"],
  thread: ["Every fighter has a thread. Yours is already cut.", "You cannot weave what refuses to be bound.", undefined, "beckon", "fold"],
  swarm: ["A thousand wings, and not one of us is backing down!", "A thousand tiny lights go out together.", undefined, "wave", "shrug"],
  rust: ["Everything corrodes eventually. Even gods.", "To rust, a thing must first be made of something.", undefined, "flex", "fold"],
  // Story bosses & Legacy bosses
  antimatter: ["You carry annihilation in your palms. Kin, or thief?", "You erase one particle at a time. I erase the room.", undefined, "fold", "raise"],
  maelstrom: ["No storm bows to a calm sky, least of all yours!", "Every tempest spends itself against the void.", undefined, "beckon", "fold"],
  magmaw: ["The mountain's core will swallow your darkness whole!", "A glowing coal in freezing space. Watch it crust over.", undefined, "flex", "point"],
  everwinter: ["I froze time itself. Even you must slow.", "Frozen clocks still tick in memory. I leave none.", undefined, "raise", "fold"],
  riftmaker: ["The Axiom promised me everything. It never mentioned you.", "The Axiom builds cages. I unmake the bars and the prisoner.", "Then let's see which of us breaks reality first.", "point", "raise"],
  hollow: ["A thousand souls answer my scythe. Yours has none to take.", "You collect husks. I am the empty grave beneath them.", undefined, "beckon", "fold"],
  blacksun: ["I am the eclipse that swallows daylight!", "You only hide the sun for an hour. I remove it.", "Then burn in my corona!", "raise", "point"],
  axiom: ["An unindexed anomaly. You do not belong to my order.", "Your order is chalk on a slate. I am the cloth.", "Then I will rewrite you out of existence.", "fold", "raise"],
  lanternmaw: ["Follow my little light into the deep...", "Your lure is a dying match in my ocean.", undefined, "beckon", "shrug"],
  sporemother: ["The bloom spreads over every ruin in the end.", "Not where there is no ruin left to cling to.", undefined, "raise", "fold"],
  mnemovore: ["I feast on memories. Why is yours completely blank?", "Because nothing came before me, and nothing remains after.", undefined, "point", "beckon"],
  dustmoth: ["Void dust drifts from my wings. You smell like home.", "You wear my ashes and call them wings.", undefined, "raise", "fold"],
  somnarch: ["Close those white eyes and dream forever.", "I do not sleep. I wait.", undefined, "bow", "fold"],
  hush: ["Silence is my kingdom. You trespass here.", "You mute the song. I erase the singer.", undefined, "fold", "point"],
  elderdark: ["I was the dark before the first star woke.", "And I am the dark that outlives the last.", "Then let the older night decide!", "raise", "raise"],
  perihelion: ["Comet fire cuts through the coldest dark!", "A streak across the sky, gone before anyone blinks.", undefined, "point", "fold"],
  asterion: ["The constellations mapped every fate—except yours.", "Stars only connect dots. I am the space between.", undefined, "raise", "beckon"],
  carina: ["From my nebula, new suns are born.", "Then you are only making more for me to unmake.", undefined, "beckon", "raise"],
  vela: ["My pulse keeps the cosmos beating!", "Every heartbeat has a final skip.", undefined, "flex", "point"],
  aeon: ["First Light against the Final Absence. It had to come to this.", "You lit the match that ruined the quiet, Aeon.", "And I will light it again if I must!", "raise", "raise"],
  orogen: ["Tectonic plates crush everything that stands.", "I do not stand on your world.", undefined, "flex", "fold"],
  gnarlroot: ["My roots hold the earth together.", "Pull as hard as you like. The ground is already hollow.", undefined, "raise", "fold"],
  ambrel: ["Amber keeps history intact forever.", "Forever is shorter than you think.", undefined, "beckon", "shrug"],
  coilvast: ["Nothing escapes the coil once it tightens.", "Wrap around emptiness and you only crush yourself.", undefined, "fold", "beckon"],
  anvilheart: ["I forged the weapons that shaped this realm!", "Every blade returns to unshaped nothing.", undefined, "flex", "point"],
  primeva: ["I am the heart of the world. You cannot take it.", "Hearts stop. Worlds cool. I remain.", undefined, "beckon", "raise"],
  carnael: ["The Red Harvest reaps even gods!", "Reap the wind, Carnael. There is nothing here to bleed.", "Then I'll carve something out of you!", "point", "raise"],
  vinculum: ["My chains bound every rebel on the stair.", "Chains need wrists. Try binding the air.", undefined, "beckon", "fold"],
  obolus: ["Every soul pays the tithe to pass.", "I owe nothing to anyone.", undefined, "point", "shrug"],
  campanel: ["Hear the dawn bell—your night is over!", "Ring it loud. It is the last sound this room will hear.", undefined, "raise", "fold"],
  ignifer: ["My stair lamps never go out.", "Watch them flicker.", undefined, "point", "beckon"],
  zenith: ["You crawled out of the rift to challenge the highest point?", "Heights mean nothing when there is no floor beneath them, Zenith.", "Then let the peak break the abyss!", "raise", "raise"],
  pentarch: ["Five ends forged into one crown. Stand aside, void.", "Five endings are still four too many. One is enough.", "Then face all five at once!", "raise", "point"],
  tetrael: ["Four thrones stand as one against the rift.", "Four pillars fall no slower than one.", undefined, "raise", "fold"],
  zenaeon: ["Light and apex fused as one—we will seal your rift!", "Twice the brightness, twice as loud. All the more reason to hush you.", undefined, "raise", "raise"],
  // Mirror & player-created fighters
  nihil: ["Another absence wearing my eyes?", "There is only room for one nothing.", "Then let the lesser void fade.", "fold", "raise"],
  hybrid: ["Two powers fused into one—bet you've never seen this!", "Combine as many sparks as you wish. Zero times anything is still zero.", undefined, "flex", "fold"],
  own: ["I built my own power from scratch. You're not erasing it!", "A brand-new spark, bright and stubborn. Show me what you made.", undefined, "wave", "beckon"],
};

const PREFIX = "nihilIx:";

export function nihilInteractionLine(key: string): string | undefined {
  if (!key.startsWith(PREFIX)) return undefined;
  const rest = key.slice(PREFIX.length);
  const sep = rest.lastIndexOf(":");
  if (sep < 0) return undefined;
  const cast = rest.slice(0, sep);
  const idx = Number(rest.slice(sep + 1));
  const ix = NIHIL_INTERACTIONS[cast];
  if (!ix) return undefined;
  return idx === 0 ? ix[0] : idx === 1 ? ix[1] : idx === 2 ? ix[2] : undefined;
}

/** Builds Nihil's bespoke pre-fight scene against any character (who 0 = opponent, who 1 = Nihil). */
export function nihilPreFight(otherKey: string, otherDef: FighterDef): PreFight {
  const ix = NIHIL_INTERACTIONS[otherKey] ?? NIHIL_INTERACTIONS.own;
  const [l0, l1, l2, p0 = "point", p1 = "fold"] = ix;
  const hasThird = !!l2;
  const t1 = 2.25;
  const t2 = t1 + 2.35;
  const end = hasThird ? t2 + 2.0 : t2;
  return {
    id: `nihil-vs-${otherKey}`,
    pair: [otherKey, "nihil"],
    len: end + 0.55,
    acts: [
      { who: 0, at: 0, pose: p0 },
      { who: 1, at: 0, pose: "idle" },
      { who: 0, at: t1, pose: "idle" },
      { who: 1, at: t1, pose: p1 },
      ...(hasThird ? [{ who: 0 as const, at: t2, pose: "crouch" as PrePose }] : []),
      { who: 0, at: end, pose: "crouch" },
      { who: 1, at: end + 0.1, pose: "crouch" },
    ],
    lines: [
      { who: 0, at: 0.12, until: t1 - 0.05, key: `${PREFIX}${otherKey}:0` },
      { who: 1, at: t1 + 0.08, until: t2 - 0.05, key: `${PREFIX}${otherKey}:1` },
      ...(hasThird ? [{ who: 0 as const, at: t2 + 0.08, until: end + 0.15, key: `${PREFIX}${otherKey}:2` }] : []),
    ],
    bursts: [
      { at: 0.4, who: 0, where: "hand", n: 18, spd: 230, shape: "spark", a: otherDef.glow, b: otherDef.color, grav: 0 },
      { at: t1 + 0.3, who: 1, where: "head", n: 26, spd: 290, shape: "star", a: NIHIL_LIGHT, b: NIHIL_INK, grav: 0, ring: true },
    ],
  };
}