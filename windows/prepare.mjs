// Готовит игру к сборке программы: берёт собранную dist/site (игру по частям; остальные страницы сайта в программу не идут)
// и записывает версию из GAME_VERSION так, как её понимает Windows: 2.72 -> 2.72.0.
// С --light в программу идёт только страница, без папки m/: это лёгкое обновление, части у игры уже собраны (Pack.stock).
import { cpSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
export function gameVersion() {
  const m = /GAME_VERSION = '(\d+)\.(\d+)'/.exec(readFileSync(at('../src/js/08_main.js'), 'utf8'));
  if (!m) throw new Error('в 08_main.js не нашлась версия вида 2.72');
  return `${m[1]}.${m[2]}.0`;
}
if (process.argv[1]?.endsWith('prepare.mjs')) {
  const version = gameVersion(), light = process.argv.includes('--light'), mark = 'window.TROPINKA_MODULES = ';
  let page = readFileSync(at('../dist/site/index.html'), 'utf8');
  if (!page.includes(`GAME_VERSION = '${version.replace(/\.0$/, '')}'`)) throw new Error('dist/site другой версии: сначала python tools/build.py --site');
  if (page.split(mark).length !== 2) throw new Error('в странице не нашёлся список частей');
  if (light) page = page.replace(mark, `window.TROPINKA_LIGHT = 1; ${mark}`);
  rmSync(at('page'), { recursive: true, force: true }); mkdirSync(at('page'));
  writeFileSync(at('page/index.html'), page);
  if (!light) cpSync(at('../dist/site/m'), at('page/m'), { recursive: true, filter: (p) => !/list-[^/\\]*\.json$/.test(p) });
  writeFileSync(at('version.json'), JSON.stringify({ version }) + '\n');
  // страница лежит внутри программы: после её замены программу нужно собрать заново
  const now = new Date(); utimesSync(at('src/main.rs'), now, now);
  console.log(`Magic Path ${version}${light ? ', лёгкое обновление' : ''}`);
}
