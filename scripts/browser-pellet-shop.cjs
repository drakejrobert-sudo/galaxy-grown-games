// Isolated Playwright contexts. A saved Reef clear unlocks the second tank.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5187/galaxy-grown-games/';

async function checkLayout(page, scale, fourItems) {
  const errors = await page.evaluate(({ scale, fourItems }) => {
    const shop = document.querySelector('#shop');
    document.querySelector('#capacity').hidden = fourItems;
    const buttons = [...shop.querySelectorAll('button:not([hidden])')];
    for (const el of buttons) {
      el.style.fontSize = '';
      el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * scale + 'px';
    }
    const elements = [document.querySelector('#pause'), document.querySelector('#tank'),
      document.querySelector('#feedback'), document.querySelector('#goal'), ...buttons];
    const boxes = elements.map(el => el.getBoundingClientRect());
    return elements.filter((el, i) => {
      const r = boxes[i];
      return r.width <= 0 || r.height <= 0 || r.top < 0 || r.left < 0 ||
        r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5 ||
        (el.matches('button') && (r.height < 44 || r.width < 44 || el.scrollWidth > el.clientWidth + 1)) ||
        boxes.slice(i + 1).some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
    }).map(el => el.id);
  }, { scale, fourItems });
  assert.deepEqual(errors, [], JSON.stringify({ scale, fourItems, errors }));
}

(async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu'] });
  try {
    for (const grotto of [false, true]) {
      for (const [width, height] of [[320,568], [568,320], [1180,800]]) {
        const touch = width < 1000;
        const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
        if (grotto) await page.addInitScript(() => {
          localStorage.setItem('galaxy-grown.galactiquarium.progress', JSON.stringify({
            version: 1, reef: { completedAt: 1, time: 320, raised: 4, collected: 2500 },
          }));
        });
        await page.goto(base + '#/games/galactiquarium');
        await page.click(grotto ? '#advance' : '#startRun');
        await page.waitForSelector('#canvas canvas');
        await page.waitForSelector('#game:not([inert])');
        if (await page.isVisible('#continue')) await page.click('#continue');
        console.log(grotto ? 'Grotto' : 'Reef', width);
        for (const four of [true, false]) {
          await checkLayout(page, 1.25, four);
          await checkLayout(page, 1, four);
        }
        const button = page.locator('#capacity');
        assert.match(await button.textContent(), /5 → 8.*150/);
        if (touch) await button.tap();
        else if (grotto) await button.click();
        else {
          await page.focus('#fish');
          await page.keyboard.press('Tab');
          assert.ok(await button.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
          await page.keyboard.press('Enter');
        }
        assert.match(await button.textContent(), /8 → 12.*300/);
        assert.equal(await page.textContent('#cash'), grotto ? '◆ 90' : '◆ 50');
        assert.ok(await button.isDisabled());
        await page.click('#pause');
        await page.click('#restart');
        await page.waitForSelector('#game:not([inert])');
        assert.match(await button.textContent(), /5 → 8.*150/);
        await page.close();
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
