// Round-6 art sample: a small playable area drawn only with the new
// hand-authored sprite sheet. Dev-only route /arcade/sample. It does not
// touch the real game's save, question bank or database.
import { useEffect, useRef, useState } from 'react';
import { actor as oldActor, type Paint } from './islandPixels';
import { still } from './islandWalker';
import { ART } from './islandArt';
import {
  atlas,
  BRIDGE,
  blockedInside,
  blockedOutside,
  DOOR_X,
  HOUSE_Y,
  houseRect,
  type Level,
  MAP_H,
  MAP_W,
  paintGround,
  ROOMS,
  type Season,
  SEASONS,
  type Thing,
  THINGS,
  TILE,
  WALL_H,
  setView,
  view,
  type View,
  VIEWS,
} from './islandSample/sampleWorld';

// The view in game pixels: the window divided by a whole-number zoom, so
// every game pixel is exactly zoom x zoom screen pixels (no uneven scaling).
let VW = 384;
let VH = 216;
type Face = 'down' | 'up' | 'left' | 'right';
type Time = 'day' | 'dusk' | 'night';
type Actor = {
  x: number;
  y: number;
  face: Face;
  walk: number;
  moving: boolean;
};
type Line = { name: string; portrait: string; text: string };

const REEVA_PATH: [number, number][] = [
  [470, 470],
  [610, 470],
  [610, 506],
  [500, 506],
  [380, 470],
  [360, 430],
  [360, 470],
];

const TALK: Line[] = [
  {
    name: 'Reeva',
    portrait: 'reeva_portrait',
    text: '早呀！书摊今天进了新的练习册。桥修好以后，去镇上的路就近多了。',
  },
  {
    name: 'Reeva',
    portrait: 'reeva_portrait',
    text: '想升级农舍？先把学习台上的题做完，攒够木料，我帮你去找木匠。',
  },
];

