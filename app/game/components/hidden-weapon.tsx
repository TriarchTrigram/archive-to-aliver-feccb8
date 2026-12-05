// One of the Pentarch's five weapons, lying faintly somewhere in the game (pentarch-weapons.ts). Clicking it picks it up;
// once picked up it is gone from that spot for good.
import { useEffect, useState } from "react";
import { cn } from "~/lib/utils";
import { useString } from "~/game/lib/strings";
import { WEAPONS, findWeapon, usePentarch, type WeaponId } from "~/game/lib/pentarch-weapons";

const STEEL = "hsl(210 24% 90%)";
const RED = "hsl(352 82% 58%)";
const GOLD = "hsl(44 90% 64%)";
const HAFT = "hsl(270 30% 30%)";

/** The weapon drawn small, pointing up and to the right, in a 32 by 32 box. */
export function WeaponIcon({ weapon, className }: { weapon: WeaponId; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {weapon === "katana" && (
        <>
          <path d="M6 26 L11 21" stroke={RED} strokeWidth="3" />
          <path d="M9 19 L13 23" stroke={GOLD} strokeWidth="2" />
          <path d="M12 20 Q20 12 28 3 Q22 13 13 21 Z" fill={STEEL} stroke="hsl(250 32% 14%)" strokeWidth="1" />
        </>
      )}
      {weapon === "scepter" && (
        <>
          <path d="M6 26 L21 11" stroke={GOLD} strokeWidth="2.5" />
          <circle cx="23.5" cy="8.5" r="4" fill={RED} stroke={GOLD} strokeWidth="1.5" />
          <circle cx="23.5" cy="8.5" r="1.3" fill="white" />
        </>
      )}
      {weapon === "scythe" && (
        <>
          <path d="M6 28 L24 4" stroke={HAFT} strokeWidth="2.5" />
          <path d="M24 4 Q14 2 6 9 Q15 6 22 7 Z" fill={STEEL} stroke="hsl(250 32% 14%)" strokeWidth="1" />
        </>
      )}
      {weapon === "spear" && (
        <>
          <path d="M5 27 L22 10" stroke={HAFT} strokeWidth="2.2" />
          <path d="M20 9 L28 4 L23 12 Z" fill={STEEL} stroke="hsl(250 32% 14%)" strokeWidth="1" />
          <path d="M19 11 L21 13" stroke={RED} strokeWidth="2.5" />
        </>
      )}
      {weapon === "sickles" && (
        <>
          <path d="M8 27 L13 18" stroke={HAFT} strokeWidth="2.5" />
          <path d="M13 18 Q8 8 15 4 Q12 10 15 17 Z" fill={STEEL} stroke="hsl(250 32% 14%)" strokeWidth="1" />
          <path d="M24 27 L19 18" stroke={HAFT} strokeWidth="2.5" />
          <path d="M19 18 Q24 8 17 4 Q20 10 17 17 Z" fill={STEEL} stroke="hsl(250 32% 14%)" strokeWidth="1" />
        </>
      )}
    </svg>
  );
}

export function HiddenWeapon({ weapon, className }: { weapon: WeaponId; className?: string }) {
  const save = usePentarch();
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const label = useString("pentarch.glint");
  const name = useString(`pentarch.weapons.${weapon}`);
  const count = save.found.length;
  const foundMsg = useString(count >= WEAPONS.length ? "pentarch.foundAll" : "pentarch.found", { weapon: name, n: count, total: WEAPONS.length });
  // the saved progress is read after the page loads, so nothing shows before it is known
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setNote(null), 5000);
    return () => window.clearTimeout(id);
  }, [note]);
  useEffect(() => {
    if (note === "pending") setNote(foundMsg);
  }, [note, foundMsg]);
  const have = save.found.includes(weapon);
  return (
    <>
      {ready && !have && (
        <button
          type="button"
          aria-label={label}
          data-hidden-weapon={weapon}
          onClick={() => {
            if (findWeapon(weapon)) setNote("pending");
          }}
          className={cn("z-20 h-7 w-7 opacity-40 transition-[opacity,transform] duration-150 hover:scale-110 hover:opacity-90 focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[hsl(352_82%_58%)] rounded-sm", className)}
        >
          <WeaponIcon weapon={weapon} className="h-full w-full drop-shadow-[0_0_4px_hsl(352_82%_58%/0.6)] motion-safe:animate-pulse" />
        </button>
      )}
      {note && note !== "pending" && (
        <div role="status" className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" data-weapon-note>
          <div className="flex max-w-md items-center gap-3 rounded-xl border-2 border-[hsl(352_82%_58%)] bg-[hsl(270_30%_10%)] px-4 py-3 text-sm text-white shadow-[6px_6px_0_hsl(250_32%_3%)]">
            <WeaponIcon weapon={weapon} className="h-8 w-8 shrink-0" />
            <p className="min-w-0">{note}</p>
          </div>
        </div>
      )}
    </>
  );
}
