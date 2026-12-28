// The Android app itself on a virtual device (CI: .github/workflows/android.yml), or on a tablet joined by a cable.
// The device is put in flight mode first, so the test makes no account on the server and shows that the game works offline.
//   cd android && ./gradlew assembleDebug && cd .. && node tests/android.js android/app/build/outputs/apk/debug/app-debug.apk out/shots
// The page is reached through the debugging port of the WebView, which only the test build opens.
const { execFileSync } = require('child_process'); const fs = require('fs');
const [APK, OUT = 'out/shots'] = process.argv.slice(2), APP = 'com.magicpath.game.test', PORT = 9333;
const ADB = process.env.ANDROID_HOME ? process.env.ANDROID_HOME + '/platform-tools/adb' : 'adb';
const adb = (...a) => execFileSync(ADB, a, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }).trim();
const sh = cmd => { try { return adb('shell', cmd); } catch (e) { return String(e.stdout || ''); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const until = async (f, what, ms = 30000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(400)) { const r = await f(); if (r) return r; } console.log('  waited in vain for ' + what); return null; };

function shot(name) { fs.writeFileSync(OUT + '/' + name + '.png', execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 })); }
const top = () => (sh('dumpsys window | grep mCurrentFocus').match(/\{.*\}/) || [''])[0];
const inFront = () => top().indexOf(APP + '/') >= 0;
const back = async () => { sh('input keyevent 4'); await wait(1200); };
/* a button of a system window, by its text or description */
async function press(re) {
  const at = await until(() => {
    sh('uiautomator dump /sdcard/ui.xml'); const xml = sh('cat /sdcard/ui.xml');
    const n = (xml.match(/<node [^>]*>/g) || []).filter(q => re.test((q.match(/ text="([^"]*)"/) || [])[1] || '') || re.test((q.match(/ content-desc="([^"]*)"/) || [])[1] || ''))[0];
    return n && n.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  }, String(re));
  if (!at) return false;
  sh('input tap ' + (+at[1] + +at[3]) / 2 + ' ' + (+at[2] + +at[4]) / 2); await wait(1500); return true;
}
/* the page: the first tab of the WebView of the app that runs now */
async function page() {
  const pid = await until(() => sh('pidof ' + APP), 'the app to start'); if (!pid) throw new Error('the app does not run');
  adb('forward', 'tcp:' + PORT, 'localabstract:webview_devtools_remote_' + pid);
  const tab = await until(async () => { try { return (await (await fetch('http://127.0.0.1:' + PORT + '/json')).json()).filter(t => /index\.html/.test(t.url))[0]; } catch (e) { return null; } }, 'the page');
  if (!tab) throw new Error('no page in the app');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
  let n = 0; const asked = {}, errs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (asked[m.id]) asked[m.id](m); if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); };
  const cmd = (method, params) => new Promise((r, no) => { const id = ++n; const t = setTimeout(() => no(new Error(method + ': no answer')), 90000); asked[id] = m => { clearTimeout(t); delete asked[id]; r(m.result || {}); }; ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable');
  const run = async (f, ...a) => {
    const r = await cmd('Runtime.evaluate', { expression: '(' + f + ')(' + a.map(x => JSON.stringify(x)).join(',') + ')', awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result && r.result.value;
  };
  const see = sel => run(s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }, sel);
  const seen = (sel, ms) => until(() => see(sel), sel, ms);
  const click = async sel => { await seen(sel); await run(s => document.querySelector(s).click(), sel); await wait(400); };
  const fill = (sel, v) => run((s, x) => { document.querySelector(s).value = x; }, sel, v);
  return { run, see, seen, click, fill, errs, close: () => ws.close() };
}
const start = () => sh('am start -W -n ' + APP + '/com.magicpath.game.MainActivity');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  sh('cmd connectivity airplane-mode enable'); sh('svc wifi disable'); sh('svc data disable'); sh('input keyevent 82');
  sh('settings put secure show_ime_with_hard_keyboard 1');
  sh('settings put secure immersive_mode_confirmations confirmed'); /* the hint of Android about full screen covers the first run, it takes the focus and the keys */
  sh('settings put global hide_error_dialogs 1'); /* on a slow machine the home screen of the virtual tablet stops answering, and its window lies over the game and takes the keys; a game that stops answering is closed, so the test still fails on it */
  sh('pm uninstall ' + APP); sh('rm -f /sdcard/Download/tropinka-*');
  console.log(adb('install', '-r', APK)); const t0 = Date.now(); console.log(start()); await wait(700); shot('0-loading');
  let p = await page();
  await p.seen('#acc-new', 120000); /* the page is one file of more than 60 MB, a slow virtual device needs over half a minute for it */ console.log('  the first screen after', Date.now() - t0, 'ms');
  console.log(' ', await p.run(() => navigator.userAgent), await p.run(() => innerWidth + 'x' + innerHeight + ' of ' + screen.width + 'x' + screen.height + ', x' + devicePixelRatio));
  ok(await p.run(() => location.href) === 'https://appassets.androidplatform.net/index.html' && await p.run(() => isSecureContext), 'the page has its own secure address');
  ok(!/pixel|sdk_|Build\//i.test(await p.run(() => navigator.userAgent)), 'the page does not tell the model of the device');
  ok(!await p.run(() => fetch('https://github.com', { mode: 'no-cors' }).then(() => true, () => false)), 'the device is offline');
  ok(await p.run(() => fetch('/other.html').then(r => r.status)) === 404, 'nothing but the game at that address');
  ok(await p.run(() => innerWidth > innerHeight && innerWidth === screen.width && innerHeight === screen.height), 'the whole screen, on its side'); await wait(1500); shot('1-first');

  /* the keyboard of the system leaves the field in sight */
  const h = await p.run(() => innerHeight);
  const at = await p.run(() => { const q = document.querySelector('#acc-mail').getBoundingClientRect(); return [(q.x + q.width / 2) * devicePixelRatio, (q.y + q.height / 2) * devicePixelRatio]; });
  sh('input tap ' + at.map(Math.round).join(' ')); await wait(3000);
  await until(() => p.run(x => innerHeight < x, h), 'the page to give room to the keyboard', 20000); await wait(500);
  const kb = /mInputShown=true/.test(sh('dumpsys input_method | grep mInputShown')), room = await p.run(() => { const q = document.activeElement.getBoundingClientRect(); return [innerHeight, Math.round(q.bottom), document.activeElement.id]; });
  shot('2-keyboard'); console.log('  keyboard:', kb, 'page height', h, '→', room.join(' '));
  if (kb) { ok(room[2] === 'acc-mail' && room[0] < h && room[1] <= room[0], 'the keyboard does not cover the field'); await back(); ok(inFront() && !await p.see('.exitbox'), 'back only hides the keyboard'); }

  await p.fill('#acc-mail', 'parent@example.com'); await p.fill('#acc-pass', 'secret77'); await p.click('#acc-new');
  await p.seen('#new-name'); await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.click('[data-age="5"]');
  ok(await p.seen('#btn-go'), 'a player is made without a connection'); await wait(1500); shot('3-title');

  await back(); ok(await p.see('.exitbox') && inFront(), 'the back button of the system asks whether to leave');
  await back(); ok(!await p.see('.exitbox') && inFront(), 'back once more stays in the game');
  await p.click('#btn-go'); await wait(5000); shot('4-path'); ok(await p.run(() => document.getElementById('app').getAttribute('data-phase')) === 'play', 'the path begins');
  const snd = await p.run(() => MyVoice.count('ru')); ok(snd > 900, 'the recorded voice is inside: ' + snd);

  /* the voice of the device */
  const voices = await until(() => p.run(() => { const v = speechSynthesis.getVoices(); return v.length ? v.filter(q => /^(ru|he|iw|en-US)/.test(q.lang)).map(q => q.lang + (q.localService ? '' : ' (net)')) : null; }), 'voices', 15000);
  console.log('  voices ru/he/en:', voices ? Array.from(new Set(voices)).join(', ') : 'none');
  const spoke = await p.run(() => new Promise(r => { const u = new SpeechSynthesisUtterance('one, two'); u.lang = 'en-US'; u.onend = () => r('end'); u.onerror = () => r('error'); speechSynthesis.speak(u); setTimeout(() => r('silence'), 20000); }));
  ok(spoke !== 'silence', 'the synthesizer answers: ' + spoke);

  /* links go out of the app, the game stays */
  await p.run(() => { const a = document.createElement('a'); a.href = 'https://example.com/'; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); }); await wait(3000);
  console.log('  a link opened:', top()); if (!inFront()) start(); await wait(1500);
  ok(/index\.html$/.test(await p.run(() => location.href)) && inFront(), 'a link does not replace the game');

  /* the progress: into a file and back */
  const parents = async () => {
    await p.run(() => { const b = document.getElementById('btn-parents'); ['pointerdown', 'mousedown'].forEach(t => b.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, isPrimary: true, button: 0 }))); });
    await p.seen('#acc-pass'); await p.run(() => { const b = document.getElementById('btn-parents'); ['pointerup', 'mouseup'].forEach(t => b.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, isPrimary: true, button: 0 }))); });
    await wait(600); /* since 2.98 clicks are not heard for 350 ms after the press is let go */
    await p.fill('#acc-pass', 'secret77'); await p.click('#acc-form .is-main'); await p.click('#ptab-family');
  };
  const note = () => p.run(() => document.getElementById('backup-note').textContent);
  await parents(); shot('5-parents'); await p.click('#btn-export'); await wait(2500); shot('6-save'); console.log('  save window:', top());
  await back(); if (!inFront()) await back(); console.log('  closed:', await until(note, 'the note')); const declined = await note();
  await p.click('#btn-export'); await wait(2500); ok(await press(/^save$/i), 'the system asks where to save');
  const said = await until(async () => { const t = await note(); return t && t !== declined && t; }, 'the note about the file'); ok(!!said, 'saved: ' + said);
  const file = sh('ls /sdcard/Download/tropinka-*.json').split('\n')[0]; let d = null; try { d = JSON.parse(sh('cat ' + file)); } catch (e) {}
  ok(d && d.app === 'tropinka' && d.players.players.length === 1 && !/"h"/.test(JSON.stringify(d)), 'the file is whole and holds no password: ' + file);
  await p.run(() => document.getElementById('import-file').click()); await wait(3000); shot('7-open'); console.log('  open window:', top());
  ok(await press(/^tropinka-.*json$/), 'the file is in the list'); ok(!!await until(() => p.see('#btn-import-ok'), 'the question before loading'), 'the game reads the file back');
  await back(); ok(!await p.see('#parents') && inFront(), 'back closes the parents page');

  /* away and back; the system stops the app; leaving */
  sh('input keyevent 3'); const t1 = Date.now(), left = await until(() => !inFront(), 'the home screen', 15000); ok(left, 'the home button leaves the app after ' + (Date.now() - t1) + ' ms'); start(); await wait(1500);
  ok(inFront() && await p.run(() => document.getElementById('app').getAttribute('data-phase')) === 'play', 'the path waits for the child');
  p.close(); const errs = p.errs.slice(); sh('am force-stop ' + APP); start(); p = await page();
  ok(await until(() => p.run(() => { const q = document.getElementById('panel'); return !!q && /K/.test(q.textContent) && !document.getElementById('acc-new'); }), 'the player'), 'the player is there after the app was stopped');
  await p.click('#btn-exit'); await p.run(() => document.querySelector('.exitbox .e-yes').click()).catch(() => {});
  ok(await until(() => !inFront() && sh('dumpsys activity activities | grep "Hist "').indexOf(APP + '/') < 0, 'the app to close', 10000), '«Выйти» closes the app');
  errs.push(...p.errs); ok(!errs.length, 'no page errors ' + errs.join(' | '));
})().catch(e => { fails++; console.log('FAIL ' + (e && e.stack || e)); try { shot('fail'); } catch (x) {} })
  .finally(() => {
    if (fails) console.log('  in front:', top(), 'pid', sh('pidof ' + APP)); console.log(sh('logcat -d -v time | grep -iE "magicpath|lowmemorykiller|chromium|AndroidRuntime" | tail -80'));
    console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
  });
