// The textbook exercises are free response. These choices are a site adaptation.
export function review(topic: number, index: number, answer: string, pool: string[]) {
  const special: Record<string, string[]> = {
    '0:4': ['max = −17/2, x = 5/2','min = 17/2, x = −5/2','min = −17, x = 5'],
    '1:0': ['3, −2', '4, 2', '5, −1'],
    '5:0': ['↘ −6%', '↗ +106%', '↗ +0.6%'],
    '5:1': ['↗ +3%', '↘ −97%', '↘ −0.3%'],
    '5:2': ['y = 2000(0.01)ˣ','y = 20(0.1)ˣ','y = 2000(10)ˣ'],
    '5:3': ['↘ k = −0.75','↗ k = 1.75','↗ k = 0.075'],
    '5:4': ['↗ k = 2','↘ k = −0.2','↘ k = −2.25'],
    '6:0': ['bᶜ = a','aᵇ = c','cᵃ = b'],
    '6:1': ['64ʸ = x','yˣ = 64','64ˣ = y'],
    '6:2': ['aᵇ = 15','b¹⁵ = a','15ᵃ = b'],
    '6:3': ['wⁿ = e','eʷ = n','nᵉ = w'],
    '6:4': ['log_k(c) = d','log_d(c) = k','log_c(d) = k'],
    '7:0': ['ln(7+x+y)','ln(7x/y)','ln(xy/7)'],
    '7:1': ['log_b(21)','log_b(196)','log_b(1/4)'],
    '7:2': ['log_b(1/7)','log_b(−7)','log_b(49)'],
    '7:3': ['3 log(x) − 4 log|y|','(3/2) log(x) + 2 log|y|','(1/2) log(x) − 2 log|y|'],
    '7:4': ['ln(3x⁷)','ln(2x¹¹)','ln(2x⁹)'],
    '8:0': ['x = 1','x = 11','x = −10'],
    '8:1': ['r = ln(32) − 10','r = ln(52)','r = −10'],
    '8:2': ['p = log₁₀(17/8) + 7','p = log₁₀(31/8) − 7','p = 17/8'],
    '8:3': ['k = ln(38)/3','k = −ln(50)/3','k = −3ln(38)'],
    '8:4': ['x = ln(11)','x = −ln(12)','x = 12'],
    '10:0': ['10°','40°','90°'], '10:1': ['30°','120°','90°'], '10:2': ['−150°','75°','−60°'],
    '10:3': ['−6π','3π','−3π/2'], '10:4': ['5π/3','π/6','3π/4'],
    '13:0': ['(5, 0)','(0, 5)','(0, −5)'], '13:1': ['(3√3/2, 3/2)','(−3/2, −3√3/2)','(−3√3/2, 3/2)'],
    '14:0': ['30°','120°','240°'], '14:1': ['10°','100°','20°'], '14:2': ['135°','55°','35°'],
    '16:3': ['√61, arctan(6/5)','11, arctan(5/6)','61, arctan(5/6)'],
    '16:4': ['2√13, arctan(3/2)','√13, π + arctan(3/2)','2√13, π + arctan(2/3)'],
    '19:4': ['(7, 1/5, 1/2)','(−7, 1/2, 1/5)','(7, −1/2, 1/5)'],
  };
  const fallback = topic === 1 ? ['(+∞, +∞)','(−∞, −∞)','(−∞, +∞)','(+∞, −∞)']
    : topic === 14 ? ['π/6','π/4','π/2'] : pool;
  const others = [...new Set(special[topic+':'+index] ?? fallback)].filter(x => x !== answer).slice(0,3);
  const position = (topic * 3 + index * 7 + answer.length) % 4;
  others.splice(position,0,answer);
  return others;
}

export const methods = [
  ['Complete the square. The vertex is at x = −b/(2a).','配方，顶点横坐标为 −b/(2a)。'],
  ['Use the highest-degree term. Its sign and parity determine both ends.','看最高次项的系数符号与次数奇偶性，判断两端走势。'],
  ['Factor the polynomial, set each factor to zero and keep real roots.','因式分解，逐个令因式为零，只保留实根。'],
  ['Exclude all denominator zeros. Cancel common factors before finding asymptotes.','先排除分母的所有零点，再约分判断渐近线。'],
  ['Complete the square, then take both square roots using i² = −1.','先配方，再用 i² = −1 求两个平方根。'],
  ['For abˣ the rate is b − 1. For aeᵏᵗ use k. With two points, divide their y-values to find the growth factor.','离散速率是底数减一，连续速率取指数中 t 的系数。给定两点时，用纵坐标之比求底数。'],
  ['Use log_b(x) = y exactly when bʸ = x. The base of ln is e.','利用 log_b(x) = y 与 bʸ = x 的等价关系。自然对数的底是 e。'],
  ['Products become sums, quotients become differences, and exponents become coefficients.','乘积转加法，商转减法，指数移到对数前作系数。'],
  ['Isolate the exponential. It must be positive. For a quadratic in eˣ, substitute u = eˣ first.','分离指数项，注意其值恒正。若为关于 eˣ 的二次式，先令 u = eˣ。'],
  ['Raise the base to the power on the right.','以对数的底为底，右边的数为指数求幂。'],
  ['Multiply radians by 180/π for degrees, or degrees by π/180 for radians.','弧度乘 180/π 得角度，角度乘 π/180 得弧度。'],
  ['On the unit circle, cosine is the x-coordinate and sine is the y-coordinate.','单位圆上，余弦对应横坐标，正弦对应纵坐标。'],
  ['Amplitude is |a| and period is 2π/|b| where b multiplies x.','振幅为 |a|，周期为 2π/|b|，其中 b 是 x 的系数。'],
  ['Use x = r cos θ and y = r sin θ. For the reverse, check the quadrant and use r² = x² + y².','利用 x = r cos θ 与 y = r sin θ；反向转换时先判断象限，再用 r² = x² + y²。'],
  ['Reduce by full turns and measure the smaller angle to the x-axis.','去掉整圈后，取终边与横轴夹成的较小角。'],
  ['Solve one equation for t and substitute into the other. For sine and cosine use sin²t + cos²t = 1.','解出 t 并代入另一式。三角参数可用 sin²t + cos²t = 1。'],
  ['Divide by the vector length for a unit vector. Check the quadrant when computing direction.','向量除以模长得到单位向量。计算方向角时注意象限。'],
  ['Eliminate a variable, then substitute back. Check both equations.','消去一个未知数，回代后核对两个方程。'],
  ['A zero determinant means no inverse. Otherwise verify by multiplying to get the identity matrix.','行列式为零则不可逆，否则将结果与原矩阵相乘核对单位矩阵。'],
  ['Write AX = b, compute X = A⁻¹b and substitute back.','写成 AX = b，计算 X = A⁻¹b，再回代检验。'],
];

