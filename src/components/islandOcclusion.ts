// Seeing someone behind a building. The building stays fully opaque; only a
// small window round each hidden walker is thinned, in three stepped rings
// (no blur), and it fades in as they step behind.

export type Hidden = { x: number; y: number };

/**
 * Thin the scratch layer `c` (already holding the building, drawn with the
 * world transform) round each hidden walker. strength 0..1 fades it in.
 */
export function cutaway(
  c: CanvasRenderingContext2D,
  hidden: Hidden[],
  strength: number,
  scale = 1,
) {
  if (strength <= 0) return;
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  for (const a of hidden) {
    const cx = Math.round(a.x),
      cy = Math.round(a.y - 13 * scale);
    for (const [rx, ry] of [
      [13, 19],
      [10, 16],
      [7, 13],
    ]) {
      c.globalAlpha = 0.27 * strength;
      const sx = Math.round(rx * scale),
        sy = Math.round(ry * scale);
      for (let j = -sy; j <= sy; j++) {
        const w = Math.round(sx * Math.sqrt(1 - (j * j) / (sy * sy)));
        c.fillRect(cx - w, cy + j, w * 2 + 1, 1);
      }
    }
  }
  c.restore();
}

/** Who stands behind a building: above its foot line, inside its outline. */
export function behind(
  walkers: Hidden[],
  box: { x0: number; x1: number; top: number; foot: number },
) {
  return walkers.filter(
    (a) =>
      a.y < box.foot && a.y > box.top && a.x > box.x0 - 8 && a.x < box.x1 + 8,
  );
}
