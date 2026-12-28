// Проверка автообновления на Windows (запускает GitHub Actions): собрать «старую» 0.0.1 с пробным ключом, поставить её,
// нажать в игре «Обновить» и убедиться, что открылась новая версия, а игроки на месте.
// Обновление лёгкое (3.7): у старой версии один кусок картинок и один кусок голоса другие, и скачаться должны только они
// и лёгкий установщик, а новая версия должна найти у себя все части без интернета.
// Перед запуском в windows/setup/light должен лежать лёгкий установщик. Запуск: node windows/test-update.mjs
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NSIS, ask, debugPort, fail, install, installed, kill, open, ps, sleep, until } from './test-lib.mjs';
import { gameVersion } from './prepare.mjs';
import { manifest } from './publish.mjs';

const HTTP = 9444, version = gameVersion(), LIGHT = 'windows/setup/light', SITE = 'dist/site/m', tmp = join(tmpdir(), 'magic-update');
const tauri = (args, env = {}) => { const r = spawnSync('npx', ['tauri', ...args], { cwd: 'windows', stdio: 'inherit', shell: true, env: { ...process.env, ...env } }); if (r.status !== 0) throw new Error(`tauri ${args[0]}: код ${r.status}`); };
let server;
try {
  mkdirSync(tmp, { recursive: true });
  const key = join(tmp, 'key'); rmSync(key, { force: true });
  tauri(['signer', 'generate', '--ci', '-f', '-w', `"${key}"`]);
  const sign = { TAURI_SIGNING_PRIVATE_KEY: readFileSync(key, 'utf8').trim(), TAURI_SIGNING_PRIVATE_KEY_PASSWORD: '' };
  const file = 'new-setup.exe';
  copyFileSync(join(LIGHT, readdirSync(LIGHT).find((f) => f.includes(`_${version}_`) && f.endsWith('-setup.exe'))), join(tmp, file));
  tauri(['signer', 'sign', `"${join(tmp, file)}"`], sign);
  const latest = JSON.stringify(manifest(version, file, readFileSync(join(tmp, `${file}.sig`), 'utf8').trim(), `http://127.0.0.1:${HTTP}`));

  // старая страница: те же части, но две из них называются иначе, как после настоящего выпуска
  const list = JSON.parse(readFileSync(join(SITE, readdirSync(SITE).find((f) => f.startsWith('list-'))), 'utf8'));
  const changed = ['art-scales', 'voice-ru'].map((id) => list[id][0][0]), was = (n) => n.replace(/[0-9a-f]{16}/, '0'.repeat(16));
  spawnSync(process.execPath, ['windows/prepare.mjs'], { stdio: 'inherit' });
  let page = readFileSync('windows/page/index.html', 'utf8');
  for (const n of changed) { page = page.replace(n, was(n)); renameSync(`windows/page/m/${n}`, `windows/page/m/${was(n)}`); }
  writeFileSync('windows/page/index.html', page);

  const conf = join(tmp, 'old.json');
  writeFileSync(conf, JSON.stringify({ version: '0.0.1', plugins: { updater: { pubkey: readFileSync(`${key}.pub`, 'utf8').trim(), endpoints: [`http://127.0.0.1:${HTTP}/latest.json`], dangerousInsecureTransportProtocol: true } } }));
  tauri(['build', '--ci', '--config', `"${conf}"`, '--', '--locked']);

  const asked = [], setup = readFileSync(join(tmp, file));
  server = createServer((q, r) => {
    asked.push(q.url);
    r.setHeader('access-control-allow-origin', '*');
    if (q.url === '/latest.json' || q.url === '/light.json') r.end(latest);
    else if (q.url.startsWith('/m/')) { try { r.end(readFileSync(join('dist/site', q.url))); } catch { r.statusCode = 404; r.end(); } }
    else if (q.url === `/${file}`) { r.setHeader('content-length', setup.length); r.end(setup); }
    else { r.statusCode = 404; r.end(); }
  }).listen(HTTP, '127.0.0.1');

  kill(); await sleep(1000);
  install(resolve(NSIS, 'Magic Path_0.0.1_x64-setup.exe'));
  if (installed() !== '0.0.1') throw new Error(`стоит не старая версия: ${installed()}`);
  debugPort(); open();
  const shown = version.replace(/\.0$/, '');
  await until('полоска обновления', "document.querySelector('.newver span')?.textContent", (t) => t?.includes(shown));
  await ask(`window.TROPINKA_SITE = 'http://127.0.0.1:${HTTP}/'; 1`);
  const from = Date.now();
  await ask("localStorage.setItem('windows-test', 'updated'); document.querySelector('.newver .u-go').click(); 1");
  for (let k = 0; k < 180 && installed() !== version; k++) await sleep(1000);
  if (installed() !== version) {
    const bar = await ask("(b => b && b.textContent + ' | ' + b.title)(document.querySelector('.newver'))").catch((e) => e.message);
    const seen = ps("Get-Process | Where-Object { $_.MainWindowTitle -or $_.Name -match 'magic|setup' } | ForEach-Object { $_.Name + ' [' + $_.MainWindowTitle + ']' }").replace(/\s+/g, ' ');
    throw new Error(`после обновления версия ${installed()}, запросы: ${asked.join(' ')}; полоска: ${bar}; окна: ${seen}`);
  }
  await until('новая игра открылась сама', "document.readyState === 'complete' && Desktop.on", (v) => v === true);
  if (await ask("localStorage.getItem('windows-test')") !== 'updated') throw new Error('сохранения после обновления пропали');
  const sec = Math.round((Date.now() - from) / 1000);
  // части: с сайта пришли две изменившиеся, остальные игра собрала у себя
  const parts = asked.filter((u) => u.startsWith('/m/') && !u.startsWith('/m/list-')).map((u) => u.slice(3)).sort().join(' ');
  if (parts !== [...changed].sort().join(' ')) throw new Error(`с сайта пришло не то: ${parts || 'ничего'}; запросы: ${asked.slice(0, 20).join(' ')}`);
  if (!asked.includes('/light.json')) throw new Error(`обновление не лёгкое: ${asked.join(' ')}`);
  if (await ask('window.TROPINKA_LIGHT') !== 1) throw new Error('открылась не лёгкая версия');
  const missing = await ask(`caches.open('tropinka-modules').then((c) => c.keys()).then((l) => { const k = l.map((r) => r.url.split('/').pop()); return Object.values(TROPINKA_MODULES).flat().filter((f) => !k.includes(f[0])).length; })`);
  if (missing) throw new Error(`после обновления не хватает частей: ${missing}`);
  await until('голос после обновления', 'MyVoice.packCount()', (v) => v > 1000, 30);
  await sleep(5000);
  if (await ask("!!document.querySelector('.newver')")) throw new Error('новая версия снова предлагает обновиться');
  console.log(`::notice::Обновление 0.0.1 → ${version}: кнопка в игре скачала две изменившиеся части и установщик ${(statSync(join(tmp, file)).size / 1e6).toFixed(1)} МБ, поставила и открыла новую версию за ${sec} с, сохранения на месте`);
} catch (e) { fail(e); } finally { server?.close(); kill(); setTimeout(() => process.exit(), 1000); }
