// Every new building, prop, bridge and tree, drawn by each scheme (and in
// four directions for the buildings), next to the old player and the pet
// at the same pixel scale. Built a few at a time so the page stays live.
import { useEffect, useRef, useState } from 'react';
import type { LabScene } from '../scene';
import { FARM_PLAN_LABEL, FARM_PLANS, KIT_KEYS, KIT_LABEL } from './kit';
import { SCHEME_LABEL } from './params';

type Cell = { cv: HTMLCanvasElement; ox: number; oy: number };
type Item = { title: string; make: () => Cell };
const FACING = ['朝南', '朝东', '朝北', '朝西'];
const PROP_ITEMS: [string, string][] = [
  ['barrel', '木桶'],
  ['crate', '木箱'],
  ['table', '桌子'],
  ['mailbox', '邮箱'],
  ['pot', '花盆'],
  ['fence', '木栅栏'],
  ['stonewall', '石墙'],
  ['bridgeWood', '木桥'],
  ['bridgeStone', '石桥'],
];

export function Gallery({
  scene,
  zoom,
  onClose,
}: {
  scene: LabScene;
  zoom: number;
  onClose: () => void;
}) {
  const [group, setGroup] = useState<
    'build' | 'turn' | 'furn' | 'props' | 'trees'
  >('build');
  const [z, setZ] = useState(Math.max(2, Math.round(zoom)));
  const host = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = '';
    const rows: [string, Item[]][] = [];
    // Every building: three farmhouse massings, then the workshop and the
    // lodge; each as the old one at that spot, A and B.
    const builds: [string, string, object | undefined][] = [
      ...(Object.keys(FARM_PLANS) as (keyof typeof FARM_PLANS)[]).map(
        (k) =>
          ['farmhouse', '农舍 · ' + FARM_PLAN_LABEL[k], FARM_PLANS[k]] as [
            string,
            string,
            object,
          ],
      ),
      [
        'workshop',
        KIT_LABEL.workshop + '（四坡 + 老虎窗 + 锻炉棚）',
        undefined,
      ],
      ['lodge', KIT_LABEL.lodge + '（低坡前山墙 + 屋檐门廊）', undefined],
    ];
    if (group === 'build')
      for (const [k, l, kit] of builds)
        rows.push([
          l,
          (['B', 'A', 'old'] as const).map((s) => ({
            title:
              s === 'old' ? '旧版（同一位置的上一轮建筑）' : SCHEME_LABEL[s],
            make: () => scene.galleryItem(k, s, 0, { kit }),
          })),
        ]);
    if (group === 'turn')
      for (const [k, l, kit] of builds)
        rows.push([
          `${l} · B`,
          [0, 1, 2, 3].map((f) => ({
            title: FACING[f],
            make: () => scene.galleryItem(k, 'B', f, { kit }),
          })),
        ]);
    if (group === 'furn') {
      rows.push([
        '椅子 · 四个方向（B 新画）',
        (['down', 'up', 'left', 'right'] as const).map((f) => ({
          title: {
            down: '朝南（座面朝镜头）',
            up: '朝北（椅背朝镜头）',
            left: '朝西',
            right: '朝东',
          }[f],
          make: () => scene.galleryItem('chair', 'B', 0, { face: f }),
        })),
      ]);
      for (const [a, l] of [
        ['barrel', '木桶'],
        ['crate', '木箱'],
        ['table', '桌子'],
        ['mailbox', '邮箱'],
        ['pot', '花盆'],
      ] as const)
        rows.push([
          l,
          (['B', 'old'] as const).map((s) => ({
            title: s === 'B' ? 'B：本轮重画' : '旧版',
            make: () => scene.galleryItem(a, s, 0),
          })),
        ]);
      rows.push([
        '院子里的小物件（B 新画）',
        (['woodpile', 'sack', 'bucket', 'flowers'] as const).map((a) => ({
          title: {
            woodpile: '柴堆',
            sack: '麻袋',
            bucket: '水桶',
            flowers: '花丛',
          }[a],
          make: () => scene.galleryItem('pot', 'B', 0, { art: a }),
        })),
      ]);
    }
    if (group === 'props')
      for (const [k, l] of PROP_ITEMS)
        rows.push([
          l,
          (['old', 'A', 'B', 'C'] as const).map((s) => ({
            title: s === 'old' ? '旧版' : SCHEME_LABEL[s],
            make: () => scene.galleryItem(k, s, 0),
          })),
        ]);
    if (group === 'trees')
      for (const [k, l] of [
        ['oak', '阔叶树'],
        ['pine', '松树'],
        ['bush', '灌木'],
      ] as const)
        rows.push([
          l,
          [
            ['atlas', '游戏原有手绘树（旧版 / A）', 3],
            ['B', 'B：外形一', 0],
            ['B', 'B：外形二', 1],
            ['B', 'B：外形三', 2],
          ].map(([s, t, sd]) => ({
            title: t as string,
            make: () => scene.galleryTree(k, s as string, sd as number),
          })),
        ]);
    const player = scene.actorCanvas('player');
    const pet = scene.actorCanvas('pet', 'left');
    const jobs: (() => void)[] = [];
    for (const [name, items] of rows) {
      const h = document.createElement('h4');
      h.textContent = name;
      el.appendChild(h);
      const row = document.createElement('div');
      row.className = 'vl-gal-row';
      el.appendChild(row);
      for (const it of items) {
        const fig = document.createElement('figure');
        const cap = document.createElement('figcaption');
        cap.textContent = it.title + ' · 生成中…';
        const cv = document.createElement('canvas');
        fig.append(cv, cap);
        row.appendChild(fig);
        jobs.push(() => {
          const t0 = performance.now();
          const c = it.make();
          const ms = Math.round(performance.now() - t0);
          // Object, then the player and the pet standing to its right, on one
          // ground line, all at the same pixel scale.
          const pad = 8;
          const W = c.cv.width + 52 + pad * 2,
            base = Math.max(c.oy, 40) + pad,
            H = base + Math.max(c.cv.height - c.oy, 4) + pad;
          cv.width = W * z;
          cv.height = H * z;
          cv.style.width = `${W * z}px`;
          const g = cv.getContext('2d')!;
          g.imageSmoothingEnabled = false;
          g.scale(z, z);
          g.fillStyle = '#7fae5e';
          g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(0,0,0,0.12)';
          g.fillRect(0, base, W, 1);
          g.drawImage(c.cv, pad, base - c.oy);
          const fx = pad + c.cv.width + 16;
          g.drawImage(player, fx - 64, base - 92);
          g.drawImage(pet, fx + 22 - 64, base - 92);
          cap.textContent = `${it.title} · ${ms} 毫秒`;
        });
      }
    }
    let alive = true;
    const total = jobs.length;
    const next = () => {
      if (!alive) return;
      const j = jobs.shift();
      if (!j) {
        setBusy('');
        return;
      }
      setBusy(`生成中 ${total - jobs.length}/${total}`);
      j();
      setTimeout(next, 0);
    };
    setTimeout(next, 30);
    return () => {
      alive = false;
    };
  }, [group, z, scene]);

  return (
    <div className="vl-gallery">
      <div className="vl-gal-bar">
        <b>建筑、家具、桥和树：方案对比</b>
        {(
          [
            ['build', '五栋建筑（三种农舍 + 工坊 + 小木屋）'],
            ['turn', '建筑四个方向'],
            ['furn', '家具（重画）'],
            ['props', '栅栏、石墙、桥 × 各方案'],
            ['trees', '树木和灌木'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            className={`vl-btn ${group === k ? 'on' : ''}`}
            onClick={() => setGroup(k)}
          >
            {l}
          </button>
        ))}
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            className={`vl-btn ${z === n ? 'on' : ''}`}
            onClick={() => setZ(n)}
          >
            {n}×
          </button>
        ))}
        <span>{busy}</span>
        <button className="vl-btn" onClick={onClose}>
          关闭
        </button>
      </div>
      <p className="vl-note">
        每张图右边是旧版玩家和小狗，与物体使用同一像素比例，用来对比门、窗、家具和人物的大小。
      </p>
      <div ref={host} className="vl-gal-body" />
    </div>
  );
}
