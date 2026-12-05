import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

/** What set the shield off: a screenshot shortcut, printing, or the window or tab losing focus. */
export type PhotoShieldAttemptKind = "screenshot" | "print" | "focus";

export interface PhotoShieldAttempt {
  kind: PhotoShieldAttemptKind;
  /** When it happened, in milliseconds since the epoch (the viewer's clock). */
  at: number;
}

export interface PhotoShieldLabels {
  /** Shown on the cover and read out by a screen reader. */
  covered: string;
  /** The button that swaps the clear and blurred bands in part-blur mode. */
  switchPart: string;
}

export interface PhotoShieldProps extends Omit<ComponentProps<"div">, "children"> {
  children: ReactNode;
  /** `false` renders the same wrapper with every behaviour off, so a setting can switch it. Default true. */
  active?: boolean;
  /** How the pictures are covered: blurred (default) or blacked out. */
  cover?: "blur" | "blackout";
  /** Cover while the window or tab is not in focus. Default true. */
  coverOnFocusLoss?: boolean;
  /** The least time the cover stays after a shortcut or a print, in milliseconds; it then lifts on the viewer's next pointer move or key press. Default 3000. */
  coverMs?: number;
  /** On touch screens, keep alternate bands of the pictures blurred, with a button that swaps them. Default false. */
  partBlur?: boolean;
  /** Called once per attempt. The shield records nothing itself; `"focus"` fires on every tab switch. */
  onAttempt?: (attempt: PhotoShieldAttempt) => void;
  labels?: Partial<PhotoShieldLabels>;
}

const DEFAULT_LABELS: PhotoShieldLabels = {
  covered: "Pictures are hidden for a moment.",
  switchPart: "Show the other part",
};

const DEFAULT_COVER_MS = 3000;
// One attempt often arrives as several events: keydown then keyup, a shortcut then the dialog taking focus.
const SAME_ATTEMPT_MS = 1500;
// Selecting text in a field uses the screenshot modifiers with these keys.
const SELECTION_KEY = /^(Arrow\w+|Home|End)$/;
const BAND_PX = 56;
const BAND_MASK = `repeating-linear-gradient(to bottom, #000 0 ${BAND_PX}px, transparent ${BAND_PX}px ${BAND_PX * 2}px)`;

/** Whether the nearest shield above is covering; null outside one. */
const ShieldContext = createContext<boolean | null>(null);

