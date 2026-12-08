import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(process.env.WICKLATCH_PLAYWRIGHT_MODULE ?? 'playwright');
const origin = process.argv[2] ?? 'http://127.0.0.1:4188';
const dir = process.argv[3] ?? '/tmp/wicklatch-premium';
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.WICKLATCH_CHROME_PATH});
const viewports = [1920, 1440, 1280, 768, 390];
try {
  for (const width of viewports) {
    const context = await browser.newContext({viewport:{width,height:width < 600 ? 844 : 900}, hasTouch:width < 600});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin, {waitUntil:'domcontentloaded'});
    await page.locator('.showcase-hero').getByText('93.31%', {exact:true}).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:dir + '/home-' + width + '.png'});
    await page.getByRole('link',{name:'Open terminal',exact:true}).click();
    await page.locator('.position .coverage-head').getByText('93.31%',{exact:true}).waitFor();
    await page.locator('#terminal').evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await page.screenshot({path:dir + '/terminal-' + width + '.png'});
    await page.getByRole('button',{name:'What if?',exact:true}).click();
    await page.getByRole('button',{name:'$500 position, $250 stop',exact:true}).click();
    await page.locator('.what-if .coverage-head strong [aria-hidden="true"]').getByText('50%', {exact:true}).waitFor();
    assert.match(await page.locator('.what-if').innerText(), /\$250.00/);
    await page.getByRole('link',{name:'Watch demo',exact:true}).click();
    await page.getByRole('heading',{name:'Watch the WickLatch walkthrough.'}).waitFor();
    await page.getByRole('link',{name:'How to use',exact:true}).first().click();
    await page.getByRole('heading',{name:'How to use WickLatch'}).waitFor();
    await page.getByRole('button',{name:'Inspect Phoenix',exact:true}).click();
    await page.getByRole('heading',{name:'BTC',exact:true}).waitFor();
    await page.getByRole('button',{name:'Open the recorded Jupiter case'}).click();
    await page.getByRole('heading',{name:'SOL',exact:true}).waitFor();
    const replay = page.locator('.replay');
    const active = replay.locator('.replay-chapters article[data-active=true]');
    const bar = replay.locator('.instrument-position');
    const read = () => bar.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
    await page.locator('.replay-chapters article').nth(0).evaluate(el => window.scrollTo({top:window.scrollY + el.getBoundingClientRect().top - 220,behavior:'instant'}));
    await active.getByRole('heading',{name:'The stop has a fixed size'}).waitFor();
    await page.waitForTimeout(530);
    const first = await read();
    await page.locator('.replay-chapters article').nth(1).evaluate(el => window.scrollTo({top:window.scrollY + el.getBoundingClientRect().top - 265,behavior:'instant'}));
    await active.getByRole('heading',{name:'The position shrinks'}).waitFor();
    const frames = [await read()];
    for (const ms of [45, 65, 100, 400]) { await page.waitForTimeout(ms); frames.push(await read()); }
    assert.ok(new Set(frames.map(n=>n.toFixed(3))).size >= 3 && frames.at(-1) < first - .3, JSON.stringify({width,first,frames}));
    await page.screenshot({path:dir + '/replay-' + width + '.png'});
    await page.getByRole('button',{name:'Next',exact:true}).click();
    const rail = page.locator('.verification-rail');
    await page.waitForFunction(() => document.querySelector('.verification-rail').scrollLeft > 0);
    assert.ok(await rail.getByRole('link',{name:'View Solana transaction'}).count());
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await bar.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    assert.equal(await page.locator('.ticker-track').evaluate(el => getComputedStyle(el).animationName), 'none');
    if (width === 390 && process.env.WICKLATCH_AXE_PATH) {
      await page.addScriptTag({path:process.env.WICKLATCH_AXE_PATH});
      const issues = await page.evaluate(async () => (await window.axe.run()).violations.map(row => [row.id, row.nodes.map(node => node.target)]));
      assert.deepEqual(issues, []);
    }
    assert.deepEqual(errors,[]);
    console.log(width + ' CSS px', JSON.stringify({first,frames, reducedMotion:true}));
    await context.close();
  }
} finally { await browser.close(); }
