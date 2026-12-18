import type { Question, Track } from './examPractice.ts';
import { conceptOf, subjects } from './practiceUnits.ts';

type Translate = (en:string,zh:string)=>string;
const guides = [["complex","What happens after four powers of i?","i 的幂每隔几次重复？","Reduce powers using i² = −1, then collect real and imaginary parts separately.","用 i² = −1 化简，再分别合并实部和虚部。"],
  ["composition","Which output becomes the next input?","哪个输出会成为下一步的输入？","Evaluate the inner function first and substitute its entire output into the outer function.","先算内层函数，再把完整结果代入外层。"],
  ["inverse functions","What changes roles in an inverse?","反函数中哪两个量交换了角色？","Swap input and output, solve for the new output and check the restricted domain.","交换输入输出，解出新的输出，再核对定义域。"],
  ["transformation","Is the change inside or outside the function?","变化发生在函数内部还是外部？","Inside changes act on the input in reverse. Outside changes act directly on the output.","内部变换对输入反向作用，外部变换直接作用于输出。"],
  ["polynomial division","Are any powers missing?","是否缺了某次幂？","Insert zero coefficients for missing powers. Multiply divisor by quotient and add the remainder to recover the dividend.","缺项补零，用除式乘商再加余数验算。"],
  ["average rate","Which two inputs define the interval?","区间由哪两个输入确定？","Divide the change in output by the change in input, keeping the endpoints in the same order.","函数值之差除以输入之差，两次相减顺序保持一致。"],
  ["factoring","Which terms could produce the middle term?","哪些乘积会合并成中间项？","Factor out the common factor first. Multiply the proposed factors back to compare every coefficient.","先提公因式，再将因式相乘，逐项核对系数。"],
  ["factors and zeros","What would make the product zero?","什么条件会让乘积为零？","Each real zero r contributes a factor x − r. Repeated factors give the multiplicity.","每个实零点 r 对应因式 x − r，重复次数决定重数。"],
  ["polynomial products","Has every term been paired?","每一项都配对了吗？","Apply distribution to each pair of terms, then combine terms with equal powers.","按分配律将各项相乘，合并同类项。"],
  ["quadratic","Can the expression be written as a square?","能否把式子写成平方形式？","Isolate the square or complete it. For real roots, check both signs after taking a square root.","隔离平方项或配方，开平方时检查正负两个分支。"],
  ["radical","Is there a square factor under the root?","根号下有完全平方因数吗？","Separate the largest square factor and take its square root outside the radical.","分离最大的完全平方因数，再把它开方移到根号外。"],
  ["geometric sequence","What stays constant between consecutive terms?","相邻两项的什么量不变？","Divide successive terms to get r. Starting at term one gives aₙ = a₁rⁿ⁻¹.","相邻项相除得到公比 r，首项从 1 开始计数，通项为 a₁rⁿ⁻¹。"],
  ["arithmetic sequence","Compare adjacent terms.","比较相邻的两项。","Subtract consecutive terms to get d. There are n − 1 steps from term one to term n.","相邻项相减得到公差 d，从首项到第 n 项共走 n − 1 步。"],
  ["logarith","Which quantities must stay positive?","哪些量必须为正？","Use logᵦ(x) = y exactly when bʸ = x. Check that every original logarithm has a positive argument.","用对数和指数的等价关系 bʸ = x 转换，再检查各真数为正。"],
  ["function values","Which inputs are excluded?","哪些输入需要排除？","Check the domain before substituting. A logarithm needs a positive argument and a denominator cannot be zero.","先检查定义域再代入，对数真数为正且分母不为零。"],
  ["nonlinear","Which terms use the input more than once?","哪一项多次使用输入？","Put the input in parentheses everywhere it occurs, then evaluate powers before products and sums.","代入时加括号，先算幂，再算乘法和加法。"],
  ["polar symmetry","Which reflection preserves the curve?","哪种反射后曲线不变？","Test angle substitutions −θ and π − θ and the radius change −r. Equivalent equations establish symmetry.","分别试代 −θ、π − θ 或 −r，等价方程可以证明对称性。"],
  ["coordinate conversions","Which axis sets the angle origin?","角度是从哪个轴量起的？","Use x = r cos θ and y = r sin θ. For the reverse direction check the quadrant before choosing θ.","利用 x = r cos θ、y = r sin θ，反向转换时注意象限。"],
  ["trigonom","Which quadrant and interval matter?","需要考虑哪个象限和区间？","Use the unit circle to relate cosine and sine to the horizontal and vertical coordinates. Check signs and the requested interval.","单位圆上横坐标为余弦，纵坐标为正弦，核对象限符号与指定区间。"],
  ["vector","Which component changes independently?","哪些分量可以分开处理？","Compute the horizontal and vertical components separately. The squared length is the sum of their squares.","横纵分量分别计算，长度的平方等于分量的平方和。"],
  ["determinant","Which row has the most zeros?","哪一行的零最多？","Expand along a row with few nonzero entries, alternating cofactor signs. For two rows use ad − bc.","沿非零项少的行展开，注意余子式符号交替，二阶用 ad − bc。"],
  ["ellips","Where is the center after translation?","平移后的中心在哪里？","Complete the squares, divide to make the right side one, and identify the longer axis from the larger denominator.","配方并化为右端为 1 的标准式，分母较大的项对应长轴。"],
  ["hyperbol","Which squared term is positive?","哪个平方项为正？","Complete the squares and normalize to one. The positive term determines the transverse axis.","配方并将右端化为 1，正项对应实轴方向。"],
  ["systems","Can one variable cancel?","能否消掉一个未知量？","Scale and combine equations to remove a variable. Back-substitute and check every original equation.","倍乘后加减消元，再回代并检验所有原方程。"],
  ["elimination","Which column makes a convenient pivot?","哪一列方便选主元？","Use row operations to reach triangular form, then solve from the last nonzero row upward.","用行变换化为阶梯形，再从最后一个非零行往上回代。"],
  ["inequalit","Which side of the boundary is allowed?","边界的哪一侧符合限制？","Model the bound with an inequality. Reverse the sign when dividing by a negative number, then check feasible whole values.","把限制写成不等式，除以负数要变号，再核对符合条件的整数。"],
  ["slope","Are the two differences in the same order?","两次相减顺序一致吗？","Use (y₂ − y₁)/(x₂ − x₁). Zero horizontal change means the slope is undefined.","用纵坐标之差除以横坐标之差，横坐标之差为零时斜率不存在。"],
  ["linear functions","Which two points lie on the line?","直线经过哪两个点？","Find the slope from the two points and substitute either point into y = mx + b to determine b.","先求斜率，再任选一点代入 y = mx + b 求截距。"],
  ["linear models","Does the input lie inside the observed range?","输入是否在观测范围内？","Extrapolation predicts beyond the data. The magnitude of correlation measures linear association, not the slope.","外推使用观测范围外的输入。相关系数的绝对值衡量线性关联强度，和斜率不同。"],
  ["measures of center","Which statistic was requested?","题目要求哪种统计量？","For a mean divide the sum by the count. For a median sort first. A mode is a most frequent value.","平均数用总和除以个数，中位数先排序，众数看出现频率。"],
  ["probability","Are the outcomes equally likely?","基本结果是否等可能？","For equally likely outcomes divide the favorable count by the total. Count overlapping events only once.","等可能时用有利结果数除以总数，重叠事件只计一次。"],
  ["percent","What is the reference amount?","哪个量是基准量？","Convert the percent to a fraction of 100 and relate the part to the original whole.","百分数化为分母为 100 的分数，按基准量和部分量的关系计算。"],
  ["ratio","Which units correspond?","哪些单位相互对应？","Keep corresponding quantities in matching positions. Cross-products of equal ratios agree.","对应量放在相同位置，比例相等时交叉乘积相等。"],
  ["rates","What does one unit represent?","一个单位表示什么？","Divide the total quantity by its matching number of units. Keep units attached while comparing rates.","总量除以对应的单位数，比较时保留单位。"],
  ["coordinate geometry","Which coordinates are differences from a fixed point?","哪些坐标表示相对于定点的变化？","Use the squared distance (x − h)² + (y − k)². On a circle this quantity is the squared radius.","两点距离平方为 (x − h)² + (y − k)²，圆上该值等于半径平方。"],
  ["triangle","Which angles or sides are linked?","哪些角或边之间有联系？","Use the angle sum of 180° to establish angle relations. For similar triangles, corresponding side ratios agree.","利用内角和 180° 确定角之间的关系，相似三角形的对应边成比例。"],
  ["solid geometry","What does a cross section look like?","截面是什么形状？","Work with a planar cross section to find missing lengths. Under scale factor k, area scales by k² and volume by k³.","在平面截面中求缺失长度，长度扩大 k 倍，面积和体积分别扩大 k² 与 k³ 倍。"],
  ["circles","Is the given length a radius or diameter?","已知长度是半径还是直径？","Use diameter 2r to connect circumference 2πr and area πr². Keep length and area units separate.","用直径 2r 联系周长 2πr 和面积 πr²，区分长度与面积单位。"],
  ["plane geometry","Is the target a length or an area?","目标是长度还是面积？","Perimeter adds boundary lengths. For area, split the shape into familiar pieces and use perpendicular heights.","周长累加边界长度，面积可以分割成已知图形计算，注意用垂直高度。"],
  ["modular","Which differences are multiples of the divisor?","哪些差是除数的倍数？","Replace numbers by their remainders before adding or multiplying. Reduce again after each step.","先把各数换成余数再加乘，每一步都可以再次取余。"],
  ["divisibility","Which primes constrain the result?","哪些质数会限制结果？","Compare prime exponents. A divisor cannot use a higher exponent than the number being divided.","比较质因数指数，因数中每个质数的指数不能超过原数。"],
  ["digits","What is the place value of each digit?","每一位的位权是多少？","Write the number as a sum of digits times powers of its base. Exclude leading zero when a fixed length is required.","按数位乘以进制的幂求和，位数固定时排除首位为零。"],
  ["permutations","Does changing the order change the outcome?","交换次序会产生新结果吗？","Multiply the choices at each step. If order does not matter, divide by the number of orders of each selection.","各步选择数相乘，若不计顺序，再除以每组被重复排列的次数。"],
  ["counting","Can cases overlap?","各类情况是否重叠？","Split into disjoint cases, count each case and add. Remove duplicate arrangements before totaling.","分成互斥情况分别计数，去除重复排列后相加。"],
  ["polynomials","What can you learn from the coefficients?","系数可以透露哪些关系？","Expand products to compare like powers. For a quadratic, the sum and product of roots are −b/a and c/a.","展开后比较同次幂系数，二次方程的根和为 −b/a，根积为 c/a。"],
  ["functions and sequences","How are consecutive values related?","相邻值之间有什么关系？","Apply the defining rule in input order. Check for a constant difference or ratio before using a sequence formula.","按输入次序使用定义，套用数列公式前先检查差或比是否恒定。"],
  ["equation","What can be undone on both sides?","等式两边可以同时消去哪一步？","Apply the same inverse operations on both sides. Substitute the result into the original equation to check equality.","等式两边做相同的逆运算，最后把结果代回原式核对。"],
  ["fractional","Which denominator is easiest to clear first?","先消去哪一个分母最方便？","Multiply every term by the common denominator before isolating the variable.","每一项都乘以公分母，再把未知量单独留在一边。"],
  ["algebraic","Which quantities depend on one another?","哪些量之间有依赖关系？","Express the dependent quantities in terms of the same variable. Substitute into the remaining condition and reject infeasible values.","用同一未知量表示相关量，再代入剩余条件，排除不合条件的值。"]];

