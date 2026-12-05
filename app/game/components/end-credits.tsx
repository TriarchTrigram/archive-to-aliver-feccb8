// The end credits after Zenith falls in Book 5: ten pictures from after the fight play one after another while the
// credits roll beside them (below them on a phone), then "The End". Skippable at any point; Escape skips too.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Text, useString } from "~/game/lib/strings";
import type { StringKey } from "~/game/lib/strings";
import { Button } from "~/components/ui/button";
import { W, H } from "~/game/lib/arena-engine";
import { FIGHTERS } from "~/game/lib/fighters";
import { CHAPTERS, chaptersOf, playerSide, storyBoss, type Pair } from "~/game/lib/story";
import { CREDIT_PANEL_COUNT, PANEL_SEC, drawCreditPanel, startCreditPanel, type CreditRun } from "~/game/lib/end-credits";

/** How long each picture takes to come up out of black, and to go back down, in seconds. */
const FADE = 0.7;
const TOTAL = CREDIT_PANEL_COUNT * PANEL_SEC;
/** Story's five books, in order. */
const STORY_BOOKS = [0, 1, 2, 3, 4];

function RollSection({ title, names, children }: { title: StringKey; names?: string[]; children?: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3">
      <Text id={title} as="h3" className="text-xs font-extrabold uppercase tracking-[0.15em] text-white/75" />
      {names && (
        <ul className="flex flex-col items-center gap-1.5">
          {names.map((n) => (
            <li key={n} className="font-display text-xl text-white">{n}</li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}

export function EndCredits({ pair, onDone }: { pair: Pair; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const [ended, setEnded] = useState(false);
  const [reduce, setReduce] = useState(false);
  const aria = useString("story.credits.aria");
  const picturesLabel = useString("story.credits.pictures");

  const starring = useMemo(() => playerSide(pair).map((f) => f.name), [pair]);
  const fighters = useMemo(() => FIGHTERS.map((f) => f.name), []);
  // every boss of each Story book, in the order they are fought
  const gods = useMemo(
    () =>
      STORY_BOOKS.map((b) => ({
        book: b,
        names: [...new Set(chaptersOf(b).flatMap((ch) => CHAPTERS[ch].stages.flatMap((s) => (s.boss ? [storyBoss(s.boss).name] : []))))],
      })),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduce(still);
    const runs = new Map<number, CreditRun | null>();
    const runFor = (i: number) => {
      if (!runs.has(i)) runs.set(i, startCreditPanel(i));
      return runs.get(i) ?? null;
    };
    const start = performance.now();
    let raf = 0;
    let over = false;
    const loop = (now: number) => {
      const time = (now - start) / 1000;
      const i = Math.min(CREDIT_PANEL_COUNT - 1, Math.floor(time / PANEL_SEC));
      const local = time - i * PANEL_SEC;
      for (const k of runs.keys()) if (k < i) runs.delete(k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "hsl(250 35% 4%)";
      ctx.fillRect(0, 0, W, H);
      const run = runFor(i);
      if (run) {
        // a slow push in on each picture
        const z = still ? 1 : 1 + 0.05 * Math.min(1, local / PANEL_SEC);
        ctx.setTransform(z, 0, 0, z, (W / 2) * (1 - z), (H / 2) * (1 - z));
        drawCreditPanel(ctx, run, still ? 1.5 : local);
      }
      // a dip to black between pictures; the last one holds
      const fadeIn = local < FADE ? 1 - local / FADE : 0;
      const fadeOut = i < CREDIT_PANEL_COUNT - 1 && local > PANEL_SEC - FADE ? (local - (PANEL_SEC - FADE)) / FADE : 0;
      const dark = still ? 0 : Math.max(fadeIn, fadeOut);
      if (dark > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `hsl(250 35% 4% / ${dark})`;
        ctx.fillRect(0, 0, W, H);
      }
      // the roll climbs from below the box to above it over the whole run
      const box = boxRef.current, roll = rollRef.current;
      if (box && roll && !still) {
        const k = Math.min(1, time / TOTAL);
        roll.style.transform = `translate3d(0, ${box.clientHeight - k * (box.clientHeight + roll.scrollHeight)}px, 0)`;
      }
      if (!over && time >= TOTAL) {
        over = true;
        setEnded(true);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", key);
    };
  }, [onDone]);

  useEffect(() => {
    if (ended) continueRef.current?.focus();
  }, [ended]);

  return (
    <div role="dialog" aria-modal="true" aria-label={aria} className="fixed inset-0 z-50 flex flex-col bg-black text-white" data-end-credits>
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
        <Text id="story.credits.eyebrow" className="text-xs font-extrabold uppercase tracking-[0.15em] text-white/80" />
        {!ended && (
          <Button variant="secondary" size="sm" onClick={onDone}>
            <Text id="story.credits.skip" />
          </Button>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 sm:px-8 sm:pb-8 md:flex-row md:items-center md:gap-10">
        <div className="flex min-w-0 justify-center md:flex-[3]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            role="img"
            aria-label={picturesLabel}
            className="block h-auto max-h-[62dvh] w-auto max-w-full rounded-xl border border-white/15 md:max-h-[78dvh]"
          />
        </div>
        <div
          ref={boxRef}
          className={reduce ? "min-h-40 flex-1 overflow-y-auto md:max-h-full md:flex-[2]" : "relative min-h-40 flex-1 overflow-hidden md:h-full md:flex-[2]"}
          style={reduce ? undefined : { maskImage: "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)" }}
        >
          <div ref={rollRef} className={reduce ? "flex flex-col items-center gap-12 py-6 text-center" : "absolute inset-x-0 top-0 flex flex-col items-center gap-12 py-6 text-center will-change-transform"}>
            <Text id="common.appName" as="h2" className="text-balance font-display text-4xl tracking-[-0.02em] text-white" />
            <RollSection title="story.credits.starring" names={starring}>
              <Text id="story.credits.andYou" as="p" className="font-display text-xl text-white" />
            </RollSection>
            <RollSection title="story.credits.fighters" names={fighters} />
            <RollSection title="story.credits.gods">
              <div className="flex flex-col items-center gap-8">
                {gods.map(({ book, names }) => (
                  <div key={book} className="flex flex-col items-center gap-2">
                    <Text id={`story.books.b${book + 1}`} as="h4" className="text-base font-bold text-white/85" />
                    <ul className="flex flex-col items-center gap-1.5">
                      {names.map((n) => (
                        <li key={n} className="font-display text-xl text-white">{n}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </RollSection>
            <Text id="story.credits.thanks" as="p" className="font-display text-2xl text-white" />
          </div>
        </div>
      </div>
      {ended && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/75 p-6 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
          <Text id="story.credits.theEnd" as="h2" className="font-display text-6xl tracking-[-0.03em] text-white" />
          <Text id="story.credits.thanks" as="p" className="text-lg text-white/90" />
          <Button ref={continueRef} onClick={onDone}>
            <Text id="story.credits.continue" />
          </Button>
        </div>
      )}
    </div>
  );
}
