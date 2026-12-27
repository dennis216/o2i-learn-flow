// Corrections to the site's question bank found by the round-9 check, applied
// to the game's own copy. The three errors in TEXT are also corrected in the
// bank itself since 2026-12-26; the Chinese prompts in FIXES are not.
import type { IslandCard } from '@/lib/islandBank';
import { ALONE, STEPS } from './bankSteps.ts';
import { STEPS_EN } from './bankStepsEn.ts';
export type Fix = { id: string; why: string; edit: { ask: string } };
// the first line of the Chinese prompt says something else than the English one
export const FIXES: Fix[] = [
  { id: "fs-id1165135390847", why: "中文题干写成“求区间内的全部精确解”，英文是“化为极坐标”", edit: {"ask": "化为极坐标，要求 r > 0，0 ≤ θ < 2π。"} },
  { id: "fs-id1165134312061", why: "中文题干写成“求区间内的全部精确解”，英文是“化为极坐标”", edit: {"ask": "化为极坐标，要求 r > 0，0 ≤ θ < 2π。"} },
  { id: "fs-id1165134113855", why: "中文题干写成“求区间内的全部精确解”，英文是“化为极坐标”", edit: {"ask": "化为极坐标，要求 r > 0，0 ≤ θ < 2π。"} },
  { id: "fs-id1165134113808", why: "中文题干写成“根据模长和方向角写分量”，英文是“求模长和方向角”", edit: {"ask": "求向量的模长和方向角（弧度）。"} },
  { id: "fs-id1165137835752", why: "中文题干写成“根据模长和方向角写分量”，英文是“求模长和方向角”", edit: {"ask": "求向量的模长和方向角（弧度）。"} },
  { id: "fs-id1165134361357", why: "中文题干只写“求值”，没有说明是解方程组", edit: {"ask": "解方程组，结果保留两位小数。"} },
  { id: "fs-id1165137836999", why: "中文题干只写“求值”，没有说明是解方程组", edit: {"ask": "解方程组，结果保留两位小数。"} },
  { id: "fs-id1165137828042", why: "中文题干只有章节名“指数与对数方程”", edit: {"ask": "用对数的定义，把等式改写成指数式。"} },
];
// errors in the published key or data; the same text also turns up as a wrong choice elsewhere
export const TEXT: { why: string; from: string; to: string }[] = [
  { why: '双曲线中心在 (−3, 3)，焦点纵坐标应为 3，不是 1', from: '(-3+3\\sqrt{2},1),(-3-3\\sqrt{2},1)', to: '(-3+3\\sqrt{2},3),(-3-3\\sqrt{2},3)' },
  { why: '分母符号反了：取 A=E=1、B=D=0 代入即可看出', from: '\\frac{CE-BF}{BD-AE},\\frac{AF-CD}{BD-AE}', to: '\\frac{CE-BF}{AE-BD},\\frac{AF-CD}{AE-BD}' },
  { why: '0.2·1.95^25 = 3563652，题目数据少了一位', from: '(25,356365.2)', to: '(25,3563652)' },
];
const by = new Map(FIXES.map((f) => [f.id, f]));
// the English instructions come from exercise headings that cover many problems and lost their full stops; here each stands over one problem
const EN: [RegExp, string][] = [
  [/^Sketch two cycles and find amplitude and period\./, 'Find the amplitude and the period.'],
  [/^Find the limits at −∞ and \+∞, in order\./, 'Find the limits as x → −∞ and as x → +∞, in that order.'],
  [/^Find the \\\(x-\\\) or t-intercepts of the polynomial functions\./, 'Find the intercepts on the horizontal axis.'],
  [/^Find the inverse of the functions\./, 'Find the inverse of the function.'],
  [/^Find the average rate of change of each function on the interval specified for real numbers .*$/m, 'Find the average rate of change on the given interval, where \\(b\\) and \\(h\\) are real numbers.'],
  [/^Find a domain on which each function \\\(f\\\) is/, 'Find a domain on which \\(f\\) is'],
  [/^Use each pair of functions to find (.*?) and (.*?) Simplify your answers\./, 'Find $1 and $2. Simplify your answers.'],
  [/^Find the domain, vertical and horizontal asymptotes\./, 'Find the domain, the vertical asymptotes and the horizontal asymptote.'],
  [/^Evaluate the algebraic expressions\.\n\\\(\\text\{If\}(.*?)(?:\\,|\s)*\\\)(?:,|\s)*evaluate/, 'Evaluate the function.\nIf \\($1\\), find'],
  [/ along with properties of logarithms to rewrite each expression in terms of (.*?) and (.*?) Show the steps for solving\./, ' and the properties of logarithms to rewrite the expression in terms of $1 and $2.'],
  [/ Semicolons separate rows\./, ''], [/^(Solve|Condense|Rewrite|Expand|Evaluate|Write|Describe|Find|Use)\b([^\n]*?)\beach (system|equation|expression|logarithm|function|matrix|trigonometric function|arithmetic sequence|geometric sequence)\b/, '$1$2the $3'],
  [/^Rewrite each /m, 'Rewrite the '], [/ Rewrite each expression as/, ' Write it as'], [/ approximate each to/, ' approximate it to'], [/^Find the zeros and give the multiplicity of each\./, 'Find the zeros and their multiplicities.'],
  [/^Evaluate the exponential functions/, 'Evaluate the exponential function'], 
  [/^Solve with the methods shown in this section exactly on/, 'Solve exactly on'], [/^Use the given magnitude and direction in standard position, write the vector/, 'The vector is in standard position with the given magnitude and direction. Write it'],
  [/^Solve a system using the inverse of a/, 'Solve the system using the inverse of a'], [/^Write the equation of an ellipse in standard form, and identify the end points of/, 'Write the equation of the ellipse in standard form, and identify the endpoints of'], [/, and identify the vertices and foci, and write equations of asymptotes\./, '. Identify the vertices and foci, and write the equations of the asymptotes.'], [/^Find magnitude and direction in radians\./, 'Find the magnitude, and the direction in radians.'], [/^Find the degree and leading coefficient\./, 'Find the degree and the leading coefficient.'],
  [/^Evaluate the expressions\./, 'Evaluate the expression.'], [/ Look for opportunities to use trigonometric identities\./, '. Look for a trigonometric identity you can use.'],
];
const english = (s: string) => { let r = s; for (const [a, c] of EN) r = r.replace(a, c); return r.replace(/\\\) (Look|Use|Write|Find|Simplify|Note|Solve)\b/g, '\\). $1').replace(/(\\\))\n/, (m, a, i) => (i && /[a-z)]$/i.test(r.slice(0, i + 2).split('\n')[0]) ? a + '.\n' : m)).replace(/ if they do not exist, write DNE\.?$/i, ''); };
const zero = (s: string) => {
  if (s.includes('with multiplicity')) {
    const flat = s.replace(/\\[()]/g, '').replace(/\\,/g, ' ').replace(/–/g, '-');
    return [...flat.matchAll(/(-?(?:\\frac\{\d+\}\{\d+\}|\d+))\s*with multiplicity\s*(\d+)/g)].map((m) => `\\(${m[1]}\\) (multiplicity ${m[2]})`).join(', ');
  }
  // "0 重数为 4, 2 重数为 1" reads as "4, 2": one clause per zero
  if (!s.includes('重数为')) return s;
  const flat = s.replace(/\\[()]/g, '').replace(/\\,/g, ' ').replace(/–/g, '-');
  return [...flat.matchAll(/(-?(?:\\frac\{\d+\}\{\d+\}|\d+))\s*重数为\s*(\d+)/g)].map((m) => `\\(${m[1]}\\)（${m[2]} 重）`).join('，');
};
/** plain names of functions inside a formula are set upright: 3cosθ, 5log_7 n */
export const upright = (f: string) => f.replace(/\\text\{(arctan|log|ln|sin|cos|tan)\}/g, '\\$1 ').replace(/(\\[a-zA-Z]+)|(arccos|arcsin|arctan|log|ln|sin|cos|tan|sec|csc|cot)(?![a-z])/g, (m, cmd, name) => cmd ?? '\\' + name + ' ');
const tidy = (s: string) => {
  let r = s;
  for (const x of TEXT) r = r.split(x.from).join(x.to);
  return zero(r)
    // the brackets and bars of a matrix are as tall as the matrix, and rows of fractions get air
    .replace(/([[|])\\begin\{matrix\}([\s\S]*?)\\end\{matrix\}[\]|]/g, (_, l, m) => { const e = l === '|' ? 'vmatrix' : 'bmatrix'; return `\\begin{${e}}${m.includes('\\frac') ? m.replace(/\\\\/g, '\\\\[7pt]') : m}\\end{${e}}`; })
    // "[9, 2; −1, 3] / 29" is a matrix over a number; drawn as one, the note about semicolons is not needed
    .replace(/^(?:\\\()?\[([^[\]\n]*;[^[\]\n]*)\](?: \/ (\d+))?(?:\\\))?$/m, (_, m: string, d?: string) => `\\(${d ? `\\frac{1}{${d}}` : ''}\\begin{bmatrix}${m.replace(/−/g, '-').split(';').map((r) => r.split(',').map((c) => c.trim()).join('&')).join('\\\\')}\\end{bmatrix}\\)`)
    .replace('分号表示换行。', '')
    .replace(/\\begin\{matrix\}\\\\/g, '\\begin{matrix}')
    .replace(/=\{((?:[^{}]|\{[^{}]*\})*,\s*\.\.\.)\}/g, '=\\{$1\\}')
    .replace(/\s*其中 (\\\([a-z]\()/g, '，求 $1')
    .replace(/^无解\.$/, '无解');
};
/** log_b(x) typed as plain text, outside any formula, becomes a formula */
export const logs = (s: string) => s.split(/(\\\(.*?\\\)|\$[^$]*\$)/s).map((p, i) => (i % 2 ? p : p.replace(/log_b\(x\) = y 与 bʸ = x/g, '\\(\\log_b x=y\\) 与 \\(b^y=x\\)').replace(/(-?)\blog_([a-z0-9])\(([^()]+)\)/g, '\\($1\\log_{$2}($3)\\)'))).join('');
export function fixCard(c: IslandCard, zh = true): IslandCard {
  const id = c.id.split('#')[1] ?? c.id, f = by.get(id), step = (zh ? STEPS : STEPS_EN)[id];
  const [, ...rest] = c.stem.split('\n');
  const stem = tidy(f && zh ? [f.edit.ask, ...rest].join('\n') : c.stem);
  // the general log tip says nothing about a card with no logarithm in it
  const tip = !/bʸ/.test(c.solution) || /log|ln/i.test(c.stem);
  return {
    ...c,
    stem: zh ? stem : english(stem), choices: c.choices.map(tidy),
    solution: !step ? logs(c.solution) : ALONE.has(id) || !tip ? step : step + (zh ? '\n\n方法：' : '\n\nMethod: ') + logs(c.solution),
  };
}
