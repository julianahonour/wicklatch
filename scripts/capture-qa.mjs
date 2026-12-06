import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const { chromium } = await import(process.env.WICKLATCH_PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.WICKLATCH_CHROME_PATH && { executablePath: process.env.WICKLATCH_CHROME_PATH }),
});
const origin = process.argv[2] ?? 'http://127.0.0.1:4176';
const out = process.argv[3] ?? "/tmp/wicklatch-qa";
const wallet = '3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ';
await mkdir(out, { recursive: true });
const errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /see how much of your perp position/i }).waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Skip to inspection');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'WickLatch home');
  assert.match(await page.locator('.position').innerText(), /93\.31%/);
  await page.getByRole('button', { name: 'Open verified case' }).click();
  await page.getByRole('button', { name: 'What if?' }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'scenario-title');
  await page.getByLabel('Hypothetical position size (USD)').fill('500');
  assert.match(await page.locator('.what-if').innerText(), /59\.5%/);
  await page.screenshot({ path: `${out}/desktop-scenario.png`, fullPage: true });
  await page.getByRole('button', { name: 'Close what-if' }).click();
  await page.getByRole('button', { name: 'Evidence', exact: true }).click();
  const evidence = page.locator('#evidence');
  assert.match(await evidence.innerText(), /477,968,685/);
  assert.equal(await evidence.getByRole('link', { name: /^Stop / }).getAttribute('href'),
    'https://explorer.solana.com/address/EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo');
  await page.getByText('Decoded inputs and replay').click();
  assert.match(await evidence.locator('pre').innerText(), /297490000/);
  await page.getByRole('button', { name: 'Copy evidence link' }).click();
  await evidence.getByText('Evidence link copied.').waitFor();
  const share = await page.evaluate(() => navigator.clipboard.readText());
  const publicPage = await context.newPage();
  await publicPage.goto(share, { waitUntil: 'networkidle' });
  await publicPage.getByRole('heading', { name: 'Verify this calculation' }).waitFor();
  await publicPage.close();
  await page.getByRole('button', { name: 'Evidence', exact: true }).click();
  await page.getByLabel('Recorded case').selectOption({ label: 'Entire-position stop' });
  assert.match(await page.locator('.position').innerText(), /100%/);
  await page.getByRole('button', { name: 'Open verified case' }).click();
  await page.getByRole('button', { name: 'Save wallet' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Watchlist/ }).click();
  assert.match(await page.locator('.watch-panel').innerText(), /3L2pUP/);
  await page.getByRole('button', { name: /Watchlist/ }).click();
  await page.getByLabel('Public Solana address').fill('invalid');
  await page.getByRole('button', { name: 'Inspect wallet' }).click();
  await page.getByRole('alert').filter({ hasText: 'Enter a valid public Solana address.' }).waitFor();
  await page.getByLabel('Public Solana address').fill(wallet);
  await page.getByRole('button', { name: 'Inspect wallet' }).click();
  await page.locator('.status').filter({ hasText: 'Live wallet' }).waitFor({ timeout: 25_000 });
  assert.match(await page.locator('.position').innerText(), /Last checked/);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await page.getByRole('button', { name: 'Refresh', exact: true }).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('button.primary')?.hasAttribute('disabled'));
  await page.screenshot({ path: `${out}/desktop-live.png`, fullPage: true });
  await page.route('**/api/inspect', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'The Solana wallet snapshot is unavailable. Try refreshing in a moment.' }),
  }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await page.getByText('Stale snapshot', { exact: true }).waitFor();
  assert.match(await page.locator('.position').innerText(), /Unknown/);
  await page.unroute('**/api/inspect');
  await page.evaluate(() => localStorage.removeItem('wicklatch.watchlist.v1'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Open verified case' }).click();
  for (const viewport of [{ width: 1440, height: 960 }, { width: 820, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: `${out}/recorded-${viewport.width}.png`, fullPage: true });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.coverage-fill').evaluate(element => getComputedStyle(element).transitionDuration), '0s');
  if (process.env.WICKLATCH_AXE_PATH) {
    await page.addScriptTag({ path: process.env.WICKLATCH_AXE_PATH });
    const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(({ id, impact, nodes }) => ({
      id, impact, elements: nodes.map(node => node.target),
    })));
    assert.deepEqual(violations, []);
    console.log('axe: zero violations on the recorded mobile view.');
  }
  assert.deepEqual(errors, []);
  console.log('Browser checks passed: recorded, scenario, evidence, full stop, watchlist, invalid address, live lookup, refresh, three viewports.');
} finally {
  await browser.close();
}