const worked: Record<string,string[]> = {
  'amc10/2025A#problem-5': [
    'Compare the positions of consecutive peaks.', '观察相邻峰值的位置差。',
    'Peak k is at position (k − 1)² + 1 because the gaps between peaks are successive odd numbers. Peak 46 occurs at 2026. One step earlier the value is 45.',
    '峰值之间的间距是连续奇数，所以峰值 k 在第 (k − 1)² + 1 项。峰值 46 在第 2026 项，前一项为 45。'],
  'amc10/2025A#problem-23': [
    'Project C onto AB first.', '先考虑 C 在 AB 上的投影。',
    'The cosine rule gives cos B = (80² + 45² − 75²)/(2 × 80 × 45) = 7/18. The projection of BC on BA is 17.5. Since cos(B/2) = 5/6, BP = 17.5 ÷ (5/6) = 21.',
    '余弦定理给出 cos B = (80² + 45² − 75²)/(2 × 80 × 45) = 7/18。BC 在 BA 上的投影长 17.5。半角公式给出 cos(B/2) = 5/6，所以 BP = 17.5 ÷ (5/6) = 21。'],
  'amc10/2024A#problem-1': [
    'Look for powers of ten near the factors.', '留意接近各因数的整十数。',
    'Using 101 = 100 + 1 and 99 = 100 − 1 gives 100(9901 − 10101) + 9901 + 10101 = −20000 + 20002 = 2.',
    '用 101 = 100 + 1 和 99 = 100 − 1 展开，得到 100(9901 − 10101) + 9901 + 10101 = −20000 + 20002 = 2。'],
  'amc10/2025A#problem-8': [
    'Assume a number of false statements, then check consistency.', '假设假话的条数，再检验是否自洽。',
    'For assumed false counts 0, 1, 2, 3, 4, the four statements actually give 2, 1, 0, 1, 2 false statements respectively. Only 1 agrees with its assumption.',
    '依次假设假话有 0、1、2、3、4 条，逐句判断得到的实际假话数分别为 2、1、0、1、2。只有 1 与假设一致。'],
  'amc12/2025A#problem-18': [
    'Sort the three values before counting orderings.', '先把三个数从小到大排列。',
    'For a < b < c only ab > c needs checking, so a ≥ 2. Of the 35 triples chosen from 2 through 8, the failures are (2,3,6), (2,3,7), (2,3,8), (2,4,8). Each remaining triple has six orders, giving 31 × 6 = 186.',
    '设 a < b < c，只需检查 ab > c，所以 a ≥ 2。从 2 到 8 选三个数共有 35 组，排除 (2,3,6)、(2,3,7)、(2,3,8)、(2,4,8)。每组有 6 种排列，因此是 31 × 6 = 186。'],
  'amc12/2025A#problem-8': [
    'Which chords subtend equal angles?', '哪些弦所对的圆周角相等？',
    'Equal arcs BC and CD make AC the bisector of angle BAD. Angle BAD is 60°, so BD² = 9² + 24² − 9 × 24 = 441. The angle bisector theorem gives BF = 21 × 9/(9 + 24) = 63/11.',
    '弧 BC 与 CD 相等，所以 AC 平分 ∠BAD。∠BAD 为 60°，由余弦定理 BD² = 9² + 24² − 9 × 24 = 441。角平分线定理给出 BF = 21 × 9/(9 + 24) = 63/11。'],
  'amc12/2022A#problem-16': [
    'Turn the triangular-number condition into a difference of squares.', '尝试配方，把三角数条件写成平方差关系。',
    'Writing n(n+1)/2 = m² gives (2n+1)² − 8m² = 1. Successive positive solutions come from powers of 3 + √8. Multiply 99 + 35√8 by 3 + √8 to get 577 + 204√8. Then 204² = 41616, whose digits sum to 18.',
    '将 n(n+1)/2 = m² 化为 (2n+1)² − 8m² = 1。该佩尔方程的正整数解由 3 + √8 的各次幂给出。用第三组的 99 + 35√8 乘以 3 + √8，得到 577 + 204√8。204² = 41616，数位和为 18。'],
  'amc12/2023A#problem-24': [
    'Track when one element first enters the chain.', '跟踪一个元素第一次进入集合的时刻。',
    'Each element first appears at one of n steps or never, giving (n + 1)¹⁰ chains. For n = 1 through 10 the final digits are 4, 9, 6, 5, 6, 9, 4, 1, 0, 1. Their sum is 45, with remainder 5.',
    '每个元素有 n 个首次出现的位置，也可以始终不出现，所以有 (n + 1)¹⁰ 条链。n 从 1 到 10 时末位依次为 4、9、6、5、6、9、4、1、0、1，总和 45，余数为 5。'],
};

