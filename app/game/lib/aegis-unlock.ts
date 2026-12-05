import { useSyncExternalStore } from "react";

export const AEGIS_SAVE_KEY = "npc-arena-aegis";
const EVENT = "npc-arena-aegis-change";

export function aegisUnlocked(): boolean {
  try { return localStorage.getItem(AEGIS_SAVE_KEY) === "1"; } catch { return false; }
}

/** Only a real victory against the summoned god earns a permanent roster slot. */
export function recordAegisVictory(winnerTeam: number | null, dev: boolean): boolean {
  if (winnerTeam !== 0 || dev) return false;
  const first = !aegisUnlocked();
  try { localStorage.setItem(AEGIS_SAVE_KEY, "1"); } catch { /* Storage may be blocked. */ }
  window.dispatchEvent(new Event(EVENT));
  return first;
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export const useAegis = () => useSyncExternalStore(subscribe, aegisUnlocked, () => false);

/** The two typed names share the same arena-only secret listener. */
export function typedArenaGod(buffer: string): "zenith" | "aegis" | null {
  const name = buffer.toLowerCase();
  if (name.endsWith("zenith")) return "zenith";
  if (name.endsWith("aegis")) return "aegis";
  return null;
}