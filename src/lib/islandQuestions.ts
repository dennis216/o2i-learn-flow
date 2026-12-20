export type Translate = (en: string, zh: string) => string;
export const courses = (t: Translate) => [
  t('Precalculus', '预备微积分'),
  t('Calculus AB', '微积分 AB'),
  t('Calculus BC', '微积分 BC'),
];
export function question(course: number, topic: number, seed: number) {
  const n = 2 + (seed % 8),
    m = n + 2;
  // Each row uses the same context at three course levels.
  const rows: [string, number, string][][] = [
    [
      [`2 · 2^${n}`, 2 ** (n + 1), '2 · 2ⁿ = 2ⁿ⁺¹'],
      [`∫₀^${n} 2x dx`, n * n, '[x²]₀ⁿ = n²'],
      [`Σ(k=0…∞) ${n}(1/2)ᵏ`, 2 * n, 'n/(1−1/2)'],
    ],
    [
      [`${2 * n} sin(π/6)`, n, 'sin(π/6) = 1/2'],
      [`s(t)=${n}t², v(3)`, 6 * n, 'v(t) = 2nt'],
      [`r(t)=(3t,${n}t²), |r′(2)|²`, 9 + 16 * n * n, '|v|² = 3² + (2nt)²'],
    ],
    [
      [`f(x)=${n}x+3, f(4)`, 4 * n + 3, '4n + 3'],
      [`f(x)=x³+${n}x, f′(2)`, 12 + n, '3x² + n'],
      [`y=x^${n}, y″(1)`, n * (n - 1), 'n(n−1) · 1ⁿ⁻²'],
    ],
    [
      [`max [${m}−(x−${n})²]`, m, '(x−n)² ≥ 0'],
      [`y=${2 * n}x−x², y′(x)=0, x`, n, '2n − 2x = 0'],
      [`x=t², y=${n}t⁴, dy/dx (t=1)`, 2 * n, '(dy/dt)/(dx/dt)'],
    ],
    [
      [`log₂(${2 ** n})`, n, 'log₂(2ⁿ) = n'],
      [`lim (x→${n}) (x²−${n * n})/(x−${n})`, 2 * n, '(x²−n²)/(x−n) = x+n'],
      [`Σ(k=1…∞) ${3 * n}/4ᵏ`, n, '(3n/4)/(1−1/4)'],
    ],
    [
      [`f(x)=(x−${n})², f(0)`, n * n, '(−n)² = n²'],
      [`f(x)=${n}x², f′(3)`, 6 * n, '2nx'],
      [`x=2t, y=${n}t², dy/dx (t=2)`, 2 * n, '2nt / 2'],
    ],
    [
      [`R(q)=q(${m}−q), R(2)`, 2 * n, '2(n+2−2)'],
      [`R(q)=${m + 4}q−q², R′(2)`, m, 'n+6−2q'],
      [`R(q)=${n}q³, R″(2)`, 12 * n, '6nq'],
    ],
  ];
  const [prompt, answer, rule] = rows[topic][course];
  const options = [
    answer,
    answer + (seed % 2 ? 1 : -1),
    answer + (seed % 3 ? -2 : 2),
    answer + (seed % 5 < 2 ? n + 2 : -n - 2),
  ];
  let random = (seed + 1) * 137 + topic * 73 + course;
  for (let i = 3; i > 0; i--) {
    random = (random * 16807) % 2147483647;
    const j = random % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { prompt, answer, rule: 'n = ' + n + '   |  ' + rule, options };
}