function join(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

function isField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

function useCovered(listening: boolean, coverOnFocusLoss: boolean, coverMs: number, onAttempt: PhotoShieldProps["onAttempt"]): boolean {
  const [flash, setFlash] = useState(false);
  const [away, setAway] = useState(false);
  const report = useRef(onAttempt);
  report.current = onAttempt;

  useEffect(() => {
    if (!listening) return;
    // When the cover may lift; 0 while no shortcut or print is covering.
    let liftFrom = 0;
    let isAway = false;
    const last: Record<PhotoShieldAttemptKind, number> = { screenshot: 0, print: 0, focus: 0 };

    const attempt = (kind: PhotoShieldAttemptKind) => {
      const at = Date.now();
      const since = kind === "focus" ? Math.max(last.screenshot, last.print, last.focus) : last[kind];
      if (at - since < SAME_ATTEMPT_MS) return;
      last[kind] = at;
      report.current?.({ kind, at });
    };
    const coverBriefly = () => {
      liftFrom = Date.now() + coverMs;
      setFlash(true);
    };
    // A system capture can outlast any timer and sends the page nothing, so the cover waits for the viewer to come back.
    const onActivity = () => {
      if (!liftFrom || Date.now() < liftFrom) return;
      liftFrom = 0;
      setFlash(false);
    };

    const onKey = (event: KeyboardEvent) => {
      // Windows sends PrintScreen on keyup only.
      if (event.key === "PrintScreen") {
        coverBriefly();
        attempt("screenshot");
        return;
      }
      if (event.type !== "keydown") return;
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.code === "KeyP") {
        coverBriefly();
        attempt("print");
        return;
      }
      const selecting = isField(event.target) && SELECTION_KEY.test(event.key);
      if (!event.metaKey || !event.shiftKey || selecting) {
        onActivity();
        return;
      }
      // The system often keeps the last key of Cmd+Shift+3/4/5 and Win+Shift+S, so the held pair already covers.
      coverBriefly();
      if (/^(Digit[345]|KeyS)$/.test(event.code)) attempt("screenshot");
    };
    const onPrint = () => {
      coverBriefly();
      attempt("print");
    };
    const onAway = () => {
      if (isAway) return;
      isAway = true;
      setAway(true);
      attempt("focus");
    };
    const onBack = () => {
      isAway = false;
      setAway(false);
    };
    const onVisibility = () => {
      if (document.hidden) onAway();
      else if (document.hasFocus()) onBack();
    };

    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    window.addEventListener("beforeprint", onPrint);
    window.addEventListener("pointermove", onActivity);
    window.addEventListener("pointerdown", onActivity);
    if (coverOnFocusLoss) {
      window.addEventListener("blur", onAway);
      window.addEventListener("focus", onBack);
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      setFlash(false);
      setAway(false);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      window.removeEventListener("beforeprint", onPrint);
      window.removeEventListener("pointermove", onActivity);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("blur", onAway);
      window.removeEventListener("focus", onBack);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [listening, coverOnFocusLoss, coverMs]);

  return flash || away;
}

/**
 * Wraps pictures the app wants to discourage people from capturing. A deterrent, not a lock: no page
 * can stop a system screenshot. A shield inside another (portals included) follows it and reports nothing.
 */
export function PhotoShield({
  children,
  active = true,
  cover = "blur",
  coverOnFocusLoss = true,
  coverMs = DEFAULT_COVER_MS,
  partBlur = false,
  onAttempt,
  labels,
  className,
  style,
  onContextMenu,
  onDragStart,
  ...divProps
}: PhotoShieldProps) {
  const outer = useContext(ShieldContext);
  const own = useCovered(active && outer === null, coverOnFocusLoss, coverMs, onAttempt);
  const covered = active && (outer ?? own);
  const [swapped, setSwapped] = useState(false);
  const copy = { ...DEFAULT_LABELS, ...labels };

  const bands: CSSProperties = {
    backdropFilter: "blur(18px)",
    WebkitBackdropFilter: "blur(18px)",
    maskImage: BAND_MASK,
    WebkitMaskImage: BAND_MASK,
    maskPosition: swapped ? `0 ${BAND_PX}px` : "0 0",
    WebkitMaskPosition: swapped ? `0 ${BAND_PX}px` : "0 0",
  };

  return (
    <ShieldContext.Provider value={outer ?? (active ? own : null)}>
      <div
        {...divProps}
        className={join("relative", active && "print:invisible", className)}
        style={active ? { WebkitTouchCallout: "none", ...style } : style}
        onContextMenu={(event) => {
          onContextMenu?.(event);
          if (active) event.preventDefault();
        }}
        onDragStart={(event) => {
          onDragStart?.(event);
          if (active) event.preventDefault();
        }}
      >
        {children}
        {active && partBlur && (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden [@media(pointer:coarse)]:block" style={bands} />
            <div className="pointer-events-none sticky bottom-3 z-10 hidden justify-center py-2 [@media(pointer:coarse)]:flex">
              <button
                type="button"
                aria-pressed={swapped}
                onClick={() => setSwapped((value) => !value)}
                className="pointer-events-auto inline-flex h-9 items-center rounded-full bg-foreground/85 px-4 text-sm font-medium text-background shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {copy.switchPart}
              </button>
            </div>
          </>
        )}
        {active && (
          <div
            role="status"
            className={join(
              "pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4 text-center text-sm font-medium",
              covered && (cover === "blackout" ? "bg-black text-white" : "bg-background/50 text-foreground backdrop-blur-3xl"),
            )}
          >
            {covered ? copy.covered : null}
          </div>
        )}
      </div>
    </ShieldContext.Provider>
  );
}
