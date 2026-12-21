// Preserve mathematical symbols and source IDs. Localize the prose segments
// of the OpenStax items where Practice supplies only a topic heading.
const tasks: [RegExp, string][] = [
  [/Remainder Theorem/, '用余式定理求余数。'],
  [/intercepts of the polynomial/, '求多项式图像与横轴的交点。'],
  [/average rate/, '求函数在给定区间内的平均变化率。'],
  [
    /one-to-one/,
    '用区间表示使函数单调不减且一一对应的定义域，再求该限制下的反函数。',
  ],
  [/multiplicity/, '求出所有零点及其重数。'],
  [/synthetic division/, '用综合除法求商。'],
  [/Rational Zero|given factor/, '求多项式的所有实零点。'],
  [/transformation/, '与原函数 f 相比，图像怎样平移？'],
  [/endpoint values/, '哪组端点值能用介值定理证明区间内存在零点？'],
  [/pair of functions/, '分别求出并化简 f(g(x)) 和 g(f(x))。'],
  [/simplified complex/, '计算并化为最简复数形式。'],
  [/five decimal/, '用换底公式求值，结果保留五位小数。'],
  [/four decimal/, '计算函数值，必要时保留四位小数。'],
  [/nearest thousandth/, '求近似解，保留三位小数。'],
  [/Suppose/, '已知 \\(\\log_5 6=a,\\ \\log_5 11=b\\)，用 a 和 b 表示下式。'],
  [/indicated base/, '用指定的底数把对数改写为两个对数的比值。'],
  [/evaluate without/i, '不用计算器，利用对数性质求值。'],
  [/exponential function.*points/i, '求经过给定两点的指数函数。'],
  [/exponential functions for/, '代入给定的 x 求指数函数值。'],
  [/vertical asymptote, and end/, '求定义域、垂直渐近线和两端的极限。'],
  [/range, and x/, '求定义域、值域以及与两坐标轴的交点。'],
  [/Use logarithms to solve|like bases/, '求下列方程的实数解。'],
  [/Cartesian equation to/, '将直角坐标方程化为极坐标方程。'],
  [/polar equation to/, '化为直角坐标方程，并判断曲线类型。'],
  [/symmetries/, '判断图像关于极轴、直线 θ = π/2 和极点的对称性。'],
  [/2\\pi|2π/, '求区间 \\([0,2\\pi)\\) 内的全部精确解。'],
  [/Find the function if/, '已知 \\(\\sin t=x/(x+1)\\)，求下列三角函数。'],
  [/nearest hundredth/, '求值并保留两位小数。'],
  [
    /reference angles|exact value|Evaluate\.|Evaluate the expressions|calculator to evaluate/i,
    '求下式的值。',
  ],
  [/magnitude and direction/, '根据模长和方向角写出向量的分量。'],
  [/two vectors/, '判断向量 P₁P₂ 与 P₃P₄ 是否相等。'],
  [/given vectors/, '依次计算 u + v、u − v、2u − 3v。'],
  [/ellipse/, '写出椭圆的标准方程，并求长短轴端点和焦点。'],
  [/hyperbola/, '写出双曲线标准方程，求顶点、焦点和渐近线。'],
  [/both products/, '分别计算 AB 和 BA，判断两者的关系。'],
  [/determinant function/, '计算行列式。'],
  [/elimination/, '用消元法解方程组。'],
  [/in terms of.*nonzero/, '已知 A 至 F 均非零，A ≠ B 且 AE ≠ BD，解方程组。'],
];
const words: [RegExp, string][] = [
  [/The graph of /g, '图像 '],
  [/ of the graph of /g, '，原函数为 '],
  [/ is a /g, ' 对应的变换为 '],
  [/horizontal shift to the left/g, '向左平移'],
  [/horizontal shift to the right/g, '向右平移'],
  [/vertical shift up/g, '向上平移'],
  [/vertical shift down/g, '向下平移'],
  [/\bunits?\b/g, '个单位'],
  [/\ba vertical/g, 'vertical'],
  [/\bwith multiplicity\b/gi, '重数为'],
  [/\binverse\b/gi, '反函数为'],
  [/domain of/gi, '定义域'],
  [/\bdomain\b/gi, '定义域'],
  [/\brange\b/gi, '值域'],
  [/vertical asymptote/gi, '垂直渐近线'],
  [/end behavior/gi, '端点趋势'],
  [/intercept/gi, '截距'],
  [/\bDNE\b/g, '不存在'],
  [/\bas\b/g, '当'],
  [/\bquotient\b/gi, '商'],
  [/\bremainder\b/gi, '余数'],
  [/There are no solutions|No solutions exist|no solutions?/gi, '无解'],
  [/Polar axis only/gi, '仅关于极轴'],
  [/Pole only/gi, '仅关于极点'],
  [/Line θ = π\/2 only/gi, '仅关于直线 θ = π/2'],
  [/All three symmetries/gi, '三种对称性都有'],
  [/Endpoints of major axis/gi, '长轴端点'],
  [/Endpoints of minor axis/gi, '短轴端点'],
  [/foci( at)?/gi, '焦点'],
  [/vertices/gi, '顶点'],
  [/asymptotes/gi, '渐近线'],
  [/\bline\b/gi, '直线'],
  [/hyperbola/gi, '双曲线'],
  [/circle/gi, '圆'],
  [/not equal/gi, '不相等'],
  [/\bequal\b/gi, '相等'],
  [/\bor\b/g, '或'],
  [/\band a\b/g, '并'],
  [/\band\b/g, '和'],
  [/\bmax\b/g, '最大值'],
  [/\bmin\b/g, '最小值'],
  [/\\text\{If\}/g, ''],
  [/\bevaluate\b/gi, '求'],
  [/\bbetween\b/g, '端点为'],
  [/\bon\b/g, '区间为'],
  [/\bgiven\b/g, '已知'],
  [/\bFind\b/g, '求'],
  [/\bfor\b/g, '其中'],
  [/to base/g, '底数为'],
];
export function chineseMath(text: string) {
  return words.reduce((s, [pattern, word]) => s.replace(pattern, word), text);
}
export function promptZh(prompt: string, zh: string, expression: string) {
  if (!prompt) {
    const math = expression.match(/\\\(.*?\\\)/g) ?? [];
    const action = /^Rewrite/.test(expression)
      ? '改写成等价的指数方程。'
      : /^Evaluate/.test(expression)
        ? '计算并保留三位小数。'
        : /^Solve/.test(expression)
          ? '将对数方程改写成指数方程，求 x。'
          : '求定义域、垂直渐近线和两端的极限。';
    return action + '\n' + math.at(-1);
  }
  return (
    (tasks.find(([re]) => re.test(prompt))?.[1] || zh) +
    '\n' +
    chineseMath(expression)
  );
}

