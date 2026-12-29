import { expect, test } from '@playwright/test';

test('escape the study, handle a wrong code, and restart', async ({ page, isMobile }) => {
  test.setTimeout(75_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const activate = (locator: ReturnType<typeof page.getByRole>) => isMobile ? locator.tap() : locator.click();
  const inspect = (name: string) => activate(page.getByRole('button', { name: 'Inspect ' + name, exact: true }));
  const dialog = page.getByRole('dialog');
  const close = () => activate(dialog.getByRole('button', { name: 'Close inspection' }));
  const progress = page.getByRole('progressbar', { name: 'Objectives completed' });
  const room = page.locator('.room-canvas');
  const clock = page.getByRole('button', { name: 'Inspect Wall clock' });

  await expect(page.getByRole('heading', { name: 'ROOM ZERO', exact: true })).toBeVisible();
  await expect(room).toHaveCount(0);
  await activate(page.getByRole('button', { name: 'New Game', exact: true }));
  await expect(dialog.getByRole('heading', { name: 'The Locked Study' })).toBeVisible();
  await expect(dialog.getByText(/door click shut behind you/)).toBeVisible();
  await expect(page.getByLabel('Elapsed time', { exact: true })).toHaveText('00:00');
  await activate(dialog.getByRole('button', { name: 'Start Game' }));
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'The Locked Study' })).toBeVisible();
  await expect(room).toBeVisible();
  await expect(clock).toBeVisible();
  const startingPosition = await clock.boundingBox();
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    const bounds = (await room.boundingBox())!;
    const x = Math.round(bounds.x + bounds.width * .56);
    const y = Math.round(bounds.y + bounds.height * .21);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 43, y: y + 13 }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => clock.boundingBox()).not.toEqual(startingPosition);
    const reset = (await page.getByRole('button', { name: 'Reset view' }).boundingBox())!;
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: reset.x + reset.width / 2, y: reset.y + reset.height / 2 }],
    });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    await room.focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => clock.boundingBox()).not.toEqual(startingPosition);
    await activate(page.getByRole('button', { name: 'Reset view' }));
  }
  await expect.poll(() => clock.boundingBox()).toEqual(startingPosition);

  await expect(progress).toHaveAttribute('value', '0');
  await inspect('Desk drawer');
  await expect(dialog.getByRole('button', { name: 'Unlock with brass key' })).toBeDisabled();
  await close();
  await activate(page.getByRole('button', { name: 'Reveal hint' }));
  await expect(page.getByText('Something glints under the curled corner of the rug.')).toBeVisible();

  await inspect('Persian rug');
  await activate(dialog.getByRole('button', { name: 'Take brass key' }));
  await expect(progress).toHaveAttribute('value', '1');
  await expect(page.getByRole('button', { name: 'Inspect Brass key' })).toBeVisible();
  await inspect('Desk drawer');
  await activate(dialog.getByRole('button', { name: 'Unlock with brass key' }));
  await expect(dialog.getByText(/Read the minute hand first/)).toBeVisible();
  await close();
  await expect(progress).toHaveAttribute('value', '2');

  await inspect('Wall clock');
  await expect(dialog.getByText(/minute hand points to VIII/)).toBeVisible();
  await close();
  await inspect('Bookshelf');
  await expect(dialog.getByText(/three are bound in green/)).toBeVisible();
  await close();
  await inspect('Wall pictures');
  await expect(dialog.getByText(/two stars in the first and three in the second/)).toBeVisible();
  await close();
  await expect(progress).toHaveAttribute('value', '3');

  if (isMobile) {
    await inspect('Door keypad');
  } else {
    const marker = (await page.getByRole('button', { name: 'Inspect Door keypad' }).boundingBox())!;
    await page.mouse.click(marker.x + marker.width / 2 + 87, marker.y + marker.height / 2);
    await expect(dialog.getByRole('heading', { name: 'Door keypad' })).toBeVisible();
  }
  const submit = () => activate(dialog.getByRole('button', { name: 'Submit code' }));
  for (const digit of '111') await activate(dialog.getByRole('button', { name: digit, exact: true }));
  await submit();
  await expect(dialog.getByRole('status')).toHaveText('Incorrect code. Try again.');
  if (isMobile) {
    for (const digit of '835') await activate(dialog.getByRole('button', { name: digit, exact: true }));
    await submit();
  } else {
    await dialog.getByLabel('Code input').focus();
    await page.keyboard.type('835');
    await page.keyboard.press('Enter');
  }
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  await expect(dialog.getByText('Hints used')).toBeVisible();
  await expect(progress).toHaveAttribute('value', '4');
  const finalTime = await page.getByLabel('Elapsed time', { exact: true }).textContent();
  await expect(dialog.getByText(finalTime!, { exact: true })).toBeVisible();

  await activate(dialog.getByRole('button', { name: 'Play again' }));
  await expect(dialog).not.toBeVisible();
  await expect(progress).toHaveAttribute('value', '0');
  await expect(page.getByRole('button', { name: 'Inspect Brass key' })).toHaveCount(0);
  await expect(page.getByLabel('Elapsed time', { exact: true })).toHaveText('00:00');
  expect(errors).toEqual([]);
});





