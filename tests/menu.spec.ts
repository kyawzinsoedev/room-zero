import { expect, test, type Locator } from '@playwright/test';

test('menu, settings, pause, and saved study restore across refresh', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const dialog = page.getByRole('dialog');
  const close = () => activate(dialog.getByRole('button', { name: 'Close inspection' }));

  await page.goto('/');
  await expect(page.locator('.menu-canvas')).toBeVisible();
  await expect(page.locator('.menu-canvas')).toHaveAttribute('data-quality', 'medium');
  const ratio = () => page.locator('.menu-canvas').evaluate((node: HTMLCanvasElement) => node.width / node.clientWidth);
  const mediumRatio = await ratio();
  await expect(page.locator('.room-canvas')).toHaveCount(0);
  await expect(button(/^Continue/)).toBeDisabled();
  await activate(button('How to Play'));
  await expect(page.getByRole('heading', { name: 'Inspect objects' })).toBeVisible();
  await activate(button('Back to Main Menu'));

  await activate(button('Settings'));
  await activate(button('Low'));
  await expect(page.locator('.menu-canvas')).toHaveAttribute('data-quality', 'low');
  await expect.poll(ratio).toBeLessThan(mediumRatio);
  await page.getByRole('slider', { name: 'Sound volume' }).fill('35');
  await page.getByRole('slider', { name: 'Camera sensitivity' }).fill('160');
  await activate(page.locator('.volume-control').getByRole('button', { name: 'Mute', exact: true }));
  await expect(button('Preview sound')).toBeDisabled();
  await activate(page.getByRole('switch', { name: 'Hints' }));
  await page.getByRole('combobox', { name: 'Language' }).selectOption('my');
  await expect(page.locator('html')).toHaveAttribute('lang', 'my');
  await expect(page.getByRole('heading', { name: 'ဆက်တင်များ' })).toBeVisible();

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'my');
  await activate(button('ဆက်တင်များ'));
  await expect(page.getByRole('slider', { name: 'အသံအတိုးအကျယ်' })).toHaveValue('35');
  await expect(page.getByRole('slider', { name: 'ကင်မရာရွေ့လျားနှုန်း' })).toHaveValue('160');
  await expect(page.getByRole('switch', { name: 'အရိပ်အမြွက်များ' })).toBeChecked({ checked: false });
  await page.getByRole('combobox', { name: 'ဘာသာစကား' }).selectOption('en');
  await activate(button('Back to Main Menu'));
  await activate(button('New Game'));
  await activate(dialog.getByRole('button', { name: 'Start Game' }));
  await expect(page.locator('.room-canvas')).toHaveAttribute('data-quality', 'low');
  await expect(page.locator('.menu-canvas')).toHaveCount(0);
  await expect(button('Reveal hint')).toHaveCount(0);
  const clock = button('Inspect Wall clock');
  const initialClock = await clock.boundingBox();
  await page.locator('.room-canvas').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => clock.boundingBox()).not.toEqual(initialClock);
  await activate(button('Reset view'));
  await activate(button('Inspect Persian rug'));
  await activate(dialog.getByRole('button', { name: 'Take brass key' }));
  await activate(button('Inspect Wall clock'));
  await close();
  await activate(button('Inspect Door keypad'));
  await activate(dialog.getByRole('button', { name: '8', exact: true }));
  await close();

  if (isMobile) await activate(button('Pause game'));
  else await page.keyboard.press('Escape');
  await expect(dialog.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await activate(dialog.getByRole('button', { name: 'Return to Main Menu' }));
  await page.reload();
  await expect(button(/^Continue/)).toBeEnabled();
  await activate(button('New Game'));
  await expect(dialog.getByRole('heading', { name: 'Starting fresh?' })).toBeVisible();
  await activate(dialog.getByRole('button', { name: 'Cancel' }));
  await activate(button(/^Continue/));
  await expect(button('Inspect Brass key')).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1');
  await activate(button('Inspect Door keypad'));
  await expect(dialog.getByLabel('Code 8', { exact: true })).toBeVisible();
  await close();

  await activate(button('Pause game'));
  await activate(dialog.getByRole('button', { name: 'Settings' }));
  await activate(dialog.getByRole('button', { name: 'High', exact: true }));
  await expect(page.locator('.room-canvas')).toHaveAttribute('data-quality', 'high');
  await activate(dialog.getByRole('button', { name: 'Restore Defaults' }));
  await expect(page.locator('.room-canvas')).toHaveAttribute('data-quality', 'medium');
  await expect(dialog.getByRole('slider', { name: 'Sound volume' })).toHaveValue('60');
  await activate(dialog.getByRole('button', { name: 'Close', exact: true }));
  await activate(dialog.getByRole('button', { name: 'Return to Main Menu' }));

  await activate(button('New Game'));
  await activate(dialog.getByRole('button', { name: 'New Game', exact: true }));
  await activate(dialog.getByRole('button', { name: 'Start Game' }));
  await expect(button('Inspect Brass key')).toHaveCount(0);
  await expect(button('Reveal hint')).toBeVisible();
  await activate(button('Pause game'));
  await activate(dialog.getByRole('button', { name: 'Return to Main Menu' }));
  await activate(button('Settings'));
  await activate(button('Reset Progress'));
  await activate(dialog.getByRole('button', { name: 'Cancel' }));
  await expect(button('Reset Progress')).toBeEnabled();
  await activate(button('Reset Progress'));
  await activate(dialog.getByRole('button', { name: 'Reset Progress', exact: true }));
  await activate(button('Back to Main Menu'));
  await expect(button(/^Continue/)).toBeDisabled();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});

test('migrates completed rooms and tolerates malformed local data', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('room-escape-completions', '[1]');
    localStorage.setItem('room-escape-save', '{invalid');
    localStorage.setItem('room-escape-settings', '[null]');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Select Level' }).click();
  const study = page.locator('.room-card').filter({ hasText: 'The Locked Study' });
  const archive = page.locator('.room-card').filter({ hasText: 'The Forgotten Archive' });
  await expect(study).toContainText('Completed');
  await expect(archive.getByRole('button')).toBeEnabled();
});

