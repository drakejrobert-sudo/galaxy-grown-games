// Advance only the frame clock. Use rendered cues and real browser input throughout.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
// GROTTO=1 exercises the other soundtrack and the thief through a saved Reef clear.
const grotto = process.env.GROTTO === '1';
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
      const scoreAsset = page.waitForResponse(r => /\/void-rush(?:-[\w-]+)?\.mp3(?:\?|$)/.test(r.url()) && r.ok() && /^audio\/mpeg/.test(r.headers()['content-type']), { timeout: 75000 });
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
        window.simTime = () => now;
        window.requestAnimationFrame = fn => frame(time => {
          if (time !== last) { now += window.advanceNext ?? window.speed; window.advanceNext = undefined; }
          last = time;
          fn(now);
        });
      });
      const speed = ms => page.evaluate(ms => { window.speed = ms; }, ms);
      const advanceBy = ms => page.evaluate(ms => new Promise(done => {
        window.speed = 0;
        window.advanceNext = ms;
        requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }), ms);
      const freezeWhen = (selector, ms, content) => page.evaluate(({ selector, ms, content }) => new Promise((done, fail) => {
        const observe = new MutationObserver(check);
        const timeout = setTimeout(() => {
          observe.disconnect(); window.speed = 0; fail(new Error('No rendered cue for ' + selector));
        }, 25000);
        function check() {
          const el = document.querySelector(selector);
          if (!el || el.hidden || (content && !el.textContent.includes(content))) return;
          observe.disconnect(); clearTimeout(timeout); window.speed = 0; done();
        }
        observe.observe(document.querySelector('#game'), { subtree:true, childList:true, attributes:true, characterData:true });
        window.speed = ms;
        check();
      }), { selector, ms, content });
      if (grotto) await page.addInitScript(() => {
        localStorage.setItem('galaxy-grown.galactiquarium.progress', JSON.stringify({
          version: 1, reef: { completedAt: 1, time: 320, raised: 4, collected: 2500 },
        }));
      });
      await page.goto(base + '#/games/galactiquarium');
      await click(grotto ? '#advance' : '#startRun');
      await page.waitForSelector('#canvas canvas');
      const r = await page.locator('#tank').boundingBox();
      const unit = r.width / 800;
      const center = async (selector, offset) => {
        const box = await page.locator(selector + ':visible').first().boundingBox();
        return [box.x + box.width / 2, box.y + box.height / 2 + unit * offset];
      };
      const growUntilWarning = async () => {
        const warning = freezeWhen('#alert:not([hidden])', 150);
        const start = Date.now();
        // Feed against the accelerated clock so faster browsers do not starve the school.
        let feedAfter = 0;
        while (!(await page.isVisible('#alert'))) {
          assert.ok(Date.now() - start < 60000, 'warning after adulthood');
          if (await page.isVisible('.coin:visible')) await point(...await center('.coin', 0));
          else if (await page.evaluate(() => window.simTime()) >= feedAfter && !(await page.isVisible('.pellet:visible'))) {
            await point(r.x + r.width / 2, r.y + r.height * 0.74);
            feedAfter = await page.evaluate(() => window.simTime() + 2000);
          } else await page.waitForTimeout(40);
        }
        await warning;
      };
      await growUntilWarning();
      if (grotto) assert.match(await page.innerText('#alert'), /Credit Thief/);
      await snap('warning');
      assert.equal(await page.evaluate(() => window.scores.length), 1);
      await freezeWhen('.health:not([hidden])', 100);
      await snap('combat');
      await page.waitForFunction(() => window.scores.length === 2);
      const durations = await page.evaluate(() => window.scores.map(source => source.buffer.duration));
      assert.ok(Math.abs(durations[1] - 32 * 60 / 166) < 0.05, 'approved 8-bar Void Rush loop');
      assert.ok(Math.abs(durations[0] - (grotto ? 38.4 : 32 * 60 / 72)) < 0.01, 'correct tank theme');
      if (grotto) {
        const stats = await page.evaluate(() => {
          const samples = window.scores[0].buffer.getChannelData(0);
          const rms = Math.sqrt(samples.reduce((sum, x) => sum + x*x, 0) / samples.length);
          return { rms, peak: samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0),
            seam: Math.abs(samples[0] - samples[samples.length - 1]) };
        });
        assert.ok(stats.rms > 0.01 && stats.peak < 0.9 && stats.seam < 0.03, JSON.stringify(stats));
      }
      assert.match((await scoreAsset).headers()['content-type'], /^audio\/mpeg/);
      assert.equal(await page.locator('#marks .prey, #marks .bite').count(), 0);
      const [rms, peak] = await page.evaluate(() => {
        const samples = window.scores[1].buffer.getChannelData(0);
        let power = 0, peak = 0;
        for (const v of samples) { power += v * v; peak = Math.max(peak, Math.abs(v)); }
        return [Math.sqrt(power / samples.length), peak];
      });
      assert.ok(rms > 0.05 && peak < 0.86, 'battle track is audible and has headroom');
      await click('#mute');
      await page.waitForFunction(() => window.scores[1].context.state === 'suspended');
      await click('#mute');
      await page.waitForFunction(() => window.scores[1].context.state === 'running');
      assert.ok(await page.isDisabled('#fish'));
      assert.ok(await page.isDisabled('#capacity'));
      const cash = await page.textContent('#cash');
      // The active HUD can move the tank on compact screens after a warning.
      const field = await page.locator('#tank').boundingBox();
      await point(field.x + field.width / 2, field.y + 10);
      const miss = await center('.plasma.miss', 0);
      assert.ok(Math.abs(miss[0] - field.x - field.width / 2) < 2 && Math.abs(miss[1] - field.y - 10) < 2);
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
      await advanceBy(210);
      const aim = await center('.health', 66);
      await point(...aim);
      const impact = await center('.plasma.hit', 0);
      assert.ok(Math.hypot(impact[0] - aim[0], impact[1] - aim[1]) < 3);
      await snap('plasma-hit');
      for (let i = 0; i < 9 && await page.isVisible('.health'); i++) {
        const xy = await center('.health', 66);
        if (!touch) {
          await page.mouse.move(...xy);
          if (!i) await page.mouse.down();
        }
        await advanceBy(210);
        if (touch && await page.isVisible('.health')) await point(...await center('.health', 66));
      }
      if (!touch) await page.mouse.up();
      await speed(0);
      assert.match(await page.textContent('#feedback'), /Reef safe/);
      assert.equal(await page.textContent('#cash'), cash);
      assert.equal(await page.textContent('#count'), '2 fish');
      await snap('victory');
      await page.waitForFunction(() => window.scores[1].finished);
      assert.ok(await page.evaluate(() => window.scores.length === 2 && !window.scores[0].finished));
      if (grotto) {
        await click('#pause');
        await click('#restart');
        await page.waitForFunction(() => window.scores.length === 3);
        assert.ok(await page.evaluate(() => window.scores[2].buffer === window.scores[0].buffer));
        await page.close();
        console.log(width, 'Grotto theme, thief defense, combat fade and restart passed');
        continue;
      }
      if (width === 390) {
        await growUntilWarning();
        await freezeWhen('#feedback', 50, 'Jaws opening');
        await advanceBy(210);
        await advanceBy(210);
        await advanceBy(170);
        assert.match(await page.textContent('#feedback'), /Jaws opening/);
        await snap('jaw-windup');
        await freezeWhen('#feedback', 30, 'Snapper lunges');
        await snap('snapper-lunge');
        await freezeWhen('#count', 35, '1 fish');
        assert.equal(await page.locator('#marks .prey, #marks .bite').count(), 0);
        await snap('contact-bite');
      }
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
