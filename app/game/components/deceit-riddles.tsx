// The hidden golden key in the arena sky. Clicking it opens Deceit Emperor's riddles; answering all four unlocks him
// (deceit-emperor.ts). Once he serves the player, the key still opens the panel so he can be fought.
// Typing "Lucky" instead of an answer makes the voice fall silent, then ask how you know that name: that unlocks Lucky,
// The Luck Sovereign (lucky.ts), and the panel then offers a fight against him too.
import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { Text, useString } from "~/game/lib/strings";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "~/components/ui/sheet";
import { DECEIT_RIDDLES, solvesRiddle } from "~/game/lib/deceit-emperor";
import { unlockDeceitEmperor, unlockLucky, useDeceitEmperor, useLucky } from "~/game/lib/aegis-unlock";
import { saysLucky } from "~/game/lib/lucky";

const GOLD = "hsl(44 92% 62%)";

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="16" r="5.5" stroke={GOLD} strokeWidth="2.5" />
      <circle cx="10" cy="16" r="1.8" fill={GOLD} />
      <path d="M15.5 16 H28 M24 16 V20 M27.5 16 V19" stroke={GOLD} strokeWidth="2.5" />
    </svg>
  );
}

/** How far the voice has got after hearing Lucky's name: silence, the question, then Lucky joins. */
type LuckyStage = "silence" | "knows" | "joined";
const SILENCE_MS = 1800;
const KNOWS_MS = 2600;

export function DeceitKey({ className, onSolved, onFight, onLucky, onFightLucky }: { className?: string; onSolved: () => void; onFight: () => void; onLucky: () => void; onFightLucky: () => void }) {
  const unlocked = useDeceitEmperor();
  const luckyUnlocked = useLucky();
  const [luckyStage, setLuckyStage] = useState<LuckyStage | null>(null);
  const onLuckyRef = useRef(onLucky);
  onLuckyRef.current = onLucky;
  const whisperLabel = useString("lucky.whisperLabel");
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState<"right" | "wrong" | null>(null);
  const [justSolved, setJustSolved] = useState(false);
  const label = useString("deceit.keyLabel");
  const answerLabel = useString("deceit.answerLabel");
  const placeholder = useString("deceit.answerPlaceholder");
  // the save is read after the page loads, so nothing shows before it is known
  useEffect(() => setReady(true), []);
  // the voice goes quiet, then asks, then Lucky steps out; this keeps going if the panel is closed part-way
  useEffect(() => {
    if (luckyStage === "silence") {
      const id = window.setTimeout(() => setLuckyStage("knows"), SILENCE_MS);
      return () => window.clearTimeout(id);
    }
    if (luckyStage === "knows") {
      const id = window.setTimeout(() => {
        setLuckyStage("joined");
        if (unlockLucky()) onLuckyRef.current();
      }, KNOWS_MS);
      return () => window.clearTimeout(id);
    }
  }, [luckyStage]);

  const answer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (saysLucky(typed) && !luckyUnlocked && luckyStage === null) {
      setTyped("");
      setNote(null);
      setLuckyStage("silence");
      return;
    }
    if (done || !solvesRiddle(step, typed)) {
      setNote("wrong");
      return;
    }
    setTyped("");
    if (step + 1 < DECEIT_RIDDLES.length) {
      setStep(step + 1);
      setNote("right");
      return;
    }
    setNote(null);
    setJustSolved(true);
    if (unlockDeceitEmperor()) onSolved();
  };

  const riddle = DECEIT_RIDDLES[step]!;
  const done = unlocked || justSolved;
  const answerField = (id: string, label: string) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-3">
        <Input
          id={id}
          value={typed}
          onChange={(e) => { setTyped(e.target.value); if (note === "wrong") setNote(null); }}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
        />
        <Button type="submit" disabled={typed.trim() === ""}>
          <Text id="deceit.submit" />
        </Button>
      </div>
    </div>
  );
  return (
    <>
      {ready && (
        <button
          type="button"
          aria-label={label}
          title={label}
          data-deceit-key
          onClick={() => setOpen(true)}
          className={cn("z-20 h-7 w-7 rounded-sm opacity-30 transition-[opacity,transform] duration-150 hover:rotate-12 hover:opacity-90 focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[hsl(44_92%_62%)]", className)}
        >
          <KeyIcon className="h-full w-full drop-shadow-[0_0_4px_hsl(44_92%_62%/0.7)] motion-safe:animate-pulse" />
        </button>
      )}
      <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setNote(null); if (luckyStage === "joined") setLuckyStage(null); } }}>
        <SheetContent side="right" className="w-full sm:max-w-md" data-deceit-riddles>
          <SheetHeader>
            <SheetTitle className="font-display text-xl">
              <Text id="deceit.title" />
            </SheetTitle>
            <SheetDescription>
              <Text id="deceit.intro" />
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="gap-6">
            {luckyStage ? (
              <section className="flex flex-col gap-4" data-lucky-voice aria-live="polite">
                <Text key={luckyStage === "silence" ? "silence" : "knows"} id={luckyStage === "silence" ? "lucky.silence" : "lucky.knows"} as="p" role="status" className="max-w-prose font-display text-2xl text-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300" />
                {luckyStage === "joined" && (
                  <>
                    <Text id="lucky.joined" as="p" className="max-w-prose text-base text-foreground-secondary" />
                    <Button type="button" className="self-start" onClick={() => { setOpen(false); setLuckyStage(null); onFightLucky(); }}>
                      <Text id="lucky.fight" />
                    </Button>
                  </>
                )}
              </section>
            ) : done ? (
              <section className="flex flex-col gap-4">
                <Text id={justSolved ? "deceit.solved" : "deceit.alreadyServes"} as="p" role="status" className="font-display text-lg text-foreground" />
                <Button type="button" className="self-start" onClick={() => { setOpen(false); onFight(); }}>
                  <Text id="deceit.fight" />
                </Button>
                {!luckyUnlocked && (
                  <form onSubmit={answer} className="flex flex-col gap-4">
                    {answerField("deceit-whisper", whisperLabel)}
                    {note === "wrong" && <Text id="deceit.wrong" as="p" role="alert" className="text-sm font-bold text-error" />}
                  </form>
                )}
              </section>
            ) : (
              <form onSubmit={answer} className="flex flex-col gap-4">
                <Text id="deceit.progress" vars={{ n: step + 1, total: DECEIT_RIDDLES.length }} as="p" className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground tabular-nums" />
                <Text id={riddle.q} as="p" className="max-w-prose font-display text-lg text-foreground" />
                {answerField("deceit-answer", answerLabel)}
                {note === "wrong" && <Text id="deceit.wrong" as="p" role="alert" className="text-sm font-bold text-error" />}
                {note === "right" && <Text id="deceit.right" as="p" role="status" className="text-sm font-bold text-foreground" />}
              </form>
            )}
            {luckyUnlocked && luckyStage === null && (
              <section className="flex flex-col gap-3 border-t-2 border-border-subtle pt-6" data-lucky-fight>
                <Text id="lucky.alreadyServes" as="p" className="text-sm text-foreground-secondary" />
                <Button type="button" variant="outline" className="self-start" onClick={() => { setOpen(false); onFightLucky(); }}>
                  <Text id="lucky.fight" />
                </Button>
              </section>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
