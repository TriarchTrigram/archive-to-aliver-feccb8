// Bespoke move visuals for all 7 Advanced Generation fighters (blaze, rime, volt, tide, quake, gale, eclipse).
// Uses designLook() from move-looks.ts so every ability has its own colours, glyph, trail, motion and burst.
import { designLook, type OwnDraw, type PShape } from "./move-looks";

type Row = [id: string, kind: string, a: string, b: string, p: PShape, d: Omit<OwnDraw, "kind">];

const ROWS: Row[] = [
  // ---------- Blaze (Advanced Pyrokinesis: black-red hellfire + emerald flame) ----------
  ["hellfire-jab", "melee", "hsl(352 90% 42%)", "hsl(132 100% 60%)", "ember", { glyph: "fang", trail: "streak", motion: "steady", burst: "scatter" }],
  ["rising-inferno", "melee", "hsl(132 95% 48%)", "hsl(352 95% 58%)", "ember", { glyph: "crescent", trail: "ribbon", motion: "pulse", burst: "fountain" }],
  ["greenfire-axe-kick", "melee", "hsl(134 95% 46%)", "hsl(110 100% 78%)", "ember", { glyph: "crescent", trail: "streak", motion: "spin", burst: "crack" }],
  ["black-flame-volley", "projectile", "hsl(352 88% 36%)", "hsl(132 100% 58%)", "ember", { glyph: "orb", trail: "sparkle", motion: "pulse", burst: "scatter" }],
  ["hellfire-chains", "pull", "hsl(350 90% 40%)", "hsl(132 95% 58%)", "ember", { glyph: "ring", trail: "dots", motion: "spin", burst: "ring" }],
  ["flame-step", "blink", "hsl(132 96% 48%)", "hsl(352 95% 56%)", "ember", { glyph: "star", trail: "echo", motion: "spin", burst: "ring" }],
  ["wildfire-flight", "dash", "hsl(352 92% 44%)", "hsl(132 100% 62%)", "ember", { glyph: "arrow", trail: "ribbon", motion: "pulse", burst: "fountain" }],
  ["fire-lance", "beam", "hsl(132 95% 50%)", "hsl(352 95% 56%)", "ember", { glyph: "arrow", trail: "streak", motion: "pulse", burst: "crack" }],
  ["emerald-pyre", "eruption", "hsl(134 96% 46%)", "hsl(352 92% 56%)", "ember", { glyph: "diamond", trail: "sparkle", motion: "pulse", burst: "fountain" }],
  ["black-sun-nova", "burst", "hsl(352 88% 34%)", "hsl(132 100% 62%)", "ember", { glyph: "star", trail: "ribbon", motion: "spin", burst: "ring" }],

  // ---------- Rime (Advanced Cryokinesis: royal glacier blue + diamond frost) ----------
  ["glacier-blade", "melee", "hsl(198 86% 56%)", "hsl(184 100% 92%)", "shard", { glyph: "diamond", trail: "streak", motion: "steady", burst: "crack" }],
  ["frost-launcher", "melee", "hsl(202 88% 58%)", "hsl(186 100% 94%)", "flake", { glyph: "crescent", trail: "sparkle", motion: "pulse", burst: "fountain" }],
  ["icicle-storm", "projectile", "hsl(196 86% 62%)", "hsl(184 100% 94%)", "shard", { glyph: "arrow", trail: "sparkle", motion: "steady", burst: "scatter" }],
  ["rime-skate", "dash", "hsl(194 90% 62%)", "hsl(182 100% 94%)", "flake", { glyph: "diamond", trail: "ribbon", motion: "steady", burst: "ring" }],
  ["permafrost", "zone", "hsl(204 82% 52%)", "hsl(186 100% 90%)", "flake", { glyph: "hex", trail: "sparkle", motion: "spin", burst: "crack" }],
  ["frozen-spire", "eruption", "hsl(198 86% 56%)", "hsl(184 100% 94%)", "shard", { glyph: "diamond", trail: "streak", motion: "steady", burst: "crack" }],
  ["hailfall", "rain", "hsl(200 84% 64%)", "hsl(185 100% 95%)", "shard", { glyph: "hex", trail: "dots", motion: "spin", burst: "scatter" }],
  ["absolute-zero", "burst", "hsl(196 92% 62%)", "hsl(180 100% 96%)", "flake", { glyph: "star", trail: "sparkle", motion: "spin", burst: "ring" }],

  // ---------- Volt (Advanced Electrokinesis: high-voltage gold + plasma cyan) ----------
  ["volt-flurry", "melee", "hsl(52 100% 54%)", "hsl(196 100% 76%)", "spark", { glyph: "arrow", trail: "streak", motion: "wobble", burst: "scatter" }],
  ["thunder-uppercut", "melee", "hsl(50 100% 56%)", "hsl(198 100% 80%)", "spark", { glyph: "crescent", trail: "echo", motion: "pulse", burst: "fountain" }],
  ["rail-shot", "projectile", "hsl(196 100% 62%)", "hsl(52 100% 72%)", "spark", { glyph: "arrow", trail: "streak", motion: "steady", burst: "crack" }],
  ["lightning-ride", "blink", "hsl(52 100% 56%)", "hsl(198 100% 78%)", "spark", { glyph: "star", trail: "echo", motion: "spin", burst: "ring" }],
  ["arc-beam", "beam", "hsl(196 100% 60%)", "hsl(52 100% 74%)", "spark", { glyph: "diamond", trail: "sparkle", motion: "wobble", burst: "crack" }],
  ["storm-call", "rain", "hsl(52 100% 56%)", "hsl(198 100% 82%)", "spark", { glyph: "arrow", trail: "streak", motion: "wobble", burst: "crack" }],
  ["overload", "burst", "hsl(52 100% 54%)", "hsl(196 100% 78%)", "spark", { glyph: "star", trail: "ribbon", motion: "pulse", burst: "ring" }],
  ["static-field", "zone", "hsl(196 95% 56%)", "hsl(52 100% 74%)", "spark", { glyph: "ring", trail: "dots", motion: "spin", burst: "ring" }],

  // ---------- Tide (Advanced Hydrokinesis: deep ocean sapphire + seafoam teal) ----------
  // Note: "water-whip" already has a shared hand-drawn look in move-looks.ts; Tide's charge & impact layer on top of it.
  ["geyser-kick", "melee", "hsl(204 88% 50%)", "hsl(174 95% 76%)", "drop", { glyph: "drop", trail: "ribbon", motion: "pulse", burst: "fountain" }],
  ["tidal-wall", "projectile", "hsl(208 86% 48%)", "hsl(176 92% 76%)", "drop", { glyph: "crescent", trail: "ribbon", motion: "wobble", burst: "fountain" }],
  ["riptide", "pull", "hsl(206 84% 48%)", "hsl(176 94% 74%)", "drop", { glyph: "spiral", trail: "ribbon", motion: "spin", burst: "spiral" }],
  ["whirlpool", "zone", "hsl(208 86% 46%)", "hsl(174 96% 74%)", "drop", { glyph: "spiral", trail: "dots", motion: "spin", burst: "spiral" }],
  ["waterspout", "eruption", "hsl(204 88% 50%)", "hsl(176 94% 78%)", "drop", { glyph: "drop", trail: "ribbon", motion: "spin", burst: "fountain" }],
  ["spring-water", "heal", "hsl(176 86% 52%)", "hsl(186 100% 88%)", "drop", { glyph: "heart", trail: "sparkle", motion: "pulse", burst: "ring" }],
  ["tsunami-burst", "burst", "hsl(208 88% 48%)", "hsl(176 95% 78%)", "drop", { glyph: "spiral", trail: "ribbon", motion: "spin", burst: "ring" }],

  // ---------- Quake (Advanced Geokinesis: granite umber + molten tectonic amber) ----------
  ["stone-gauntlet", "melee", "hsl(28 56% 40%)", "hsl(38 96% 64%)", "chunk", { glyph: "cube", trail: "dots", motion: "steady", burst: "crack" }],
  ["tectonic-launch", "melee", "hsl(26 62% 42%)", "hsl(38 100% 66%)", "chunk", { glyph: "diamond", trail: "streak", motion: "pulse", burst: "crack" }],
  ["boulder-toss", "projectile", "hsl(28 48% 38%)", "hsl(38 95% 64%)", "chunk", { glyph: "cube", trail: "dots", motion: "spin", burst: "crack" }],
  ["fault-line", "eruption", "hsl(24 70% 42%)", "hsl(40 100% 66%)", "chunk", { glyph: "fang", trail: "streak", motion: "steady", burst: "crack" }],
  ["landslide", "rain", "hsl(28 52% 38%)", "hsl(38 92% 62%)", "chunk", { glyph: "cube", trail: "dots", motion: "spin", burst: "scatter" }],
  ["shoulder-quake", "dash", "hsl(26 58% 40%)", "hsl(38 98% 66%)", "chunk", { glyph: "arrow", trail: "streak", motion: "steady", burst: "crack" }],
  ["bedrock", "heal", "hsl(32 62% 46%)", "hsl(42 100% 72%)", "chunk", { glyph: "hex", trail: "sparkle", motion: "pulse", burst: "ring" }],
  ["epicenter", "burst", "hsl(24 72% 42%)", "hsl(40 100% 68%)", "chunk", { glyph: "ring", trail: "dots", motion: "pulse", burst: "crack" }],

  // ---------- Gale (Advanced Aerokinesis: sky jade + razor cloud-silver) ----------
  ["wind-palm", "melee", "hsl(160 58% 60%)", "hsl(172 90% 90%)", "dust", { glyph: "feather", trail: "ribbon", motion: "steady", burst: "scatter" }],
  ["updraft-kick", "melee", "hsl(162 62% 62%)", "hsl(174 95% 92%)", "dust", { glyph: "crescent", trail: "ribbon", motion: "spin", burst: "fountain" }],
  ["sky-blades", "projectile", "hsl(164 64% 62%)", "hsl(174 100% 92%)", "dust", { glyph: "crescent", trail: "streak", motion: "spin", burst: "scatter" }],
  ["hawk-dive", "blink", "hsl(160 62% 58%)", "hsl(172 95% 90%)", "dust", { glyph: "feather", trail: "echo", motion: "steady", burst: "ring" }],
  ["cyclone", "zone", "hsl(162 60% 58%)", "hsl(174 95% 90%)", "dust", { glyph: "spiral", trail: "ribbon", motion: "spin", burst: "spiral" }],
  ["jetstream", "dash", "hsl(164 66% 62%)", "hsl(176 100% 92%)", "dust", { glyph: "arrow", trail: "ribbon", motion: "steady", burst: "ring" }],
  ["downburst", "rain", "hsl(160 58% 60%)", "hsl(172 92% 90%)", "dust", { glyph: "feather", trail: "streak", motion: "wobble", burst: "scatter" }],
  ["eye-of-the-storm", "burst", "hsl(162 66% 60%)", "hsl(176 100% 94%)", "dust", { glyph: "spiral", trail: "ribbon", motion: "spin", burst: "spiral" }],

  // ---------- Eclipse (Light and Shadow: deep void violet + blazing solar gold) ----------
  // Note: "total-eclipse" already has a shared hand-drawn look in move-looks.ts; Eclipse's charge & impact layer on top of it.
  ["umbral-strike", "melee", "hsl(268 58% 36%)", "hsl(48 100% 72%)", "star", { glyph: "crescent", trail: "streak", motion: "steady", burst: "scatter" }],
  ["dawn-rise", "melee", "hsl(46 100% 62%)", "hsl(268 72% 48%)", "star", { glyph: "star", trail: "sparkle", motion: "spin", burst: "fountain" }],
  ["twin-orbs", "projectile", "hsl(268 62% 38%)", "hsl(48 100% 74%)", "star", { glyph: "orb", trail: "ribbon", motion: "spin", burst: "ring" }],
  ["shadow-slip", "blink", "hsl(268 60% 34%)", "hsl(48 100% 72%)", "star", { glyph: "crescent", trail: "echo", motion: "spin", burst: "ring" }],
  ["corona-ray", "beam", "hsl(46 100% 64%)", "hsl(268 70% 44%)", "star", { glyph: "ring", trail: "sparkle", motion: "pulse", burst: "ring" }],
  ["night-tether", "pull", "hsl(268 64% 36%)", "hsl(48 100% 72%)", "star", { glyph: "eye", trail: "dots", motion: "pulse", burst: "spiral" }],
  ["penumbra", "zone", "hsl(268 60% 34%)", "hsl(48 100% 72%)", "star", { glyph: "ring", trail: "sparkle", motion: "spin", burst: "ring" }],
];

export function registerAdvancedMoveLooks() {
  for (const [id, kind, a, b, p, d] of ROWS) {
    designLook(id, a, b, p, { kind, ...d });
  }
}

registerAdvancedMoveLooks();