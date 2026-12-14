/**
 * Captures the reference design and the app (fixture mode) at 1280px and 390px so they can be compared.
 * Usage: BASE_URL=http://localhost:3100 npx tsx scripts/screenshots.ts [ref|app|both]
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const ADDR = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const OUT = path.join(process.cwd(), 'docs/screenshots');
const which = process.argv[2] ?? 'both';
const WIDTHS: [number, number][] = [
  [1280, 900],
  [390, 844],
];

async function slides(page: Page, prefix: string) {
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(1300);
    await page.screenshot({ path: path.join(OUT, `${prefix}-slide${String(i + 1).padStart(2, '0')}.png`) });
    if (i < 9) await page.keyboard.press('ArrowRight');
  }
}

async function run() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [w, h] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    if (which !== 'app') {
      const ref = 'file://' + path.join(process.cwd(), 'docs/design-reference.html');
      await page.goto(ref);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT, `ref-${w}-landing.png`) });
      await page.click('#form button');
      await slides(page, `ref-${w}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `ref-${w}-dashboard.png`), fullPage: true });
    }
    if (which !== 'ref') {
      await page.goto(BASE + '/');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT, `app-${w}-landing.png`) });
      await page.goto(`${BASE}/w/${ADDR}`);
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `app-${w}-loading.png`) });
      await page.getByTestId('story').waitFor();
      await slides(page, `app-${w}`);
      await page.keyboard.press('Escape');
      await page.getByTestId('dashboard').waitFor();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `app-${w}-dashboard.png`), fullPage: true });
    }
    await ctx.close();
  }
  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
