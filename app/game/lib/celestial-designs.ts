import type { BossRig } from "./boss-designs";
import { CELESTIAL_BOSSES, type CelestialId } from "./celestial";

// Original silhouettes drawn around the same animated stick rigs as the existing gods.
export function drawCelestial(ctx: CanvasRenderingContext2D, id: CelestialId, layer: "back" | "front", p: BossRig, s: number, face: number, t: number, alive: boolean) {
  const b = CELESTIAL_BOSSES[id];
  ctx.save();
  ctx.strokeStyle = b.color;
  ctx.fillStyle = b.color;
  ctx.lineWidth = 2 * s;
  ctx.lineJoin = "round";
  const oval = (x: number, y: number, rx: number, ry: number, angle = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx * s, ry * s, angle, 0, Math.PI * 2); ctx.stroke(); };
  const diamond = (x: number, y: number, rx: number, ry: number) => { ctx.beginPath(); ctx.moveTo(x, y - ry * s); ctx.lineTo(x + rx * s, y); ctx.lineTo(x, y + ry * s); ctx.lineTo(x - rx * s, y); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  if (layer === "back") {
    if (id === "vespera") {
      ctx.strokeStyle = b.glow;
      for (let i = 0; i < 3; i++) { oval(p.neck.x, p.neck.y + 12 * s, 37 + i * 5, 12 + i * 2, t * 0.35 + i * Math.PI / 3); }
    } else if (id === "palimpsest") {
      for (let i = -2; i <= 2; i++) {
        ctx.save(); ctx.translate(p.neck.x + i * 14 * s, p.neck.y + 10 * s); ctx.rotate(i * 0.24 + Math.sin(t + i) * 0.08);
        ctx.fillRect(-7 * s, -26 * s, 14 * s, 57 * s);
        ctx.strokeStyle = b.glow; ctx.strokeRect(-7 * s, -26 * s, 14 * s, 57 * s); ctx.restore();
      }
    } else if (id === "thalune") {
      for (let i = -3; i <= 3; i++) {
        ctx.fillStyle = b.color; ctx.strokeStyle = b.glow;
        ctx.beginPath(); ctx.moveTo(p.neck.x, p.neck.y + 8 * s); ctx.lineTo(p.head.x + i * 12 * s, p.head.y - (18 - Math.abs(i) * 3) * s); ctx.lineTo(p.head.x + (i + 0.65) * 12 * s, p.head.y - (15 - Math.abs(i) * 3) * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else {
      ctx.fillStyle = b.color; ctx.strokeStyle = b.glow;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.sin(t) * 0.1; const x = p.neck.x + Math.cos(a) * 38 * s, y = p.neck.y + Math.sin(a) * 35 * s; ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); diamond(0, 0, 7, 16); ctx.restore(); }
    }
  } else {
    ctx.fillStyle = b.glow; ctx.strokeStyle = b.color;
    if (id === "vespera") {
      ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 13 * s, 0.35, Math.PI * 1.85); ctx.strokeStyle = b.glow; ctx.lineWidth = 4 * s; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.hF.x - face * 12 * s, p.hF.y + 10 * s); ctx.lineTo(p.hF.x + face * 47 * s, p.hF.y - 20 * s); ctx.lineWidth = 2 * s; ctx.stroke();
    } else if (id === "palimpsest") {
      diamond(p.head.x, p.head.y, 12, 16); ctx.strokeStyle = b.color; ctx.beginPath(); ctx.moveTo(p.head.x - 8 * s, p.head.y); ctx.lineTo(p.head.x + 8 * s, p.head.y); ctx.stroke();
      diamond(p.hF.x + face * 12 * s, p.hF.y - 8 * s, 5, 22);
    } else if (id === "thalune") {
      ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const hand of [p.hF, p.hB]) { ctx.fillStyle = b.color; ctx.strokeStyle = b.glow; diamond(hand.x, hand.y + 3 * s, 10, 14); }
    } else {
      diamond(p.head.x, p.head.y, 13, 13); ctx.fillStyle = b.color; diamond(p.head.x, p.head.y, 3, 9);
      ctx.strokeStyle = b.glow; ctx.beginPath(); ctx.moveTo(p.hF.x - face * 20 * s, p.hF.y + 17 * s); ctx.lineTo(p.hF.x + face * 42 * s, p.hF.y - 29 * s); ctx.stroke(); ctx.fillStyle = b.glow; diamond(p.hF.x + face * 42 * s, p.hF.y - 29 * s, 6, 12);
    }
    if (alive) { ctx.fillStyle = b.glow; for (let i = 0; i < 3; i++) { const a = t * 1.2 + i * Math.PI * 2 / 3; ctx.beginPath(); ctx.arc(p.head.x + Math.cos(a) * 23 * s, p.head.y + Math.sin(a) * 19 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill(); } }
  }
  ctx.restore();
}