export default function IslandSample() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [season, setSeason] = useState<Season>('summer');
  const [time, setTime] = useState<Time>('day');
  const [rain, setRain] = useState(false);
  const [level, setLevel] = useState<Level>(1);
  const [debug, setDebug] = useState(false);
  // Stage 1: the old game's character (islandWalker.explorer) is back as the
  // default; the round-6 sprite stays switchable for comparison.
  const [cast, setCast] = useState<'old' | 'new'>('old');
  const [camView, setCamView] = useState<View>(view);
  // Where the player stood, kept when the scene restarts for a new view.
  const keep = useRef<{ x: number; y: number; face: Face } | null>(null);
  const [scale, setScale] = useState(4);
  const [line, setLine] = useState<Line | null>(null);
  const [hint, setHint] = useState('');
  const [where, setWhere] = useState<'out' | 'in'>('out');
  const opts = useRef({ season, time, rain, level, debug, cast });
  opts.current = { season, time, rain, level, debug, cast };
  const lineRef = useRef<Line | null>(null);
  lineRef.current = line;
  const talkIndex = useRef(0);

  // Stage 1 zoom test: 3x, 4x or 5x (4x is the candidate default).
  const [zoom, setZoom] = useState<3 | 4 | 5>(4);
  const [, setDims] = useState('');
  useEffect(() => {
    const fit = () => {
      VW = Math.min(MAP_W, Math.ceil(innerWidth / zoom));
      VH = Math.min(MAP_H, Math.ceil(innerHeight / zoom));
      setScale(zoom);
      setDims(VW + 'x' + VH);
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [zoom]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    let raf = 0;
    let alive = true;
    setView(camView);
    const img = new Image();
    img.src = VIEWS[camView].url;
    const keys = new Set<string>();
    const player: Actor = {
      x: keep.current?.x ?? DOOR_X,
      y: keep.current?.y ?? HOUSE_Y + 22,
      face: keep.current?.face ?? 'down',
      walk: 0,
      moving: false,
    };
    const reeva: Actor = {
      x: 470,
      y: 470,
      face: 'right',
      walk: 0,
      moving: false,
    };
    let reevaLeg = 1;
    let reevaWait = 0;
    let scene: 'out' | 'in' = 'out';
    let fade = 0; // >0 fading out, then switch, then fade in
    let pending: (() => void) | null = null;
    let tick = 0;
    let pointer: { x: number; y: number } | null = null;
    // Ground cache per (season, wet): three water frames.
    const groundCache = new Map<string, HTMLCanvasElement[]>();
    let sheetData: ImageData | null = null;

    const ground = (s: Season, wet: boolean) => {
      const key = s + wet;
      let g = groundCache.get(key);
      if (!g && sheetData) {
        g = [0, 1, 2].map((f) => {
          const c = document.createElement('canvas');
          c.width = MAP_W;
          c.height = MAP_H;
          c.getContext('2d')!.putImageData(
            paintGround(sheetData!, s, wet, f),
            0,
            0,
          );
          return c;
        });
        groundCache.set(key, g);
      }
      return g;
    };

    const spr = (name: string, x: number, y: number, alpha = 1) => {
      const f = atlas[name];
      if (!f) return;
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.drawImage(
        img,
        f[0],
        f[1],
        f[2],
        f[3],
        Math.round(x - f[4]),
        Math.round(y - f[5]),
        f[2],
        f[3],
      );
      if (alpha < 1) ctx.globalAlpha = 1;
    };
    const name = (t: Thing) => {
      const o = opts.current;
      return t.sprite
        .replace('{s}', o.season)
        .replace('{n}', o.time === 'day' ? 'day' : 'night')
        .replace('{fire}', o.time === 'day' ? 'off' : 'on')
        .replace('{f}', String((tick >> 5) % 2));
    };
    // The old character is painted by the old game's own code at 1x into a
    // scratch canvas, then copied whole, so its pixels stay crisp.
    const pix = document.createElement('canvas');
    pix.width = 160;
    pix.height = 128;
    const pc = pix.getContext('2d')!;
    const pal = getComputedStyle(document.documentElement)
      .getPropertyValue('--island-colors')
      .trim()
      .split(/\s+/);
    ART.forEach((c, i) => (pal[200 + i] = c));
    const paint: Paint = (x, y, w, h, n) => {
      pc.fillStyle = pal[n];
      pc.fillRect(x + 64, y + 92, w, h);
    };
    const drawOld = (who: string, a: Actor) => {
      pc.clearRect(0, 0, 160, 128);
      const step = a.moving ? Math.floor(a.walk * (8 / 6)) % 8 : -1;
      oldActor(
        paint,
        undefined,
        0,
        a.moving ? Math.round(Math.sin((step * Math.PI) / 4) * 2) : 0,
        false,
        who !== 'player',
        who === 'player' ? {} : { shirt: 29, hair: 2 },
        {
          ...still,
          face: a.face === 'up' ? 'up' : a.face === 'down' ? 'down' : 'side',
          step,
          seconds: tick / 60,
          idle: a.moving ? 0 : 1,
        },
      );
      ctx.save();
      ctx.translate(Math.round(a.x), Math.round(a.y));
      if (a.face === 'left') ctx.scale(-1, 1);
      ctx.drawImage(pix, -64, -92);
      ctx.restore();
    };
    const drawFigure = (who: string, a: Actor) => {
      if (opts.current.cast === 'old' && who === 'player') drawOld(who, a);
      else spr(actorFrame(who, a), a.x, a.y, ctx.globalAlpha);
    };
    const drawActor = (who: string, a: Actor) => {
      spr('shadow_actor', a.x, a.y);
      drawFigure(who, a);
    };
    const actorFrame = (who: string, a: Actor) =>
      a.moving
        ? `${who}_walk_${a.face}_${Math.floor(a.walk) % 6}`
        : `${who}_idle_${a.face}_${(tick >> 5) % 2}`;

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k))
        e.preventDefault();
      if (down) {
        keys.add(k);
        if (k === 'e' || k === ' ' || k === 'enter') interact();
      } else keys.delete(k);
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);

    const toScreen = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * VW,
        y: ((e.clientY - r.top) / r.height) * VH,
      };
    };
    const pd = (e: PointerEvent) => {
      if (lineRef.current) {
        interact();
        return;
      }
      pointer = toScreen(e);
      cv.setPointerCapture(e.pointerId);
    };
    const pm = (e: PointerEvent) => {
      if (pointer) pointer = toScreen(e);
    };
    const pu = () => {
      if (pointer) {
        const near = nearest();
        if (near) interact();
      }
      pointer = null;
    };
    cv.addEventListener('pointerdown', pd);
    cv.addEventListener('pointermove', pm);
    cv.addEventListener('pointerup', pu);

    const goto = (fn: () => void) => {
      if (fade) return;
      fade = 1;
      pending = fn;
    };

    // What the player is facing and close to.
    const nearest = (): string | null => {
      const fx =
        player.x +
        (player.face === 'left' ? -10 : player.face === 'right' ? 10 : 0);
      const fy =
        player.y +
        (player.face === 'up' ? -10 : player.face === 'down' ? 8 : 0);
      if (scene === 'out') {
        if (Math.hypot(reeva.x - player.x, reeva.y - player.y) < 22)
          return 'reeva';
        if (Math.abs(fx - DOOR_X) < 10 && Math.abs(fy - (HOUSE_Y - 10)) < 12)
          return 'door';
        if (Math.hypot(fx - 262, fy - 222) < 12) return 'mail';
        return null;
      }
      const r = ROOMS[opts.current.level];
      for (const t of r.things) {
        if (!t.solid) continue;
        if (Math.hypot(fx - t.x, fy - (t.y + t.solid[1] / 2)) < 20) {
          if (t.sprite.startsWith('bed')) return 'bed';
          if (t.sprite === 'study_desk') return 'desk';
          if (t.sprite === 'chest') return 'chest';
          if (t.sprite.startsWith('fireplace')) return 'fire';
        }
      }
      return null;
    };

    function interact() {
      if (lineRef.current) {
        const i = TALK.indexOf(lineRef.current);
        if (
          lineRef.current.name === 'Reeva' &&
          i >= 0 &&
          i < TALK.length - 1 &&
          talkIndex.current === i
        ) {
          talkIndex.current = i + 1;
          setLine(TALK[i + 1]);
        } else setLine(null);
        return;
      }
      const n = nearest();
      if (n === 'reeva') {
        talkIndex.current = 0;
        reeva.face =
          Math.abs(player.x - reeva.x) > Math.abs(player.y - reeva.y)
            ? player.x < reeva.x
              ? 'left'
              : 'right'
            : player.y < reeva.y
              ? 'up'
              : 'down';
        reeva.moving = false;
        setLine(TALK[0]);
      } else if (n === 'door') {
        goto(() => {
          scene = 'in';
          setWhere('in');
          const r = ROOMS[opts.current.level];
          player.x = r.door;
          player.y = WALL_H + r.h * TILE - 8;
          player.face = 'up';
        });
      } else if (n === 'mail') {
        setLine({
          name: '信箱',
          portrait: '',
          text: '一封居民来信：“东边的旧桥需要修，修桥任务要先完成对应知识点的挑战。”（样板区演示，正式任务在主游戏里接。）',
        });
      } else if (n === 'bed') {
        setLine({
          name: '床',
          portrait: '',
          text: '睡到第二天早上。（样板区只切换到白天。）',
        });
        setTime('day');
      } else if (n === 'desk') {
        setLine({
          name: '学习台',
          portrait: '',
          text: '学习台会接网站原有题库，在主游戏里答题。样板区只验收美术和场景，这里不出题。',
        });
      } else if (n === 'chest') {
        setLine({
          name: '储物箱',
          portrait: '',
          text: '箱子是空的。物品系统在主游戏里。',
        });
      } else if (n === 'fire') {
        setLine({
          name: '壁炉',
          portrait: '',
          text: '天黑以后壁炉会自动点着，屋里会更暖、更亮。',
        });
      }
    }

    const step = (
      a: Actor,
      dx: number,
      dy: number,
      speed: number,
      inside: boolean,
    ) => {
      const lv = opts.current.level;
      const blocked = (x: number, y: number) =>
        inside ? blockedInside(x, y, lv) : blockedOutside(x, y, lv);
      const len = Math.hypot(dx, dy) || 1;
      const vx = (dx / len) * speed,
        vy = (dy / len) * speed;
      if (!blocked(a.x + vx, a.y)) a.x += vx;
      if (!blocked(a.x, a.y + vy)) a.y += vy;
      a.face =
        Math.abs(dx) > Math.abs(dy)
          ? dx < 0
            ? 'left'
            : 'right'
          : dy < 0
            ? 'up'
            : 'down';
      a.moving = true;
      a.walk += speed * 0.16;
    };

    const update = () => {
      tick++;
      if (fade > 0) {
        fade += 0.08;
        if (fade >= 1 && pending) {
          pending();
          pending = null;
          fade = -1;
        }
        return;
      }
      if (fade < 0) fade = Math.min(0, fade + 0.08);
      if (lineRef.current) {
        player.moving = false;
        return;
      }
      let dx = 0,
        dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx--;
      if (keys.has('arrowright') || keys.has('d')) dx++;
      if (keys.has('arrowup') || keys.has('w')) dy--;
      if (keys.has('arrowdown') || keys.has('s')) dy++;
      if (pointer) {
        const cam = lastCam;
        const px = pointer.x + cam.x - player.x,
          py = pointer.y + cam.y - (player.y - 12);
        if (Math.hypot(px, py) > 6) {
          dx = px;
          dy = py;
        }
      }
      const inside = scene === 'in';
      if (dx || dy) step(player, dx, dy, keys.has('shift') ? 1.6 : 1, inside);
      else player.moving = false;
      if (inside) {
        const r = ROOMS[opts.current.level];
        if (
          player.y > WALL_H + r.h * TILE - 3 &&
          Math.abs(player.x - r.door) < 9
        )
          goto(() => {
            scene = 'out';
            setWhere('out');
            player.x = DOOR_X;
            player.y = HOUSE_Y + 10;
            player.face = 'down';
          });
      } else {
        // Reeva walks her loop and pauses at the corners.
        if (reevaWait > 0) {
          reevaWait--;
          reeva.moving = false;
        } else {
          const [tx, ty] = REEVA_PATH[reevaLeg];
          const ddx = tx - reeva.x,
            ddy = ty - reeva.y;
          if (Math.hypot(ddx, ddy) < 1) {
            reevaLeg = (reevaLeg + 1) % REEVA_PATH.length;
            reevaWait = 90;
          } else {
            const near =
              Math.hypot(reeva.x - player.x, reeva.y - player.y) < 14;
            if (near) reeva.moving = false;
            else {
              const len = Math.hypot(ddx, ddy);
              reeva.x += (ddx / len) * 0.55;
              reeva.y += (ddy / len) * 0.55;
              reeva.face =
                Math.abs(ddx) > Math.abs(ddy)
                  ? ddx < 0
                    ? 'left'
                    : 'right'
                  : ddy < 0
                    ? 'up'
                    : 'down';
              reeva.moving = true;
              reeva.walk += 0.09;
            }
          }
        }
      }
      const n = nearest();
      const h =
        n === 'reeva'
          ? 'E / 点击：和 Reeva 说话'
          : n === 'door'
            ? 'E / 点击：进屋'
            : n === 'mail'
              ? 'E：看信箱'
              : n === 'bed'
                ? 'E：睡觉'
                : n === 'desk'
                  ? 'E：学习台'
                  : n === 'chest'
                    ? 'E：储物箱'
                    : n === 'fire'
                      ? 'E：壁炉'
                      : '';
      setHint((old) => (old === h ? old : h));
    };

    let cam: { x: number; y: number } | null = null;
    let lastCam = { x: 0, y: 0 };
    const camera = () => {
      if (scene === 'in') {
        const r = ROOMS[opts.current.level];
        const W = r.w * TILE,
          H = WALL_H + r.h * TILE;
        const cx =
          W <= VW
            ? (W - VW) / 2
            : Math.max(0, Math.min(W - VW, player.x - VW / 2));
        const cy =
          H <= VH
            ? (H - VH) / 2
            : Math.max(0, Math.min(H - VH, player.y - 12 - VH / 2));
        return { x: Math.round(cx), y: Math.round(cy) };
      }
      // Smooth follow, clamped to the map, drawn at whole game pixels.
      const tx = Math.max(0, Math.min(MAP_W - VW, player.x - VW / 2)),
        ty = Math.max(0, Math.min(MAP_H - VH, player.y - 12 - VH / 2));
      if (!cam || Math.hypot(tx - cam.x, ty - cam.y) > 120)
        cam = { x: tx, y: ty };
      cam.x += (tx - cam.x) * 0.18;
      cam.y += (ty - cam.y) * 0.18;
      if (Math.abs(tx - cam.x) < 0.3) cam.x = tx;
      if (Math.abs(ty - cam.y) < 0.3) cam.y = ty;
      return { x: Math.round(cam.x), y: Math.round(cam.y) };
    };

    const lights: { x: number; y: number; r: number; warm: boolean }[] = [];

    const drawOutside = (cam: { x: number; y: number }) => {
      const o = opts.current;
      const g = ground(o.season, o.rain);
      if (g) ctx.drawImage(g[(tick >> 4) % 3], -cam.x, -cam.y);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      // Flat things.
      for (const t of THINGS) if (t.ground) spr(name(t), t.x, t.y);
      // Bridge: shadow on the water, deck, then the stone footing on the south bank.
      ctx.fillStyle = 'rgba(10,30,50,0.35)';
      ctx.fillRect(BRIDGE.x + 48, BRIDGE.y0 + 8, 4, BRIDGE.y1 - BRIDGE.y0 - 8);
      for (let y = 344; y < 408; y += 16) spr('bridge_deck', BRIDGE.x, y);
      spr('abutment', BRIDGE.x + 24, 418);
      // Everything that stands up, sorted by its foot.
      type D = { y: number; draw: () => void };
      const list: D[] = [];
      for (const t of THINGS) {
        if (t.ground) continue;
        list.push({
          y: t.y,
          draw: () => {
            if (t.shadow) spr(t.shadow, t.x, t.y);
            spr(name(t), t.x, t.y);
          },
        });
        if (t.light && o.time !== 'day')
          lights.push({
            x: t.x,
            y: t.y + (t.lightY ?? 0),
            r: t.light,
            warm: true,
          });
      }
      for (const [x, y] of [
        [BRIDGE.x + 3, 352],
        [BRIDGE.x + 45, 352],
        [BRIDGE.x + 3, 410],
        [BRIDGE.x + 45, 410],
      ])
        list.push({ y, draw: () => spr('bridge_post', x, y) });
      // Farmhouse.
      const h = houseRect(o.level);
      const snow = o.season === 'winter' ? '_snow' : '';
      // The house is never faded. When it covers the player (the player is
      // further back, so drawn first), only the player's figure shows
      // faintly through it, drawn again on top at low opacity.
      const behind =
        player.y < HOUSE_Y - 8 &&
        player.y > h.top + 4 &&
        player.x > h.left + 4 &&
        player.x < h.left + h.w - 4;
      list.push({
        y: HOUSE_Y - 8,
        draw: () => {
          ctx.fillStyle = 'rgba(20,34,18,0.28)';
          ctx.fillRect(h.x0 - 2, HOUSE_Y - 6, h.x1 - h.x0 + 4, 3);
          spr(
            `house${o.level}_${o.time === 'day' ? 'day' : 'night'}${snow}`,
            h.left + h.w / 2,
            HOUSE_Y,
          );
        },
      });
      if (o.time !== 'day') {
        for (const wx of [
          ...{ 1: [22, 82], 2: [22, 82, 112], 3: [22, 74, 100, 114] }[
            o.level
          ].map((x) => h.left + x),
          DOOR_X,
        ])
          lights.push({ x: wx, y: HOUSE_Y - 26, r: 34, warm: true });
      }
      for (const [who, a] of [
        ['player', player],
        ['reeva', reeva],
      ] as const)
        list.push({
          y: a.y,
          draw: () => drawActor(who, a),
        });
      list.sort((a, b) => a.y - b.y);
      for (const d of list) d.draw();
      if (behind) {
        ctx.globalAlpha = 0.38;
        drawFigure('player', player);
        ctx.globalAlpha = 1;
      }
      if (o.debug) {
        ctx.strokeStyle = 'rgba(255,0,0,.8)';
        ctx.lineWidth = 1;
        for (const t of THINGS)
          if (t.solid)
            ctx.strokeRect(
              t.x + t.solid[0] + 0.5,
              t.y + t.solid[1] + 0.5,
              t.solid[2],
              t.solid[3],
            );
        ctx.strokeRect(
          h.x0 + 0.5,
          h.back + 0.5,
          h.x1 - h.x0,
          HOUSE_Y - 10 - h.back,
        );
        ctx.fillStyle = '#ff0';
        ctx.fillRect(Math.round(player.x) - 1, Math.round(player.y) - 1, 2, 2);
      }
      ctx.restore();
    };

    const drawInside = (cam: { x: number; y: number }) => {
      const o = opts.current;
      const r = ROOMS[o.level];
      ctx.fillStyle = '#1b1310';
      ctx.fillRect(0, 0, VW, VH);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      for (let tx = 0; tx < r.w; tx++) {
        spr(`wall_${r.wall}_${tx % 4}`, tx * TILE, 0);
        for (let ty = 0; ty < r.h; ty++)
          spr(`floor_${(tx * 3 + ty) % 4}`, tx * TILE, WALL_H + ty * TILE);
      }
      for (const wx of r.windows)
        spr(o.time === 'day' ? 'win_in_day' : 'win_in_night', wx, 6);
      // Daylight from the windows falls on the floor.
      if (o.time === 'day')
        for (const wx of r.windows) {
          ctx.fillStyle = 'rgba(255,240,190,0.16)';
          ctx.beginPath();
          ctx.moveTo(wx + 2, WALL_H);
          ctx.lineTo(wx + 18, WALL_H);
          ctx.lineTo(wx + 26, WALL_H + 30);
          ctx.lineTo(wx + 8, WALL_H + 30);
          ctx.fill();
        }
      if (r.partition) {
        const p = r.partition;
        ctx.fillStyle = '#7a5434';
        ctx.fillRect(p.x - 3, WALL_H - 4, 6, p.gap[0] - WALL_H + 4);
        ctx.fillRect(p.x - 3, p.gap[1], 6, WALL_H + r.h * TILE - p.gap[1]);
        ctx.fillStyle = '#a77a4c';
        ctx.fillRect(p.x - 3, WALL_H - 4, 2, p.gap[0] - WALL_H + 4);
        ctx.fillRect(p.x - 3, p.gap[1], 2, WALL_H + r.h * TILE - p.gap[1]);
      }
      // Door mat and the bottom wall edge.
      spr('doormat', r.door - 9, WALL_H + r.h * TILE - 8);
      ctx.fillStyle = '#2a1c16';
      ctx.fillRect(0, WALL_H + r.h * TILE, r.door - 10, 4);
      ctx.fillRect(
        r.door + 10,
        WALL_H + r.h * TILE,
        r.w * TILE - r.door - 10,
        4,
      );
      for (const t of r.things) if (t.ground) spr(name(t), t.x, t.y);
      const list: { y: number; draw: () => void }[] = [];
      for (const t of r.things) {
        if (t.ground) continue;
        list.push({ y: t.y, draw: () => spr(name(t), t.x, t.y) });
        if (t.light && o.time !== 'day')
          lights.push({
            x: t.x,
            y: t.y + (t.lightY ?? 0),
            r: t.light,
            warm: true,
          });
      }
      list.push({
        y: player.y,
        draw: () => drawActor('player', player),
      });
      list.sort((a, b) => a.y - b.y);
      for (const d of list) d.draw();
      if (o.debug) {
        ctx.strokeStyle = 'rgba(255,0,0,.8)';
        for (const t of r.things)
          if (t.solid)
            ctx.strokeRect(
              t.x + t.solid[0] + 0.5,
              t.y + t.solid[1] + 0.5,
              t.solid[2],
              t.solid[3],
            );
      }
      ctx.restore();
    };

    const drawLight = (cam: { x: number; y: number }) => {
      const o = opts.current;
      const inside = scene === 'in';
      const tint =
        o.time === 'day'
          ? o.rain
            ? 'rgba(70,90,120,0.28)'
            : inside
              ? 'rgba(255,220,160,0.06)'
              : null
          : o.time === 'dusk'
            ? inside
              ? 'rgba(120,60,40,0.30)'
              : 'rgba(150,70,60,0.32)'
            : inside
              ? 'rgba(20,20,50,0.55)'
              : 'rgba(14,20,58,0.62)';
      if (tint) {
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, VW, VH);
      }
      if (o.time !== 'day') {
        ctx.globalCompositeOperation = 'lighter';
        for (const l of lights) {
          const x = l.x - cam.x,
            y = l.y - cam.y;
          const g = ctx.createRadialGradient(x, y, 0, x, y, l.r);
          const a = o.time === 'night' ? 0.42 : 0.24;
          g.addColorStop(0, `rgba(255,190,90,${a})`);
          g.addColorStop(1, 'rgba(255,160,60,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      lights.length = 0;
      if (o.rain && !inside) {
        ctx.strokeStyle = 'rgba(200,220,255,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 90; i++) {
          const x = ((i * 97 + tick * 3) % (VW + 40)) - 20;
          const y = ((i * 53 + tick * 7) % (VH + 20)) - 10;
          ctx.moveTo(x + 0.5, y);
          ctx.lineTo(x - 2.5, y + 7);
        }
        ctx.stroke();
        // Splashes on the ground.
        ctx.fillStyle = 'rgba(220,235,255,0.6)';
        for (let i = 0; i < 24; i++) {
          const x = (i * 131 + (tick >> 2) * 17) % VW;
          const y = (i * 71 + (tick >> 2) * 29) % VH;
          ctx.fillRect(x, y, 2, 1);
        }
      }
    };

    const frame = () => {
      if (!alive) return;
      update();
      const cam = (lastCam = camera());
      ctx.clearRect(0, 0, VW, VH);
      if (scene === 'out') drawOutside(cam);
      else drawInside(cam);
      drawLight(cam);
      if (fade) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.abs(fade))})`;
        ctx.fillRect(0, 0, VW, VH);
      }
      raf = requestAnimationFrame(frame);
    };

    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      sheetData = g.getImageData(0, 0, img.width, img.height);
      for (const s of SEASONS) ground(s, false);
      raf = requestAnimationFrame(frame);
    };
    (window as unknown as { __sample?: unknown }).__sample = {
      player,
      reeva,
      get scene() {
        return scene;
      },
      get view() {
        return view;
      },
      house: () => houseRect(opts.current.level),
      blocked: (x: number, y: number) =>
        blockedOutside(x, y, opts.current.level),
    };
    return () => {
      keep.current = { x: player.x, y: player.y, face: player.face };
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      cv.removeEventListener('pointerdown', pd);
      cv.removeEventListener('pointermove', pm);
      cv.removeEventListener('pointerup', pu);
    };
  }, [camView]);

  const btn =
    'rounded border border-[#6b4a2b] bg-[#f3e6c4] px-2 py-1 text-xs text-[#3b2a1a] shadow-[0_2px_0_#6b4a2b] active:translate-y-px';
  const seasonZh = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }[
    season
  ];
  const timeZh = { day: '白天', dusk: '黄昏', night: '夜晚' }[time];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10140f]">
      <canvas
        ref={canvas}
        width={VW}
        height={VH}
        data-scale={scale}
        style={{
          width: VW * scale,
          height: VH * scale,
          imageRendering: 'pixelated',
          touchAction: 'none',
        }}
      />
      <div className="absolute left-2 top-2 flex max-w-[95vw] flex-wrap gap-1">
        <button
          className={btn}
          onClick={() => setSeason(SEASONS[(SEASONS.indexOf(season) + 1) % 4])}
        >
          季节：{seasonZh}
        </button>
        <button
          className={btn}
          onClick={() =>
            setTime(time === 'day' ? 'dusk' : time === 'dusk' ? 'night' : 'day')
          }
        >
          时间：{timeZh}
        </button>
        <button className={btn} onClick={() => setRain(!rain)}>
          天气：{rain ? '雨' : '晴'}
        </button>
        <button
          className={btn}
          onClick={() => setLevel(level === 3 ? 1 : ((level + 1) as Level))}
        >
          农舍：{level} 级
        </button>
        <button
          className={btn}
          onClick={() => setCast(cast === 'old' ? 'new' : 'old')}
        >
          人物：{cast === 'old' ? '旧版' : '第六轮新版'}
        </button>
        <button
          className={btn}
          onClick={() =>
            setCamView(
              camView === 'low' ? 'mid' : camView === 'mid' ? 'high' : 'low',
            )
          }
        >
          视角：{{ low: '低', mid: '中', high: '高' }[camView]}
        </button>
        <button
          className={btn}
          onClick={() => setZoom(zoom === 3 ? 4 : zoom === 4 ? 5 : 3)}
        >
          倍率：{zoom}×
        </button>
        <button className={btn} onClick={() => setDebug(!debug)}>
          碰撞框：{debug ? '开' : '关'}
        </button>
        <span className="rounded bg-black/50 px-2 py-1 text-xs text-white">
          样板区 · {where === 'out' ? '室外' : '室内'} · 方向键/WASD 移动，Shift
          跑，E 互动
        </span>
      </div>
      {hint && !line && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded bg-black/60 px-3 py-1 text-sm text-white">
          {hint}
        </div>
      )}
      {line && (
        <div
          className="absolute bottom-4 left-1/2 flex w-[min(720px,94vw)] -translate-x-1/2 gap-3 rounded-lg border-4 border-[#6b4a2b] bg-[#f6ead0] p-3 text-[#3b2a1a] shadow-[0_4px_0_#3b2a1a]"
          onClick={() => setLine(null)}
        >
          {line.portrait && <Portrait name={line.portrait} />}
          <div className="min-w-0 flex-1">
            <div className="mb-1 inline-block rounded bg-[#2f5d3a] px-2 py-0.5 text-sm font-bold text-[#f6ead0]">
              {line.name}
            </div>
            <p className="text-base leading-relaxed">{line.text}</p>
            <p className="mt-1 text-right text-xs opacity-60">E / 点击继续</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Portrait({ name }: { name: string }) {
  const f = atlas[name];
  if (!f) return null;
  const s = 2;
  return (
    <div
      className="shrink-0 border-2 border-[#6b4a2b]"
      style={{
        width: f[2] * s,
        height: f[3] * s,
        backgroundImage: `url(${VIEWS[view].url})`,
        backgroundPosition: `-${f[0] * s}px -${f[1] * s}px`,
        backgroundSize: `${1024 * s}px auto`,
        imageRendering: 'pixelated',
      }}
    />
  );
}
