import { useEffect, useRef } from 'react';
import { Button } from '~/components/ui/button';
import { DEF_BY_ID, FIGHTERS, NEWGEN_IDS, FOURTH_IDS, type FighterDef } from '~/game/lib/fighters';
import { BOSSES } from '~/game/lib/bosses';
import { ZENITH } from '~/game/lib/zenith';
import { PENTARCH } from '~/game/lib/pentarch';
import { NIHIL, NIHIL_INK, NIHIL_LIGHT } from '~/game/lib/nihil';
import { W, H, buildBackdrop, drawStroller, newGame } from '~/game/lib/arena-engine';
import { CHAPTERS, lairOf } from '~/game/lib/story';
import { storyBackdrop } from '~/game/lib/story-backdrops';

type Witness = { def: FighterDef; backdrop: HTMLCanvasElement };

export function NihilEntrance({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const home = buildBackdrop();
    const witnesses: Witness[] = Object.entries(BOSSES).map(([id, def]) => {
      const chapter = CHAPTERS.findIndex((ch) => ch.stages.some((stage) => stage.boss === id));
      return { def, backdrop: chapter >= 0 ? storyBackdrop(chapter, lairOf(chapter)) : home };
    });
    witnesses.push({ def: ZENITH, backdrop: home }, { def: PENTARCH, backdrop: home });
    const realmPages: Witness[][] = [];
    for (let i = 0; i < witnesses.length; i += 8) realmPages.push(witnesses.slice(i, i + 8));
    const groups = [FIGHTERS, NEWGEN_IDS.map((id) => DEF_BY_ID[id]), FOURTH_IDS.map((id) => DEF_BY_ID[id])];
    const games = new Map<FighterDef, ReturnType<typeof newGame>>();
    for (const def of [...witnesses.map((w) => w.def), ...groups.flat(), NIHIL]) games.set(def, newGame([def], true));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const montageEnd = 2 + realmPages.length * 1.8 + 6;
    const total = montageEnd + 5;
    const start = performance.now();
    let raf = 0;
    const smooth = (n: number) => { const k = Math.max(0, Math.min(1, n)); return k * k * (3 - 2 * k); };
    const camera = (u: number) => {
      if (reduced) return;
      const zoom = 1 + smooth(u) * 0.045;
      ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
    };
    const rift = (x: number, y: number, size: number, t: number) => {
      if (reduced) t = 0;
      ctx.save();
      ctx.fillStyle = NIHIL_INK;
      ctx.strokeStyle = NIHIL_LIGHT;
      ctx.lineWidth = 2;
      ctx.shadowColor = NIHIL_LIGHT;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      for (let i = 1; i <= 8; i++) ctx.lineTo(x + Math.sin(i * 2.6 + t * 0.3) * size * 0.23, y - size + i * size / 4);
      for (let i = 8; i >= 0; i--) ctx.lineTo(x - size * 0.19 + Math.sin(i * 2.6) * size * 0.12, y - size + i * size / 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Thin fissures and drifting fragments make the tear feel alive, not like a static icon.
      if (!reduced && size > 5) {
        for (let i = 0; i < 14; i++) {
          const a = i * Math.PI * 2 / 14 + Math.sin(t * 0.5 + i) * 0.12;
          const travel = (t * 0.35 + i * 0.17) % 1;
          const dx = Math.cos(a), dy = Math.sin(a);
          const reach = size * (0.45 + travel * 0.9);
          ctx.globalAlpha = (1 - travel) * 0.55;
          ctx.beginPath(); ctx.moveTo(x + dx * reach * 0.5, y + dy * reach);
          ctx.lineTo(x + dx * (reach + 9) * 0.5, y + dy * (reach + 18)); ctx.stroke();
        }
      }
      ctx.restore();
    };
    const drawPerson = (def: FighterDef, t: number, x: number, y: number, scale: number, reaction = 1) => {
      const game = games.get(def);
      const fighter = game?.fighters[0];
      if (!game || !fighter) return;
      game.t = reduced ? 0 : t; fighter.x = x; fighter.y = y; fighter.scale = scale;
      // Every witness stops and tilts back to gaze at the tear above the arena.
      const look = reduced ? 1 : smooth(reaction);
      fighter.pose.t = def === NIHIL ? -0.08 : -0.3 * look;
      fighter.pose.aF1 = 0.55 + look * 0.65;
      fighter.pose.aF2 = 1.4 + look * 0.8;
      fighter.pose.aB1 = 0.2 - look * 0.4;
      fighter.pose.lF1 = 0.3 + Math.sin(t * 2 + x) * 0.025;
      fighter.facing = x < W / 2 ? 1 : -1;
      drawStroller(ctx, game, fighter);
    };
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      if (t >= total) { finishRef.current(); return; }
      ctx.fillStyle = NIHIL_INK; ctx.fillRect(0, 0, W, H);
      ctx.save();
      if (t < 2) {
        camera(t / 2);
        ctx.drawImage(home, 0, 0); rift(W / 2, 180, reduced ? 110 : 110 * smooth(t / 1.5), t);
        FIGHTERS.slice(0, 8).forEach((def, i) => drawPerson(def, t, 90 + i * 110, 530, 1.1, (t - 0.25 - i * 0.06) / 0.7));
      } else if (t < 2 + realmPages.length * 1.8) {
        const page = realmPages[Math.floor((t - 2) / 1.8)] ?? [];
        const beat = (t - 2) % 1.8;
        page.forEach((w, i) => {
          ctx.save(); ctx.translate((i % 4) * 240, Math.floor(i / 4) * 300);
          ctx.beginPath(); ctx.rect(2, 2, 236, 296); ctx.clip();
          if (!reduced) {
            const zoom = 1 + smooth(beat / 1.8) * 0.06;
            ctx.translate(120, 150); ctx.scale(zoom, zoom); ctx.translate(-120, -150);
          }
          ctx.drawImage(w.backdrop, 0, 0, 240, 300);
          ctx.scale(0.5, 0.5);
          rift(240, 160, reduced ? 100 : 100 * smooth((beat + 0.2 - i * 0.045) / 0.7), t);
          drawPerson(w.def, t, 240, 525, 1.5, (beat - i * 0.04) / 0.6);
          ctx.fillStyle = NIHIL_LIGHT; ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(w.def.name, 240, 585, 450);
          ctx.restore();
        });
      } else if (t < montageEnd) {
        const index = Math.floor((t - 2 - realmPages.length * 1.8) / 2);
        const group = groups[index] ?? [];
        const beat = (t - 2 - realmPages.length * 1.8) % 2;
        camera(beat / 2);
        ctx.drawImage(home, 0, 0); rift(W / 2, 170, 125, t);
        group.forEach((def, i) => {
          const row = Math.floor(i / 9); const col = i % 9;
          drawPerson(def, t, 55 + col * 105, 520 - row * 140, 1.05, (beat - col * 0.035) / 0.6);
        });
      } else {
        const reveal = t - montageEnd;
        if (reveal > 2.5) {
          const arrive = reduced ? 1 : smooth((reveal - 2.5) / 1.2);
          camera((reveal - 2.5) / 2.5);
          ctx.drawImage(home, 0, 0); ctx.fillStyle = NIHIL_INK;
          ctx.globalAlpha = 0.72; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
          rift(W / 2, H / 2 - 80, 210 - arrive * 45, t);
          ctx.save(); ctx.globalAlpha = arrive;
          drawPerson(NIHIL, t, W / 2, 340 + arrive * 140, 2.4 + arrive * 0.4);
          ctx.restore();
          const wave = (reveal - 3.3) / 1.1;
          if (!reduced && wave > 0 && wave < 1) {
            ctx.save(); ctx.globalAlpha = (1 - wave) * 0.65; ctx.strokeStyle = NIHIL_LIGHT; ctx.lineWidth = 3 * (1 - wave);
            ctx.beginPath(); ctx.ellipse(W / 2, 518, 50 + wave * 520, 8 + wave * 55, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
          ctx.globalAlpha = reduced ? 1 : smooth((reveal - 3.5) / 0.6);
          ctx.fillStyle = NIHIL_LIGHT; ctx.font = 'bold 38px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('NIHIL', W / 2, 540);
          ctx.globalAlpha = 1;
        } else {
          ctx.save(); ctx.globalAlpha = reduced ? 1 : Math.min(1, reveal / 0.8);
          ctx.fillStyle = NIHIL_LIGHT; ctx.shadowColor = NIHIL_LIGHT; ctx.shadowBlur = reduced ? 10 : 24 + Math.sin(reveal * 3) * 6;
          const approach = reduced ? 1 : smooth(reveal / 2.5);
          for (const dx of [-22, 22]) { ctx.beginPath(); ctx.ellipse(W / 2 + dx * (0.65 + approach * 0.35), H / 2 - 30, 6 + approach * 3, 10 + approach * 5, 0, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
      }
      ctx.restore();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); finishRef.current(); } };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); document.body.style.overflow = previousOverflow; };
  }, []);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-cinema" role="dialog" aria-modal="true" aria-label="Nihil: the rift awakens">
    <canvas ref={canvas} width={W} height={H} className="max-h-dvh w-full max-w-6xl object-contain" role="img" aria-label="A rift opens across every boss realm; all generations look up before white eyes emerge from the darkness" />
    <Button autoFocus className="absolute bottom-4 right-4" variant="secondary" onClick={finish}>Skip cutscene</Button>
  </div>;
}