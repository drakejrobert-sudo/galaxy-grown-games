// Optional Playwright check. FULL_RUN=1 plays to victory in real time without private state.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:5187/galaxy-grown-games/';
const out = process.env.QA_OUTPUT || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'reef-'));
fs.mkdirSync(out, { recursive: true });

async function play(page, snap) {
  const start = Date.now();
  let next = 60, feedAfter = start;
  const tank = await page.locator('#tank').boundingBox();
  const foodPoint = [tank.x + tank.width / 2, tank.y + tank.height * 0.75];
  while (Date.now() - start < 720000) {
    const info = await page.evaluate(() => {
      const position = el => {
        const box = el.getBoundingClientRect();
        return [box.x + box.width / 2, box.y + box.height / 2];
      };
      const find = selector => [...document.querySelectorAll(selector + ':not([hidden])')].map(position);
      return {
        title: document.querySelector('dialog[open] h2')?.textContent,
        balance: Number(document.querySelector('#cash').textContent.split(' ')[1]),
        count: parseInt(document.querySelector('#count').textContent),
        coins: find('.coin'),
        pellet: find('.pellet').length, progress: document.querySelector('#progress').textContent,
        part: !document.querySelector('#part').disabled, upgrade: !document.querySelector('#food').disabled,
      };
    });
    if (info.title === 'Aquarium paused') { await page.click('#continue'); continue; }
    if (info.title) {
      console.log(await page.locator('dialog').innerText());
      assert.equal(info.title, 'Nova activated!');
      await page.waitForSelector('dialog canvas');
      await snap('victory');
      return;
    }
    if ((Date.now() - start) / 1000 >= next) {
      console.log(next, info.progress, info.balance);
      await snap('reef-' + next);
      next += 60;
    }
    if (info.coins.length) await page.mouse.click(...info.coins[0]);
    else if (info.count < 4 && info.balance >= 150) await page.click('#fish');
    else if (info.upgrade && info.balance >= 300) await page.click('#food');
    else if (info.part) {
      await page.click('#part');
      await snap('incubator-' + (parseInt(info.progress) + 1));
    } else if (info.balance >= 5 && !info.pellet && Date.now() >= feedAfter) {
      // Wait between drops rather than inspecting hidden hunger state.
      await page.mouse.click(...foodPoint);
      feedAfter = Date.now() + 5200;
    }
    await page.waitForTimeout(350);
  }
  assert.fail('Timed out waiting for victory');
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-gpu'] });
  const errors = [];
  try {
    for (const [width, height] of [[1180,800], [320,568], [390,844], [844,390], [568,320]]) {
      const touch = width < 1000;
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      page.setDefaultTimeout(8000);
      page.on('pageerror', err => errors.push(err.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      await page.route('**/favicon.ico', route => route.fulfill({ status: 204 }));
      const click = selector => touch ? page.tap(selector) : page.click(selector);
      const snap = async name => {
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(out, name + '.png') });
      };
      await page.addInitScript(() => {
        // Observe the live graph separately from offline music synthesis.
        window.cues = [];
        window.loops = 0;
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (at) {
          if (this.context instanceof AudioContext) window.cues.push(at);
          return start.call(this, at);
        };
        const playSource = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.loop && this.context instanceof AudioContext) {
            window.loops++;
            window.sound = this.context;
          }
          return playSource.apply(this, args);
        };
      });
      await page.goto(base);
      await click('nav a[href$="/games"]');
      await click('a[href$="/galactiquarium"]');
      await page.waitForSelector('#startRun');
      const resources = () => page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name));
      assert.ok(!(await resources()).some(url => /three|runtime-|viewport-/.test(url)));
      await snap('start-' + width);
      await click('#startGuide');
      assert.equal(await page.locator('dialog h2').textContent(), 'How to play');
      assert.match(await page.locator('.guide-body').innerText(), /Galactic Pellets/);
      if (touch) await click('#guideBack');
      else await page.keyboard.press('Escape');
      assert.equal(await page.isVisible('dialog[open]'), false);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'startGuide');
      assert.ok(!(await resources()).some(url => /three|runtime-|viewport-/.test(url)));
      assert.equal(await page.isChecked('#peaceful'), false);
      if (process.env.FULL_RUN && !touch) await click('#peaceful');
      assert.ok(await page.evaluate(() => document.querySelector('#startRun').getBoundingClientRect().bottom <= innerHeight));
      await click('#startRun');
      await page.waitForSelector('#canvas canvas');
      await page.waitForFunction(() => document.querySelector('#count').textContent === '2 fish');
      assert.ok((await resources()).some(url => /viewport[.-]/.test(url)));
      await page.waitForTimeout(900);
      if (await page.isVisible('#continue')) await click('#continue');
      assert.equal(await page.isVisible('#laser'), !await page.isChecked('#peaceful'));
      assert.ok(await page.isDisabled('#barracuda'));
      await snap('play-' + width);
      assert.equal(await page.locator('#count').textContent(), '2 fish');
      assert.equal(await page.locator('#marks .meal').count(), 0);
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight));
      assert.ok(await page.evaluate(() => ['#feedback', '#tank', ...Array.from(
        document.querySelectorAll('#shop button:not([hidden])'), el => '#' + el.id
      )].every(selector => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0
          && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
      })), 'the full tank, shop and status line fit in the viewport');
      if (process.env.FULL_RUN && !touch) {
        await play(page, snap);
        await click('#continue');
        await page.waitForSelector('#canvas canvas');
      }
      const r = await page.locator('#tank').boundingBox();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      assert.equal(await page.locator('#cash').textContent(), '◆ 195');
      if (!touch) {
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Space');
        assert.equal(await page.locator('#cash').textContent(), '◆ 190');
        await page.keyboard.press('p');
      } else await click('#pause');
      assert.equal(await page.locator('dialog h2').textContent(), 'Aquarium paused');
      assert.equal(await page.locator('dialog p').count(), 0);
      await snap('pause-' + width);
      const frozen = await page.locator('#cash').textContent();
      await click('#pauseGuide');
      assert.equal(await page.locator('dialog h2').textContent(), 'How to play');
      await snap('guide-' + width);
      if (touch) await click('#guideBack');
      else await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog h2').textContent(), 'Aquarium paused');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'pauseGuide');
      assert.equal(await page.locator('#cash').textContent(), frozen);
      await click('#continue');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'tank');
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await page.waitForSelector('#restart');
      await click('#continue');
      await page.setViewportSize({ width: height, height: width });
      await click('#pause');
      await click('#restart');
      await page.waitForSelector('#canvas canvas');
      assert.equal(await page.locator('#canvas canvas').count(), 1);
      await click('#fish');
      await click('#fish');
      await page.waitForSelector('dialog[open]');
      assert.match(await page.locator('dialog').innerText(), /out of supplies/);
      assert.equal(await page.locator('#canvas canvas').count(), 0);
      await snap('defeat-' + width);
      await click('#continue');
      await page.waitForSelector('#canvas canvas');
      await page.evaluate(() => document.querySelector('#canvas canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
      await page.waitForSelector('dialog[open]');
      assert.match(await page.locator('dialog').innerText(), /interrupted/);
      await click('#continue');
      await page.waitForSelector('#restart');
      await click('#continue');
      await click('#pause');
      await click('dialog a');
      await page.waitForSelector('.games-directory');
      await click('a[href$="/galactiquarium"]');
      await click('#startRun');
      await page.waitForSelector('#canvas canvas');
      assert.equal(await page.locator('#canvas canvas').count(), 1);
      await page.waitForFunction(() => window.sound?.state === 'running');
      assert.equal(await page.evaluate(() => window.loops), 1);
      const tank = await page.locator('#tank').boundingBox();
      const point = [tank.x + tank.width / 2, tank.y + tank.height * 0.9];
      if (touch) await page.touchscreen.tap(...point);
      else await page.mouse.click(...point);
      assert.equal(await page.evaluate(() => window.cues.length), 1);
      await page.waitForFunction(() => window.cues.length === 3);
      assert.ok(await page.evaluate(() => window.cues[2] > window.cues[1] && window.cues[1] > window.cues[0]));
      await click('#mute');
      await page.waitForFunction(() => window.sound.state === 'suspended');
      await click('#tank');
      assert.equal(await page.evaluate(() => window.cues.length), 3);
      await click('#mute');
      await page.waitForFunction(() => window.sound.state === 'running');
      await click('#pause');
      await page.waitForFunction(() => window.sound.state === 'suspended');
      await click('#continue');
      await page.waitForFunction(() => window.sound.state === 'running');
      assert.equal(await page.evaluate(() => window.loops), 1);
      console.log(width, 'passed');
      await page.close();
    }
    assert.deepEqual(errors, []);
    const unavailable = await browser.newPage();
    await unavailable.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' ? null : original.call(this, kind, ...args);
      };
    });
    await unavailable.goto(base + '#/games/galactiquarium');
    await unavailable.click('#startRun');
    await unavailable.waitForSelector('dialog[open]');
    assert.match(await unavailable.locator('dialog').innerText(), /WebGL 2/);
    await unavailable.click('dialog a');
    await unavailable.waitForSelector('.games-directory');
    await unavailable.close();
    console.log('WebGL unavailable fallback passed');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
