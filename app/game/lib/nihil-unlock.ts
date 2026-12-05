import { useSyncExternalStore } from 'react';
import { NIHIL_SAVE_KEY } from './nihil';

const EVENT = 'npc-arena-nihil-change';
export function nihilUnlocked(): boolean {
  try { return localStorage.getItem(NIHIL_SAVE_KEY) === '1'; } catch { return false; }
}
export function unlockNihil() {
  try { localStorage.setItem(NIHIL_SAVE_KEY, '1'); } catch { /* Private browsing keeps the current encounter available. */ }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener('storage', listener); };
}
export const useNihil = () => useSyncExternalStore(subscribe, nihilUnlocked, () => false);