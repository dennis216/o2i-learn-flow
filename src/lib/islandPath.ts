// Grid route-finding for tap-to-walk and the objective button: walks round
// trees, landmarks and plateau cliffs, up the stairs and over the bridges.
type Pt = { x: number; y: number };
type Box = { x0: number; x1: number; y0: number; y1: number };

export function findPath(
  from: Pt,
  to: Pt,
  open: (x: number, y: number) => boolean,
  link: (a: Pt, b: Pt) => boolean,
  box: Box,
  weight: (x: number, y: number) => number = () => 1,
  size = 6,
): Pt[] | null {
  const cols = Math.ceil((box.x1 - box.x0) / size) + 1,
    rows = Math.ceil((box.y1 - box.y0) / size) + 1;
  const col = (x: number) =>
    Math.max(0, Math.min(cols - 1, Math.round((x - box.x0) / size)));
  const row = (y: number) =>
    Math.max(0, Math.min(rows - 1, Math.round((y - box.y0) / size)));
  const at = (k: number) => ({
    x: box.x0 + (k % cols) * size,
    y: box.y0 + Math.floor(k / cols) * size,
  });
  const free = new Map<number, boolean>();
  const ok = (k: number) => {
    let v = free.get(k);
    if (v === undefined) {
      const q = at(k);
      v = open(q.x, q.y);
      free.set(k, v);
    }
    return v;
  };
  const start = col(from.x) + row(from.y) * cols;
  let goal = col(to.x) + row(to.y) * cols;
  // Aim for the nearest open ground when the tap lands on a trunk or a cliff.
  if (!ok(goal)) {
    let best = -1,
      d = Infinity;
    for (let j = -5; j <= 5; j++)
      for (let i = -5; i <= 5; i++) {
        const c = col(to.x) + i,
          r = row(to.y) + j;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const k = c + r * cols;
        if (ok(k) && Math.hypot(i, j) < d) {
          d = Math.hypot(i, j);
          best = k;
        }
      }
    if (best < 0) return null;
    goal = best;
  }
  const end = goal === col(to.x) + row(to.y) * cols ? to : at(goal);
  const g = new Map<number, number>([[start, 0]]);
  const prev = new Map<number, number>();
  const done = new Set<number>();
  const heap: [number, number][] = [];
  const push = (f: number, k: number) => {
    heap.push([f, k]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1,
          r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const h = (k: number) => {
    const q = at(k);
    return Math.hypot(q.x - end.x, q.y - end.y);
  };
  push(h(start), start);
  let steps = 0;
  while (heap.length && steps++ < 160000) {
    const [, k] = pop();
    if (done.has(k)) continue;
    if (k === goal) break;
    done.add(k);
    const c = k % cols,
      r = Math.floor(k / cols),
      here = k === start ? from : at(k);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue;
        const u = c + i,
          v = r + j;
        if (u < 0 || v < 0 || u >= cols || v >= rows) continue;
        const n = u + v * cols;
        if (done.has(n) || !ok(n)) continue;
        // No cutting a corner past a blocked neighbour.
        if (i && j && (!ok(c + i + r * cols) || !ok(c + v * cols))) continue;
        const there = at(n),
          mid = { x: (here.x + there.x) / 2, y: (here.y + there.y) / 2 };
        if (
          (k !== start && !open(mid.x, mid.y)) ||
          !link(here, mid) ||
          !link(mid, there)
        )
          continue;
        const cost =
          (g.get(k) ?? 0) + Math.hypot(i, j) * size * weight(there.x, there.y);
        if (cost < (g.get(n) ?? Infinity)) {
          g.set(n, cost);
          prev.set(n, k);
          push(cost + h(n), n);
        }
      }
  }
  if (goal !== start && !prev.has(goal)) return null;
  const cells: Pt[] = [];
  for (let k = goal; k !== start; k = prev.get(k)) cells.unshift(at(k));
  if (cells.length) cells[cells.length - 1] = end;
  else cells.push(end);
  // Straighten the grid steps wherever a direct line is just as safe.
  const clear = (a: Pt, b: Pt) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    let last = a;
    for (let s = 1; s <= n; s++) {
      const q = {
        x: a.x + ((b.x - a.x) * s) / n,
        y: a.y + ((b.y - a.y) * s) / n,
      };
      if (!open(q.x, q.y) || !link(last, q)) return false;
      // Keep a little margin so a step or two of drift cannot clip a cliff.
      for (const [u, v] of [
        [-2, -2],
        [2, -2],
        [-2, 2],
        [2, 2],
      ])
        if (!open(q.x + u, q.y + v) || !link(q, { x: q.x + u, y: q.y + v }))
          return false;
      if (weight(q.x, q.y) > weight(a.x, a.y)) return false;
      last = q;
    }
    return true;
  };
  const out: Pt[] = [];
  let from0 = from,
    i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clear(from0, cells[j])) j--;
    out.push(cells[j]);
    from0 = cells[j];
    i = j + 1;
  }
  return out;
}
