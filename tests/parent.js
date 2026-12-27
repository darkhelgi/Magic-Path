// The game asks for a parent's account before the first player (2.46). A test that starts on a clean device makes one here:
// without the server, so it stays inside the browser and no real account is created.
// await require('./parent')(p);
// The puzzle of the youngest stays off the path in these tests, unless a test sets TROPINKA_PUZZLE_P itself.
module.exports = async p => {
  const calm = () => { if (typeof window.TROPINKA_PUZZLE_P !== 'number') window.TROPINKA_PUZZLE_P = 0; };
  await p.addInitScript(calm); await p.evaluate(calm);
  await p.waitForSelector('#acc-new, #new-name', { state: 'visible' });
  if (!await p.$('#acc-new')) return;
  await p.context().route(/supabase\.co/, r => r.abort());
  await p.fill('#acc-mail', 'parent@example.com'); await p.fill('#acc-pass', 'secret77'); await p.click('#acc-new');
  await p.waitForSelector('#new-name', { state: 'visible' });
};
