import { useEffect, useRef, useState, type ReactNode } from "react";
import { HiddenWeapon } from "~/game/components/hidden-weapon";
import type { IconType } from "react-icons";
import { PiArrowRightBold, PiBookOpenTextBold, PiCrownSimpleBold, PiFlagBannerBold, PiMapTrifoldBold, PiPlayCircleBold, PiShieldChevronBold, PiSwordBold, PiTreeStructureBold, PiTrophyBold, PiUsersThreeBold } from "react-icons/pi";
import { Text } from "~/game/lib/strings";
import type { StringKey } from "~/game/lib/strings";
import { cn } from "~/lib/utils";
import { DEF_BY_ID, FIGHTERS, type FighterDef } from "~/game/lib/fighters";
import { Button } from "~/components/ui/button";
import { BOSSES } from "~/game/lib/bosses";
import { W, H, newDemo, newGame, step, drawScene, buildBackdrop, type Game } from "~/game/lib/arena-engine";

/** The arena's modes, plus Free World, which opens its own screen. */
export type TitleMode = "story" | "duel" | "ffa" | "teams" | "tournament" | "teamTournament" | "juggernaut" | "free" | "legacy" | "celestial";
type Mode = TitleMode;

const MODE_ORDER: Mode[] = ["story", "duel", "ffa", "teams", "tournament", "teamTournament", "juggernaut", "free", "legacy", "celestial"];
const MODE_NAME_KEYS: Record<Mode, StringKey> = {
  story: "arena.mode.story",
  duel: "arena.mode.duel",
  ffa: "arena.mode.ffa",
  teams: "arena.mode.teams",
  tournament: "arena.mode.tournament",
  teamTournament: "arena.mode.teamTournament",
  juggernaut: "arena.mode.juggernaut",
  free: "free.modeName",
  legacy: "arena.mode.legacy",
  celestial: "arena.mode.celestial",
};
const MODE_DESC_KEYS: Record<Mode, StringKey> = {
  story: "title.modes.story",
  duel: "title.modes.duel",
  ffa: "title.modes.ffa",
  teams: "title.modes.teams",
  tournament: "title.modes.tournament",
  teamTournament: "title.modes.teamTournament",
  juggernaut: "title.modes.juggernaut",
  free: "title.modes.free",
  legacy: "title.modes.legacy",
  celestial: "title.modes.celestial",
};
const MODE_ICONS: Record<Mode, IconType> = {
  story: PiBookOpenTextBold,
  duel: PiSwordBold,
  ffa: PiShieldChevronBold,
  teams: PiUsersThreeBold,
  tournament: PiTreeStructureBold,
  teamTournament: PiTrophyBold,
  juggernaut: PiCrownSimpleBold,
  free: PiMapTrifoldBold,
  legacy: PiFlagBannerBold,
  celestial: PiCrownSimpleBold,
};
/** Each mode card's accent, taken from a fighter whose power suits it. */
const MODE_TINT: Record<Mode, FighterDef["id"]> = {
  story: "psy",
  duel: "pyro",
  ffa: "electro",
  teams: "hydro",
  tournament: "lux",
  teamTournament: "terra",
  juggernaut: "umbra",
  free: "flora",
  legacy: "magneto",
  celestial: "crys",
};

/** Who fights behind the title next: Pyro against Hydro first, then random match-ups, now and then a Story boss. */
function nextPair(round: number): FighterDef[] {
  if (round === 0) return [DEF_BY_ID.pyro, DEF_BY_ID.hydro];
  const a = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)];
  if (round % 3 === 2) {
    const bosses = Object.values(BOSSES).filter((b) => b.boss !== "vespera" && b.boss !== "palimpsest" && b.boss !== "thalune" && b.boss !== "meridion");
    return [a, bosses[Math.floor(Math.random() * bosses.length)]];
  }
  let b = a;
  while (b === a) b = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)];
  return [a, b];
}

