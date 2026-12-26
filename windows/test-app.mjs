// Проверка готовой программы на Windows (запускает GitHub Actions): установить молча, открыть, выйти кнопкой «Выйти»,
// открыть снова и убедиться, что сохранённое в последний миг не пропало.
// Запуск: node windows/test-app.mjs
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { EXE, NSIS, ask, debugPort, fail, install, installed, kill, open, running, sleep, until } from './test-lib.mjs';
import { gameVersion } from './prepare.mjs';

const READY = "document.readyState === 'complete' && Desktop.on && document.getElementById('app').dataset.phase";
try {
  const version = gameVersion(), setup = readdirSync(NSIS).find((f) => f.includes(`_${version}_`) && f.endsWith('-setup.exe'));
  if (!setup) throw new Error(`нет установщика версии ${version} в ${NSIS}`);
  const size = Math.round(statSync(join(NSIS, setup)).size / 1e6);
  install(resolve(NSIS, setup));
  if (!existsSync(EXE)) throw new Error(`после установки нет ${EXE}`);
  if (installed() !== version) throw new Error(`версия программы ${installed()}, а не ${version}`);
  debugPort();

  const from = Date.now(); open();
  const phase = await until('первый запуск', READY, (v) => v === 'who'), sec = Math.round((Date.now() - from) / 1000);
  const win = await until('окно на весь экран', "[innerWidth, innerHeight, screen.width, screen.height].join(' ')", (v) => { const [w, h, W, H] = v.split(' '); return w === W && h === H; }, 15);
  await ask("Desktop && document.exitFullscreen()");
  await until('выход из полного экрана', 'innerHeight < screen.height', (v) => v === true, 15);
  const can = await ask("JSON.stringify({ where: location.href, safe: isSecureContext, speech: 'speechSynthesis' in window, mic: !!(navigator.mediaDevices && window.MediaRecorder) })");
  if (can !== JSON.stringify({ where: 'http://tauri.localhost/', safe: true, speech: true, mic: true })) throw new Error(`в окне не всё работает: ${can}`);

  open(); await sleep(4000); // второй запуск показывает ту же игру
  await ask("localStorage.setItem('windows-test', 'kept'); document.getElementById('btn-exit').click(); setTimeout(() => document.querySelector('.exitbox .e-yes').click(), 50); 1");
  for (let k = 0; k < 20 && running(); k++) await sleep(500);
  if (running()) throw new Error('кнопка «Выйти» не закрыла программу (или второй запуск открыл вторую игру)');
  open(); await until('второй запуск', READY, (v) => v === 'who');
  const kept = await ask("localStorage.getItem('windows-test')");
  if (kept !== 'kept') throw new Error(`сохранённое перед выходом пропало: ${kept}`);
  console.log(`::notice::Программа ${version} (${size} МБ) установилась, открылась за ${sec} с на странице «${phase}», экран ${win}, выход и сохранения работают`);
} catch (e) { fail(e); } finally { kill(); }
