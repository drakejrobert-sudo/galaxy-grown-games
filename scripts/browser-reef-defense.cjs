// Advance only the frame clock. Use rendered cues and real browser input throughout.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:5187/galaxy-grown-games/';
const out = process.env.QA_OUTPUT || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'snapper-'));
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-gpu'] });
  const errors = [];
  try {
    for (const [width, height] of [[390,844],[1180,800],[568,320]]) {
      const touch = width < 1000;
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      page.on('pageerror', err => errors.push(err.message));
      const click = selector => touch ? page.tap(selector) : page.click(selector);
      const point = (x,y) => touch ? page.touchscreen.tap(x,y) : page.mouse.click(x,y);
      const snap = name => page.screenshot({ path: path.join(out, name + '-' + width + '.png') });
      await page.addInitScript(() => {
        window.scores = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.loop && this.context instanceof AudioContext) {
            window.scores.push(this);
            this.addEventListener('ended', () => { this.finished = true; });
          }
          return start.apply(this, args);
        };
        const frame = window.requestAnimationFrame.bind(window);
        let now = 0, last = -1;
        window.speed = 0;
        window.requestAnimationFrame = fn => frame(time => { if (time !== last) now += window.speed; last = time; fn(now); });
      });
      const speed = ms => page.evaluate(ms => { window.speed = ms; }, ms);
      await page.goto(base + '#/games/galactiquarium');
      await click('#startRun');
      await page.waitForSelector('#canvas canvas');
      const r = await page.locator('#tank').boundingBox();
      const unit = r.width / 800;
      const center = async (selector, offset) => {
        const box = await page.locator(selector + ':visible').first().boundingBox();
        return [box.x + box.width / 2, box.y + box.height / 2 + unit * offset];
      };
      await speed(150);
      const start = Date.now();
      let feedAfter = start;
      while (!(await page.isVisible('#alert'))) {
        assert.ok(Date.now() - start < 60000, 'warning after adulthood');
        if (await page.isVisible('.coin:visible')) await point(...await center('.coin', 0));
        else if (Date.now() >= feedAfter && !(await page.isVisible('.pellet:visible'))) {
          await point(r.x + r.width / 2, r.y + r.height * 0.74);
          feedAfter = Date.now() + 700;
        } else await page.waitForTimeout(40);
      }
      await speed(0);
      await snap('warning');
      assert.equal(await page.evaluate(() => window.scores.length), 1);
      await speed(100);
      await page.waitForSelector('.health');
      await speed(0);
      await snap('combat');
      await page.waitForFunction(() => window.scores.length === 2);
      const durations = await page.evaluate(() => window.scores.map(source => source.buffer.duration));
      assert.ok(Math.abs(durations[0] - 2 * durations[1]) < 0.01);
      const [rms, peak] = await page.evaluate(() => {
        const samples = window.scores[1].buffer.getChannelData(0);
        let power = 0, peak = 0;
        for (const v of samples) { power += v * v; peak = Math.max(peak, Math.abs(v)); }
        return [Math.sqrt(power / samples.length), peak];
      });
      assert.ok(rms > 0.05 && peak <= 0.721, 'battle track is audible and has headroom');
      await click('#mute');
      await page.waitForFunction(() => window.scores[1].context.state === 'suspended');
      await click('#mute');
      await page.waitForFunction(() => window.scores[1].context.state === 'running');
      assert.ok(await page.isDisabled('#fish'));
      const cash = await page.textContent('#cash');
      await point(r.x + r.width / 2, r.y + 10);
      const miss = await center('.plasma.miss', 0);
      assert.ok(Math.abs(miss[0] - r.x - r.width / 2) < 2 && Math.abs(miss[1] - r.y - 10) < 2);
      assert.equal(await page.locator('#marks .beam').count(), 0);
      await snap('plasma-miss');
      assert.equal(await page.textContent('#cash'), cash);
      await click('#pause');
      await page.waitForFunction(() => window.scores[1].context.state === 'suspended');
      await click('#continue');
      await page.waitForFunction(() => window.scores[1].context.state === 'running');
      if (!touch) {
        await page.keyboard.press('Space');
        assert.equal(await page.textContent('#cash'), cash);
      }
      await speed(20);
      await page.waitForFunction(() => !document.querySelector('.plasma:not([hidden])'));
      await page.waitForTimeout(280);
      await speed(0);
      const aim = await center('.health', 66);
      await point(...aim);
      const impact = await center('.plasma.hit', 0);
      assert.ok(Math.hypot(impact[0] - aim[0], impact[1] - aim[1]) < 3);
      await snap('plasma-hit');
      await speed(20);
      for (let i = 0; i < 40 && await page.isVisible('.health'); i++) {
        const xy = await center('.health', 66);
        if (touch) await point(...xy);
        else {
          await page.mouse.move(...xy);
          if (!i) await page.mouse.down();
        }
        await page.waitForTimeout(130);
      }
      if (!touch) await page.mouse.up();
      await speed(0);
      assert.match(await page.textContent('#feedback'), /Reef safe/);
      assert.equal(await page.textContent('#cash'), cash);
      assert.equal(await page.textContent('#count'), '2 fish');
      await snap('victory');
      await page.waitForFunction(() => window.scores[1].finished);
      assert.ok(await page.evaluate(() => window.scores.length === 2 && !window.scores[0].finished));
      await click('#pause');
      await click('#restart');
      await page.waitForSelector('#canvas canvas');
      await click('#fish');
      await speed(200);
      await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('pale'));
      await page.waitForTimeout(1100);
      assert.equal(await page.locator('#marks .meal').count(), 0);
      await snap('sick');
      await page.waitForFunction(() => document.querySelector('#count').textContent === '0 fish');
      await speed(0);
      await speed(50);
      await page.waitForTimeout(300);
      await speed(0);
      await snap('farewell');
      assert.ok(!(await page.isVisible('dialog')));
      await speed(100);
      await page.waitForSelector('dialog[open]');
      assert.match(await page.innerText('dialog'), /out of supplies/);
      await page.close();
      console.log(width, 'defense and farewell passed');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
