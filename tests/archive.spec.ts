import { expect, test, type Locator } from '@playwright/test';

test('unlock, complete, and replay the archive with saved completion', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const dialog = page.getByRole('dialog');
  const archiveLevel = page.locator('.room-card').filter({ has: page.getByRole('heading', { name: 'The Forgotten Archive' }) });
  const studyLevel = page.locator('.room-card').filter({ has: page.getByRole('heading', { name: 'The Locked Study' }) });
  const start = () => activate(dialog.getByRole('button', { name: 'Start Game' }));
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const inspect = (name: string) => activate(page.getByRole('button', { name: 'Inspect ' + name, exact: true }));
  const close = () => activate(dialog.getByRole('button', { name: 'Close inspection' }));
  const menu = () => activate(page.getByRole('button', { name: 'Select Level', exact: true }));
  const progress = page.getByRole('progressbar', { name: 'Objectives completed' });
  const room = page.locator('.room-canvas');

  await page.goto('/');
  await menu();
  await expect(page.getByRole('heading', { name: 'Select Level' })).toBeVisible();
  await expect(studyLevel.getByRole('button')).toBeEnabled();
  await expect(archiveLevel.getByRole('button')).toBeDisabled();
  await activate(studyLevel.getByRole('button'));
  await start();

  await inspect('Persian rug');
  await activate(dialog.getByRole('button', { name: 'Take brass key' }));
  await inspect('Desk drawer');
  await activate(dialog.getByRole('button', { name: 'Unlock with brass key' }));
  await close();
  for (const name of ['Wall clock', 'Bookshelf', 'Wall pictures']) {
    await inspect(name);
    await close();
  }
  await inspect('Door keypad');
  for (const digit of '835') await activate(dialog.getByRole('button', { name: digit, exact: true }));
  await activate(dialog.getByRole('button', { name: 'Submit code' }));
  await expect(dialog.getByRole('button', { name: 'Play Level 2' })).toBeVisible();

  await page.reload();
  await menu();
  await expect(studyLevel).toContainText('Completed');
  await expect(archiveLevel.getByRole('button')).toBeEnabled();
  await activate(archiveLevel.getByRole('button'));
  await expect(dialog.getByRole('heading', { name: 'The Forgotten Archive' })).toBeVisible();
  await start();
  await expect(room).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  const markers = page.locator('.hotspot');
  await expect(markers).toHaveCount(6);
  for (const marker of await markers.all()) await expect(marker).toBeVisible();

  await inspect('Exit control panel');
  await expect(dialog.getByText(/Offline/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Triangle' })).toHaveCount(0);
  await close();
  await inspect('Electrical panel');
  await expect(dialog.getByRole('button', { name: 'Install fuse' })).toBeDisabled();
  await close();

  await activate(page.getByRole('button', { name: 'Reveal hint' }));
  await expect(page.getByText(/maintenance worker might have left/)).toBeVisible();
  await activate(page.getByRole('button', { name: 'Next hint' }));
  await expect(page.getByText(/low maintenance crate/)).toBeVisible();

  await inspect('Storage cabinets');
  await expect(dialog.getByText('Star is not first.')).toBeVisible();
  await close();
  await inspect('Maintenance crate');
  await activate(dialog.getByRole('button', { name: 'Take fuse' }));
  await inspect('Electrical panel');
  await activate(dialog.getByRole('button', { name: 'Install fuse' }));
  await expect(progress).toHaveAttribute('value', '2');

  await activate(page.getByRole('button', { name: 'Restart level', exact: true }));
  await activate(dialog.getByRole('button', { name: 'Restart level' }));
  await expect(progress).toHaveAttribute('value', '0');
  await expect(page.getByRole('button', { name: 'Inspect Cabinet memo' })).toHaveCount(0);
  await inspect('Exit control panel');
  await expect(dialog.getByText(/Offline/)).toBeVisible();
  await close();

  // Collect the three records in a different order and revisit one in inventory.
  for (const [object, clue] of [
    ['Archive shelves', 'Square is last.'],
    ['Storage cabinets', 'Star is not first.'],
    ['Archivist’s desk', 'Triangle is immediately before Circle.'],
  ]) {
    await inspect(object);
    await expect(dialog.getByText(clue)).toBeVisible();
    await close();
  }
  await inspect('Shelf index');
  await expect(dialog.getByText('Square is last.')).toBeVisible();
  await close();
  await inspect('Maintenance crate');
  await activate(dialog.getByRole('button', { name: 'Take fuse' }));
  await inspect('Electrical panel');
  await activate(dialog.getByRole('button', { name: 'Install fuse' }));
  await expect(page.getByRole('button', { name: 'Inspect Ceramic fuse' })).toHaveCount(0);
  await expect(progress).toHaveAttribute('value', '3');

  await inspect('Exit control panel');
  await expect(dialog.getByText('Power restored')).toBeVisible();
  const choose = (symbol: string) => dialog.getByRole('button', { name: symbol, exact: true });
  const submit = dialog.getByRole('button', { name: 'Submit sequence' });
  await expect(submit).toBeDisabled();
  for (const symbol of ['Circle', 'Square', 'Triangle', 'Star']) await activate(choose(symbol));
  await activate(submit);
  await expect(dialog.getByRole('status')).toHaveText('Incorrect sequence. Try again.');
  await expect(progress).toHaveAttribute('value', '3');
  await expect(dialog.getByText('Power restored')).toBeVisible();

  await activate(choose('Square'));
  await page.reload();
  await activate(page.getByRole('button', { name: /^Continue/ }));
  await expect(progress).toHaveAttribute('value', '3');
  await inspect('Exit control panel');
  await expect(dialog.getByText('Power restored')).toBeVisible();
  await expect(choose('Square')).toHaveAttribute('aria-pressed', 'true');
  await activate(dialog.getByRole('button', { name: 'Undo last symbol' }));
  await expect(choose('Square')).toHaveAttribute('aria-pressed', 'false');
  for (const symbol of ['Triangle', 'Circle', 'Star', 'Square']) {
    if (isMobile) await activate(choose(symbol));
    else await choose(symbol).press('Space');
  }
  if (isMobile) await activate(submit);
  else await submit.press('Enter');
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  await expect(dialog.getByText(/escaped The Forgotten Archive/)).toBeVisible();
  await expect(progress).toHaveAttribute('value', '4');

  await page.reload();
  await menu();
  await expect(studyLevel).toContainText('Completed');
  await expect(archiveLevel).toContainText('Completed');
  await activate(archiveLevel.getByRole('button'));
  await start();
  await expect(progress).toHaveAttribute('value', '0');
  expect(errors).toEqual([]);
});


