// The game asks for a parent's account before the first player (2.46). A test that starts on a clean device makes one here:
// without the server, so it stays inside the browser and no real account is created.
// await require('./parent')(p);
module.exports = async p => {
  await p.waitForSelector('#acc-new, #new-name', { state: 'visible' });
  if (!await p.$('#acc-new')) return;
  await p.context().route(/supabase\.co/, r => r.abort());
  await p.fill('#acc-mail', 'parent@example.com'); await p.fill('#acc-pass', 'secret77'); await p.click('#acc-new');
  await p.waitForSelector('#new-name', { state: 'visible' });
};
