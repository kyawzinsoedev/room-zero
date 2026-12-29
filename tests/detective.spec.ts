import { expect, test, type Locator } from '@playwright/test';

test('switch modes, solve the museum case, resume, and reset only Detective progress', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('room-escape-save')) {
      localStorage.setItem('room-escape-save', JSON.stringify({
        version: 1, currentLevel: 1, completed: [1, 2],
        attempts: { 1: { flags: ['key'], items: ['key'], elapsed: 9, hints: {}, hint: null, entry: [], circuits: {} } },
      }));
    }
    if (!localStorage.getItem('room-escape-settings')) {
      localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', volume: 45, sensitivity: 135 }));
    }
    const NativeAudio = window.AudioContext;
    const plays: { duration: number; loop: boolean; stop: boolean }[] = [];
    class ProbeAudio extends NativeAudio {
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        const stop = node.stop.bind(node);
        let playing: (typeof plays)[number];
        node.start = (when = 0) => {
          playing = { duration: node.buffer?.duration ?? 0, loop: node.loop, stop: false };
          plays.push(playing);
          start(when);
        };
        node.stop = (when = 0) => {
          if (playing) playing.stop = true;
          stop(when);
        };
        return node;
      }
    }
    window.AudioContext = ProbeAudio;
    Object.assign(window, { detectiveAudio: plays });
  });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const dialogButton = (name: string) => dialog.getByRole('button', { name, exact: true });
  const close = () => activate(dialogButton('Close inspection'));
  const audio = () => page.evaluate(() => (window as unknown as {
    detectiveAudio: { duration: number; loop: boolean; stop: boolean }[];
  }).detectiveAudio);

  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Continue.*The Locked Study/ })).toBeEnabled();
  expect(await audio()).toHaveLength(0);
  await activate(button('Game Modes'));
  await expect(page.getByRole('heading', { name: 'Mode Selection' })).toBeVisible();
  await expect(page.locator('canvas[data-preview="study"]')).toBeVisible();
  await expect(page.locator('canvas[data-preview="museum"]')).toBeVisible();
  await activate(button('Escape Room'));
  await expect(button('Resume Level 1')).toBeEnabled();
  await expect(button('Play Level 3')).toBeEnabled();
  await activate(button('Back to Main Menu'));

  await activate(button('Game Modes'));
  await activate(button('Detective'));
  await expect(page.getByRole('heading', { name: 'Case Selection' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The Missing Diamond' })).toBeVisible();
  await expect(button('Complete Case 1 to unlock')).toBeDisabled();
  await activate(button('Open case'));
  await expect(dialog.getByText(/controlled access all evening/)).toBeVisible();
  await activate(dialogButton('Begin investigation'));
  await expect(page.locator('.room-canvas')).toHaveAttribute('data-quality', 'low');
  await expect.poll(async () => (await audio()).some((cue) => cue.loop && cue.duration === 11 && !cue.stop)).toBe(true);

  await activate(button('Switch to Immersive View'));
  await activate(button('Switch to Classic View'));
  expect((await audio()).filter((cue) => !cue.loop && Math.abs(cue.duration - 2.55) < .01)).toHaveLength(1);

  await activate(button('Reconstruct timeline'));
  await expect(dialog.getByText(/Find the authenticated gallery access log/)).toBeVisible();
  await close();
  for (const name of ['Display clock', 'Maintenance console', 'Security terminal', 'Staff desk']) {
    await activate(button('Inspect ' + name));
    await close();
  }
  await activate(button('Evidence Board'));
  await expect(dialog.getByText('21:16', { exact: true })).toBeVisible();
  await expect(dialog.getByText(/four minutes fast/)).toBeVisible();
  await expect(dialog.getByText('21:10–21:16')).toBeVisible();
  await expect(dialog.getByText(/B17 belongs to Htet/)).toBeVisible();
  await close();

  await activate(button('Suspect interviews'));
  for (const name of ['Thiri', 'Htet', 'Aye']) await activate(dialogButton('Interview ' + name));
  await expect(dialog.getByText('I did not enter the gallery after 21:00.')).toBeVisible();
  await close();
  await activate(button('Reconstruct timeline'));
  await expect(dialog.locator('.visit')).toHaveCount(3);
  const time = () => dialog.getByLabel('Corrected removal time', { exact: true });
  await time().fill('21:12');
  await expect(dialog.locator('.visit-mark')).toHaveCount(3);
  await close();

  await activate(button('Main Menu'));
  await expect.poll(async () => (await audio()).filter((cue) => cue.loop && !cue.stop).length).toBe(0);
  await page.reload();
  await activate(page.getByRole('button', { name: /^Continue.*The Missing Diamond/ }));
  await expect(button('Inspect Removal log')).toBeVisible();
  await expect(button('Inspect Htet’s statement')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The Missing Diamond' })).toBeVisible();
  await activate(button('Make an accusation'));
  await expect(time()).toHaveValue('21:12');
  await expect(dialogButton('Submit accusation')).toBeDisabled();

  const suspect = dialog.getByLabel('Suspect', { exact: true });
  await suspect.selectOption('aye');
  for (const name of ['Removal log', 'Clock calibration', 'Gallery access log', 'Employee roster', 'Htet’s statement']) {
    await activate(dialog.getByRole('checkbox', { name, exact: true }));
  }
  await activate(dialogButton('Submit accusation'));
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  expect((await audio()).some((cue) => Math.abs(cue.duration - .28) < .002)).toBe(true);
  await suspect.selectOption('htet');
  await time().fill('21:16');
  await activate(dialogButton('Submit accusation'));
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  await time().fill('21:12');
  const roster = dialog.getByRole('checkbox', { name: 'Employee roster', exact: true });
  await activate(roster);
  await activate(dialogButton('Submit accusation'));
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  await activate(roster);
  await activate(dialogButton('Submit accusation'));
  await expect(dialog.getByRole('heading', { name: 'Case closed' })).toBeVisible();
  await expect(dialog.getByText('Htet · 21:12')).toBeVisible();
  expect((await audio()).some((cue) => Math.abs(cue.duration - .49) < .002)).toBe(true);

  await activate(dialogButton('Case Selection'));
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await expect(page.locator('.case-card').filter({ hasText: 'The Silent Broadcast' }).getByRole('button', { name: 'Open case' })).toBeEnabled();
  await activate(button('Replay case'));
  await activate(dialogButton('Begin investigation'));
  await activate(button('Evidence Board'));
  await expect(dialog.getByText(/Inspect gallery objects/)).toBeVisible();
  await close();
  await activate(button('Cases'));
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await activate(button('Reset Detective progress'));
  await activate(dialogButton('Cancel'));
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await activate(button('Reset Detective progress'));
  await activate(dialogButton('Reset Detective progress'));
  await expect(button('Open case')).toBeEnabled();
  await page.reload();
  await activate(page.getByRole('button', { name: /^Continue.*The Locked Study/ }));
  await expect(button('Inspect Brass key')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('room-escape-save')!).completed)).toEqual([1, 2]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('room-escape-settings')!).sensitivity)).toBe(135);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});
