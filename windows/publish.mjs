// Раскладывает готовый установщик для выпуска «windows» на GitHub: оттуда его скачивают люди и берут обновления программы.
//   Magic-Path_<версия>_setup.exe  то, что ставит автообновление
//   Magic-Path-setup.exe           тот же файл под постоянным именем, для ссылки на скачивание
//   latest.json                    какая версия последняя и её подпись; программа читает его при запуске
// Запуск: node windows/publish.mjs <папка с *-setup.exe и .sig> <куда>
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gameVersion } from './prepare.mjs';

export const BASE = 'https://github.com/darkhelgi/magic-path/releases/download/windows';
export function manifest(version, file, signature, base = BASE) {
  return { version, pub_date: new Date().toISOString(), platforms: { 'windows-x86_64': { url: `${base}/${file}`, signature } } };
}
if (process.argv[1]?.endsWith('publish.mjs')) {
  const [from, to] = process.argv.slice(2), version = gameVersion();
  const setup = readdirSync(from).find((f) => f.endsWith('-setup.exe'));
  if (!setup?.includes(`_${version}_`)) throw new Error(`установщик ${setup} не версии ${version}`);
  const file = `Magic-Path_${version}_setup.exe`; mkdirSync(to, { recursive: true });
  copyFileSync(join(from, setup), join(to, file));
  copyFileSync(join(from, setup), join(to, 'Magic-Path-setup.exe'));
  writeFileSync(join(to, 'latest.json'), JSON.stringify(manifest(version, file, readFileSync(join(from, `${setup}.sig`), 'utf8').trim()), null, 1));
  console.log(file);
}
