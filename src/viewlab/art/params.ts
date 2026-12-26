// Parameters of the art round, kept apart from the first lab's so its JSON
// keeps loading: `art` (which scheme draws the scene, and each scheme's
// style) and `kit` (the three newly designed buildings).
import type { LabParams } from '@/lib/islandProjection';
import { KIT_DEFAULTS, KIT_KEYS, type KitKey, type KitParams } from './kit';
import { ART_BASE, type ArtStyle } from './render';
import { B_BASE } from './paintB';

export const SCHEMES = ['old', 'A', 'B', 'C'] as const;
export type Scheme = (typeof SCHEMES)[number];
export const SCHEME_LABEL: Record<Scheme, string> = {
  old: '旧版（上一轮的绘制方式）',
  A: 'A：真实投影 + 美术修正',
  B: 'B：手绘像素（本轮主方向）',
  C: 'C：高精度预渲染（已暂停）',
};

export type ArtParams = ArtStyle & {
  scheme: Scheme;
  trees: string; // auto | atlas | B | C
  ground: string; // auto | old | new
  detail: number; // B: tufts, moss
  eaveShadow: number; // B: px of shadow under eaves
  bOutline: number; // B: outline strength
};

export const ART_DEFAULT: ArtParams = {
  ...ART_BASE,
  scheme: 'B',
  trees: 'auto',
  ground: 'auto',
  detail: B_BASE.detail,
  eaveShadow: B_BASE.eaveShadow,
  bOutline: B_BASE.outline,
};

/** Fill in `art` and `kit` (missing keys from the defaults). */
export function withArt(
  p: LabParams,
): LabParams & { art: ArtParams; kit: Record<KitKey, KitParams> } {
  const merge = <T extends object>(base: T, v: unknown): T => {
    const out = { ...base };
    if (v && typeof v === 'object')
      for (const k of Object.keys(base)) {
        const val = (v as Record<string, unknown>)[k];
        if (typeof val === typeof (base as Record<string, unknown>)[k])
          (out as Record<string, unknown>)[k] = val;
      }
    return out;
  };
  const art = merge(ART_DEFAULT, p.art);
  if (!(SCHEMES as readonly string[]).includes(art.scheme)) art.scheme = 'A';
  const kit = {} as Record<KitKey, KitParams>;
  for (const k of KIT_KEYS) kit[k] = merge(KIT_DEFAULTS[k], p.kit?.[k]);
  return Object.assign(p, { art, kit });
}

/** Which tree drawing a scheme uses unless one is chosen. */
export const treeStyle = (a: ArtParams) =>
  a.trees !== 'auto'
    ? a.trees
    : a.scheme === 'B'
      ? 'B'
      : a.scheme === 'C'
        ? 'C'
        : 'atlas';
export const groundStyle = (a: ArtParams): 'old' | 'new' =>
  a.ground === 'old' || (a.ground === 'auto' && a.scheme === 'old')
    ? 'old'
    : 'new';
