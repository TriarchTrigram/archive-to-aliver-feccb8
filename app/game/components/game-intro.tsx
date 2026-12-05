import { useCallback, useEffect, useRef, useState } from "react";
import { PiFastForwardBold } from "react-icons/pi";
import { DEF_BY_ID, FIGHTERS } from "~/game/lib/fighters";
import { cn } from "~/lib/utils";

export const INTRO_SEEN_KEY = "npc-arena.intro-seen.v1";

const TOTAL_MS = 6200;
const REDUCED_MS = 1800;
const GOLD = "hsl(45 95% 62%)";
const INK_DEEP = "hsl(250 32% 5%)";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  max: number;
};

/** Full-screen elemental intro sequence that plays on a fresh visit and can be replayed from the title screen. */
export function GameIntro({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);
  const [elapsed, setElapsed] = useState(0);
  const [closing, setClosing] = useState(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore storage errors in private mode
    }
    setClosing(true);
    window.setTimeout(onDone, 360);
  }, [onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? REDUCED_MS : TOTAL_MS;
    const start = performance.now();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    const pyro = DEF_BY_ID.pyro;
    const hydro = DEF_BY_ID.hydro;
    const sparks: Spark[] = [];
    let clashed = false;
    let raf = 0;
    let last = start;

    const spawn = (x: number, y: number, vx: number, vy: number, color: string, size: number, max: number) => {
      sparks.push({ x, y, vx, vy, size, color, life: max, max });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ms = now - start;
      setElapsed(ms);

      if (canvas && ctx && !reduced) {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = "rgba(10, 8, 20, 0.24)";
        ctx.fillRect(0, 0, w, h);

        // Beat 1 & 2: elemental streams converge from left (Pyro) and right (Hydro)
        if (ms < 1600) {
          const p = Math.min(1, ms / 1450);
          const lx = p * cx;
          const rx = w - p * cx;
          for (let i = 0; i < 3; i++) {
            spawn(lx, cy + (Math.random() - 0.5) * 32, -80 - Math.random() * 90, (Math.random() - 0.5) * 90, pyro.glow, 3 + Math.random() * 4, 0.55);
            spawn(rx, cy + (Math.random() - 0.5) * 32, 80 + Math.random() * 90, (Math.random() - 0.5) * 90, hydro.glow, 3 + Math.random() * 4, 0.55);
          }
          ctx.save();
          ctx.lineWidth = 6;
          ctx.strokeStyle = pyro.color;
          ctx.shadowColor = pyro.glow;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(0, cy);
          ctx.lineTo(lx, cy);
          ctx.stroke();
          ctx.strokeStyle = hydro.color;
          ctx.shadowColor = hydro.glow;
          ctx.beginPath();
          ctx.moveTo(w, cy);
          ctx.lineTo(rx, cy);
          ctx.stroke();
          ctx.restore();
        }

        // Impact shockwave at 1.45s
        if (ms >= 1450 && !clashed) {
          clashed = true;
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2 + Math.random() * 0.1;
            const spd = 140 + Math.random() * 360;
            const fighter = FIGHTERS[i % FIGHTERS.length];
            spawn(cx, cy, Math.cos(a) * spd, Math.sin(a) * spd, fighter.glow, 3 + Math.random() * 5, 1.1 + Math.random() * 0.6);
          }
        }

        if (ms >= 1450 && ms < 2400) {
          const r = ((ms - 1450) / 950) * Math.max(w, h) * 0.65;
          const alpha = Math.max(0, 1 - (ms - 1450) / 950);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 215, 95, ${alpha * 0.85})`;
          ctx.lineWidth = 4 * alpha + 1;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Ambient rising elemental embers after clash
        if (ms >= 1700 && Math.random() < 0.7) {
          const fighter = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)];
          spawn(Math.random() * w, h + 10, (Math.random() - 0.5) * 35, -70 - Math.random() * 110, fighter.glow, 2 + Math.random() * 3.5, 1.4);
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 0.98;
          s.vy *= 0.98;
          s.life -= dt;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life / s.max);
          ctx.fillStyle = s.color;
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (ms >= duration) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [finish]);

  const pyro = DEF_BY_ID.pyro;
  const hydro = DEF_BY_ID.hydro;
  const beat = elapsed < 1450 ? 0 : elapsed < 3000 ? 1 : 2;
  const flash = elapsed >= 1450 && elapsed < 1780;
  const progress = Math.min(100, (elapsed / TOTAL_MS) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NPC Arena game intro"
      data-game-intro
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden text-white transition-opacity duration-350",
        closing ? "pointer-events-none opacity-0" : "opacity-100",
      )}
      style={{ backgroundColor: INK_DEEP }}
    >
      <canvas ref={canvasRef} width={960} height={540} aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden="true" className="title-scanlines pointer-events-none absolute inset-0 opacity-35" />
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 bg-white transition-opacity duration-300", flash ? "opacity-55" : "opacity-0")}
      />

      <button
        type="button"
        onClick={finish}
        className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[hsl(250_32%_10%/0.8)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm transition-colors hover:border-white/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:right-6 sm:top-6"
      >
        <span>Skip intro</span>
        <PiFastForwardBold className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="relative z-10 flex max-w-3xl flex-col items-center px-6 text-center">
        {beat === 0 && (
          <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-500">
            <svg viewBox="-52 -52 104 104" className="h-20 w-20 motion-safe:animate-[spin_6s_linear_infinite]" aria-hidden="true">
              <circle r="50" fill={hydro.color} />
              <path d="M0,-50 A50,50 0 0 1 0,50 A25,25 0 0 1 0,0 A25,25 0 0 0 0,-50 Z" fill={pyro.color} />
              <circle cx="0" cy="-25" r="8" fill={hydro.color} />
              <circle cx="0" cy="25" r="8" fill={pyro.color} />
              <circle r="50" fill="none" stroke="white" strokeOpacity="0.6" strokeWidth="2" />
            </svg>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] sm:text-sm" style={{ color: GOLD }}>
              Fire Meets Water
            </p>
          </div>
        )}

        {beat === 1 && (
          <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-300">
            <p className="font-display text-3xl uppercase tracking-wide text-white sm:text-5xl">
              Seventeen Elements. One Arena.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {FIGHTERS.slice(0, 8).map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[hsl(250_30%_12%/0.8)] px-2.5 py-1 text-xs font-semibold"
                  style={{ color: f.glow }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: f.color }} />
                  {f.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {beat === 2 && (
          <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in-90 duration-500">
            <p className="text-xs font-semibold uppercase tracking-[0.28em]" style={{ color: GOLD }}>
              One Arena. Endless Fighting Potential.
            </p>
            <h1
              className="title-sheen -skew-x-6 bg-clip-text font-display text-6xl uppercase leading-[0.9] tracking-[-0.04em] text-transparent [filter:drop-shadow(6px_6px_0_hsl(250_32%_3%))] sm:text-8xl"
              style={{
                backgroundImage: `linear-gradient(105deg, transparent 42%, rgb(255 255 255 / 0.9) 50%, transparent 58%), linear-gradient(180deg, ${pyro.glow}, ${pyro.color} 48%, ${hydro.color} 52%, ${hydro.glow})`,
              }}
            >
              NPC Arena
            </h1>
            <p className="max-w-lg text-sm text-white/80 sm:text-base">
              Elemental fighters clash until only one is left standing.
            </p>
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10" aria-hidden="true">
        <div className="h-full transition-[width] duration-75" style={{ width: `${progress}%`, backgroundImage: `linear-gradient(90deg, ${pyro.color}, ${GOLD}, ${hydro.color})` }} />
      </div>
    </div>
  );
}