import { expect, test, type Locator } from '@playwright/test';

test('Game Modes, How to Play, and Settings fit without page scrolling', async ({ page, isMobile }) => {
  test.setTimeout(105_000);
  const sizes = isMobile
    ? [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 568, height: 320 }, { width: 844, height: 390 }]
    : [{ width: 1366, height: 768 }, { width: 1280, height: 600 }];
  const labels = {
    en: { back: 'Back to Main Menu', pages: ['Game Modes', 'How to Play', 'Settings'] },
    my: { back: 'ပင်မမီနူးသို့ ပြန်ရန်', pages: ['ဂိမ်းပုံစံများ', 'ကစားနည်း', 'ဆက်တင်များ'] },
  };
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const activate = (target: Locator) => isMobile ? target.tap() : target.click();
  await page.goto('/');

  for (const language of ['en', 'my'] as const) {
    await page.evaluate((language) => {
      localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true, language }));
    }, language);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    for (const [index, name] of labels[language].pages.entries()) {
      await page.setViewportSize(sizes[0]);
      await activate(button(name));
      const panel = page.locator('.menu-page-' + ['modes', 'help', 'settings'][index]);
      await expect(panel).toBeVisible();
      for (const viewport of sizes) {
        await page.setViewportSize(viewport);
        await expect.poll(() => panel.evaluate((element) => {
          const root = document.scrollingElement!;
          const controls = Array.from(element.querySelectorAll('button, select, input'));
          const bounds = element.getBoundingClientRect();
          const header = document.querySelector('.cinema-top')!.getBoundingClientRect();
          const bottomPadding = parseFloat(getComputedStyle(element.parentElement!).paddingBottom);
          const wideLayout = matchMedia('(min-width: 771px)').matches;
          return {
            pageFits: root.scrollHeight === root.clientHeight && root.scrollWidth === root.clientWidth,
            panelAligned: wideLayout
              ? Math.abs(bounds.right - header.right) < 1 &&
                Math.abs(bounds.top - header.bottom - (innerHeight - bottomPadding - bounds.bottom)) < 2
              : Math.abs(bounds.left + bounds.right - innerWidth) < 2,
            controlsFit: controls.every((control) => {
              const { top, right, bottom, left } = control.getBoundingClientRect();
              return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth;
            }),
          };
        }), { message: `${language} ${name} at ${viewport.width}×${viewport.height}` }).toEqual({
          pageFits: true, panelAligned: true, controlsFit: true,
        });
      }
      await activate(button(labels[language].back));
    }
  }
});

test('Select Level opens Detective Case Selection directly', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true }));
  });
  const activate = (button: Locator) => isMobile ? button.tap() : button.click();
  await page.goto('/');
  await activate(page.getByRole('button', { name: 'Select Level', exact: true }));
  await expect(page.getByRole('button', { name: 'Play Level 1', exact: true })).toBeVisible();
  await activate(page.getByRole('button', { name: 'Detective Mode', exact: true }));
  await expect(page.getByRole('heading', { name: 'Case Selection', exact: true })).toBeFocused();
  const caseCards = page.locator('.room-cards .room-card.case-card');
  await expect(caseCards).toHaveCount(2);
  await expect(caseCards.filter({ hasText: 'The Missing Diamond' }).getByRole('button', { name: 'Open case' })).toBeEnabled();
  await expect(caseCards.filter({ hasText: 'The Silent Broadcast' }).getByRole('button', { name: 'Complete Case 1 to unlock' })).toBeDisabled();
  await activate(page.getByRole('button', { name: 'Escape Room', exact: true }));
  await expect(page.getByRole('heading', { name: 'Select Level', exact: true })).toBeFocused();
});

test('the main menu fits short viewports without scrolling', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('room-escape-settings')) {
      localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true }));
    }
    localStorage.setItem('room-escape-save', JSON.stringify({
      version: 1, currentLevel: 3, completed: [1, 2], attempts: {},
    }));
  });
  await page.goto('/');
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('button')).toHaveCount(6);
  const sizes = isMobile
    ? [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 440, height: 956 }, { width: 568, height: 320 }, { width: 844, height: 390 }]
    : [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }, { width: 1280, height: 600 }];

  for (const language of ['en', 'my']) {
    await page.evaluate((language) => {
      localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true, language }));
    }, language);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle('ROOM ZERO');
    await expect(page.getByRole('heading', { name: 'ROOM ZERO', exact: true })).toBeVisible();
    for (const viewport of sizes) {
      await page.setViewportSize(viewport);
      await expect.poll(() => nav.evaluate((element) => {
        const page = document.scrollingElement!;
        const title = document.querySelector('.menu-hero h1')!;
        const [room, zero] = Array.from(title.querySelectorAll('span'));
        const roomBounds = room.getBoundingClientRect();
        const zeroBounds = zero.getBoundingClientRect();
        const controls = [...element.querySelectorAll('button'), document.querySelector('.menu-sound')!, document.querySelector('.cinema-footer')!, title];
        return {
          contentsFit: page.scrollHeight === page.clientHeight && page.scrollWidth === page.clientWidth,
          horizontalTitle: roomBounds.right <= zeroBounds.left && zeroBounds.top < roomBounds.bottom &&
            roomBounds.top < zeroBounds.bottom,
          roomIsLarger: parseFloat(getComputedStyle(room).fontSize) > parseFloat(getComputedStyle(zero).fontSize),
          controlsFit: controls.every((control) => {
            const { top, right, bottom, left } = control.getBoundingClientRect();
            return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth;
          }),
        };
      }), { message: `${language} menu at ${viewport.width}×${viewport.height}` }).toEqual({
        contentsFit: true, horizontalTitle: true, roomIsLarger: true, controlsFit: true,
      });
    }
  }
});

test('the corridor plays on confirmed entry and Continue keeps the saved attempt', async ({ page, isMobile }) => {
  test.setTimeout(70_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    localStorage.setItem('room-escape-settings', JSON.stringify({ quality: 'low', muted: true }));
    localStorage.setItem('room-escape-save', JSON.stringify({
      version: 1, currentLevel: 1, completed: [],
      attempts: { 1: { flags: ['key'], items: ['key'], elapsed: 9, hints: {}, hint: null, entry: [], circuits: {} } },
    }));
    const observe = () => {
      const observer = new MutationObserver((records) => {
        if (records.some((record) => record.type === 'attributes' && (record.target as Element).getAttribute('data-launching') === 'true')) {
          document.documentElement.dataset.corridorStarted = String(document.querySelectorAll('canvas[data-scene="corridor"]').length);
        }
      });
      observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-launching'] });
    };
    document.addEventListener('DOMContentLoaded', observe, { once: true });
  });
  const activate = (button: Locator) => isMobile ? button.tap() : button.click();
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main Menu' });
  const resume = menu.getByRole('button', { name: /^Continue/ });
  await expect(resume).toHaveClass(/menu-primary/);
  await expect(page.locator('canvas[data-scene="corridor"]')).toHaveCount(1);
  await activate(menu.getByRole('button', { name: 'New Game', exact: true }));
  await expect(page.getByRole('dialog')).toContainText('Starting fresh?');
  await expect(page.locator('html')).not.toHaveAttribute('data-corridor-started');
  await activate(page.getByRole('button', { name: 'Cancel', exact: true }));
  await activate(resume);
  await expect(page.locator('html')).toHaveAttribute('data-corridor-started', '1');
  await expect(page.getByRole('button', { name: 'Inspect Brass key', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('canvas[data-scene="corridor"]')).toHaveCount(0);
});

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

