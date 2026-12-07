import { useSyncExternalStore } from "react";

/** A god joins the roster once it is beaten for real (or, for Deceit Emperor, once his riddles are answered). One save key per god. */
function godUnlock(saveKey: string) {
  const event = `${saveKey}-change`;
  const unlocked = (): boolean => {
    try { return localStorage.getItem(saveKey) === "1"; } catch { return false; }
  };
  /** Only a real victory against the summoned god earns a permanent roster slot. */
  const recordVictory = (winnerTeam: number | null, dev: boolean): boolean => {
    if (winnerTeam !== 0 || dev) return false;
    const first = !unlocked();
    try { localStorage.setItem(saveKey, "1"); } catch { /* Storage may be blocked. */ }
    window.dispatchEvent(new Event(event));
    return first;
  };
  const subscribe = (listener: () => void) => {
    window.addEventListener(event, listener);
    window.addEventListener("storage", listener);
    return () => {
      window.removeEventListener(event, listener);
      window.removeEventListener("storage", listener);
    };
  };
  const useUnlocked = () => useSyncExternalStore(subscribe, unlocked, () => false);
  /** Unlocks without a fight; true the first time. */
  const unlock = (): boolean => recordVictory(0, false);
  return { unlocked, recordVictory, unlock, useUnlocked };
}

export const AEGIS_SAVE_KEY = "npc-arena-aegis";
export const DREAMWEAVER_SAVE_KEY = "npc-arena-dreamweaver";
const aegis = godUnlock(AEGIS_SAVE_KEY);
const dreamweaver = godUnlock(DREAMWEAVER_SAVE_KEY);

export const aegisUnlocked = aegis.unlocked;
export const recordAegisVictory = aegis.recordVictory;
export const useAegis = aegis.useUnlocked;
export const recordDreamweaverVictory = dreamweaver.recordVictory;

/** Astra, Nadir's mother, answers her name in the arena like Aegis and Dreamweaver. */
export const ASTRA_SAVE_KEY = "npc-arena-astra";
const astra = godUnlock(ASTRA_SAVE_KEY);
export const recordAstraVictory = astra.recordVictory;
export const useAstra = astra.useUnlocked;

/** Deceit Emperor is never summoned by name: the riddles behind the key in the arena sky unlock him. */
export const DECEIT_SAVE_KEY = "npc-arena-deceit";
const deceit = godUnlock(DECEIT_SAVE_KEY);
export const unlockDeceitEmperor = deceit.unlock;
export const recordDeceitVictory = deceit.recordVictory;
export const useDeceitEmperor = deceit.useUnlocked;

/** Lucky is never summoned by name in the arena: typing his name into Deceit Emperor's riddles unlocks him. */
export const LUCKY_SAVE_KEY = "npc-arena-lucky";
const lucky = godUnlock(LUCKY_SAVE_KEY);
export const unlockLucky = lucky.unlock;
export const recordLuckyVictory = lucky.recordVictory;
export const useLucky = lucky.useUnlocked;
export const useDreamweaver = dreamweaver.useUnlocked;

export type ArenaGod = "zenith" | "aegis" | "dreamweaver" | "astra";
/** The longest name the arena listens for, so the typed buffer keeps enough letters. */
export const ARENA_GOD_NAME_MAX = 11;

/** The typed names share the same arena-only secret listener. */
export function typedArenaGod(buffer: string): ArenaGod | null {
  const name = buffer.toLowerCase();
  if (name.endsWith("zenith")) return "zenith";
  if (name.endsWith("aegis")) return "aegis";
  if (name.endsWith("dreamweaver")) return "dreamweaver";
  if (name.endsWith("astra")) return "astra";
  return null;
}

/** Primary answers Magneto, Hydro and Electro (or Lux) in a Free-for-all; beating it adds it to the roster. */
export const PRIMARY_SAVE_KEY = "npc-arena-primary";
const primary = godUnlock(PRIMARY_SAVE_KEY);
export const recordPrimaryVictory = primary.recordVictory;
export const usePrimary = primary.useUnlocked;
