// The sandbox's own look: carved wood, brass studs and parchment, drawn as
// small pixel images and stretched as nine-slice frames. Original art.
import { Px, STRAW, WOOD, toCanvas, ramp, type Ramp } from './pixel.ts';
import font from '../assets/isle-dot.woff2?url';
const PAPER = ramp(0x8a6434, 0xd4b478, 0xecd6a2, 0xf6e6bc, 0xfff4d6), DARK = ramp(0x24140c, 0x3e2415, 0x5a3620, 0x7a4e2c, 0xa87444), BRASS = ramp(0x5c3c10, 0xa87420, 0xdcaa38, 0xf8d868, 0xfff6c0);
const noise = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function frame(n: number, b: number, wood: Ramp, inner: Ramp | null, studs = true) {
  const p = new Px(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y), tl = x + y < n - 1;
      if ((x < 2 && y < 2 && x + y < 2) || (n - 1 - x < 2 && y < 2 && n - 1 - x + y < 2) || (x < 2 && n - 1 - y < 2 && x + n - 1 - y < 2) || (n - 1 - x < 2 && n - 1 - y < 2 && 2 * n - 2 - x - y < 2)) continue;
      if (e >= b) { if (inner) p.set(x, y, inner[2]); continue; }
      const grain = noise(Math.min(x, n - 1 - x) > Math.min(y, n - 1 - y) ? x >> 2 : y >> 2, e * 7 + (tl ? 1 : 3));
      p.set(x, y, e === 0 ? wood[0] : e === 1 ? (tl ? wood[4] : wood[2]) : e === b - 1 ? wood[0] : e === b - 2 ? (tl ? wood[1] : wood[3]) : grain > 0.72 ? wood[1] : grain > 0.4 ? wood[2] : wood[3]);
    }
  if (studs) for (const [x, y] of [[b / 2, b / 2], [n - 1 - b / 2, b / 2], [b / 2, n - 1 - b / 2], [n - 1 - b / 2, n - 1 - b / 2]]) p.ball(x, y, 2.6, 2.6, BRASS);
  return toCanvas(p.img()).toDataURL();
}
function paper(r: Ramp) {
  const p = new Px(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const v = noise(x, y), w = noise(x >> 3, y >> 2); p.set(x, y, v > 0.985 ? r[1] : w > 0.82 && v > 0.45 ? r[3] : w < 0.12 && v > 0.6 ? 0xe4cc94 : r[2]); }
  return toCanvas(p.img()).toDataURL();
}
function planks() {
  const p = new Px(64, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const r = y >> 3, j = y & 7, off = r & 1 ? 30 : 6, g = noise(x >> 3, y + r * 9); p.set(x, y, j === 7 || (x === off && j < 7) ? WOOD[0] : j === 0 ? WOOD[3] : g > 0.75 ? WOOD[1] : WOOD[2]); }
  return toCanvas(p.img()).toDataURL();
}
let made = '';
export function skin() {
  if (made) return made;
  const board = ramp(0x142a22, 0x1c3a2e, 0x24483a, 0x2c5646, 0x3e6e5a);
  made = `
@font-face{font-family:'O2I Dot';src:url('${font}') format('woff2');font-display:swap}
.ii{--ink:#3c2414;--ink2:#7c5a34;--pap:#f0dcac;--red:#b8402c;--grn:#3c7a38;font:400 16px/1.45 'O2I Dot','PingFang SC','Microsoft YaHei',system-ui,sans-serif;color:var(--ink);position:absolute;inset:0;pointer-events:none;-webkit-font-smoothing:none}
.ii *{box-sizing:border-box}
.ii img{image-rendering:pixelated;display:block}
:where(.ii) button{font:inherit;color:inherit;pointer-events:auto;cursor:pointer;background:none;border:0;padding:0;touch-action:manipulation}
.ii button:focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.ii-wood{border:18px solid transparent;border-image:url(${frame(30, 9, WOOD, PAPER)}) 9 fill / 18px stretch;image-rendering:pixelated;background:url(${paper(PAPER)}) 0 0/96px padding-box;pointer-events:auto}
.ii-plate.ii{inset:auto;left:0;top:0;padding:0 7px;font-size:15px;line-height:21px;white-space:nowrap;color:#fff4cc;background:rgba(52,30,18,.84);box-shadow:0 2px 0 rgba(30,16,8,.55),inset 0 1px 0 rgba(255,232,170,.28);opacity:0;transition:opacity .16s;will-change:transform}
.ii-board2.ii{text-align:center;padding:1px 9px 2px;border:2px solid #7a4e2c;background:#f0dcac;color:#3c2414;box-shadow:0 2px 0 rgba(30,16,8,.45)}
.ii-go{display:inline-flex;gap:5px;align-items:center;margin-left:8px;color:#a83c20}
.ii-go b{font-weight:400;background:#5a3620;color:#fff4cc;padding:0 6px;line-height:18px}
.ii-tag{border:10px solid transparent;border-image:url(${frame(18, 5, WOOD, PAPER, false)}) 5 fill / 10px stretch;image-rendering:pixelated}
.ii-tag[aria-pressed=true]{border-image-source:url(${frame(18, 5, WOOD, ramp(0xa87030, 0xe8b850, 0xf8d878, 0xffe494, 0xfff0b8), false)})}
.ii-dark{border:10px solid transparent;border-image:url(${frame(18, 5, WOOD, DARK, false)}) 5 fill / 10px stretch;image-rendering:pixelated;color:#fbeecb}
.ii-board{border:14px solid transparent;border-image:url(${frame(22, 7, WOOD, board, false)}) 7 fill / 14px stretch;image-rendering:pixelated;color:#f4f6e8}
.ii-slot{position:relative;width:48px;height:48px;border:6px solid transparent;border-image:url(${frame(14, 3, DARK, STRAW, false)}) 3 fill / 6px stretch;display:grid;place-items:center;flex:none}
.ii-slot img{width:32px;height:32px}
.ii-slot[data-on=true]::after{content:'';position:absolute;inset:-9px;border:4px solid #ffe27a;box-shadow:0 0 0 2px #5a3010,inset 0 0 0 2px #5a3010;pointer-events:none}
.ii-slot[data-dim=true]{opacity:.38}
.ii-n{position:absolute;right:-3px;bottom:-5px;color:#fff;font-size:15px;line-height:1;text-shadow:2px 0 #2a1608,-2px 0 #2a1608,0 2px #2a1608,0 -2px #2a1608,2px 2px #2a1608}
.ii-key{position:absolute;left:-4px;top:-5px;font-size:12px;line-height:1;color:#fff4cc;text-shadow:1px 1px #2a1608,-1px 0 #2a1608,0 -1px #2a1608}
.ii-btn{padding:7px 16px!important;border:8px solid transparent!important;border-image:url(${frame(16, 4, BRASS, ramp(0x8a5a1c, 0xd89a3c, 0xf0b850, 0xffd478, 0xfff0b8), false)}) 4 fill / 8px stretch!important;color:#42240c!important;white-space:nowrap;min-height:44px}
.ii-btn:hover:not(:disabled){filter:brightness(1.08)}
.ii-btn:active:not(:disabled){transform:translateY(2px)}
.ii-btn:disabled{filter:grayscale(.8) brightness(.92);cursor:default}
.ii-btn[data-quiet=true]{border-image-source:url(${frame(16, 4, WOOD, PAPER, false)})!important}
.ii-btn[data-slim=true]{padding:2px 5px!important}
.ii-veil{position:absolute;inset:0;background:rgba(22,12,8,.55);display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;pointer-events:auto;animation:iiveil .16s;padding:10px}
.ii-pop{animation:iipop .2s cubic-bezier(.3,1.5,.6,1);max-width:100%;max-height:100%;overflow:auto;scrollbar-width:thin;scrollbar-color:#8c5528 #ecd6a2}
@keyframes iipop{from{transform:translateY(18px) scale(.94);opacity:0}}
@keyframes iiname{0%,70%{opacity:1}100%{opacity:0}}
.ii-name{animation:iiname 2.2s forwards}
@keyframes iiveil{from{opacity:0}}
@keyframes iitoast{from{transform:translateX(-24px);opacity:0}}
.ii-toast{animation:iitoast .18s}
.ii h2,.ii h3,.ii p{font-family:inherit;color:inherit;letter-spacing:0}
.ii h2{font-size:24px;line-height:1.2;margin:0;font-weight:400}
.ii h3{font-size:18px;margin:0;font-weight:400}
.ii-tab{width:52px;height:46px;display:grid!important;place-items:center;border:8px solid transparent!important;border-bottom-width:4px!important;border-image:url(${frame(18, 5, DARK, WOOD, false)}) 5 fill / 9px stretch!important;margin-bottom:-6px}
.ii-tab img{width:28px;height:28px}
.ii-tab[data-on=true]{border-image-source:url(${frame(18, 5, WOOD, PAPER, false)})!important;height:52px;margin-top:-6px}
.ii-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:6px 8px!important}
.ii-row[data-on=true],.ii-row:hover{background:rgba(180,120,50,.22)!important}
.ii-planks{background:url(${planks()}) 0 0/128px;image-rendering:pixelated}
.ii-bar{height:14px;border:2px solid #3c2414;background:#c8a468;position:relative}
.ii-bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#8cc858 0 40%,#5c9c3c 40%)}
.ii-tex .katex{font-size:1.12em}
.ii .ii-tex .katex:not(.katex-display) .katex-html{white-space:normal!important;overflow:visible}
.ii .ii-tex .katex:not(.katex-display) .base{display:inline-block!important;white-space:nowrap!important}
.ii .ii-tex .ii-f .katex:not(.katex-display){display:inline!important;white-space:normal!important}
.ii-opt{display:flex;gap:12px;align-items:center;text-align:left;width:100%;min-height:54px;padding:6px 10px!important;border:8px solid transparent!important;border-image:url(${frame(16, 4, WOOD, ramp(0x8a6434, 0xe4cc94, 0xfff6dc, 0xfffae8, 0xffffff), false)}) 4 fill / 8px stretch!important;color:#2a2018!important}
.ii-opt b{font-weight:400;font-size:20px;width:26px;flex:none;color:#8c5528}
.ii-opt[data-mark=true]{border-image-source:url(${frame(16, 4, BRASS, ramp(0x8a5a1c, 0xf0d080, 0xffecb0, 0xfff4cc, 0xffffff), false)})!important}
.ii-opt[data-r=right]{border-image-source:url(${frame(16, 4, ramp(0x143c18, 0x2c6a2c, 0x4a9444, 0x74bc5c, 0xb0e48c), ramp(0x2c6a2c, 0xc0e0a0, 0xdcf4c4, 0xecfcd8, 0xffffff), false)})!important}
.ii-opt[data-r=miss]{border-image-source:url(${frame(16, 4, ramp(0x4c1410, 0x8c2c20, 0xb84a34, 0xdc7450, 0xf4ac84), ramp(0x8c2c20, 0xf0c0a4, 0xfcdcc8, 0xffece0, 0xffffff), false)})!important}
.ii-read{font-family:'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',system-ui,sans-serif;font-size:17px;line-height:1.65}
.ii-narrow .ii-cols{flex-direction:column!important}
.ii-narrow .ii-cols>*{width:100%!important;min-width:0!important}
.ii-sq{flex:1;min-width:0;padding:4px 0!important}
.ii-task{pointer-events:auto}
.ii-mini{min-height:30px;padding:0 6px!important;border:6px solid transparent!important;border-image:url(${frame(14, 3, WOOD, PAPER, false)}) 3 fill / 6px stretch!important;font-size:14px!important;line-height:1.25!important;white-space:nowrap}
.ii-mini:hover,.ii-task:hover{filter:brightness(1.05)}
.ii-mini[aria-pressed=true]{color:#a83c20!important}
.ii-link{font-size:13px!important;color:#7c5a34!important;text-decoration:underline;text-underline-offset:3px;min-height:26px}
.ii-dot{width:8px;height:8px;background:#d8402c;outline:2px solid #fff4d6;transform:rotate(45deg);flex:none;margin:0 2px}
.ii-lit{animation:iilit 1.6s}
@keyframes iilit{0%,55%{background:rgba(140,200,88,.55)}100%{background:none}}
.ii-glow{animation:iiglow 1.3s infinite alternate}
@keyframes iiglow{from{box-shadow:0 0 0 0 rgba(255,226,122,0)}to{box-shadow:0 0 0 4px rgba(255,226,122,.95)}}
.ii-want{background:rgba(240,184,64,.28)!important;outline:2px dashed #b8742c;outline-offset:-2px}
.ii-chip{min-height:32px;padding:0 6px!important;border:6px solid transparent!important;border-image:url(${frame(14, 3, WOOD, PAPER, false)}) 3 fill / 6px stretch!important;font-size:14px!important;white-space:nowrap;opacity:.6}
.ii-chip[aria-pressed=true]{opacity:1;border-image-source:url(${frame(14, 3, WOOD, ramp(0xa87030, 0xe8b850, 0xf8d878, 0xffe494, 0xfff0b8), false)})!important}
.ii-narrow .ii-mini{min-height:36px}
.ii-calm .ii-glow{box-shadow:0 0 0 4px rgba(255,226,122,.95)}
.ii-calm *{animation:none!important}
.ii-in{height:44px;padding:0 10px!important;border:3px solid #8a6434!important;background:#fff4d6!important;color:#3c2414!important;font:inherit;outline:none;border-radius:0!important}
.ii-in:focus{border-color:#d89a3c!important}
.ii input[type=range]{appearance:none;-webkit-appearance:none;height:28px;background:none}
.ii input[type=range]::-webkit-slider-runnable-track{height:10px;background:#c8a468;border:2px solid #3c2414}
.ii input[type=range]::-moz-range-track{height:6px;background:#c8a468;border:2px solid #3c2414}
.ii input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:24px;margin-top:-9px;background:#f0b850;border:3px solid #5a3010;box-shadow:inset 2px 2px #fff0b8}
.ii input[type=range]::-moz-range-thumb{width:10px;height:18px;background:#f0b850;border:3px solid #5a3010;border-radius:0}
@media (prefers-reduced-motion:reduce){.ii *{animation:none!important}}
`;
  return made;
}
