// For the bots: if the "put the shape together" task (2.47) is on the screen, drag the parts into the frame at random
// until the game itself helps the last ones in. Returns true when there was such a task.
module.exports = async p => {
  if (!(await p.$('#gbox .gpiece:not(.is-in)'))) return false;
  for (let k = 0; k < 60; k++) {
    if (await p.$('#gbox .is-done')) break;
    const at = await p.evaluate(() => {
      const left = [...document.querySelectorAll('#gbox .gpiece:not(.is-in)')]; if (!left.length) return null;
      const g = left[Math.floor(Math.random() * left.length)].querySelector('path'), m = g.getScreenCTM(), b = document.querySelector('#gbox .is-board').getBoundingClientRect();
      const n = g.getTotalLength(); let x = 0, y = 0; for (let i = 0; i < 60; i++) { const q = g.getPointAtLength(n * i / 60); x += q.x / 60; y += q.y / 60; }
      return [m.a * x + m.e, m.d * y + m.f, b.x + b.width * (0.3 + 0.4 * Math.random()), b.y + b.height * (0.3 + 0.4 * Math.random())];
    });
    if (!at) break;
    await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.mouse.move((at[0] + at[2]) / 2, (at[1] + at[3]) / 2, { steps: 2 });
    await p.mouse.move(at[2], at[3], { steps: 2 }); await p.mouse.up(); await p.waitForTimeout(300);
  }
  await p.waitForTimeout(700);
  return true;
};
