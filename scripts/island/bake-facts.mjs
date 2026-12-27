// Works out the landmarks' pictures and the moorings once and packs them, so
// that players do not wait: node scripts/island/bake-facts.mjs [--check]
// Run it again whenever a landmark, the coast or a pier changes. Needs
// Playwright with Chromium (it draws them in the real game); --check compares
// with the packed file without writing. PLAYWRIGHT may name the package's path.
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), file = root + 'src/components/worldD/assets/facts.json';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const url = process.env.BASE; // a dev server that is already running
const vite = url ? null : await createServer({ root, server: { port: 5399, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await vite?.listen(); let code = 0;
const b = await chromium.launch();
try {
  const p = await b.newPage(), base = url || 'http://127.0.0.1:5399';
  await p.route('**/*', (r) => (r.request().url().startsWith(base + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await p.goto(base + '/arcade/world', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__worldD?.stats().fps > 0, null, { timeout: 90000 });
  const now = JSON.stringify(await p.evaluate(() => window.__worldD.facts()));
  if (process.argv.includes('--check')) { const same = readFileSync(file, 'utf8') === now; console.log(same ? 'facts.json is up to date' : 'facts.json is out of date: run node scripts/island/bake-facts.mjs'); if (!same) code = 1; }
  else { writeFileSync(file, now); console.log(`facts.json: ${(now.length / 1e6).toFixed(2)} MB`); }
} finally { await b.close(); await vite?.close(); }
process.exit(code);