export type PracticeItem = Question & {title:string; code:string; skill:string};

export function reviewData(q:PracticeItem,track:Track,t:Translate) {
  const stem = q.problem?.stem ?? q.prompt+' '+q.expression;
  const concepts = conceptOf(q);
  const level = q.number ? (q.number<=8?0:q.number<=17?1:2)
    : /matrix|matrices|determinant|hyperbola|elimination|identities|inverse trig/i.test(q.skill) ? 2
    : /one-step|slope|percentages|rates|angle measures|arithmetic sequence/i.test(q.skill) ? 0 : 1;
  const calculator = track==='sat' ? 'calculator_allowed' : !q.problem && /use a (graphing )?calculator|graphing utility/i.test(stem) ? 'calculator_required' : 'no_calculator';
  const code = track.toUpperCase()+'-'+q.code;
  const choice = q.problem?.choices['ABCDE'.indexOf(q.answer)] ?? q.answer;
  const concept = concepts.split(';')[0].toLowerCase()
    .replace('system of equations','systems').replace('permutation','permutations').replace('prime factor','divisibility')
    .replace('median','measures of center').replace('mean','measures of center')
    .replace('combination','permutations').replace('digit','digits').replace('remainder','modular');
  const guide = guides.find(([key])=>concept.includes(key)) ?? guides.find(([key])=>q.skill.toLowerCase().includes(key)) ?? guides[guides.length-1];
  const example = worked[q.url.split('/past-contests/')[1]];
  const hint = example ? t(example[0],example[1]) : t(guide[1],guide[2]);
  const method = example ? t(example[2],example[3]) : q.method ? t(q.method[0],q.method[1]) : t(guide[3],guide[4]);
  const answerKey = q.problem ? q.answer : q.choices ? 'ABCDE'[q.choices.indexOf(q.answer)] : '';
  const requiresFigure = stem.includes('[diagram:');
  return {
    external_id:q.url,source_document:q.source,source_page:q.number ?? q.source.split('#').pop(),
    stem,correct_option_key:answerKey,solution:method,choice,hint,worked:!!example,
    difficulty:['easy','medium','hard'][level],course_scope:subjects[track],
    primary_topic_code:q.code,practice_skill_codes:code,concepts,
    calculator_policy:calculator,requires_figure:requiresFigure,
    representation_type:requiresFigure?'graphical':/[A-Za-z]{4}/.test(q.expression || stem)?'mixed':'analytical',
    human_review_status:'pending',
  };
}