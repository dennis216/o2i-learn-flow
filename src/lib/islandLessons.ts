import type { Translate } from './islandQuestions';
export function lesson(
  t: Translate,
  course: number,
  topic: number,
  seed: number,
) {
  const n = (seed % 8) + 2;
  const params = {
    N: n,
    D: 2 * n,
    M: n + 2,
    S: n * n,
    B: 2 ** n,
    T: 3 * n,
    P: n + 6,
    F: 4 * n,
    E: 6 * n,
  };
  const lessons = [
    [
      '2\\cdot 2^{N}',
      '2^1 \\cdot 2^{N}=2^{1+N}',
      t(
        'When multiplying equal bases, add exponents.',
        '同底数相乘，指数相加。',
      ),
    ],
    [
      '\\int_0^{N} 2x\\,dx',
      '\\left[x^2\\right]_0^{N}=N^2-0^2',
      t(
        'Find an antiderivative and subtract the lower value from the upper.',
        '先找原函数，再用上限值减去下限值。',
      ),
    ],
    [
      '\\sum_{k=0}^{\\infty} N(\\tfrac12)^k',
      '\\frac{a}{1-r}=\\frac{N}{1-\\frac12}',
      t(
        'Start at power zero. The ratio is one half.',
        '首项从零次幂开始，公比小于一。',
      ),
    ],
    [
      'D\\sin\\left(\\frac{\\pi}{6}\\right)',
      'D\\times\\frac{1}{2}',
      t('The sine of thirty degrees is one half.', '三十度的正弦是二分之一。'),
    ],
    [
      's(t)=Nt^2,\\quad v(3)',
      'v(t)=Dt\\ \\Rightarrow\\ v(3)=D\\cdot 3',
      t('Velocity is the derivative of position.', '位移对时间的导数是速度。'),
    ],
    [
      "\\vec r(t)=(3t,Nt^2),\\quad \\lVert\\vec r'(2)\\rVert^2",
      '3^2+(D\\cdot 2)^2',
      t(
        'Differentiate each component, then sum their squares.',
        '先分别求导，再把两个分量的平方相加。',
      ),
    ],
    [
      'f(x)=Nx+3,\\quad f(4)',
      'N\\cdot 4+3',
      t('Substitute four for the input.', '用四代替函数中的自变量。'),
    ],
    [
      "f(x)=x^3+Nx,\\quad f'(2)",
      "f'(x)=3x^2+N\\ \\Rightarrow\\ 3\\cdot 2^2+N",
      t(
        'Apply the power rule term by term before substituting.',
        '对每一项使用幂法则，再代入。',
      ),
    ],
    [
      "y=x^{N},\\quad y''(1)",
      'N(N-1)\\cdot 1^{N-2}',
      t(
        'Differentiate twice, lowering the exponent each time.',
        '连续求两次导数，指数每次减一。',
      ),
    ],
    [
      '\\max_x\\{M-(x-N)^2\\}',
      'x=N\\ \\Rightarrow\\ M-0^2',
      t(
        'The square is smallest at zero. This maximizes the expression.',
        '平方项最小为零，此时整个式子最大。',
      ),
    ],
    [
      "y=Dx-x^2,\\quad y'=0,\\quad x",
      'D-2x=0\\ \\Rightarrow\\ x=\\frac{D}{2}',
      t('The tangent at the peak has zero slope.', '最高点处的切线斜率为零。'),
    ],
    [
      'x=t^2,\\ y=Nt^4,\\quad \\left.\\frac{dy}{dx}\\right\\vert_{t=1}',
      '\\frac{Ft^3}{2t}=Dt^2,\\quad t=1',
      t(
        'Divide the derivative of y by the derivative of x.',
        '参数曲线的斜率等于两个导数之比。',
      ),
    ],
    [
      '\\log_2 B',
      '2^{N}=B\\ \\Rightarrow\\ \\log_2 B',
      t(
        'Which power of two gives this number?',
        '想一想，二的几次幂等于这个数？',
      ),
    ],
    [
      '\\lim_{x\\to N}\\frac{x^2-S}{x-N}',
      '\\frac{(x-N)(x+N)}{x-N}=x+N,\\ x\\ne N',
      t(
        'Factor the difference of squares and cancel before taking the limit.',
        '先用平方差分解，约去公因式后再取极限。',
      ),
    ],
    [
      '\\sum_{k=1}^{\\infty}\\frac{T}{4^k}',
      '\\frac{T/4}{1-1/4}=\\frac{T}{3}',
      t(
        'Start at power one, so the first term is a quarter of the numerator.',
        '从一次幂开始，首项是分子的四分之一。',
      ),
    ],
    [
      'f(x)=(x-N)^2,\\quad f(0)',
      '(0-N)^2=(-N)^2',
      t(
        'Substitute zero and square the whole bracket.',
        '先代入零，再对整个括号平方。',
      ),
    ],
    [
      "f(x)=Nx^2,\\quad f'(3)",
      "f'(x)=Dx\\ \\Rightarrow\\ D\\cdot3",
      t(
        'Multiply the coefficient by the exponent when differentiating.',
        '求导时将指数乘到系数上。',
      ),
    ],
    [
      'x=2t,\\ y=Nt^2,\\quad \\frac{dy}{dx}\\ (t=2)',
      '\\frac{Dt}{2}=Nt,\\quad t=2',
      t(
        'Take both time derivatives to find the slope.',
        '先分别对时间求导，再求斜率。',
      ),
    ],
    [
      'R(q)=q(M-q),\\quad R(2)',
      '2(M-2)',
      t(
        'Multiply quantity by the price at that quantity.',
        '把销量代入单价，再乘以销量。',
      ),
    ],
    [
      "R(q)=Pq-q^2,\\quad R'(2)",
      "R'(q)=P-2q\\ \\Rightarrow\\ P-2\\cdot2",
      t(
        'Marginal revenue is the derivative of revenue.',
        '边际收益等于总收益的一阶导数。',
      ),
    ],
    [
      "R(q)=Nq^3,\\quad R''(2)",
      "R'(q)=Tq^2,\\quad R''(2)=E\\cdot2",
      t(
        'Differentiate twice to find how marginal revenue changes.',
        '求两次导数，观察边际收益如何变化。',
      ),
    ],
  ];
  const [problem, step, hint] = lessons[3 * topic + course];
  const format = (s: string) =>
    s.replace(/[NDMSBTPFE]/g, (key) => String(params[key]));
  return { problem: format(problem), step: format(step), hint };
}
