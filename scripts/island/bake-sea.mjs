// Works out the ferries' courses and packs them: node scripts/island/bake-sea.mjs
// Run it again whenever the coast, a dock (play/docks.ts) or a hull changes, then
// bake-facts.mjs, which moors the small boats clear of them. Needs Playwright
// with Chromium. It fails if any course touches land, a pier or a moored boat.
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../..', import.meta.url)), file = root + 'src/components/worldD/assets/sea.json', url = process.env.BASE;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const vite = url ? null : await createServer({ root, server: { port: 5398, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await vite?.listen();
const b = await chromium.launch(), base = url || 'http://127.0.0.1:5398'; let bad = 0;
const part = async (only) => {
  const p = await b.newPage(); await p.route('**/*', (r) => (r.request().url().startsWith(base + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await p.goto(base + '/arcade/world', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__worldD?.stats().fps > 0, null, { timeout: 90000 });
  return p.evaluate(async (only) => { const M = await import('/src/components/worldD/play/bakesea.ts'); return M.bakeSea(__worldD.grid(), [], only); }, only);
};
try {
  const parts = await Promise.all([['0', '4', '6', '3'], ['1', '2'], ['5', 'open']].map(part)), out = {};
  for (const q of parts) { Object.assign(out, q.out); for (const [id, w] of Object.entries(q.told)) { const ok = typeof w === 'object' && !w.land && !w.hit && !w.own.land && !w.own.hit; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', id, JSON.stringify(w)); } }
  const s = JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)))); writeFileSync(file, s); console.log(`sea.json: ${(s.length / 1e3).toFixed(0)} kB`);
} finally { await b.close(); await vite?.close(); }
process.exit(bad ? 1 : 0);
