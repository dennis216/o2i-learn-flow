import { useEffect, useRef } from 'react';
import { explorer, still } from './islandWalker';

import type { Paint } from './islandPixels';
import { useLanguage } from '@/contexts/LanguageContext';
const rand = (n: number) => Math.abs(Math.sin(n * 123.831 + 5) * 9326) % 1;
const round = Math.round;
export default function Harbor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { t } = useLanguage();
  useEffect(() => {
    const el = canvas.current,
      c = el.getContext('2d'),
      pal = getComputedStyle(el)
        .getPropertyValue('--island-colors')
        .trim()
        .split(/\s+/);
    c.imageSmoothingEnabled = false;

    const r: Paint = (x, y, w, h, n) => {
      c.fillStyle = pal[n];
      c.fillRect(round(x), round(y), round(w), round(h));
    };
    const disk = (x: number, y: number, w: number, h: number, n: number) => {
      for (let j = -h; j <= h; j++) {
        const d = round(w * Math.sqrt(1 - (j * j) / h / h));
        r(x - d, y + j, 2 * d + 1, 1, n);
      }
    };
    const pine = (x: number, y: number, h: number, n: number) => {
      r(x - 1, y - h, 2, h, 40);
      for (let k = 0; k < h; k++) {
        const z = Math.floor(
          k *
            0.26 *
            (0.92 + 0.28 * Math.sin(k * 0.67)) *
            (0.8 + rand(k + x) * 0.36),
        );
        r(x - z, y - h + k, z * 2 + 1, 1, n);
        if (k % 5 === 0) r(x - z, y - h + k - 1, z, 1, 54);
        if (h > 34 && k % 6 === 1)
          r(x - z, y - h + k, Math.max(1, z * 0.45), 1, 55);
      }
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      last = -1000;
    function draw(ms: number) {
      if (!calm.matches) frame = requestAnimationFrame(draw);
      if (ms - last < 65 || (document.hidden && !calm.matches)) return;
      last = ms;
      const t = calm.matches ? 1 : ms / 1000;
      const sky = c.createLinearGradient(0, 0, 0, 156);
      [41, 38, 59, 60, 44, 45, 46, 47].forEach((n, i) =>
        sky.addColorStop(i / 7, pal[n]),
      );
      c.fillStyle = sky;
      c.fillRect(0, 0, 256, 155);
      for (let i = 0; i < 96; i++) {
        const x = rand(i) * 256,
          y = rand(i + 31) * 82;
        c.globalAlpha = 0.4 + Math.sin(i * 5 + t * 2) * 0.32;
        r(x, y, 1, 1, 35);
        if (i % 13 === 0) {
          r(x - 1, y, 3, 1, 35);
          r(x, y - 1, 1, 3, 35);
        }
      }
      c.globalAlpha = 1;
      for (let j = 0; j < 13; j++) {
        const y = 41 + rand(75 + j) * 80,
          x = ((rand(7 + j) * 348 + t * (1 + (j % 4) * 0.28)) % 348) - 62;
        for (let i = 0; i < 12; i++) {
          const w = 6 + rand(i + j) * 13,
            h = rand(i + j * 63) * 9;
          r(x + i * 4, y - h, w, h + 1, y < 78 ? 59 : 60);
          r(x + i * 4, y - h, w, 1, y < 78 ? 60 : 61);
          if (i % 3 === 0) r(x + i * 5, y + 4, w + 5, 1, 61);
        }
      }
      disk(69, 128, 31, 31, 46);
      disk(69, 128, 27, 27, 47);
      disk(69, 128, 24, 24, 35);
      for (let j = 0; j < 14; j++)
        r(26 + rand(j) * 60, 126 + j * 2, 10 + rand(j + 2) * 18, 1, 46);
      for (let i = 0; i < 256; i++) {
        const h =
          13 + 12 * Math.cos(i * 0.041) + Math.sin(i * 0.12) * 4 + rand(i) * 3;
        r(i, 153 - h, 1, h + 2, 59);
        r(i, 153 - h, 1, 2, 60);
        const near = 21 * Math.abs(Math.cos(i * 0.025)) ** 4 + rand(i + 21) * 3;
        r(i, 154 - near, 1, near + 1, 38);
        if (i % 4 === 2 && near > 9)
          pine(i, 157 - near, 4 + Math.floor(rand(i) * 7), 38);
      }
      const sea = c.createLinearGradient(0, 154, 0, 258);
      [60, 48, 51, 49, 50, 39].forEach((n, i) =>
        sea.addColorStop(i / 5, pal[n]),
      );
      c.fillStyle = sea;
      c.fillRect(0, 154, 256, 150);
      for (let j = 0; j < 800; j++) {
        const x = rand(j + 12) * 256 + Math.sin(t * 1.4 + j) * 2,
          y = 155 + rand(131 + j) * 102;
        const fire = Math.abs(x - 69) < (y - 135) * 0.34 + rand(j) * 7;
        r(
          x,
          y,
          1 + rand(j + 34) * (y - 145) * 0.16,
          1,
          fire ? [46, 47, 45, 61][j % 4] : [51, 48, 52, 50][j % 4],
        );
      }
      for (let j = 0; j < 4; j++) {
        const x = ((t * (j + 1) * 1.3 + j * 31) % 164) - 12,
          y = 162 + j * 8 + Math.sin(j + t);
        r(x - 5, y, 12, 2, 40);
        r(x - 3, y + 2, 8, 1, 39);
        r(x, y - 10, 1, 10, 41);
        for (let i = 0; i < 8; i++)
          r(x - i * 0.55, y - 10 + i, Math.ceil(i * 0.55), 1, 47);
        r(x - 9, y + 4, 10, 1, 53);
      }
      for (let k = 0; k < 6; k++) {
        const x = ((k * 13 + t * 3) % 280) - 10,
          y = 85 + Math.sin(t * 0.9 + k) * 6 + (k % 3) * 7;
        for (let i = -3; i <= 3; i++)
          r(x + i, y + Math.sin(k + t * 3.8) * Math.abs(i) * 0.58, 1, 1, 40);
      }
      // Granite bluff, banded tower, gallery, lantern and keeper's cottage.
      for (let i = 118; i < 256; i++) {
        const h =
          67 * Math.min(1, Math.sqrt((i - 118) / 61)) +
          Math.cos(i * 0.18) * 3 +
          rand(i) * 3;
        r(i, 208 - h, 1, h, 40);
        r(i, 208 - h, 1, h * 0.8, 38);
        r(i, 208 - h, 1, h * 0.42, 58);
        if (i % 13 < 5) r(i, 205 - h, 1, h * 0.72, 42);
        r(i, 203 - h, 1, 9, 54);
        r(i, 201 - h, 1, 5, 56);
        r(i, 200 - h, 1, 2, 57);
        r(i, 206 + Math.sin(i * 0.4 + t) * 2, 1, 2, 52);
      }
      for (let i = 0; i < 19; i++)
        pine(
          206 + i * 3,
          144 + rand(i) * 6,
          Math.floor(14 + rand(11 + i) * 32),
          i % 3 ? 54 : 40,
        );
      const sweep = Math.cos(t * 0.56);
      const reach = Math.abs(sweep) * 175;
      for (let i = 0; i < reach; i++) {
        c.globalAlpha = 0.26 * (1 - i / reach);
        r(184 + Math.sign(sweep) * i, 56 - i * 0.09, 1, 2 + i * 0.17, 47);
      }
      c.globalAlpha = 1;
      for (let j = 0; j < 70; j++) {
        const w = 10 + Math.floor(j * 0.109),
          n = (j > 12 && j < 27) || (j > 43 && j < 57);
        r(184 - w, 70 + j, 2 * w + 1, 1, 41);
        r(185 - w, 70 + j, w * 2 - 2, 1, n ? 19 : 60);
        r(185 - w, 70 + j, w * 1.16, 1, n ? 20 : 47);
        r(185 - w, 70 + j, 3, 1, n ? 21 : 35);
        if (j % 13 === 0) r(187 - w, 70 + j, 5, 1, n ? 19 : 61);
      }
      for (const y of [78, 107, 126]) {
        r(181, y, 6, 10, 39);
        r(182, y + 1, 3, 6, 12);
        r(179, y + 9, 10, 2, 42);
      }
      r(166, 66, 37, 5, 41);
      r(168, 67, 33, 1, 43);
      r(167, 59, 35, 1, 41);
      for (let i = 0; i < 9; i++) r(167 + i * 4, 59, 1, 8, 41);
      r(173, 46, 23, 19, 41);
      r(175, 48, 19, 15, 45);
      r(179, 48, 9, 15, 47);
      for (let i = 0; i < 4; i++) r(175 + i * 6, 47, 1, 18, 42);
      for (let i = 0; i < 13; i++) {
        r(184 - i, 34 + i, 1 + i * 2, 1, 41);
        r(184 - i, 34 + i, i, 1, 19);
      }
      r(182, 28, 3, 9, 41);
      r(184, 23, 1, 8, 41);
      r(184, 23, 8, 4, 20);
      const glow = c.createRadialGradient(
        184,
        55,
        1,
        184,
        55,
        26 + 4 * Math.sin(t * 2),
      );
      glow.addColorStop(0, pal[47]);
      glow.addColorStop(1, pal[12] + '00');
      c.fillStyle = glow;
      c.fillRect(151, 23, 66, 66);
      for (let j = 0; j < 2; j++) {
        const x = 147 + j * 55,
          y = 148 - j * 8;
        r(x, y - 16, 27, 17, 42);
        r(x + 2, y - 14, 22, 14, 44);
        for (let k = 0; k < 9; k++)
          r(x + 5 - k, y - 24 + k, 16 + 2 * k, 2, k % 3 ? 19 : 20);
        for (let i = 0; i < 3; i++) {
          r(x + 3 + i * 8, y - 11, 5, 7, 41);
          r(x + 4 + i * 8, y - 10, 3, 5, 46);
        }
        r(x + 17, y - 29, 4, 8, 41);
        for (let k = 0; k < 7; k++) {
          c.globalAlpha = 0.6 - k * 0.07;
          disk(
            x + 19 + Math.sin(t + k) * 2 + k,
            y - 29 - k * 3,
            2 + Math.floor(k * 0.6),
            2,
            61,
          );
        }
        c.globalAlpha = 1;
      }
      for (let j = 0; j < 256; j++) {
        const y =
          224 + Math.sin(j / 39) * 14 - Math.abs(j - 127) * 0.1 + rand(j) * 3;
        r(j, y, 1, 310 - y, 40);
        r(j, y, 1, 14, 54);
        r(j, y, 1, 5, 56);
        r(j, y - 1, 1, 3, 57);
        for (let i = 0; i < 3; i++)
          r(
            j,
            y + rand(i * 55 + j) * 45,
            1 + rand(i + j) * 3,
            1,
            [55, 54, 39][i],
          );
      }
      for (let i = 0; i < 8; i++) {
        pine(
          i * 7 - 4,
          230 + rand(i) * 14,
          Math.floor(110 - i * 10 + rand(i) * 20),
          i % 2 ? 41 : 40,
        );
        pine(
          260 - i * 8,
          212 + rand(i + 6) * 16,
          Math.floor(120 - i * 12 + rand(i) * 28),
          i % 2 ? 41 : 40,
        );
      }
      for (let i = 0; i < 46; i++) {
        const x = rand(i) * 256,
          y = 246 + rand(i + 61) * 48;
        r(x, y - 5, 1, 6, 55);
        r(x - 1, y - 6, 3, 3, [25, 45, 46, 52][i % 4]);
        r(x, y - 6, 1, 1, 47);
      }
      c.save();
      // A windblown scarf catches the last light on the headland.
      disk(130, 235, 14, 3, 40);
      c.translate(129, 234);
      c.scale(1.32, 1.32);
      explorer(
        r,
        { ...still, face: 'up', seconds: t, wind: 1, reduced: calm.matches },
        { necker: 12, pack: true, hair: 2 },
        false,
        false,
      );
      c.restore();
      for (let i = 0; i < 16; i++)
        r(
          122 - i,
          215 + Math.sin(i * 0.35 + t * 3) * 2 - i * 0.1,
          2,
          i > 12 ? 2 : 3,
          12,
        );
      for (let i = 0; i < 42; i++) {
        const x = 105 + rand(i) * 48,
          y = 234 + rand(i + 67) * 8;
        if (Math.abs(x - 129) > 5 || y > 236)
          r(x, y, 1, 2 + rand(80 + i) * 4, i % 4 ? 55 : 57);
      }
      for (let j = 0; j < 20; j++) {
        c.globalAlpha = 0.5 + 0.4 * Math.cos(j + t * 1.8);
        r(
          rand(j) * 256 + 3 * Math.sin(j + t),
          213 + rand(j + 5) * 74 + Math.sin(t + j) * 4,
          2,
          2,
          46,
        );
      }
      c.globalAlpha = 1;
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="isle-jacket">
      <canvas
        ref={canvas}
        width={256}
        height={300}
        role="img"
        aria-label={t('Seven lights home', '七盏归航灯')}
      />
    </div>
  );
}