export function formula(skill: string) {
  const rules: [RegExp, string][] = [
    [/^1\.4$/, '\\lim_{x\\to a^-}f(x)=\\lim_{x\\to a^+}f(x)=L'],
    [
      /^1\.5$/,
      '\\lim(fg)=(\\lim f)(\\lim g),\\quad \\lim(af+bg)=a\\lim f+b\\lim g',
    ],
    [/^1\.6$/, '(a-b)(a+b)=a^2-b^2,\\quad \\lim_{u\\to0}\\frac{\\sin u}{u}=1'],
    [/^1\.13$/, '\\lim_{x\\to a}f(x)=f(a)'],
    [/^1\.14$/, '\\lim_{u\\to0^+}\\frac1u=+\\infty'],
    [/^5\.3$/, "(uv)'=u'v+uv',\\quad f'>0\\Rightarrow f\\nearrow"],
    [/^5\.6$/, "f''>0\\colon\\cup,\\quad f''<0\\colon\\cap"],
    [/^8\.1$/, '\\bar f=\\frac{1}{b-a}\\int_a^b f(x)\\,dx'],
    [/^8\.3$/, "Q(b)=Q(a)+\\int_a^b Q'(t)\\,dt"],
    [/^8\.4$/, 'A=\\int_a^b |f(x)-g(x)|\\,dx'],
    [/^8\.7$/, 'V=\\int_a^b A(x)\\,dx'],
    [/complex/i, 'i^2=-1,\\quad(a+bi)(a-bi)=a^2+b^2'],
    [/quadratic/i, 'x_v=-\\frac b{2a},\\quad y_v=f(x_v)'],
    [/arithmetic sequences/i, 'a_n=a_1+(n-1)d'],
    [/geometric sequences/i, 'a_n=a_1r^{n-1}'],
    [/rational functions/i, 'f(x)=P(x)/Q(x),\\quad Q(x)\\ne0'],
    [/composition/i, '(f\\circ g)(x)=f(g(x))'],
    [/transformations/i, 'y=f(x-h)+k'],
    [/inverse functions/i, 'f(f^{-1}(x))=x'],
    [/polynomial|factors|zeros/i, 'P(x)=(x-a)Q(x)+P(a)'],
    [/average rate/i, '\\frac{f(b)-f(a)}{b-a}'],
    [/exponential|function values/i, 'y=ab^x,\\quad b^x=c\\iff x=\\log_b c'],
    [/log/i, '\\log_b(xy)=\\log_b x+\\log_b y,\\quad b^y=x\\iff y=\\log_b x'],
    [
      /polar|coordinate/i,
      'x=r\\cos\\theta,\\quad y=r\\sin\\theta,\\quad r^2=x^2+y^2',
    ],
    [/angle measures/i, '\\pi\\,\\mathrm{rad}=180^\\circ'],
    [
      /circle|trigonom|angle|sinusoidal|parametric/i,
      '\\sin^2 x+\\cos^2 x=1,\\quad T=2\\pi/|b|',
    ],
    [/vectors?/i, '\\|v\\|=\\sqrt{x^2+y^2},\\quad\\hat v=v/\\|v\\|'],
    [/ellipses/i, 'c^2=a^2-b^2'],
    [/hyperbolas/i, 'c^2=a^2+b^2'],
    [/determinants/i, '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}=ad-bc'],
    [
      /matri|linear|system|elimination/i,
      'A\\vec x=\\vec b,\\quad \\vec x=A^{-1}\\vec b\\quad(\\det A\\ne0)',
    ],
  ];
  return rules.find(([pattern]) => pattern.test(skill))?.[1];
}
