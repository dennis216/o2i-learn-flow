import { methods, review } from './precalReview.ts';
// Numerical exercise data from Jay Abramson et al., OpenStax Precalculus 2e.
// Section, exercise number and fragment identify each source. Instructions are condensed.
// Exercise adaptations: CC BY-NC-SA 4.0, https://creativecommons.org/licenses/by-nc-sa/4.0/
export function textbook(t: (en: string, zh: string) => string) {
  const pair = (en: string, zh: string) => [en, zh];
  const prompts = [
    pair('Write in vertex form.', '化为顶点式。'),
    pair('Find the extreme value and its location.', '求极值及其对应的 x。'),
    pair('Find the degree and leading coefficient.', '求次数和首项系数。'),
    pair('Find the limits at −∞ and +∞, in order.', '依次写出 x 趋向负无穷和正无穷时的极限。'),
    pair('Find all real zeros.', '求所有实零点。'),
    pair('Find the domain, vertical and horizontal asymptotes.', '求定义域、垂直渐近线和水平渐近线。'),
    pair('Identify growth or decay and the rate.', '判断增长或衰减，求相应速率。'),
    pair('Find the exponential curve through both points.', '求经过这两点的指数函数。'),
    pair('Convert to exponential form.', '改写为指数式。'),
    pair('Convert to logarithmic form.', '改写为对数式。'),
    pair('Combine into one logarithm.', '合并为一个对数。'),
    pair('Expand the logarithm.', '展开对数。'),
    pair('Solve over the real numbers.', '求实数解。'),
    pair('Convert to degrees.', '换算为角度。'),
    pair('Convert to radians.', '换算为弧度。'),
    pair('Find the exact value.', '求精确值。'),
    pair('Sketch two cycles and find amplitude and period.', '画出两个周期，求振幅和周期。'),
    pair('Convert to Cartesian coordinates.', '转换为直角坐标。'),
    pair('Convert to polar coordinates with r > 0 and 0 ≤ θ < 2π.', '转换为极坐标，取 r > 0，0 ≤ θ < 2π。'),
    pair('Eliminate the parameter t.', '消去参数 t。'),
    pair('Find the unit vector in this direction.', '求同方向的单位向量。'),
    pair('Find magnitude and direction in radians.', '求模长和方向角（弧度）。'),
    pair('Solve for (x, y).', '求解方程组。'),
    pair('Find the inverse if it exists. Semicolons separate rows.', '求逆矩阵（若存在）。分号表示换行。'),
    pair('Solve over the complex numbers.', '求所有复数解。'),
    pair('Find the reference angle in the same units.', '求参考角，保持角度单位不变。'),
    pair('Use an inverse matrix to solve the system.', '用逆矩阵解方程组。'),
  ];
  const sections = [
    {
      title: t('Quadratics', '二次函数'), section: '3-2-quadratic-functions',
      items: [
        [7, 'fs-id1165135336013', 0, 'x² + 2x − 3', '(x + 1)² − 4'],
        [9, 'fs-id1165135536371', 0, 'x² + 5x − 2', '(x + 5/2)² − 33/4'],
        [11, 'fs-id1165133328085', 0, '3x² − 6x − 9', '3(x − 1)² − 12'],
        [13, 'fs-id1165135409784', 0, '3x² − 5x − 1', '3(x − 5/6)² − 37/12'],
        [15, 'fs-id1165133344089', 1, '2x² − 10x + 4', 'min = −17/2, x = 5/2'],
      ],
    },
    {
      title: t('Polynomial behavior', '多项式的端行为'), section: '3-3-power-functions-and-polynomial-functions',
      items: [
        [15, 'fs-id1165137742433', 2, 'x(4 − x²)(2x + 1)', '4, −2'],
        [17, 'fs-id1165137455119', 3, 'x⁴', '(+∞, +∞)'],
        [19, 'fs-id1165137678592', 3, '−x⁴', '(−∞, −∞)'],
        [21, 'fs-id1165137526614', 3, '−2x⁴ − 3x² + x − 1', '(−∞, −∞)'],
        [23, 'fs-id1165137627936', 3, 'x²(2x³ − x + 1)', '(−∞, +∞)'],
      ],
    },
    {
      title: t('Real zeros', '实零点'), section: '3-4-graphs-of-polynomial-functions',
      items: [
        [13, 'fs-id1165137897820', 4, 'x³ + x² − 20x', '−5, 0, 4'],
        [15, 'fs-id1165134060477', 4, 'x³ + x² − 4x − 4', '−2, −1, 2'],
        [17, 'fs-id1165132949926', 4, '2x³ − x² − 8x + 4', '−2, 1/2, 2'],
        [19, 'fs-id1165135409752', 4, '2x⁴ + 6x² − 8', '−1, 1'],
        [23, 'fs-id1165134187223', 4, 'x⁵ − 5x³ + 4x', '−2, −1, 0, 1, 2'],
      ],
    },
    {
      title: t('Rational functions', '有理函数'), section: '3-7-rational-functions',
      items: [
        [11, 'fs-id1165135457027', 5, '2/(5x + 2)', 'x ≠ −2/5 · x = −2/5 · y = 0'],
        [13, 'fs-id1165137872015', 5, 'x/(x² + 5x − 36)', 'x ≠ −9, 4 · x = −9, 4 · y = 0'],
        [15, 'fs-id1165137735221', 5, '(3x − 4)/(x³ − 16x)', 'x ≠ −4, 0, 4 · x = −4, 0, 4 · y = 0'],
        [17, 'fs-id1165134042695', 5, '(x + 5)/(x² − 25)', 'x ≠ ±5 · x = 5 · y = 0'],
        [19, 'fs-id1165137462048', 5, '(4 − 2x)/(3x − 1)', 'x ≠ 1/3 · x = 1/3 · y = −2/3'],
      ],
    },
    {
      title: t('Complex roots', '复数根'), section: '3-2-quadratic-functions',
      items: [
        [27, 'fs-id1165135347298', 24, 'x² = −8', '±2i√2'],
        [29, 'fs-id1165134227567', 24, 'x² + 27 = 0', '±3i√3'],
        [31, 'fs-id1165134548047', 24, 'x² − 4x + 5 = 0', '2 ± i'],
        [33, 'fs-id1165132983864', 24, 'x² − 4x + 13 = 0', '2 ± 3i'],
        [35, 'fs-id1165133291917', 24, 'x² − 10x + 26 = 0', '5 ± i'],
      ],
    },
    {
      title: t('Exponential growth and decay', '指数增长与衰减'), section: '4-1-exponential-functions',
      items: [
        [15, 'fs-id1165135252048', 6, '220(1.06)ˣ', '↗ +6%'],
        [17, 'fs-id1165135519282', 6, '11,701(0.97)ᵗ', '↘ −3%'],
        [19, 'fs-id1165137770026', 7, '(0, 2000), (2, 20)', 'y = 2000(0.1)ˣ'],
        [39, 'fs-id1165135441768', 6, '3742e^(0.75t)', '↗ k = 0.75'],
        [41, 'fs-id1165135545718', 6, '2.25e^(−2t)', '↘ k = −2'],
      ],
    },
    {
      title: t('Logarithmic form', '对数与指数互化'), section: '4-3-logarithmic-functions',
      items: [
        [7, 'fs-id1165137473551', 8, 'logₐ(b) = c', 'aᶜ = b'],
        [9, 'fs-id1165137410961', 8, 'logₓ(64) = y', 'xʸ = 64'],
        [11, 'fs-id1165135356538', 8, 'log₁₅(a) = b', '15ᵇ = a'],
        [15, 'fs-id1165137735890', 8, 'ln(w) = n', 'eⁿ = w'],
        [17, 'fs-id1165135194695', 9, 'cᵈ = k', 'log_c(k) = d'],
      ],
    },
    {
      title: t('Log rules', '对数运算'), section: '4-5-logarithmic-properties',
      items: [
        [9, 'fs-id1165134061103', 10, 'ln(7) + ln(x) + ln(y)', 'ln(7xy)'],
        [11, 'fs-id1165134134831', 10, 'log_b(28) − log_b(7)', 'log_b(4)'],
        [13, 'fs-id1165137891410', 10, '−log_b(1/7)', 'log_b(7)'],
        [17, 'fs-id1165134178193', 11, 'log(√(x³y⁻⁴))', '(3/2) log(x) − 2 log|y|'],
        [21, 'fs-id1165137772263', 10, 'ln(6x⁹) − ln(3x²)', 'ln(2x⁷)'],
      ],
    },
    {
      title: t('Exponential equations', '指数方程'), section: '4-6-exponential-and-logarithmic-equations',
      items: [
        [11, 'fs-id1165137455317', 12, '9^(x − 10) = 1', 'x = 10'],
        [13, 'fs-id1165137507974', 12, 'e^(r + 10) − 10 = −42', '∅'],
        [15, 'fs-id1165137788907', 12, '−8 · 10^(p + 7) − 7 = −24', 'p = log₁₀(17/8) − 7'],
        [17, 'fs-id1165137832283', 12, 'e^(−3k) + 6 = 44', 'k = −ln(38)/3'],
        [21, 'fs-id1165137433688', 12, 'e^(2x) − eˣ − 132 = 0', 'x = ln(12)'],
      ],
    },
    {
      title: t('Solving logarithms', '解对数方程'), section: '4-3-logarithmic-functions',
      items: [
        [27, 'fs-id1165137482919', 12, 'log₂(x) = −3', 'x = 1/8'],
        [29, 'fs-id1165137389073', 12, 'log₃(x) = 3', 'x = 27'],
        [31, 'fs-id1165137627690', 12, 'log₉(x) = 1/2', 'x = 3'],
        [33, 'fs-id1165135613168', 12, 'log₆(x) = −3', 'x = 1/216'],
        [35, 'fs-id1165137736080', 12, 'ln(x) = 2', 'x = e²'],
      ],
    },
    {
      title: t('Angle measures', '角度与弧度'), section: '5-1-angles',
      items: [
        [27, 'fs-id1165135241011', 13, 'π/9', '20°'],
        [29, 'fs-id1165137850218', 13, 'π/3', '60°'],
        [31, 'fs-id1165133065137', 13, '−5π/12', '−75°'],
        [35, 'fs-id1165135469025', 14, '−540°', '−3π'],
        [39, 'fs-id1165135341211', 14, '150°', '5π/6'],
      ],
    },
    {
      title: t('Unit circle', '单位圆'), section: '5-2-unit-circle-sine-and-cosine-functions',
      items: [
        [11, 'fs-id1165131958307', 15, 'sin(π/3)', '√3/2'],
        [13, 'fs-id1165135291998', 15, 'cos(π/3)', '1/2'],
        [15, 'fs-id1165137755714', 15, 'cos(π/4)', '√2/2'],
        [17, 'fs-id1165134547362', 15, 'sin(π)', '0'],
        [21, 'fs-id1165134199585', 15, 'cos(π/6)', '√3/2'],
      ],
    },
    {
      title: t('Sinusoidal graphs', '正弦与余弦图像'), section: '6-1-graphs-of-the-sine-and-cosine-functions',
      items: [
        [7, 'fs-id1165137423636', 16, '(2/3)cos(x)', '2/3, 2π'],
        [9, 'fs-id1165137678150', 16, '4sin(x)', '4, 2π'],
        [11, 'fs-id1165137794096', 16, 'cos(2x)', '1, π'],
        [13, 'fs-id1165137793956', 16, '4cos(πx)', '4, 2'],
        [15, 'fs-id1165134277994', 16, '3sin(8(x + 4)) + 5', '3, π/4'],
      ],
    },
    {
      title: t('Polar coordinates', '极坐标'), section: '8-3-polar-coordinates',
      items: [
        [7, 'fs-id1165134312184', 17, '(5, π)', '(−5, 0)'],
        [9, 'fs-id1165134196148', 17, '(−3, π/6)', '(−3√3/2, −3/2)'],
        [11, 'fs-id1165134312061', 18, '(4, 2)', '(2√5, arctan(1/2))'],
        [13, 'fs-id1165134113855', 18, '(3, −5)', '(√34, 2π − arctan(5/3))'],
        [15, 'fs-id1165135390847', 18, '(8, 8)', '(8√2, π/4)'],
      ],
    },
    {
      title: t('Reference angles', '参考角'), section: '5-2-unit-circle-sine-and-cosine-functions',
      items: [
        [23, 'fs-id1165137610936', 25, '240°', '60°'],
        [25, 'fs-id1165135487247', 25, '100°', '80°'],
        [27, 'fs-id1165134151220', 25, '135°', '45°'],
        [29, 'fs-id1165135645974', 25, '2π/3', 'π/3'],
        [31, 'fs-id1165134566554', 25, '−11π/3', 'π/3'],
      ],
    },
    {
      title: t('Parametric equations', '参数方程'), section: '8-6-parametric-equations',
      items: [
        [7, 'fs-id1165137585396', 19, 'x = 5 − t, y = 8 − 2t', 'y = 2x − 2'],
        [9, 'fs-id1165137475359', 19, 'x = 2t + 1, y = 3√t', 'y = 3√((x − 1)/2), x ≥ 1'],
        [15, 'fs-id1165137767323', 19, 'x = t³ − t, y = 2t', 'x = y³/8 − y/2'],
        [17, 'fs-id1165137827977', 19, 'x = e^(2t), y = e^(6t)', 'y = x³, x > 0'],
        [19, 'fs-id1165137668139', 19, 'x = 4cos(t), y = 5sin(t)', 'x²/16 + y²/25 = 1'],
      ],
    },
    {
      title: t('Vectors', '向量'), section: '8-8-vectors',
      items: [
        [23, 'fs-id1165137883771', 20, '⟨−2, 5⟩', '⟨−2, 5⟩/√29'],
        [25, 'fs-id1165134381775', 20, '⟨−1/3, 5/2⟩', '⟨−2, 15⟩/√229'],
        [27, 'fs-id1165137846165', 20, '⟨−14, 2⟩', '⟨−7, 1⟩/√50'],
        [29, 'fs-id1165134113808', 21, '⟨6, 5⟩', '√61, arctan(5/6)'],
        [31, 'fs-id1165137835752', 21, '⟨−4, −6⟩', '2√13, π + arctan(3/2)'],
      ],
    },
    {
      title: t('Linear systems', '线性方程组'), section: '9-1-systems-of-linear-equations-two-variables',
      items: [
        [11, 'fs-id1165134556461', 22, 'x + 3y = 5, 2x + 3y = 4', '(−1, 2)'],
        [13, 'fs-id1165134254239', 22, '4x + 2y = −10, 3x + 9y = 0', '(−3, 1)'],
        [15, 'fs-id1165134171257', 22, '−2x + 3y = 1.2, −3x − 6y = 1.8', '(−0.6, 0)'],
        [17, 'fs-id1165133447806', 22, '3x + 5y = 9, 30x + 50y = −90', '∅'],
        [21, 'fs-id1165134568910', 22, '−2x + 5y = −42, 7x + 2y = 30', '(6, −6)'],
      ],
    },
    {
      title: t('Inverse matrices', '逆矩阵'), section: '9-7-solving-systems-with-inverses',
      items: [
        [13, 'fs-id1165134282180', 23, '[3, −2; 1, 9]', '[9, 2; −1, 3] / 29'],
        [15, 'fs-id1165137387518', 23, '[−3, 7; 9, 2]', '[−2, 7; 9, 3] / 69'],
        [17, 'fs-id1165133103275', 23, '[1, 1; 2, 2]', '∄ (det = 0)'],
        [19, 'fs-id1165134185464', 23, '[0.5, 1.5; 1, −0.5]', '[2, 6; 4, −2] / 7'],
        [21, 'fs-id1165133141439', 23, '[0, 1, −3; 4, 1, 0; 1, 0, 5]', '[−5, 5, −3; 20, −3, 12; 1, −1, 4] / 17'],
      ],
    },
    {
      title: t('Matrix systems', '矩阵方程组'), section: '9-7-solving-systems-with-inverses',
      items: [
        [27, 'fs-id1165134319666', 26, '5x − 6y = −61, 4x + 3y = −2', '(−5, 6)'],
        [29, 'fs-id1165131884588', 26, '3x − 2y = 6, −x + 5y = −2', '(2, 0)'],
        [31, 'fs-id1165135205038', 26, '−3x − 4y = 9, 12x + 4y = −6', '(1/3, −5/2)'],
        [33, 'fs-id1165131958337', 26, '8x/5 − 4y/5 = 2/5, −8x/5 + y/5 = 7/10', '(−2/3, −11/6)'],
        [35, 'fs-id1165132079352', 26, '3x − 2y + 5z = 21, 5x + 4y = 37, x − 2y − 5z = 5', '(7, 1/2, 1/5)'],
      ],
    },
  ] as const;
  return sections.map(({ title, section, items }, topic) => ({
    title,
    questions: items.map(([n, id, prompt, expression, answer], index) => ({
      choices: review(topic, index, answer, items.map(item => item[4])),
      method: methods[topic],
      promptChinese: prompts[prompt][1],
      source: 'OpenStax · ' + section.split('-').slice(0, 2).join('.') + ' · #' + n,
      url: 'https://openstax.org/books/precalculus-2e/pages/' + section + '#' + id,
      solution: 'https://openstax.org/books/precalculus-2e/pages/chapter-' + section[0] + '#' + id + '-solution',
      prompt: prompts[prompt][0], expression, answer,
    })),
  }));
}
