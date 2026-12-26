// Turn the question bank's plain-text math into TeX for KaTeX.
export function typeset(source: string) {
  if (/\\[([]|\$/.test(source)) return source;
  // Some of the published multiple choice distractors use Unicode math.
  const supers = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣʸᵉᵇ',
    subs = '₀₁₂₃₄₅₆₇₈₉ₐ';
  const tex = source
    .replace(
      /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣʸᵉᵇ]+/gu,
      (s) =>
        '^{' +
        [...s].map((c) => '0123456789-xyeb'[supers.indexOf(c)]).join('') +
        '}',
    )
    .replace(
      /[₀₁₂₃₄₅₆₇₈₉ₐ]+/gu,
      (s) =>
        '_{' + [...s].map((c) => '0123456789a'[subs.indexOf(c)]).join('') + '}',
    )
    .replace(/\^\(([^()]*)\)/g, '^{$1}')
    .replace(/√\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/√(\d+|[a-z])/g, '\\sqrt{$1}')
    .replace(/∄/g, '\\nexists ')
    .replace(/%/g, '\\%')
    .replace(/−/g, '-')
    .replace(/°/g, '^{\\circ}')
    .replace(/⟨/g, '\\langle ')
    .replace(/⟩/g, '\\rangle ')
    .replace(/·/g, '\\cdot ')
    .replace(/\b(arctan|sin|cos|log|ln|det|min|max)(?![a-z])/gi, '\\$1 ');
  return (
    '\\(' +
    tex.replace(/[\u3400-\u9fff]+|[A-Za-z]{3,}(?: [A-Za-z]+)*/gu, (w, i) =>
      tex[i - 1] === '\\' ? w : '\\text{' + w + '}',
    ) +
    '\\)'
  );
}
// A stem line that is only an expression (no Chinese, no English words, no
// TeX yet) is typeset like the choices, so x³ + x² − 20x reads as math.
// "[1, 1; 2, 2]" is a matrix written by rows.
function matrix(line: string) {
  const rows = line
    .slice(1, -1)
    .split(';')
    .map((r) =>
      r
        .split(',')
        .map((c) => c.trim().replace(/−/g, '-'))
        .join(' & '),
    );
  return '\\(\\begin{bmatrix}' + rows.join(' \\\\ ') + '\\end{bmatrix}\\)';
}
export function stemTex(text: string) {
  return text
    .split('\n')
    .map((line) =>
      line.trim() &&
      line.length < 160 &&
      !/[\u3400-\u9fff]/.test(line) &&
      !/\\[([]|\$/.test(line) &&
      !/[A-Za-z]{4,}/.test(line) &&
      /[=^√⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉∫∑π+−\-*/()°⟨]/.test(line)
        ? typeset(line)
        : /^\[[^\]]*;[^\]]*\]$/.test(line.trim())
          ? matrix(line.trim())
          : line,
    )
    .join('\n');
}
