// Готовит игру к сборке программы: берёт собранную dist/index.html (остальные страницы сайта в программу не идут)
// и записывает версию из GAME_VERSION так, как её понимает Windows: 2.72 -> 2.72.0.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
export function gameVersion() {
  const m = /GAME_VERSION = '(\d+)\.(\d+)'/.exec(readFileSync(at('../src/js/08_main.js'), 'utf8'));
  if (!m) throw new Error('в 08_main.js не нашлась версия вида 2.72');
  return `${m[1]}.${m[2]}.0`;
}
if (process.argv[1]?.endsWith('prepare.mjs')) {
  const version = gameVersion(), page = readFileSync(at('../dist/index.html'), 'utf8');
  if (!page.includes(`GAME_VERSION = '${version.replace(/\.0$/, '')}'`)) throw new Error('dist/index.html другой версии: сначала python tools/build.py');
  rmSync(at('page'), { recursive: true, force: true }); mkdirSync(at('page'));
  copyFileSync(at('../dist/index.html'), at('page/index.html'));
  writeFileSync(at('version.json'), JSON.stringify({ version }) + '\n');
  console.log(`Magic Path ${version}`);
}
