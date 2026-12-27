// Build the view lab as ONE self-contained HTML file (script and images
// inside), to open from disk in any browser with no server and no login:
//   node tools/island-viewlab/build-single.mjs <output.html>
// The reference library is not included; images can be added in the page.
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('usage: node build-single.mjs <output.html>');
const dir = mkdtempSync(join(tmpdir(), 'viewlab-'));
execFileSync(
  'npx',
  [
    'vite',
    'build',
    '--config',
    'tools/island-viewlab/vite.config.ts',
    '--outDir',
    dir,
  ],
  { stdio: 'inherit', env: { ...process.env, VIEWLAB_INLINE: '1' } },
);
const assets = join(dir, 'assets');
const js = readdirSync(assets).filter((f) => f.endsWith('.js'));
if (js.length !== 1)
  throw new Error('expected one script, got ' + js.join(', '));
const code = readFileSync(join(assets, js[0]), 'utf8').replace(
  /<\/script/gi,
  '<\\/script',
);
let html = readFileSync(join(dir, 'tools/island-viewlab/index.html'), 'utf8');
html = html.replace(
  /<script type="module" crossorigin src="[^"]+"><\/script>/,
  () => `<script type="module">${code}</script>`,
);
if (!html.includes(code.slice(0, 200)))
  throw new Error('script was not inlined');
writeFileSync(out, html);
rmSync(dir, { recursive: true, force: true });
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
