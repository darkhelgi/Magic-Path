// Общее для проверок программы на Windows. Только для одноразовой машины CI: ставит программу и меняет реестр.
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const PORT = 9333;
export const EXE = join(process.env.LOCALAPPDATA ?? '', 'Magic Path', 'magic-path.exe');
export const NSIS = 'windows/target/release/bundle/nsis';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ps = (command) => spawnSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8' }).stdout.trim();
export const installed = () => ps(`(Get-Item '${EXE}').VersionInfo.ProductVersion`);
export const running = () => ps('@(Get-Process magic-path -ErrorAction SilentlyContinue).Count') !== '0';
export const kill = () => spawnSync('taskkill', ['/IM', 'magic-path.exe', '/T', '/F']);

/** Порт отладки включаем политикой WebView2: переменную среды WebView2 не берёт у программы с правами администратора. */
export function debugPort() {
  const r = spawnSync('reg', ['add', 'HKLM\\Software\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments', '/v', 'magic-path.exe', '/t', 'REG_SZ',
    '/d', `--remote-debugging-port=${PORT} --remote-allow-origins=* --enable-unsafe-swiftshader`, '/f'], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('не удалось включить порт отладки');
}
export function install(setup) {
  const r = spawnSync(setup, ['/S'], { stdio: 'inherit', timeout: 180_000 });
  if (r.status !== 0) throw new Error(`установщик: код ${r.status} ${r.error ?? ''}`);
}
export const open = () => spawn(EXE, [], { stdio: 'ignore', detached: true }).unref();

/** Выполнить выражение в окне игры. */
export async function ask(expression) {
  const all = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
  const page = all.find((t) => t.type === 'page' && t.url.includes('tauri.localhost'));
  if (!page) throw new Error(`нет окна игры: ${JSON.stringify(all.map((t) => [t.type, t.url]))}`);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  try {
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('нет связи с окном')); });
    return await Promise.race([
      new Promise((ok, no) => {
        ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.error || d.result?.exceptionDetails) no(new Error(JSON.stringify(d.error ?? d.result.exceptionDetails))); else ok(d.result?.result?.value); };
        ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
      }),
      sleep(10_000).then(() => { throw new Error('нет ответа'); }),
    ]);
  } finally { ws.close(); }
}
/** Спрашивать, пока ответ не подойдёт. */
export async function until(what, expression, good, sec = 60) {
  let last;
  for (const end = Date.now() + sec * 1000; Date.now() < end; await sleep(1000)) {
    try { last = await ask(expression); if (good(last)) return last; } catch (e) { last = `(${e.message})`; }
  }
  throw new Error(`${what}: не дождались за ${sec} с, последнее: ${last}`);
}
export const fail = (e) => { console.log(`::error::${String(e.message).replace(/\r?\n/g, ' ')}`); process.exitCode = 1; };
