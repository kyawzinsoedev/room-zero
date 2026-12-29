import { expect, test, type Locator, type Page } from '@playwright/test';

test.describe.configure({ timeout: 120_000 });

async function seedStudy(page: Page, mobile: boolean) {
  await page.addInitScript((mobile) => {
    const storage = localStorage;
    if (!storage.getItem('room-escape-save')) {
      storage.setItem('room-escape-save', JSON.stringify({
        version: 1, currentLevel: 1, completed: [2],
        attempts: { 1: { elapsed: 38, flags: ['key'], items: ['key'], hints: {}, hint: null, entry: ['8'], circuits: {} } },
      }));
      storage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true, volume: 30, sensitivity: 125 }));
    }
    if (mobile) Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false });
  }, mobile);
}

async function layoutFits(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

test('Escape views preserve an unfinished keypad, inventory and the camera, with fullscreen controls', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1366, height: 768 });
  await seedStudy(page, isMobile);
  await page.goto('/');
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const shell = page.locator('[data-game-view]');
  const canvas = page.locator('.room-canvas');
  const dialog = page.getByRole('dialog');
  const close = () => activate(dialog.getByRole('button', { name: 'Close inspection', exact: true }));

  await activate(page.getByRole('button', { name: /^Continue.*The Locked Study/ }));
  await expect(shell).toHaveAttribute('data-game-view', 'classic');
  await expect(canvas).toHaveAttribute('data-quality', 'low');
  await canvas.evaluate((node) => node.setAttribute('data-retention-test', 'true'));
  const clock = button('Inspect Wall clock');
  const head = await clock.evaluate((element) => element.style.left);
  await canvas.press('ArrowRight');
  await expect.poll(() => clock.evaluate((element) => element.style.left)).not.toBe(head);
  const camera = await clock.evaluate((element) => element.style.left);

  await activate(button('Inspect Door keypad'));
  await activate(dialog.getByRole('button', { name: '3', exact: true }));
  await expect(dialog.getByLabel('Code 83', { exact: true })).toBeVisible();
  await close();
  await activate(button('Switch to Immersive View'));
  await expect(shell).toHaveAttribute('data-game-view', 'immersive');
  await expect(canvas).toHaveAttribute('data-retention-test', 'true');
  await expect.poll(async () => Math.round((await canvas.boundingBox())?.height ?? 0)).toBe(page.viewportSize()!.height);
  await layoutFits(page);
  await activate(button('Inventory'));
  if (isMobile) {
    const bounds = await dialog.boundingBox();
    expect(Math.round(bounds!.y + bounds!.height)).toBe(page.viewportSize()!.height);
  }
  await expect(dialog.getByRole('button', { name: 'Inspect Brass key' })).toBeVisible();
  await close();
  await activate(button('Collapse toolbar'));
  await expect(button('Inventory')).toBeHidden();
  await activate(button('Expand toolbar'));
  await activate(button('Object markers'));
  await expect(page.locator('.viewport')).toHaveAttribute('data-markers', 'off');
  await button('Inspect Wall clock').press('Enter');
  await expect(dialog.getByRole('heading', { name: 'Wall clock' })).toBeVisible();
  await close();
  await activate(button('Object markers'));

  await activate(button('Enter fullscreen'));
  if (isMobile) await expect(page.getByText('Fullscreen is unavailable in this browser.')).toBeVisible();
  else {
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
    await expect(button('Exit fullscreen')).toBeVisible();
    await page.evaluate(() => document.exitFullscreen());
    await expect(button('Enter fullscreen')).toBeVisible();
    await activate(button('Enter fullscreen'));
    await activate(button('Exit fullscreen'));
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  }

  await activate(button('Switch to Classic View'));
  await expect(canvas).toHaveAttribute('data-retention-test', 'true');
  await expect.poll(() => clock.evaluate((element) => element.style.left)).toBe(camera);
  await activate(button('Inspect Door keypad'));
  await expect(dialog.getByLabel('Code 83', { exact: true })).toBeVisible();
  await close();
  await activate(button('Switch to Immersive View'));
  await page.reload();
  await activate(page.getByRole('button', { name: /^Continue.*The Locked Study/ }));
  await expect(shell).toHaveAttribute('data-game-view', 'immersive');
  await activate(button('Pause game'));
  await activate(dialog.getByRole('button', { name: 'Settings', exact: true }));
  await dialog.getByLabel('Language').selectOption('my');
  await expect(page.locator('html')).toHaveAttribute('lang', 'my');
  await activate(dialog.locator('.close-modal'));
  await activate(dialog.locator('[data-initial-focus]'));
  await expect(button('ပုံမှန်မြင်ကွင်းသို့ ပြောင်းပါ')).toBeVisible();
  await activate(button('ပုံမှန်မြင်ကွင်းသို့ ပြောင်းပါ'));
  await layoutFits(page);
  if (isMobile) {
    await page.setViewportSize({ width: 320, height: 568 });
    await layoutFits(page);
    await expect(button('အခန်းအပြည့်မြင်ကွင်းသို့ ပြောင်းပါ')).toBeVisible();
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('room-escape-save')!).completed)).toEqual([2]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('room-escape-settings')!))).toMatchObject({ volume: 30, sensitivity: 125, language: 'my' });
});

test('Detective views retain evidence and an unfinished timeline across screen sizes', async ({ page, isMobile }) => {
  await page.addInitScript(() => localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true })));
  await page.setViewportSize(isMobile ? { width: 320, height: 568 } : { width: 1920, height: 1080 });
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const close = () => activate(dialog.getByRole('button', { name: 'Close inspection', exact: true }));
  const time = () => dialog.getByLabel('Corrected removal time');
  const canvas = page.locator('.room-canvas');

  await page.goto('/');
  await activate(button('Game Modes'));
  await activate(button('Detective'));
  await activate(button('Open case'));
  await activate(dialog.getByRole('button', { name: 'Begin investigation' }));
  await expect(canvas).toBeVisible();
  await layoutFits(page);
  await canvas.evaluate((node) => node.setAttribute('data-retention-test', 'true'));
  await activate(button('Inspect Security terminal'));
  await close();
  await activate(button('Timeline'));
  await time().fill('21:12');
  await close();

  await activate(button('Switch to Immersive View'));
  await expect(canvas).toHaveAttribute('data-retention-test', 'true');
  await activate(button('Evidence'));
  await expect(dialog.getByText('Gallery access log', { exact: true })).toBeVisible();
  await close();
  await activate(button('Suspects'));
  await expect(dialog.getByRole('button', { name: 'Interview Htet' })).toBeVisible();
  await close();
  await page.setViewportSize(isMobile ? { width: 844, height: 390 } : { width: 1366, height: 768 });
  await layoutFits(page);
  await expect.poll(async () => Math.round((await canvas.boundingBox())?.height ?? 0)).toBe(page.viewportSize()!.height);
  await activate(button('Timeline'));
  await expect(time()).toHaveValue('21:12');
  await close();
  await activate(button('Switch to Classic View'));
  await expect(canvas).toHaveAttribute('data-retention-test', 'true');
  await layoutFits(page);
  await activate(button('Reconstruct timeline'));
  await expect(time()).toHaveValue('21:12');
});
