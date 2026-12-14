import { expect, test } from '@playwright/test';

const ADDR = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const EXPLORER = /^https:\/\/(etherscan\.io|basescan\.org|arbiscan\.io|optimistic\.etherscan\.io|polygonscan\.com|solscan\.io|tronscan\.org)\//;

test('landing → loading → story → dashboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await page.getByRole('button', { name: 'Wrap my year' }).click();
  await expect(page.locator('#addr-err')).toHaveText("That doesn't look like a wallet address.");

  await page.getByLabel('Wallet address').fill(ADDR);
  await page.getByRole('button', { name: 'Wrap my year' }).click();
  await expect(page.getByTestId('loading')).toBeVisible();
  await expect(page.getByTestId('story')).toBeVisible({ timeout: 15_000 });

  const current = () => page.locator('[data-slide][aria-hidden="false"]').getAttribute('data-slide');
  expect(await current()).toBe('0');
  await page.getByRole('button', { name: 'Next' }).click();
  expect(await current()).toBe('1');

  await page.getByRole('button', { name: 'Skip to dashboard' }).click();
  const dash = page.getByTestId('dashboard');
  await expect(dash).toBeVisible();
  for (const id of ['hero', 'fees', 'kpis', 'months', 'coins', 'chains', 'hours', 'days', 'counterparties', 'largest']) {
    await expect(page.getByTestId(`tile-${id}`)).toBeVisible();
  }

  const links = dash.locator('[data-testid="tile-counterparties"] a, [data-testid="tile-largest"] a');
  expect(await links.count()).toBeGreaterThanOrEqual(15);
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))) {
    expect(href).toMatch(EXPLORER);
  }
  expect(errors).toEqual([]);
});
