// Раскладывает готовый установщик для выпуска «windows» на GitHub: оттуда его скачивают люди и берут обновления программы.
//   Magic-Path_<версия>_setup.exe  то, что ставит автообновление
//   Magic-Path-setup.exe           тот же файл под постоянным именем, для ссылки на скачивание
//   latest.json                    какая версия последняя и её подпись; программа читает его при запуске
//   Magic-Path_<версия>_light.exe и light.json  то же, но без картинок, песен и голоса: их программа с версии 3.8
//                                  берёт у себя, а изменившиеся скачивает с сайта. Версии до 3.8 знают только latest.json
// Запуск: node windows/publish.mjs <папка с *-setup.exe и .sig, внутри папка light с такими же> <куда>
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gameVersion } from './prepare.mjs';

export const BASE = 'https://github.com/darkhelgi/magic-path/releases/download/windows';
export function manifest(version, file, signature, base = BASE) {
  return { version, pub_date: new Date().toISOString(), platforms: { 'windows-x86_64': { url: `${base}/${file}`, signature } } };
}
if (process.argv[1]?.endsWith('publish.mjs')) {
  const [from, to] = process.argv.slice(2), version = gameVersion();
  mkdirSync(to, { recursive: true });
  const put = (dir, file, list) => {
    const setup = readdirSync(dir).find((f) => f.endsWith('-setup.exe'));
    if (!setup?.includes(`_${version}_`)) throw new Error(`установщик ${setup} не версии ${version}`);
    copyFileSync(join(dir, setup), join(to, file));
    writeFileSync(join(to, list), JSON.stringify(manifest(version, file, readFileSync(join(dir, `${setup}.sig`), 'utf8').trim()), null, 1));
    console.log(file);
  };
  put(from, `Magic-Path_${version}_setup.exe`, 'latest.json');
  put(join(from, 'light'), `Magic-Path_${version}_light.exe`, 'light.json');
  copyFileSync(join(to, `Magic-Path_${version}_setup.exe`), join(to, 'Magic-Path-setup.exe'));
}
