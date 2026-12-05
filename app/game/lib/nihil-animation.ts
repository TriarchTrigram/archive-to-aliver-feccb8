import type { Move } from './fighters';

type Pose = { t: number; aF1: number; aF2: number; aB1: number; aB2: number; lF1: number; lF2: number; lB1: number; lB2: number };
type Action = { move: Move; t: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const u = clamp(n); return u * u * (3 - 2 * u); };

/** How Nihil throws each kind of technique: a wind-up pose and the strike it snaps into. */
type Style = 'punch' | 'kick' | 'spinKick' | 'palm' | 'twinPalm' | 'clap' | 'overhead' | 'grasp';
const STYLES: Record<Style, { wind: Partial<Pose>; strike: Partial<Pose> }> = {
  // a straight punch: rear fist chambered, then the front fist drives out with the shoulders turning into it
  punch: { wind: { t: -0.1, aF1: 0.25, aF2: 2.2, aB1: 0.6, aB2: 2.0, lF1: 0.3, lB1: -0.3 },
    strike: { t: 0.36, aF1: 1.6, aF2: 1.57, aB1: -0.2, aB2: 1.9, lF1: 0.7, lB1: -0.55 } },
  // a high front kick: the knee comes up, then the leg snaps out level with the head
  kick: { wind: { t: -0.12, lF1: 1.5, lF2: 0.2, aF1: 0.8, aF2: 1.6, aB1: -0.5, aB2: 0.3 },
    strike: { t: -0.4, lF1: 1.85, lF2: 1.8, lB1: -0.1, lB2: -0.05, aF1: 1.0, aF2: 2.0, aB1: -0.9, aB2: -0.3 } },
  // a turning kick: the body leans away and the back leg sweeps round
  spinKick: { wind: { t: 0.2, lF1: 0.5, lB1: -1.1, lB2: -1.2, aF1: 1.2, aB1: -1.2 },
    strike: { t: -0.55, lF1: 2.1, lF2: 2.0, lB1: -0.3, lB2: -0.2, aF1: 1.5, aF2: 1.6, aB1: -1.5, aB2: -1.6 } },
  // a single open palm pushed forward, the other hand still behind the back
  palm: { wind: { t: -0.14, aF1: 0.4, aF2: 2.4, aB1: -0.5, aB2: 0.4 },
    strike: { t: 0.24, aF1: 1.62, aF2: 1.4, aB1: -0.5, aB2: 0.4, lF1: 0.4, lB1: -0.35 } },
  // both palms together, thrust straight out
  twinPalm: { wind: { t: -0.2, aF1: 0.6, aF2: 2.5, aB1: 0.5, aB2: 2.5 },
    strike: { t: 0.3, aF1: 1.6, aF2: 1.55, aB1: 1.5, aB2: 1.5, lF1: 0.55, lB1: -0.5 } },
  // arms thrown wide open
  clap: { wind: { t: -0.05, aF1: 0.9, aF2: 1.7, aB1: 0.8, aB2: 1.7 },
    strike: { t: -0.1, aF1: 2.2, aF2: 2.0, aB1: -2.2, aB2: -2.0, lF1: 0.35, lB1: -0.35 } },
  // one hand raised to the sky, then brought down
  overhead: { wind: { t: -0.2, aF1: 2.9, aF2: 3.1, aB1: -0.5, aB2: 0.4 },
    strike: { t: 0.25, aF1: 1.2, aF2: 0.8, aB1: -0.5, aB2: 0.4, lF1: 0.4, lB1: -0.3 } },
  // a hand reaching out and closing into a fist
  grasp: { wind: { t: 0.05, aF1: 1.5, aF2: 1.5, aB1: -0.5, aB2: 0.4 },
    strike: { t: -0.15, aF1: 1.3, aF2: 2.6, aB1: -0.5, aB2: 0.4, lF1: 0.2, lB1: -0.2 } },
};

const hash = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h); };

/** Which way Nihil throws a move: close blows alternate between punches and kicks. */
export function nihilStyle(move: Move): Style {
  switch (move.kind) {
    case 'melee': return hash(move.id) % 2 ? 'kick' : 'punch';
    case 'blink': return hash(move.id) % 2 ? 'spinKick' : 'punch';
    case 'dash': return 'kick';
    case 'projectile': return 'palm';
    case 'beam': return 'twinPalm';
    case 'burst': case 'annihilate': return 'clap';
    case 'rain': case 'eruption': case 'heal': case 'warp': return 'overhead';
    default: return 'grasp';
  }
}

/** Render-only choreography: never changes position, hitboxes, or move timing. */
export function nihilMotion(time: number, velocity: number, action?: Action | null) {
  const drift = Math.sin(time * 1.8);
  const glide = Math.max(-1, Math.min(1, velocity / 240));
  const rest: Pose = { t: -0.08 + drift * 0.025 + glide * 0.1,
    aF1: -0.55 + drift * 0.06, aF2: 0.35, aB1: -0.5 - drift * 0.06, aB2: 0.4,
    lF1: 0.12 - glide * 0.25, lF2: -0.06 + drift * 0.04,
    lB1: -0.12 - glide * 0.3, lB2: -0.1 - drift * 0.04 };
  let energy = 0;
  let reach = 0;
  let style: Style | null = null;
  const pose = { ...rest };
  if (action) {
    const { move, t } = action;
    style = nihilStyle(move);
    const st = STYLES[style];
    const wind = smooth(t / Math.max(0.01, move.wind));
    const release = smooth((t - move.wind) / Math.max(0.06, Math.min(move.act, 0.14)));
    const recovery = smooth((t - move.wind - move.act) / Math.max(0.01, move.rec));
    energy = wind * (1 - recovery);
    reach = release * (1 - recovery);
    for (const key of Object.keys(rest) as (keyof Pose)[]) {
      const w = st.wind[key] ?? rest[key];
      const s = st.strike[key] ?? w;
      const target = w + (s - w) * release;
      pose[key] = rest[key] + (target - rest[key]) * energy;
    }
  }
  // a kick drops it closer to the floor; a punch leans it into the blow
  const low = style === 'kick' || style === 'spinKick' ? 14 : style === 'punch' ? 6 : 0;
  return { pose, hover: 38 + drift * 5 * (1 - energy) + energy * 7 - reach * low, energy, reach, style };
}
