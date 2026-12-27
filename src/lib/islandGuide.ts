import type { Translate } from './islandQuestions';
export function verifyStep(key: string, t: Translate) {
  switch (key) {
    case 'Polynomial behavior':
      return t(
        'Test a large positive and a large negative input in the leading term. Even powers keep the same sign at both ends.',
        '只看最高次项，分别代入很大的正数和负数。偶次幂两端同号，奇次幂两端异号，再乘首项系数。',
      );
    case 'Complex roots':
      return t(
        'Square each proposed root. With real coefficients a nonreal root must come with its conjugate.',
        '将所得根代回原式。实系数方程出现非实根时，共轭根也要保留。',
      );
    case 'Complex arithmetic':
      return t(
        'For a quotient multiply by the conjugate of the denominator. The new denominator must be real.',
        '若有除法，分子分母同乘分母的共轭。新分母应是两个实数的平方和，再对照实部与虚部。',
      );
    case 'Real zeros':
      return t(
        'Substitute each real candidate. An even multiplicity can touch the axis without crossing it.',
        '把候选根逐个代回多项式，结果必须是零。偶重根可能只接触横轴，不能只数穿过横轴的位置。',
      );
    case 'Factors and zeros':
      return t(
        'Expand the factors. Compare the leading coefficient, degree and constant term with the original.',
        '把因式乘回去，比较最高次系数、总次数和常数项。因式里的正负号与对应零点相反。',
      );
    case 'Quadratics':
      return t(
        'In vertex form the squared term vanishes at the vertex. Substitute that input and check the direction of opening.',
        '顶点式中令平方项为零，得到横坐标。把它代回原函数核对纵坐标，再看二次项系数决定开口。',
      );
    case 'Rational functions':
      return t(
        'Use the original denominator for exclusions. A cancelled zero is a hole only if the reduced denominator is nonzero there.',
        '先记录原分母为零的点。约分后若该处的分母已非零，就是空点，否则仍要检查竖直渐近线。',
      );
    case 'Inverse functions':
      return t(
        'Check both compositions on their domains. A square root forces a branch choice.',
        '将反函数代回原函数，结果应回到输入值。遇到根号要按原函数的定义域选择正负分支。',
      );
    case 'Average rate of change':
      return t(
        'Multiply the rate by the input change to recover the output change. Keep the units.',
        '将平均变化率乘以横坐标之差，应该得到对应的纵坐标之差。单位是输出单位除以输入单位。',
      );
    case 'Polynomial division':
      return t(
        'The remainder must have smaller degree than the divisor. For a linear divisor x − a it equals P(a).',
        '检查余式次数是否低于除式次数。若除式是 x − a，直接算 P(a) 就能核对余数。',
      );
    case 'Function transformations':
      return t(
        'Track a point on the original graph. In f(x − h) + k it moves h horizontally and k vertically.',
        '选原图上一点跟着移动。对于 f(x − h) + k，横坐标增加 h，纵坐标增加 k，注意括号内的符号。',
      );
    case 'Composition of functions':
      return t(
        'Trace one input through both functions in order. The first output has to belong to the domain of the second.',
        '取一个合法输入先算内层，再把结果送入外层。若中间结果不在外层定义域内，这个输入必须排除。',
      );
    case 'Arithmetic sequences':
      return t(
        'Set n to 1, then 2. You should recover the first term and one step of the common difference.',
        '用 n 为 1 和 2 验算首两项。若从第 1 项开始计数，到第 n 项只加了 n − 1 次公差。',
      );
    case 'Geometric sequences':
      return t(
        'Check that multiplying the first term by the ratio gives the second. A negative ratio alternates signs.',
        '用首项乘公比，应得到第二项。若公比为负且首项非零，相邻两项的符号交替。',
      );
    case 'Logarithmic form':
    case 'Solving logarithms':
    case 'Exponential and logarithmic equations':
    case 'Logarithm review':
      return t(
        'Raise the base to your proposed logarithm. Check the original arguments individually and reject nonpositive values.',
        '以原底数为底、所得对数值为指数做乘方，应还原真数。回到原式逐个检查真数，舍去使任何真数非正的解。',
      );
    case 'Log rules':
    case 'Logarithm properties':
      return t(
        'Reverse the expansion. Only products and quotients split into sums and differences. The terms of a sum cannot be split.',
        '把展开式反向合并，系数还原成指数。乘除才能拆成对数的加减，真数中的加法不能直接拆开。',
      );
    case 'Exponential growth and decay':
      return t(
        'Compare consecutive outputs over one time unit. A factor of 0.9 means a decrease of 10%.',
        '比较相隔一个时间单位的两个函数值。后者除以前者是增长因子，例如因子 0.9 对应下降 10%。',
      );
    case 'Exponential equations':
      return t(
        'Any variable standing for a positive base raised to a real power must be positive. Substitute back before taking logs.',
        '若用新变量代替正底数的指数式，新变量必须大于零。先筛去非正候选值，再取对数还原未知量。',
      );
    case 'Function values and domains':
      return t(
        'Test the endpoints separately. Zero is allowed under a square root, but excluded in a denominator or log argument.',
        '分别测试区间端点。根号下可以等于零，分母不能等于零，对数真数必须严格大于零。',
      );
    case 'Angle measures':
      return t(
        'Use half a turn as a reference. Degrees and radians should give the same fraction of a turn.',
        '用半圈作参照，度数除以 180 应等于弧度除以 π。可以用直角对应半个 π 验算。',
      );
    case 'Reference angles':
      return t(
        'Subtract whole turns, locate the quadrant and measure to the nearest horizontal ray.',
        '先减去整圈找到终边象限，再量到最近水平半轴的夹角。第二象限用 π 减原角，第三象限用原角减 π。',
      );
    case 'Unit circle':
    case 'Trigonometric identities':
      return t(
        'Check signs by quadrant and square the sine and cosine. Their squares sum to one. Check denominators separately.',
        '先按象限核对正负号，再用正弦平方加余弦平方为 1 验算。若化简时除过三角式，还要检查它是否为零。',
      );
    case 'Sinusoidal graphs':
      return t(
        'Use the average of maximum and minimum for the midline. Half their difference gives the amplitude.',
        '最高值与最低值的平均数是中线高度，差的一半是振幅。相邻两个波峰的横向间距是周期。',
      );
    case 'Polar coordinates':
    case 'Coordinate conversions':
      return t(
        'Convert the result back. A negative radius reverses direction, equivalent to adding half a turn and negating the radius.',
        '把答案转回原坐标系。负半径代表反方向，改成正半径时角度也要加半圈，再核对横纵坐标的符号。',
      );
    case 'Polar symmetry':
      return t(
        'Test the polar axis, vertical axis and pole separately. A failed substitution alone does not rule symmetry out.',
        '分别验证极轴、竖轴和极点对称。一个代换未得到等价式时，还应考虑极坐标表示不唯一。',
      );
    case 'Trigonometric equations':
      return t(
        'Find every matching quadrant, add whole periods, then discard values outside the interval. Check each endpoint.',
        '找出所有满足符号的象限，补全周期解，再按题目区间筛选。特别核对左右端点是否包含。',
      );
    case 'Inverse trigonometry':
      return t(
        'Select the principal angle. Arcsine returns an angle between minus and plus a quarter turn, arccosine between zero and half a turn.',
        '反三角函数只取主值。反正弦在负四分之一圈到正四分之一圈之间，反余弦在零到半圈之间。',
      );
    case 'Vectors':
    case 'Vector operations':
      return t(
        'Check each component and the signs. A unit vector has length one and normalization preserves direction.',
        '分别检查每个分量和方向。若求单位向量，模长应为 1，并与原向量同向。零向量无法单位化。',
      );
    case 'Parametric equations':
      return t(
        'Substitute the parameter endpoints into both coordinates. The Cartesian equation alone may also include untraced points.',
        '把参数范围的端点代入两个坐标，核对轨迹起止点和走向。消参可能额外包含实际走不到的点。',
      );
    case 'Linear systems':
    case 'Solving systems':
    case 'Elimination':
    case 'Matrix systems':
      return t(
        'Check each equation independently. A row of zeros with a nonzero right side signals inconsistency.',
        '将解代入每个原方程，逐行比较左右两边。若消元后出现左边全零、右边非零的一行，方程组无解。',
      );
    case 'Ellipses':
      return t(
        'The foci lie on the longer axis inside the vertices. The sum of distances to them equals the major axis length.',
        '焦点在长轴上且位于顶点内侧。取一个顶点，核对它到两焦点的距离之和是否等于长轴长。',
      );
    case 'Hyperbolas':
      return t(
        'Check the vertices by setting the negative squared term to zero. The foci are farther from the center than the vertices.',
        '令负号对应的平方项为零求顶点。焦点到中心的距离应大于顶点到中心的距离，注意与椭圆区分。',
      );
    case 'Determinants':
      return t(
        'Swapping two rows reverses the sign. Proportional rows force the determinant to be zero.',
        '交换两行后行列式应变号。若两行成比例，行列式必为零。按行展开时注意正负号交替。',
      );
    case 'Inverse matrices':
      return t(
        'Multiply in the original order. The product must have ones on its main diagonal and zeros elsewhere.',
        '将原矩阵乘以候选逆矩阵。所得矩阵主对角线上应全为 1，其余位置全为 0。',
      );
    case '1.4':
      return t(
        'Read the nearest values on each side separately. An isolated value exactly at the target does not decide the limit.',
        '将表格分成左右两列趋势，分别从远到近读数。两侧趋向同一个数才支持双侧极限，目标点本身的函数值可以不同。',
      );
    case '1.5':
      return t(
        'Evaluate each known limit first. Keep parentheses around negative numbers before multiplying or squaring.',
        '先单独写出每一项的极限，再代入原运算。负数整体代入时加括号，最后核对运算次序和正负号。',
      );
    case '1.6':
      return t(
        'A zero over zero form is inconclusive. Simplify away from the point and only then substitute the target value.',
        '直接代入若为零除以零，只表示还需化简。在目标点附近先通分、约分或乘共轭式，消去造成零分母的因子后再求极限。',
      );
    case '1.13':
      return t(
        'The two sides must meet at the assigned function value. Cancellation near the point alone does not define the missing value.',
        '先在缺口两侧化简，求出两侧趋向的高度。连续要求缺口处的函数值也恰好等于这个高度。',
      );
    case '1.14':
      return t(
        'Try a number just to the indicated side of the target. The sign of a tiny denominator decides the direction of divergence for a positive numerator.',
        '沿指定方向取很靠近目标的数，看分母是微小正数还是微小负数。正分子除以它时，符号决定发散方向。',
      );
    case '5.3':
      return t(
        'Mark zeros and undefined points of the derivative, then test its sign inside each interval. Positive slope means increasing.',
        '在数轴上标出导数为零或不存在的位置。在每段内部取一点判断导数正负。递增看的是斜率，与函数值是否大于零无关。',
      );
    case '5.6':
      return t(
        'A zero of the second derivative is only a candidate. Verify continuity of the curve and a change of concavity across it.',
        '二阶导数为零只给出候选点。检查原函数在该点连续，再取左右测试值，二阶导数变号才说明凹凸性改变。',
      );
    case '8.1':
      return t(
        'Multiply the average by the interval length to recover the signed integral. The average must lie between the extreme values for a continuous function.',
        '平均值乘区间长度应还原定积分。若函数连续，平均值还应落在该段的最小值和最大值之间。',
      );
    case '8.3':
      return t(
        'Rate times time has units of amount. Add the initial amount only once and check the formula at the initial time.',
        '速率乘时间得到变化量。再加一次初始存量，令上限退回起点，此时积分为零，结果应等于初始存量。',
      );
    case '8.4':
      return t(
        'Test the midpoint of each interval between intersections. Use upper minus lower so every strip adds positive area.',
        '在相邻交点之间取中点，比较两函数高度。用上方减下方，若上下顺序交换就分段积分，各段面积均应非负。',
      );
    case '8.7':
      return t(
        'Identify a cross section before integrating. A square with side s contributes area s squared. Integrating area over length gives cubic units.',
        '先确定切片形状和边长。正方形切片要把边长平方再积分，面积乘厚度才得到立方单位的体积。',
      );
    default:
      return t(
        'Substitute the proposed result into the original conditions. Check signs, units and the allowed inputs.',
        '将所得结果代回原条件，检查符号、单位和定义域，再与选项逐一比较。',
      );
  }
}
