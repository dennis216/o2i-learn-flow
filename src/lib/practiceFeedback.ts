import type { Question, Track } from './examPractice.ts';
import { conceptOf, subjects } from './practiceUnits.ts';

type Translate = (en:string,zh:string)=>string;
const guides = [["complex","Reduce powers using i² = −1, then collect real and imaginary parts separately.","用 i² = −1 化简，再分别合并实部和虚部。"],
  ["composition","Evaluate the inner function first and substitute its entire output into the outer function.","先算内层函数，再把完整结果代入外层。"],
  ["inverse functions","Swap input and output, solve for the new output and check the restricted domain.","交换输入输出，解出新的输出，再核对定义域。"],
  ["transformation","Inside changes act on the input in reverse. Outside changes act directly on the output.","内部变换对输入反向作用，外部变换直接作用于输出。"],
  ["polynomial division","Insert zero coefficients for missing powers. Multiply divisor by quotient and add the remainder to recover the dividend.","缺项补零，用除式乘商再加余数验算。"],
  ["average rate","Divide the change in output by the change in input, keeping the endpoints in the same order.","函数值之差除以输入之差，两次相减顺序保持一致。"],
  ["factoring","Factor out the common factor first. Multiply the proposed factors back to compare every coefficient.","先提公因式，再将因式相乘，逐项核对系数。"],
  ["factors and zeros","Each real zero r contributes a factor x − r. Repeated factors give the multiplicity.","每个实零点 r 对应因式 x − r，重复次数决定重数。"],
  ["polynomial products","Apply distribution to each pair of terms, then combine terms with equal powers.","按分配律将各项相乘，合并同类项。"],
  ["quadratic","Isolate the square or complete it. For real roots, check both signs after taking a square root.","隔离平方项或配方，开平方时检查正负两个分支。"],
  ["radical","Separate the largest square factor and take its square root outside the radical.","分离最大的完全平方因数，再把它开方移到根号外。"],
  ["geometric sequence","Divide successive terms to get r. Starting at term one gives aₙ = a₁rⁿ⁻¹.","相邻项相除得到公比 r，首项从 1 开始计数，通项为 a₁rⁿ⁻¹。"],
  ["arithmetic sequence","Subtract consecutive terms to get d. There are n − 1 steps from term one to term n.","相邻项相减得到公差 d，从首项到第 n 项共走 n − 1 步。"],
  ["logarith","Use logᵦ(x) = y exactly when bʸ = x. Check that every original logarithm has a positive argument.","用对数和指数的等价关系 bʸ = x 转换，再检查各真数为正。"],
  ["function values","Check the domain before substituting. A logarithm needs a positive argument and a denominator cannot be zero.","先检查定义域再代入，对数真数为正且分母不为零。"],
  ["nonlinear","Put the input in parentheses everywhere it occurs, then evaluate powers before products and sums.","代入时加括号，先算幂，再算乘法和加法。"],
  ["polar symmetry","Test angle substitutions −θ and π − θ and the radius change −r. Equivalent equations establish symmetry.","分别试代 −θ、π − θ 或 −r，等价方程可以证明对称性。"],
  ["coordinate conversions","Use x = r cos θ and y = r sin θ. For the reverse direction check the quadrant before choosing θ.","利用 x = r cos θ、y = r sin θ，反向转换时注意象限。"],
  ["trigonom","Use the unit circle to relate cosine and sine to the horizontal and vertical coordinates. Check signs and the requested interval.","单位圆上横坐标为余弦，纵坐标为正弦，核对象限符号与指定区间。"],
  ["vector","Compute the horizontal and vertical components separately. The squared length is the sum of their squares.","横纵分量分别计算，长度的平方等于分量的平方和。"],
  ["determinant","Expand along a row with few nonzero entries, alternating cofactor signs. For two rows use ad − bc.","沿非零项少的行展开，注意余子式符号交替，二阶用 ad − bc。"],
  ["ellips","Complete the squares, divide to make the right side one, and identify the longer axis from the larger denominator.","配方并化为右端为 1 的标准式，分母较大的项对应长轴。"],
  ["hyperbol","Complete the squares and normalize to one. The positive term determines the transverse axis.","配方并将右端化为 1，正项对应实轴方向。"],
  ["systems","Scale and combine equations to remove a variable. Back-substitute and check every original equation.","倍乘后加减消元，再回代并检验所有原方程。"],
  ["elimination","Use row operations to reach triangular form, then solve from the last nonzero row upward.","用行变换化为阶梯形，再从最后一个非零行往上回代。"],
  ["inequalit","Model the bound with an inequality. Reverse the sign when dividing by a negative number, then check feasible whole values.","把限制写成不等式，除以负数要变号，再核对符合条件的整数。"],
  ["slope","Use (y₂ − y₁)/(x₂ − x₁). Zero horizontal change means the slope is undefined.","用纵坐标之差除以横坐标之差，横坐标之差为零时斜率不存在。"],
  ["linear functions","Find the slope from the two points and substitute either point into y = mx + b to determine b.","先求斜率，再任选一点代入 y = mx + b 求截距。"],
  ["linear models","Extrapolation predicts beyond the data. The magnitude of correlation measures linear association, not the slope.","外推使用观测范围外的输入。相关系数的绝对值衡量线性关联强度，和斜率不同。"],
  ["measures of center","For a mean divide the sum by the count. For a median sort first. A mode is a most frequent value.","平均数用总和除以个数，中位数先排序，众数看出现频率。"],
  ["probability","For equally likely outcomes divide the favorable count by the total. Count overlapping events only once.","等可能时用有利结果数除以总数，重叠事件只计一次。"],
  ["percent","Convert the percent to a fraction of 100 and relate the part to the original whole.","百分数化为分母为 100 的分数，按基准量和部分量的关系计算。"],
  ["ratio","Keep corresponding quantities in matching positions. Cross-products of equal ratios agree.","对应量放在相同位置，比例相等时交叉乘积相等。"],
  ["rates","Divide the total quantity by its matching number of units. Keep units attached while comparing rates.","总量除以对应的单位数，比较时保留单位。"],
  ["coordinate geometry","Use the squared distance (x − h)² + (y − k)². On a circle this quantity is the squared radius.","两点距离平方为 (x − h)² + (y − k)²，圆上该值等于半径平方。"],
  ["triangle","Use the angle sum of 180° to establish angle relations. For similar triangles, corresponding side ratios agree.","利用内角和 180° 确定角之间的关系，相似三角形的对应边成比例。"],
  ["solid geometry","Work with a planar cross section to find missing lengths. Under scale factor k, area scales by k² and volume by k³.","在平面截面中求缺失长度，长度扩大 k 倍，面积和体积分别扩大 k² 与 k³ 倍。"],
  ["circles","Use diameter 2r to connect circumference 2πr and area πr². Keep length and area units separate.","用直径 2r 联系周长 2πr 和面积 πr²，区分长度与面积单位。"],
  ["plane geometry","Perimeter adds boundary lengths. For area, split the shape into familiar pieces and use perpendicular heights.","周长累加边界长度，面积可以分割成已知图形计算，注意用垂直高度。"],
  ["modular","Replace numbers by their remainders before adding or multiplying. Reduce again after each step.","先把各数换成余数再加乘，每一步都可以再次取余。"],
  ["divisibility","Compare prime exponents. A divisor cannot use a higher exponent than the number being divided.","比较质因数指数，因数中每个质数的指数不能超过原数。"],
  ["digits","Write the number as a sum of digits times powers of its base. Exclude leading zero when a fixed length is required.","按数位乘以进制的幂求和，位数固定时排除首位为零。"],
  ["permutations","Multiply the choices at each step. If order does not matter, divide by the number of orders of each selection.","各步选择数相乘，若不计顺序，再除以每组被重复排列的次数。"],
  ["counting","Split into disjoint cases, count each case and add. Remove duplicate arrangements before totaling.","分成互斥情况分别计数，去除重复排列后相加。"],
  ["polynomials","Expand products to compare like powers. For a quadratic, the sum and product of roots are −b/a and c/a.","展开后比较同次幂系数，二次方程的根和为 −b/a，根积为 c/a。"],
  ["functions and sequences","Apply the defining rule in input order. Check for a constant difference or ratio before using a sequence formula.","按输入次序使用定义，套用数列公式前先检查差或比是否恒定。"],
  ["equation","Apply the same inverse operations on both sides. Substitute the result into the original equation to check equality.","等式两边做相同的逆运算，最后把结果代回原式核对。"],
  ["fractional","Multiply every term by the common denominator before isolating the variable.","每一项都乘以公分母，再把未知量单独留在一边。"],
  ["algebraic","Express the dependent quantities in terms of the same variable. Substitute into the remaining condition and reject infeasible values.","用同一未知量表示相关量，再代入剩余条件，排除不合条件的值。"]];

