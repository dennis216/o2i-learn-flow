import type { KitSprite } from '../islandKitHouses';

// Local coordinates are relative to the sill. Clone both planes so legacy
// scenes sharing the base kit never see the courtyard dressing.
export function farmFinish(id: string, kit: KitSprite): KitSprite {
  if (!['F02', 'F03', 'F04', 'F21', 'F22', 'F23', 'F24'].includes(id)) return kit;
  function copy(src: HTMLCanvasElement) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const g = c.getContext('2d')!;
    g.drawImage(src, 0, 0);
    g.translate(kit.ox, kit.oy);
    return g;
  }
  let ctx = copy(kit.img);
  const body = ctx;
  const img = ctx.canvas;
  const front = kit.front && copy(kit.front);
  const plank = '#925536',
    light = '#e2aa69',
    dark = '#593931',
    metal = '#798689',
    cream = '#ffdda0';
  function box(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function post(x: number, y: number, h: number) {
    box(x, y, 3, h, dark);
    box(x, y, 2, h - 1, plank);
    box(x, y, 1, h - 2, light);
    box(x, y + h - 3, 3, 2, metal);
  }
  function sprig(x: number, y: number) {
    box(x, y - 5, 1, 6, '#405d3b');
    for (let i = 0; i < 4; i++) {
      const dx = x + (i % 2 ? -2 : 1);
      box(dx, y - 2 - i, 2, 2, '#477651');
      box(dx, y - 3 - i, 2, 1, i % 2 ? '#8fb75b' : '#b9cf68');
    }
  }
  function rack(x: number, y: number) {
    box(x, y, 14, 7, dark);
    for (let i = 0; i < 13; i++)
      box(x + i, y - ((i * 3) % 5), 1, 8, i % 3 === 0 ? '#bb7737' : i % 2 ? '#f2c365' : '#d89746');
    for (let i = 0; i < 14; i += 4) box(x + i, y + 1, 1, 6, plank);
    box(x - 1, y + 1, 16, 2, plank);
    box(x - 1, y + 1, 16, 1, light);
    box(x, y + 6, 14, 1, dark);
  }
  if (id === 'F02') {
    // Jade glazing, a brick sill, alternating seed trays and roof vents.
    for (const x of [-23, -15, 8, 16]) {
      box(x, -19, 7, 12, '#548b8766');
      box(x, -9, 7, 3, '#995738');
      box(x, -9, 7, 1, '#e3a166');
      sprig(x + 3, -10);
      box(x + 1, -18, 1, 4, '#cdfff0a0');
      box(x + 2, -19, 1, 3, '#cdfff0a0');
      box(x, -23, 1, 17, '#567877');
      box(x, -7, 7, 1, '#693e33');
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const x = side * (6 + i),
          y = -58 + Math.floor(i * 0.6);
        box(x, y, 1, 10, '#486769');
        box(x, y, 1, 6, '#9fdbd3');
        box(x, y, 1, 1, '#fff6d3');
        box(x, y + 6, 1, 1, '#57898c');
      }
      post(side < 0 ? -9 : 6, -25, 25);
    }
    box(-10, -26, 20, 2, plank);
    box(-10, -26, 20, 1, cream);
    for (const y of [-19, -12]) box(-5, y, 10, 1, '#ae8361');
    box(-5, -5, 10, 4, '#be8853');
    box(-5, -5, 10, 1, light);
  } else if (id === 'F03') {
    for (const x of [-32, 15]) {
      box(x, -26, 17, 2, '#ab6842');
      box(x, -24, 17, 1, '#793f30');
      box(x, -7, 17, 1, '#dbb289');
      box(x, -2, 17, 2, '#554540');
      for (let i = 0; i < 16; i += 5) box(x + i, -4, 3, 1, '#b8a58a');
    }
    box(-6, -39, 12, 10, dark);
    box(-5, -38, 10, 8, '#45606a');
    for (const x of [-5, 1]) {
      box(x, -38, 4, 3, '#9ac2bf');
      box(x, -38, 1, 2, '#f9ebbf');
    }
    box(-1, -38, 2, 8, cream);
    box(-5, -35, 10, 1, cream);
    box(-7, -30, 14, 1, light);
    box(-37, -22, 3, 17, plank);
    box(-36, -22, 1, 17, light);
    for (const x of [-12, 8])
      for (const y of [-19, -8]) {
        box(x, y, 5, 1, dark);
        box(x + 1, y, 1, 1, metal);
      }
    box(-14, -2, 28, 1, '#aa8261');
  } else if (id === 'F21') {
    for (const x of [-27, -8, 11]) {
      const w = x === 11 ? 7 : 15;
      box(x, -19, w, 15, '#372932');
      box(x + 1, -16, w - 2, 11, '#513832');
      for (let i = 1; i < w; i += 4) box(x + i, -15, 1, 11, '#604337');
      for (let i = 0; i < 4; i++) box(x + i, -5 + i, w - 2 * i, 1, '#78523d');
    }
    rack(-27, -9);
    post(8, -19, 19);
    if (front) {
      ctx = front;
      // Split the shingle field with a drip edge and a ventilated hay loft.
      box(-31, -32, 62, 2, '#5b3c33');
      box(-31, -33, 62, 1, '#ad7452');
      box(-10, -47, 20, 14, dark);
      box(-9, -47, 18, 12, plank);
      for (const x of [-8, 6]) post(x, -46, 12);
      box(-5, -45, 10, 9, '#463235');
      for (let y = -44; y < -35; y += 2) box(-5, y, 10, 1, '#be8253');
      for (let i = 0; i < 9; i++) {
        const w = 2 + i;
        box(-w, -55 + i, w * 2, 1, i % 3 ? '#99563d' : '#ba7450');
        for (const x of [-w, w - 1]) box(x, -55 + i, 2, 1, '#edc68d');
      }
      box(-12, -47, 24, 1, light);
      box(-11, -34, 22, 1, light);
      for (const x of [-30, -10, 10, 28]) {
        post(x, -15, 24);
        for (let i = 0; i < 6; i++) box(x + (x > 20 ? -i : i), -10 - i, 3, 2, plank);
      }
      box(-31, -17, 63, 2, dark);
      box(-31, -17, 63, 1, light);
      for (let x = -29; x < 31; x += 6) box(x, -19, 3, 2, plank);
      box(-28, 0, 18, 2, plank);
      box(-28, 0, 18, 1, light);
      box(13, 1, 15, 2, plank);
      box(13, 1, 15, 1, light);
    }
  } else if (id === 'F23') {
    for (const x of [-38, -24, -10, 4]) {
      box(x, -33, 12, 6, dark);
      for (const y of [-32, -30, -28]) box(x + 1, y, 10, 1, '#c89764');
    }
    for (const x of [-29, 3]) post(x, -27, 27);
    rack(25, -9);
    if (front) {
      ctx = front;
      post(40, -23, 23);
      box(35, -9, 6, 2, plank);
      box(35, -9, 6, 1, light);
    }
  } else if (id === 'F04') {
    // Hood over the sliding hen door, straw-lined boxes below the hinged lid.
    box(7, -22, 14, 3, dark);
    box(7, -22, 14, 1, light);
    for (const x of [8, 19]) post(x, -19, 13);
    for (const x of [-36, -30]) {
      box(x, -16, 6, 7, dark);
      box(x, -11, 6, 2, '#d79742');
      box(x + 1, -13, 2, 2, cream);
      box(x + 3, -12, 2, 2, '#fff3cc');
    }
    box(-37, -18, 13, 2, plank);
    box(-37, -18, 13, 1, light);
    // Ridge lantern with a small stepped cap.
    box(-5, -58, 10, 10, dark);
    for (let y = -56; y < -49; y += 2) box(-4, y, 8, 1, light);
    for (let i = 0; i < 5; i++) box(-2 - i, -63 + i, 4 + i * 2, 1, i % 2 ? '#bc7252' : '#964a38');
    box(-7, -58, 14, 1, cream);
  } else if (id === 'F22') {
    box(1, -10, 13, 2, plank);
    box(1, -10, 13, 1, light);
    for (const x of [3, 7, 11]) {
      box(x, -13, 1, 11, light);
      box(x - 1, -5, 3, 3, metal);
      box(x - 1, -5, 3, 1, '#c4d2ce');
    }
    box(1, -8, 13, 2, dark);
    box(1, -8, 13, 1, '#be824a');
    for (let i = 0; i < 6; i++) {
      box(-10 + i, -16 + i, 2, 2, light);
      box(-5 + i, -11 - i, 2, 2, light);
    }
    box(-14, -26, 28, 3, dark);
    box(-14, -26, 28, 1, light);
  } else {
    for (const x of [-12, 10]) post(x, -20, 20);
    box(-10, -19, 14, 2, plank);
    box(-10, -19, 14, 1, cream);
    box(4, -12, 6, 6, '#476775');
    box(5, -11, 4, 3, '#a6d8ce');
    box(6, -12, 1, 6, cream);
    for (let i = 0; i < 5; i++) box(-13 + i * 5, -23, 4, 2, i % 2 ? '#669289' : '#78a28a');
  }
  // Low planting along the wall foot (round I8), clear of doors and steps:
  // the buildings grow out of the lawn instead of being set down on it.
  ctx = body;
  const beds: Record<string, [number, number, number][]> = {
    F02: [[-27, -9, 1], [9, 27, 1]],
    F03: [[-47, -35, 1], [17, 44, 1]],
    F04: [[23, 30, 1]],
    F22: [[8, 17, 1]],
    F23: [[-42, -30, 1]],
  };
  for (const [x0, x1, y] of beds[id] ?? [])
    for (let x = x0, i = 0; x < x1; x += 4 + (i % 2), i++) {
      const h = 3 + ((i * 7 + x0 * x0) % 3);
      box(x, y - 1, 5, 2, '#23502f');
      box(x, y - h, 4, h - 1, '#2f6d36');
      box(x + 1, y - h - 1, 3, 2, '#4f963c');
      box(x + 1, y - h - 1, 2, 1, '#84bb4c');
      box(x - 1, y - 2, 1, 2, '#3c7d36');
      if (i % 2) { box(x + 2, y - h, 2, 1, ['#f6d96b', '#f0a3ad', '#fff3dc'][(i + id.charCodeAt(2)) % 3]); }
    }
  let cold: KitSprite | undefined;
  return { ...kit, img, front: front?.canvas, winter: kit.winter && (() => (cold ??= farmFinish(id, kit.winter!()))) };
}
