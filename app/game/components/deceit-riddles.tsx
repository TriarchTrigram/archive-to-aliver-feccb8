// The hidden golden key in the arena sky. Clicking it opens Deceit Emperor's riddles; answering all four unlocks him
// (deceit-emperor.ts). Once he serves the player, the key still opens the panel so he can be fought.
import { useEffect, useState } from "react";
import { cn } from "~/lib/utils";
import { Text, useString } from "~/game/lib/strings";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "~/components/ui/sheet";
import { DECEIT_RIDDLES, solvesRiddle } from "~/game/lib/deceit-emperor";
import { unlockDeceitEmperor, useDeceitEmperor } from "~/game/lib/aegis-unlock";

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

export function DeceitKey({ className, onSolved, onFight }: { className?: string; onSolved: () => void; onFight: () => void }) {
  const unlocked = useDeceitEmperor();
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

  const answer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (!solvesRiddle(step, typed)) {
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
      <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setNote(null); }}>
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
            {done ? (
              <section className="flex flex-col gap-4">
                <Text id={justSolved ? "deceit.solved" : "deceit.alreadyServes"} as="p" role="status" className="font-display text-lg text-foreground" />
                <Button type="button" className="self-start" onClick={() => { setOpen(false); onFight(); }}>
                  <Text id="deceit.fight" />
                </Button>
              </section>
            ) : (
              <form onSubmit={answer} className="flex flex-col gap-4">
                <Text id="deceit.progress" vars={{ n: step + 1, total: DECEIT_RIDDLES.length }} as="p" className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground tabular-nums" />
                <Text id={riddle.q} as="p" className="max-w-prose font-display text-lg text-foreground" />
                <div className="flex flex-col gap-2">
                  <Label htmlFor="deceit-answer">{answerLabel}</Label>
                  <div className="flex gap-3">
                    <Input
                      id="deceit-answer"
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
                {note === "wrong" && <Text id="deceit.wrong" as="p" role="alert" className="text-sm font-bold text-error" />}
                {note === "right" && <Text id="deceit.right" as="p" role="status" className="text-sm font-bold text-foreground" />}
              </form>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
