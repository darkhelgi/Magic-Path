// Проверка автообновления на Windows (запускает GitHub Actions): собрать «старую» 0.0.1 с пробным ключом, поставить её,
// нажать в игре «Обновить» и убедиться, что открылась новая версия, а игроки на месте.
// Перед запуском должен быть собран обычный установщик (npm run build). Запуск: node windows/test-update.mjs
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NSIS, ask, debugPort, fail, install, installed, kill, open, ps, sleep, until } from './test-lib.mjs';
import { gameVersion } from './prepare.mjs';
import { manifest } from './publish.mjs';

const HTTP = 9444, version = gameVersion(), tmp = join(tmpdir(), 'magic-update');
const tauri = (args, env = {}) => { const r = spawnSync('npx', ['tauri', ...args], { cwd: 'windows', stdio: 'inherit', shell: true, env: { ...process.env, ...env } }); if (r.status !== 0) throw new Error(`tauri ${args[0]}: код ${r.status}`); };
let server;
try {
  mkdirSync(tmp, { recursive: true });
  const key = join(tmp, 'key'); rmSync(key, { force: true });
  tauri(['signer', 'generate', '--ci', '-f', '-w', `"${key}"`]);
  const sign = { TAURI_SIGNING_PRIVATE_KEY: readFileSync(key, 'utf8').trim(), TAURI_SIGNING_PRIVATE_KEY_PASSWORD: '' };
  const file = 'new-setup.exe';
  copyFileSync(join(NSIS, readdirSync(NSIS).find((f) => f.includes(`_${version}_`) && f.endsWith('-setup.exe'))), join(tmp, file));
  tauri(['signer', 'sign', `"${join(tmp, file)}"`], sign);
  const latest = JSON.stringify(manifest(version, file, readFileSync(join(tmp, `${file}.sig`), 'utf8').trim(), `http://127.0.0.1:${HTTP}`));

  const conf = join(tmp, 'old.json');
  writeFileSync(conf, JSON.stringify({ version: '0.0.1', plugins: { updater: { pubkey: readFileSync(`${key}.pub`, 'utf8').trim(), endpoints: [`http://127.0.0.1:${HTTP}/latest.json`], dangerousInsecureTransportProtocol: true } } }));
  tauri(['build', '--ci', '--config', `"${conf}"`, '--', '--locked']);

  const asked = [], setup = readFileSync(join(tmp, file));
  server = createServer((q, r) => {
    asked.push(q.url);
    if (q.url === '/latest.json') r.end(latest);
    else if (q.url === `/${file}`) { r.setHeader('content-length', setup.length); r.end(setup); }
    else { r.statusCode = 404; r.end(); }
  }).listen(HTTP, '127.0.0.1');

  kill(); await sleep(1000);
  install(resolve(NSIS, 'Magic Path_0.0.1_x64-setup.exe'));
  if (installed() !== '0.0.1') throw new Error(`стоит не старая версия: ${installed()}`);
  debugPort(); open();
  const shown = version.replace(/\.0$/, '');
  await until('полоска обновления', "document.querySelector('.newver span')?.textContent", (t) => t?.includes(shown));
  await ask("localStorage.setItem('windows-test', 'updated'); document.querySelector('.newver .u-go').click(); 1");
  for (let k = 0; k < 120 && installed() !== version; k++) await sleep(1000);
  if (installed() !== version) {
    const bar = await ask("(b => b && b.textContent + ' | ' + b.title)(document.querySelector('.newver'))").catch((e) => e.message);
    const seen = ps("Get-Process | Where-Object { $_.MainWindowTitle -or $_.Name -match 'magic|setup' } | ForEach-Object { $_.Name + ' [' + $_.MainWindowTitle + ']' }").replace(/\s+/g, ' ');
    throw new Error(`после обновления версия ${installed()}, запросы: ${asked.join(' ')}; полоска: ${bar}; окна: ${seen}`);
  }
  await until('новая игра открылась сама', "document.readyState === 'complete' && Desktop.on", (v) => v === true);
  if (await ask("localStorage.getItem('windows-test')") !== 'updated') throw new Error('сохранения после обновления пропали');
  await sleep(5000);
  if (await ask("!!document.querySelector('.newver')")) throw new Error('новая версия снова предлагает обновиться');
  console.log(`::notice::Обновление 0.0.1 → ${version}: кнопка в игре скачала, поставила и открыла новую версию, сохранения на месте`);
} catch (e) { fail(e); } finally { server?.close(); kill(); setTimeout(() => process.exit(), 1000); }