/** A real, silent fight running behind the title: entrances, combat and the K.O., then the next match-up. */
function AttractFight({ onPair }: { onPair: (pair: FighterDef[]) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pairRef = useRef(onPair);
  pairRef.current = onPair;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const backdrop = buildBackdrop();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let round = 0;
    const start = (): Game => {
      const pair = nextPair(round++);
      pairRef.current(pair);
      return still ? newGame(pair, true) : newDemo(pair);
    };
    let g = start();
    if (still) {
      drawScene(ctx, g, backdrop);
      return;
    }
    let raf = 0;
    let last = performance.now();
    let doneAt = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden) {
        step(g, dt);
        g.sfx.length = 0;
        if (g.over) {
          doneAt += dt;
          if (doneAt > 1.2) { g = start(); doneAt = 0; }
        }
        drawScene(ctx, g, backdrop);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={W} height={H} aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-bottom" />;
}

/** Classic yin-yang swirl, recoloured to the two elements instead of black and white. */
function ElementYinYang({ redColor, blueColor, className }: { redColor: string; blueColor: string; className?: string }) {
  return (
    <svg viewBox="-52 -52 104 104" className={className} role="img" aria-label="Pyro and Hydro's powers in balance">
      <circle r="50" fill={blueColor} />
      <path d="M0,-50 A50,50 0 0 1 0,50 A25,25 0 0 1 0,0 A25,25 0 0 0 0,-50 Z" fill={redColor} />
      <circle cx="0" cy="-25" r="8" fill={blueColor} />
      <circle cx="0" cy="25" r="8" fill={redColor} />
      <circle r="50" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="2" />
    </svg>
  );
}

/** A ring of ticks around the emblem, one per way to fight, turning the other way to the swirl inside. */
function EmblemRing({ className }: { className?: string }) {
  return (
    <svg viewBox="-60 -60 120 120" className={className} aria-hidden="true">
      <circle r="56" fill="none" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="3 6" />
      {MODE_ORDER.map((m, i) => {
        const a = (i / MODE_ORDER.length) * Math.PI * 2;
        const cx = Number((Math.cos(a) * 56).toFixed(2));
        const cy = Number((Math.sin(a) * 56).toFixed(2));
        return (
          <rect
            key={m}
            x={Number((cx - 3).toFixed(2))}
            y={Number((cy - 3).toFixed(2))}
            width="6"
            height="6"
            transform={`rotate(45 ${cx} ${cy})`}
            fill={DEF_BY_ID[MODE_TINT[m]].color}
          />
        );
      })}
    </svg>
  );
}

const INK = "hsl(250 32% 10%)";
const INK_DEEP = "hsl(250 32% 6%)";
const GOLD = "hsl(45 95% 62%)";
const fade = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

/** One side of the "now fighting" banner: the fighter's name over their power, on a slanted plate in their colour. */
function NamePlate({ def, side }: { def?: FighterDef; side: "left" | "right" }) {
  if (!def) return null;
  return (
    <span
      className={cn(
        "flex min-w-0 -skew-x-12 flex-col border-b-2 bg-[hsl(250_32%_8%/0.82)] px-3 py-1 backdrop-blur-sm",
        side === "left" ? "items-end rounded-l-md text-right" : "items-start rounded-r-md text-left",
      )}
      style={{ borderColor: def.color, boxShadow: `inset 0 0 18px ${fade(def.color, 30)}` }}
    >
      <span className="skew-x-12 truncate font-display text-base leading-[1.2] sm:text-lg" style={{ color: def.glow }}>{def.name}</span>
      <span className="hidden skew-x-12 truncate text-xs font-semibold uppercase tracking-[0.1em] text-white/60 sm:block">{def.power}</span>
    </span>
  );
}

export function TitleScreen({ onPick, music, onReplayIntro, celestial = false }: { celestial?: boolean; onPick: (mode: Mode) => void; music?: ReactNode; onReplayIntro?: () => void }) {
  const pyro = DEF_BY_ID.pyro;
  const hydro = DEF_BY_ID.hydro;
  const [pair, setPair] = useState<FighterDef[]>([pyro, hydro]);
  const left = pair[0] ?? pyro;
  const right = pair[1] ?? hydro;
  const [hot, setHot] = useState<Mode>("story");
  const hotTint = DEF_BY_ID[MODE_TINT[hot]];
  return (
    <div className="relative overflow-hidden rounded-2xl border-4 border-border text-white shadow-[0_8px_0_hsl(250_32%_6%/0.25)]" style={{ backgroundColor: INK_DEEP }} data-title-screen>
      {/* a slanted split behind everything: each half lit by the fighter on that side */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-[background-image] duration-500" style={{ backgroundImage: `linear-gradient(115deg, ${fade(left.color, 38)} 0%, transparent 46%, transparent 54%, ${fade(right.color, 38)} 100%)` }} />
      <div aria-hidden="true" className="title-scanlines pointer-events-none absolute inset-0 opacity-30" />
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 top-0 h-full w-24 -skew-x-12 opacity-60" style={{ backgroundColor: fade(GOLD, 18) }} />

      <div className="relative grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8 lg:p-8">
        {/* left: the stacked title and an arcade-style mode list */}
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-1">
          <div className="flex items-center gap-3">
            <div className="relative h-14 w-14 shrink-0">
              <EmblemRing className="absolute inset-0 h-full w-full motion-safe:animate-[spin_40s_linear_infinite_reverse]" />
              <ElementYinYang redColor={pyro.color} blueColor={hydro.color} className="absolute inset-2 h-10 w-10 motion-safe:animate-[spin_18s_linear_infinite]" />
            </div>
            <Text id="title.eyebrow" as="p" className="min-w-0 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: GOLD }} />
          </div>
          <h1
            className="title-sheen -skew-x-6 bg-clip-text font-display text-6xl uppercase leading-[0.9] tracking-[-0.04em] text-transparent [filter:drop-shadow(5px_5px_0_hsl(250_32%_3%))] sm:text-7xl xl:text-8xl"
            style={{ backgroundImage: `linear-gradient(105deg, transparent 42%, rgb(255 255 255 / 0.9) 50%, transparent 58%), linear-gradient(180deg, ${pyro.glow}, ${pyro.color} 48%, ${hydro.color} 52%, ${hydro.glow})` }}
          >
            <Text id="common.appName" />
          </h1>
          <Text id="title.tagline" as="p" className="max-w-prose text-base text-white/80" />

          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-2 w-2 rotate-45" style={{ backgroundColor: GOLD }} />
            <Text id="title.cta" as="p" className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80" />
            <span aria-hidden="true" className="h-px flex-1 bg-white/20" />
          </div>
          <ul className="flex flex-col gap-1.5" data-title-modes>
            {MODE_ORDER.filter((m) => m !== "celestial" || celestial).map((m, i) => {
              const Icon = MODE_ICONS[m];
              const tint = DEF_BY_ID[MODE_TINT[m]];
              const on = hot === m;
              return (
                <li key={m}>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => onPick(m)}
                    onMouseEnter={() => setHot(m)}
                    onFocus={() => setHot(m)}
                    style={{ ["--tint" as string]: tint.color, ["--tint-glow" as string]: tint.glow }}
                    className={cn(
                      "group relative grid w-full -skew-x-12 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 border-l-4 px-4 py-2 text-left transition-[background-color,border-color,transform] duration-150 ease-out",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-glow)]",
                      on ? "translate-x-2 border-[var(--tint)] bg-[color-mix(in_srgb,var(--tint)_32%,hsl(250_30%_10%))]" : "border-white/10 bg-[hsl(250_30%_12%/0.75)]",
                    )}
                  >
                    <span className="skew-x-12 font-display text-sm tabular-nums" style={{ color: on ? tint.glow : "rgb(255 255 255 / 0.4)" }}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex min-w-0 skew-x-12 items-center gap-2">
                      <Icon className="h-5 w-5 shrink-0" style={{ color: tint.glow }} aria-hidden="true" />
                      <Text id={MODE_NAME_KEYS[m]} as="span" className="truncate font-display text-lg uppercase tracking-wide text-white" />
                    </span>
                    <PiArrowRightBold aria-hidden="true" className={cn("h-4 w-4 skew-x-12 transition-opacity", on ? "opacity-100" : "opacity-0")} style={{ color: tint.glow }} />
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* right: the live fight on a broadcast monitor, with the highlighted mode explained under it */}
        <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <div className="relative overflow-hidden rounded-xl border-2 shadow-[8px_8px_0_hsl(250_32%_3%)]" style={{ borderColor: GOLD }} data-title-hero>
            <div className="relative aspect-[16/10] w-full">
              <AttractFight onPair={setPair} />
              <div aria-hidden="true" className="title-scanlines absolute inset-0 opacity-50" />
              <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(ellipse 85% 80% at 50% 50%, transparent 60%, hsl(250 32% 4% / 0.7) 100%)" }} />
              <HiddenWeapon weapon="katana" className="absolute left-3 top-3" />
              {music && <div className="absolute right-3 top-3 z-10 rounded-full bg-card/90 px-2 py-1 text-foreground shadow-sm">{music}</div>}
              <p className="absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-[hsl(250_32%_6%/0.8)] px-3 py-1 text-xs text-white/90">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[hsl(0_85%_60%)] motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[hsl(0_85%_60%)]" />
                </span>
                <Text id="title.nowFighting" as="span" className="font-semibold uppercase tracking-[0.12em]" />
              </p>
              {onReplayIntro && (
                <Button
                  variant="ghost"
                  type="button"
                  onClick={onReplayIntro}
                  className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[hsl(250_32%_6%/0.82)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-white/90 transition-colors hover:bg-[hsl(250_32%_14%/0.95)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <PiPlayCircleBold className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay intro</span>
                </Button>
              )}
            </div>
            <div className="flex min-w-0 items-center justify-center border-t-2 bg-[hsl(250_32%_6%)] px-2 py-2" style={{ borderColor: GOLD }} data-title-versus>
              <NamePlate def={left} side="left" />
              <span className="relative z-10 -mx-1.5 flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-md border-2" style={{ borderColor: GOLD, backgroundImage: `linear-gradient(135deg, ${left.color}, ${right.color})` }}>
                <Text id="title.versus" as="span" className="-rotate-45 font-display text-sm uppercase text-white" />
              </span>
              <NamePlate def={right} side="right" />
            </div>
          </div>
          <div className="relative hidden overflow-hidden rounded-xl border-2 border-white/10 bg-[hsl(250_30%_12%/0.85)] p-4 lg:block" aria-live="polite">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 transition-colors" style={{ backgroundColor: hotTint.color }} />
            <Text id={MODE_NAME_KEYS[hot]} as="p" className="font-display text-2xl uppercase" style={{ color: hotTint.glow }} />
            <Text id={MODE_DESC_KEYS[hot]} as="p" className="mt-1 text-sm text-white/75" />
          </div>
        </div>
      </div>

      {/* the roster scrolling past along the bottom */}
      <div aria-hidden="true" className="relative overflow-hidden border-t-2 py-3 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]" style={{ borderColor: fade(GOLD, 40), backgroundColor: INK }}>
        <div className="title-marquee flex w-max">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex shrink-0">
              {FIGHTERS.map((f) => (
                <span key={f.id} className="flex items-center gap-2 px-5 whitespace-nowrap">
                  <span className="h-2 w-2 rotate-45" style={{ backgroundColor: f.color, boxShadow: `0 0 8px ${f.glow}` }} />
                  <span className="font-display text-sm" style={{ color: f.glow }}>{f.name}</span>
                  <span className="text-xs uppercase tracking-[0.1em] text-white/50">{f.power}</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