const worked: Record<string,string[]> = {
  'amc10/2025A#problem-5': [
    'Peak k is at position (k − 1)² + 1 because the gaps between peaks are successive odd numbers. Peak 46 occurs at 2026. One step earlier the value is 45.',
    '峰值之间的间距是连续奇数，所以峰值 k 在第 (k − 1)² + 1 项。峰值 46 在第 2026 项，前一项为 45。'],
  'amc10/2025A#problem-23': [
    'The cosine rule gives cos B = (80² + 45² − 75²)/(2 × 80 × 45) = 7/18. The projection of BC on BA is 17.5. Since cos(B/2) = 5/6, BP = 17.5 ÷ (5/6) = 21.',
    '余弦定理给出 cos B = (80² + 45² − 75²)/(2 × 80 × 45) = 7/18。BC 在 BA 上的投影长 17.5。半角公式给出 cos(B/2) = 5/6，所以 BP = 17.5 ÷ (5/6) = 21。'],
  'amc10/2024A#problem-1': [
    'Using 101 = 100 + 1 and 99 = 100 − 1 gives 100(9901 − 10101) + 9901 + 10101 = −20000 + 20002 = 2.',
    '用 101 = 100 + 1 和 99 = 100 − 1 展开，得到 100(9901 − 10101) + 9901 + 10101 = −20000 + 20002 = 2。'],
  'amc10/2025A#problem-8': [
    'For assumed false counts 0, 1, 2, 3, 4, the four statements actually give 2, 1, 0, 1, 2 false statements respectively. Only 1 agrees with its assumption.',
    '依次假设假话有 0、1、2、3、4 条，逐句判断得到的实际假话数分别为 2、1、0、1、2。只有 1 与假设一致。'],
  'amc12/2025A#problem-18': [
    'For a < b < c only ab > c needs checking, so a ≥ 2. Of the 35 triples chosen from 2 through 8, the failures are (2,3,6), (2,3,7), (2,3,8), (2,4,8). Each remaining triple has six orders, giving 31 × 6 = 186.',
    '设 a < b < c，只需检查 ab > c，所以 a ≥ 2。从 2 到 8 选三个数共有 35 组，排除 (2,3,6)、(2,3,7)、(2,3,8)、(2,4,8)。每组有 6 种排列，因此是 31 × 6 = 186。'],
  'amc12/2025A#problem-8': [
    'Equal arcs BC and CD make AC the bisector of angle BAD. Angle BAD is 60°, so BD² = 9² + 24² − 9 × 24 = 441. The angle bisector theorem gives BF = 21 × 9/(9 + 24) = 63/11.',
    '弧 BC 与 CD 相等，所以 AC 平分 ∠BAD。∠BAD 为 60°，由余弦定理 BD² = 9² + 24² − 9 × 24 = 441。角平分线定理给出 BF = 21 × 9/(9 + 24) = 63/11。'],
  'amc12/2022A#problem-16': [
    'Writing n(n+1)/2 = m² gives (2n+1)² − 8m² = 1. Successive positive solutions come from powers of 3 + √8. Multiply 99 + 35√8 by 3 + √8 to get 577 + 204√8. Then 204² = 41616, whose digits sum to 18.',
    '将 n(n+1)/2 = m² 化为 (2n+1)² − 8m² = 1。该佩尔方程的正整数解由 3 + √8 的各次幂给出。用第三组的 99 + 35√8 乘以 3 + √8，得到 577 + 204√8。204² = 41616，数位和为 18。'],
  'amc12/2023A#problem-24': [
    'Each element first appears at one of n steps or never, giving (n + 1)¹⁰ chains. For n = 1 through 10 the final digits are 4, 9, 6, 5, 6, 9, 4, 1, 0, 1. Their sum is 45, with remainder 5.',
    '每个元素有 n 个首次出现的位置，也可以始终不出现，所以有 (n + 1)¹⁰ 条链。n 从 1 到 10 时末位依次为 4、9、6、5、6、9、4、1、0、1，总和 45，余数为 5。'],
};

