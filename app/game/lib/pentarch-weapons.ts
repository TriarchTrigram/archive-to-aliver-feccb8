// The Pentarch's five weapons, hidden one each in five places in the game. Finding all five lets the player call
// the Pentarch down to the arena (index.tsx); beating it adds it to the roster. Saved in this browser like the other
// progress (and carried by progress codes: SAVE_KEYS in progress-code.ts).
import { useEffect, useState } from "react";

export const WEAPONS = ["katana", "scepter", "scythe", "spear", "sickles"] as const;
export type WeaponId = (typeof WEAPONS)[number];

export type PentarchSave = { found: WeaponId[]; beaten: boolean };
const KEY = "npc-arena-pentarch";
const CHANGED = "npc-arena-pentarch-changed";
const EMPTY: PentarchSave = { found: [], beaten: false };

/** A saved value cleaned up: only known weapons, each once. */
export function cleanPentarch(raw: unknown): PentarchSave {
  if (!raw || typeof raw !== "object") return { ...EMPTY };
  const r = raw as { found?: unknown; beaten?: unknown };
  const found = Array.isArray(r.found) ? WEAPONS.filter((w) => (r.found as unknown[]).includes(w)) : [];
  return { found, beaten: r.beaten === true };
}

export function loadPentarch(): PentarchSave {
  if (typeof window === "undefined") return { ...EMPTY };
  try {
    return cleanPentarch(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return { ...EMPTY };
  }
}

function save(p: PentarchSave) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // storage full or blocked: progress just isn't kept
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Pick up one weapon. Returns true when it was new. */
export function findWeapon(w: WeaponId): boolean {
  const p = loadPentarch();
  if (p.found.includes(w)) return false;
  save({ ...p, found: WEAPONS.filter((x) => x === w || p.found.includes(x)) });
  return true;
}

export function markPentarchBeaten() {
  save({ ...loadPentarch(), beaten: true });
}

export const allWeaponsFound = (p: PentarchSave) => WEAPONS.every((w) => p.found.includes(w));

export function usePentarch(): PentarchSave {
  const [p, setP] = useState<PentarchSave>(EMPTY);
  useEffect(() => {
    const read = () => setP(loadPentarch());
    read();
    window.addEventListener(CHANGED, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CHANGED, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return p;
}
