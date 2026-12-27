// Paints every house of the island once and packs the result, so that players
// do not wait for it: node scripts/island/bake-houses.mjs [--check]
// Run it again whenever a house changes. --check paints them all and says
// whether the packed file still matches, without writing.
import { createServer } from 'vite';
import { gzipSync, gunzipSync } from 'node:zlib';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../..', import.meta.url)), file = root + 'src/components/worldD/assets/houses.bin';
const vite = await createServer({ root, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
let code = 0;
try {
  const { paintOne, LEANS, SUN } = await vite.ssrLoadModule('/src/components/worldD/play/houses.ts');
  const { pack, unpack } = await vite.ssrLoadModule('/src/components/worldD/play/bake.ts');
  const { data } = await vite.ssrLoadModule('/src/components/worldD/world.ts'), { FARM_BUILDINGS } = await vite.ssrLoadModule('/src/components/worldD/farmPlan.ts'), { artName } = await vite.ssrLoadModule('/src/components/worldD/sprites.ts');
  const names = [...new Set([...data.buildings, ...FARM_BUILDINGS].map(artName).filter(Boolean))].sort();
  const all = names.map((name) => { const { art, shadow } = paintOne(name, false); return { name, art, cast: shadow(...SUN), more: LEANS.map((x) => shadow(x, SUN[1])) }; });
  const raw = pack(all);
  if (process.argv.includes('--check')) {
    const same = existsSync(file) && isDeepStrictEqual(unpack(new Uint8Array(gunzipSync(readFileSync(file)))), unpack(raw));
    console.log(same ? `houses.bin is up to date (${all.length} houses)` : 'houses.bin is out of date: run node scripts/island/bake-houses.mjs'); if (!same) code = 1;
  } else {
    writeFileSync(file, gzipSync(raw, { level: 9 }));
    console.log(`${all.length} houses, ${(raw.length / 1e6).toFixed(1)} MB unpacked, ${(readFileSync(file).length / 1e6).toFixed(2)} MB packed`);
  }
} finally { await vite.close(); }
process.exit(code);