export type PracticeItem = Question & {title:string; code:string; skill:string};

// Derive intermediate steps from the original expression, never evaluate source text as code.
function calculation(q:PracticeItem, t:Translate) {
  const raw = q.expression.replace(/\\[(),]| /g,'');
  const numbers = q.expression.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const vertex=q.expression.match(/^(\d*)x² ([+−]) (\d+)x ([+−]) (\d+)$/);
  if (q.skill==='Quadratics' && vertex) {
    const a=Number(vertex[1]||1),b=Number(vertex[3])*(vertex[2]==='−'?-1:1),c=Number(vertex[5])*(vertex[4]==='−'?-1:1);
    const h=-b/(2*a),k=c-b*b/(4*a);
    return t('Complete the square.','配方。')+' h = −b/(2a) = '+h+', k = f(h) = '+k+'. '+
      t('The vertex is ','顶点为 ')+ '('+h+', '+k+'). '+q.answer;
  }
  const root=raw.match(/^\\sqrt\{(\d+)\}$/);
  if (root && q.skill==='Radicals') {
    const n=Number(root[1]);
    let k=Math.floor(Math.sqrt(n));
    while (k>1 && n%(k*k)) k--;
    return t('Separate the largest square factor.','提出最大的完全平方因数。')+
      ' '+n+' = '+k+'² × '+n/(k*k)+', √'+n+' = '+q.answer;
  }
  if (q.skill==='Coordinate geometry' && /distance/i.test(q.prompt) && numbers.length===4) {
    const [x,y,u,v]=numbers;
    return t('The horizontal and vertical changes are ','横向与纵向变化分别为 ')+
      (u-x)+', '+(v-y)+'. d² = ('+(u-x)+')² + ('+(v-y)+')² = '+((u-x)**2+(v-y)**2)+'. '+q.answer;
  }
  const det=q.expression.match(/\\begin\{matrix\}(-?\d+)&(-?\d+)\\\\(-?\d+)&(-?\d+)\\end/);
  if (q.skill==='Determinants' && det) {
    const [,a,b,c,d]=det;
    return t('Subtract the product of the other diagonal from the main diagonal product.','主对角线乘积减去另一条对角线乘积。')+
      ' ('+a+')('+d+') − ('+b+')('+c+') = '+q.answer;
  }
  const product=raw.match(/^(-?\d+)\(([a-z])([+-]\d+)\)$/);
  if (product && q.skill==='Polynomial products') {
    const [,a,x,b]=product;
    return t('Distribute the outside factor to both terms.','将括号外的因数分别乘进两项。')+
      ' '+a+' × '+x+' + '+a+' × ('+Number(b)+') = '+q.answer;
  }
  const percentage=raw.match(/^(\d+(?:\.\d+)?)\\%$/);
  if (percentage && q.skill==='Percentages') return t('Divide by 100 to remove the percent sign.','去掉百分号后除以 100。')+
    ' '+percentage[1]+' ÷ 100 = '+q.answer;
  const sequence=q.expression.match(/=\{(-?\d+),(-?\d+),(-?\d+),/);
  if (sequence && /^(Arithmetic|Geometric) sequences$/.test(q.skill)) {
    const [,a,b]=sequence;
    return (q.skill==='Arithmetic sequences'
      ? t('Common difference','公差')+' d = '+b+' − ('+a+') = '+(Number(b)-Number(a))+'. aₙ = a₁ + (n − 1)d.'
      : t('Common ratio','公比')+' r = '+b+' / ('+a+') = '+Number(b)/Number(a)+'. aₙ = a₁rⁿ⁻¹.')+' '+q.answer;
  }
  if (q.skill==='Slope' && numbers.length===4) {
    const [x,y,u,v]=numbers;
    return t('Divide the vertical change by the horizontal change.','用纵向变化除以横向变化。')+
      ' \\(m=\\frac{'+v+'-('+y+')}{'+u+'-('+x+')}=\\frac{'+(v-y)+'}{'+(u-x)+'}\\) = '+q.answer;
  }
  if (q.skill==='Measures of center' && numbers.length && !/[a-z]/i.test(q.expression)) {
    if (/mean/i.test(q.prompt)) return t('Add all observations and divide by their count.','将所有数据相加，再除以数据个数。')+
      ' ('+numbers.join(' + ')+') ÷ '+numbers.length+' = '+q.answer;
    const ordered = numbers.sort((a,b)=>a-b);
    return ordered.join(', ')+' · '+(/median/i.test(q.prompt)
      ? t('The median is the middle value or the average of the middle pair.','中位数是中间的数，偶数项时取中间两项的平均值。')
      : t('The mode has the highest frequency.','出现次数最多的是众数。'))+' '+q.answer;
  }
  if (q.skill==='Quadratic equations') {
    const match=raw.match(/^(\d*)([a-z])\^\{2\}([+-]\d+)?=(-?\d+)$/);
    if (match) {
      const [,a,x,b,c]=match;
      const square=(Number(c)-Number(b||0))/Number(a||1);
      return t('Isolate the squared term.','先将平方项单独移到一边。')+' '+x+'² = '+square+'. '+
        (square<0?t('A real square cannot be negative.','实数的平方不能为负。'):t('Include both square roots.','取正负两个平方根。'))+' '+q.answer;
    }
  }
  if (!['One-step equations','Multi-step equations','Fractional coefficients'].includes(q.skill)) return;
  const expr=raw.replace(/\\frac\{(\d+)\}\{(\d+)\}/g,'$1/$2');
  const variable=expr.match(/[a-z]/)?.[0];
  if (!variable || expr.split('=').length!==2) return;
  const gcd=(a:number,b:number):number=>b?gcd(b,a%b):Math.abs(a);
  const factor=[...expr.matchAll(/\/(\d+)/g)].reduce((n,m)=>n*Number(m[1])/gcd(n,Number(m[1])),1);
  let coefficient=0,constant=0;
  for (const [side,part] of expr.split('=').entries()) {
    const terms=part.match(/[+-]?[^+-]+/g) ?? [];
    if (terms.join('')!==part) return;
    for (const term of terms) {
      const m=term.match(/^([+-]?)(\d*\.?\d+)?(?:\/(\d+))?([a-z]?)$/);
      if (!m || (m[4] && m[4]!==variable)) return;
      const value=(side?-1:1)*(m[1]==='-'?-1:1)*Number(m[2]||1)*factor/Number(m[3]||1);
      if (m[4]) coefficient+=value;
      else constant-=value;
    }
  }
  if (!coefficient) return;
  const a=Number(coefficient.toFixed(8)),b=Number(constant.toFixed(8));
  if (q.skill==='One-step equations' && a && Number.isInteger(b/a) && !b.toString().includes('.')) {
    return t('Divide both sides by ','等式两边同时除以 ')+a+'. '+variable+' = '+b+' ÷ ('+a+') = '+b/a+'. '+
      t('Check by substitution.','代回检验。')+' ('+a+') × ('+b/a+') = '+b+'.';
  }
  return (factor>1?t('Clear denominators by multiplying both sides by ','等式两边同乘 ')+factor+'. ':'')+
    t('Collect variable terms on the left and constants on the right.','将含未知数的项移到左边，常数移到右边。')+
    ' '+a+variable+' = '+b+'. '+t('Divide both sides by ','两边同时除以 ')+a+'. '+variable+' = '+q.answer;
}

export function reviewData(q:PracticeItem,track:Track,t:Translate) {
  const stem = q.problem?.stem ?? q.prompt+' '+q.expression;
  const concepts = conceptOf(q);
  const level = q.number ? (q.number<=8?0:q.number<=17?1:2)
    : /matrix|matrices|determinant|hyperbola|elimination|identities|inverse trig/i.test(q.skill) ? 2
    : /one-step|slope|percentages|rates|angle measures|arithmetic sequence/i.test(q.skill) ? 0 : 1;
  const calculator = track==='sat' ? 'calculator_allowed' : !q.problem && /use a (graphing )?calculator|graphing utility/i.test(stem) ? 'calculator_required' : 'no_calculator';
  const code = /graph|symmetry|transformation|polar/i.test(q.skill) ? '2.B, 2.D'
    : /model|rate|percent|probability|center/i.test(q.skill) ? '2.B, 3.B'
    : /equation|systems|inequalit|inverse|elimination/i.test(q.skill) ? '1.C, 1.E'
    : '1.D, 1.E';
  const descriptions: Record<string,string> = {
    '1.C':t('Choose a procedure from the form of the expression.','根据表达式的形式选择合适的运算方法。'),
    '1.D':t('Choose a rule by relating mathematical concepts.','利用概念之间的关系选择合适的规则。'),
    '1.E':t('Apply the rule and check the calculation.','应用数学规则并检查计算。'),
    '2.B':t('Identify mathematical information in graphs, numbers, expressions or words.','从图像、数值、表达式或文字中提取数学信息。'),
    '2.D':t('Connect function properties across representations.','联系函数在不同表示形式下的性质。'),
    '3.B':t('Identify the definition or theorem that applies.','识别适用的定义或定理。'),
  };
  const choice = q.problem?.choices['ABCDE'.indexOf(q.answer)] ?? q.answer;
  const concept = concepts.split(';')[0].toLowerCase()
    .replace('system of equations','systems').replace('permutation','permutations').replace('prime factor','divisibility')
    .replace('median','measures of center').replace('mean','measures of center')
    .replace('combination','permutations').replace('digit','digits').replace('remainder','modular');
  const guide = guides.find(([key])=>concept.includes(key)) ?? guides.find(([key])=>q.skill.toLowerCase().includes(key)) ?? guides[guides.length-1];
  const example = worked[q.url.split('/past-contests/')[1]];
  const method = calculation(q,t) ?? (example ? t(example[0],example[1]) : q.method ? t(q.method[0],q.method[1]) : t(guide[1],guide[2]));
  const answerKey = q.problem ? q.answer : q.choices ? 'ABCDE'[q.choices.indexOf(q.answer)] : '';
  const requiresFigure = stem.includes('[diagram:');
  return {
    external_id:q.url,source_document:q.source,source_question_number:q.number ?? q.source.split('#').pop(),
    stem,correct_option_key:answerKey,solution:method,choice,worked:!!example,
    difficulty:['easy','medium','hard'][level],course_scope:subjects[track],
    primary_topic_code:q.code,practice_skill_codes:code,descriptions:code.split(', ').map(key=>descriptions[key]),concepts,
    calculator_policy:calculator,requires_figure:requiresFigure,
    representation_type:requiresFigure?'graphical':/[A-Za-z]{4}/.test(q.expression || stem)?'mixed':'analytical',
    human_review_status:'pending',
  };
}