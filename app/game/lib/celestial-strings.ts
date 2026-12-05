// Additional story copy uses the same string-key reader as the original books.
export const CELESTIAL_STRINGS: Record<string, string> = {
  "arena.mode.celestial": "Celestial Mode",
  "roster.bossLocked.bodyTetrael": "Defeat Tetrael in stage 13 of Zenith's chapter to make him playable—no need to defeat Zenith first.",
  "roster.bossLocked.bodyCelestial": "Defeat Carnael to open Celestial Mode, then defeat {{name}} in Chapter {{chapter}} to unlock this god.",
  "title.modes.celestial": "The hidden gods beyond the broken stair.",
  "story.celestial.title": "Celestial Mode",
  "story.books.b7": "Celestial Mode",
  "story.books.b7Locked": "Defeat Carnael to open the way beyond heaven.",
  "arena.winner.celestialComplete": "The four hidden gods are free. Celestial Mode complete!",
  "story.celestial.ending.title": "A Heaven Without Chains",
  "story.celestial.ending.l1": "The fifth direction is not above or below. It is away from the throne.",
  "story.celestial.ending.l2": "Vespera stitches a new sky. Palimpsest writes the names it once erased.",
  "story.celestial.ending.l3": "Thalune releases its ocean, one weightless pearl at a time.",
  "story.celestial.ending.l4": "Meridion lays down the spear. For the first time, the compass asks rather than commands.",
  "story.celestial.ending.l5": "Then let every world choose where it goes.",
  "story.celestial.ending.l6": "Far below, the broken stair lights up. Not for a king. For everyone.",
};
const chapters = [
  {
    title: "The Unstitched Sky", stages: ["A Thread Beyond Heaven", "The Wandering Worlds", "Knots of Starlight", "The Loom's Guardians", "The Last Tether", "Vespera's Orbital Loom"],
    intro: ["When Carnael falls, a seam opens behind the broken stair. Beyond it, whole worlds drift out of place.", "The reaper was not merely a prisoner. Its seal anchored a hidden heaven, and four forgotten gods were bound to it.", "Vespera catches the loose worlds on a needle of comet bone. To reach the others, you must loosen its grip."],
    challenge: ["One loose thread can kill a world. Why should I trust your hands?", "Because a sky held together by a prison was already broken.", "Then stand where my worlds cross. Show me you can survive the knot."],
    outro: ["You did not tear the thread. You gave it room to move.", "Come with us. There are three more chains to break.", "Vespera joins you, and a path unfolds toward a library with no names."],
  },
  {
    title: "The Library of Never", stages: ["The Missing Door", "Margins That Bite", "Discarded Names", "The Inkless Choir", "A Future Crossed Out", "Palimpsest's Final Page"],
    intro: ["Past the loom stands a library of worlds that were forbidden to exist.", "Palimpsest erased the names of the hidden gods so Zenith could never find them. Now it has forgotten its own.", "Blank pages turn without wind. In every margin, a different version of you has already lost."],
    challenge: ["I have written your defeat in every possible margin.", "You left this page blank. That is where we stand.", "Then I will erase the page itself."],
    outro: ["There is a name beneath the ink. Mine. I remember it.", "Keep it. No throne gets to cross it out again.", "Palimpsest joins you. A pearl on the last shelf opens into an ocean overhead."],
  },
  {
    title: "The Ocean Overhead", stages: ["Weightless Shore", "Beads of the Abyss", "The Upside-Down Reef", "A Thousand Atmospheres", "The Closed Shell", "Thalune's Skysea"],
    intro: ["The ocean above heaven has no bottom. Every drop contains the pressure of its deepest trench.", "Thalune kept it closed inside pearls while the hidden gods slept. With Carnael gone, their shells are cracking.", "The pearl-faced guardian braces its glass weights. It would sink the sky rather than let the ocean fall."],
    challenge: ["You freed the seam. Will you bear the sea that follows?", "Not alone. Neither should you.", "Then take the weight of one pearl, and tell me that again."],
    outro: ["The sea is lighter when I stop holding it alone.", "Let it flow. We will find it a shore.", "Thalune joins you. Beyond the water waits the compass that chained all four gods."],
  },
  {
    title: "The Fifth Direction", stages: ["Where North Ends", "The Turning Road", "East Without Dawn", "South of the Stars", "The Compass Guard", "Meridion's Verdict"],
    intro: ["At the edge of the hidden heaven, every path bends toward a single spear.", "Meridion bound the gods to Carnael's seal. It believed that no world could survive without a direction imposed upon it.", "The three freed gods stand behind you. Ahead, four living arrowheads turn as one."],
    challenge: ["A sky without a ruler is a thousand roads to ruin.", "A sky with only one road is another prison.", "Then find a direction my compass cannot command."],
    outro: ["There is a fifth direction. I never saw it because I never let anyone choose.", "Walk it with us, not ahead of us.", "Meridion joins you. The four seals dissolve, and the hidden heaven opens its own roads."],
  },
];
for (const [index, ch] of chapters.entries()) {
  const n = 34 + index;
  CELESTIAL_STRINGS[`story.ch${n}.title`] = ch.title;
  for (const [i, name] of ch.stages.entries()) CELESTIAL_STRINGS[`story.ch${n}.stages.s${i + 1}`] = name;
  for (const part of ["intro", "outro"] as const) for (const [i, text] of ch[part].entries()) CELESTIAL_STRINGS[`story.script.c${n}.${part}.l${i + 1}`] = text;
  for (let stage = 1; stage <= 5; stage++) {
    CELESTIAL_STRINGS[`story.script.c${n}.s${stage}.l1`] = ["The seal still holds. Turn back.", "No mortal crosses this threshold.", "The hidden heaven remembers every wound.", "We guard the last road to our god.", "One more step, and the seal will answer."][stage - 1] ?? "You cannot pass.";
    CELESTIAL_STRINGS[`story.script.c${n}.s${stage}.l2`] = "We came to break the chains, not the world behind them.";
  }
  for (const [i, text] of ch.challenge.entries()) CELESTIAL_STRINGS[`story.script.c${n}.s6.l${i + 1}`] = text;
}