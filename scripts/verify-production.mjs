import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(process.env.WICKLATCH_PLAYWRIGHT_MODULE ?? 'playwright');
const origin = process.argv[2] ?? 'https://wicklatch-rouge.vercel.app';
const expectedCommit = process.argv[3];
const output = process.argv[4] ?? '/tmp/wicklatch-production';
const browser = await chromium.launch({ executablePath: process.env.WICKLATCH_CHROME_PATH });
await mkdir(output, { recursive: true });
const jupiter = '3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ';
const phoenix = '2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot';

async function enter(page, suffix = '/') {
  const response = await page.goto(origin + suffix, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  assert.equal(response?.status(), 200);
  if (expectedCommit) assert.equal(await page.locator('meta[name=wicklatch-commit]').getAttribute('content'), expectedCommit);
  await page.getByRole('heading', { name: /See how much of your perp position/ }).waitFor();
}
async function inspectPlayer(page) {
  const player = page.locator('video');
  await player.scrollIntoViewIfNeeded();
  await player.evaluate(async element => {
    element.muted = true;
    element.textTracks[0].mode = 'showing';
    await Promise.race([element.play(), new Promise((_, reject) => setTimeout(() => reject(new Error('Video did not start')), 18_000))]);
  });
  await page.waitForFunction(() => document.querySelector('video').currentTime > .4);
  await player.evaluate(element => {
    element.pause();
    element.volume = .4;
    element.currentTime = 76;
  });
  await page.waitForFunction(() => {
    const video = document.querySelector('video');
    return !video.seeking && video.readyState >= 2 && video.currentTime >= 76;
  });
  await page.waitForFunction(() => document.querySelector('video track').readyState === 2);
  const state = await player.evaluate(element => ({
    duration: element.duration, seek: element.currentTime, paused: element.paused, playInline: element.playsInline,
    controls: element.controls, autoplay: element.autoplay, width: element.videoWidth, height: element.videoHeight,
    captions: element.textTracks[0].cues?.length, currentCaption: element.textTracks[0].activeCues?.length,
  }));
  assert.deepEqual([state.duration, state.width, state.height, state.captions], [104, 1920, 1080, 18]);
  assert.ok(state.controls && state.playInline && !state.autoplay && state.paused && state.currentCaption);
  return state;
}
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 960 }, isMobile: width === 390, hasTouch: width === 390 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await enter(page);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.ticker-values .ticker-quote [aria-hidden="true"]').first().waitFor({ timeout: 12_000 }).catch(() => {});
    await page.screenshot({ path: `${output}/home-${width}.png` });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await page.getByRole('link', { name: 'Open terminal', exact: true }).click();
    await page.locator('.position .coverage-head').getByText('93.31%').waitFor();
    await page.locator('#terminal').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
    await page.screenshot({ path: `${output}/terminal-${width}.png` });
    await page.getByRole('button', { name: 'What if?', exact: true }).click();
    await page.getByRole('button', { name: '$500 position, $250 stop', exact: true }).click();
    await page.locator('.what-if .coverage-head strong [aria-hidden="true"]').getByText('50%', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Close what-if' }).click();
    await page.getByRole('button', { name: 'Save wallet', exact: true }).click();

    await enter(page, '/?check=phoenix#case=' + phoenix);
    await page.locator('.position').getByRole('heading', { name: 'BTC', exact: true }).waitFor();
    await page.getByLabel('Open position').selectOption({ label: 'SOL long, $764.95, 100%' });
    await page.getByRole('link', { name: 'Manage on Phoenix' }).waitFor();
    const watch = page.getByRole('button', { name: /Watchlist/ });
    assert.match(await watch.innerText(), /\(1\)/);

    await enter(page, '/?check=jupiter#case=' + jupiter);
    await page.getByRole('heading', { name: 'Verify this calculation' }).waitFor();
    await page.getByRole('link', { name: 'Verify position increased transaction' }).waitFor();
    const gallery = page.locator('#verification');
    assert.ok(await gallery.getByRole('link', { name: 'View Solana transaction' }).count() > 0);
    await page.getByRole('heading', { name: 'How to use WickLatch' }).waitFor();

    await enter(page, '/?check=media#demo');
    const media = await inspectPlayer(page);
    await page.locator('video').screenshot({ path: `${output}/player-${width}.png` });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ width, signedOut: true, media }));
    await context.close();
  }
} finally {
  await browser.close();
}
