import { expect, test, type Locator } from '@playwright/test';
import { aligned, compassMatches, glyphs, loadMirrorProgress, mirrorDegrees, mirrors, reflectionMatches, shadowsMatch, type Glyph } from '../src/features/escape/levels/level-04/mechanics';

test.describe.configure({ timeout: 210_000 });

function permutations(values: readonly Glyph[]): Glyph[][] {
  if (!values.length) return [[]];
  return values.flatMap((glyph) => permutations(values.filter((value) => value !== glyph)).map((rest) => [glyph, ...rest]));
}

test('mirror bearings, shadow alignments and both arrangements have unique solutions', () => {
  const bearings = mirrors.map((_, index) => mirrorDegrees.flatMap((_, position) => aligned(index, position) ? [position] : []));
  expect(bearings).toEqual([[3], [6], [4]]);

  const orders = permutations(glyphs).filter(reflectionMatches);
  expect(orders).toEqual([['Crown', 'Wave', 'Eye', 'Flame']]);
  expect(permutations(glyphs).filter((slots) => compassMatches(orders[0], slots))).toEqual([['Crown', 'Flame', 'Eye', 'Wave']]);

  const matching: number[][] = [];
  for (let a = 0; a < 8; a++) {
    for (let b = 0; b < 8; b++) {
      for (let c = 0; c < 8; c++) {
        if (shadowsMatch([a, b, c])) matching.push([a, b, c]);
      }
    }
  }
  expect(matching).toEqual([[3, 5, 1]]);
  expect(loadMirrorProgress({ angles: [3, '6', 500], compass: ['Eye', 'Eye', 'Wave'] })).toMatchObject({
    angles: [3, 4, 5], compass: ['Eye', '', 'Wave', ''],
  });
});

test('explore both mirror chambers, save and resume, escape and replay', async ({ page, isMobile }) => {
  await page.addInitScript((mobile) => {
    if (localStorage.getItem('room-escape-save')) return;
    localStorage.setItem('room-escape-save', JSON.stringify({
      version: 1, completed: [1, 2, 3], currentLevel: 3,
      attempts: { 3: { flags: ['research-bench'], items: [], elapsed: 90, hints: {}, hint: null, entry: ['5'], circuits: {} } },
    }));
    localStorage.setItem('room-escape-settings', JSON.stringify({ muted: true, quality: mobile ? 'low' : 'medium' }));
  }, isMobile);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const click = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const action = (name: string) => dialog.getByRole('button', { name, exact: true });
  const close = () => click(action('Close inspection'));
  const inspect = (name: string) => click(button('Inspect ' + name));
  const room = (name: string) => page.getByRole('region', { name: 'Interactive room: ' + name });
  const progress = page.getByRole('progressbar', { name: 'Objectives completed' });

  async function place(labels: string[], arranged: readonly Glyph[]) {
    for (const [index, label] of labels.entries()) {
      await click(action('Select ' + arranged[index]));
      await click(action(label + ' socket'));
    }
  }
  async function collectRecord(name: string) {
    await inspect(name);
    await close();
  }

  await page.goto('/');
  await click(button('Select Level'));
  await click(button('Play Level 4'));
  await click(action('Start Game'));
  await expect(room('Hall of Glass')).toBeVisible();
  await expect(page.locator('.room-canvas')).toHaveAttribute('data-quality', isMobile ? 'low' : 'medium');
  await expect(button('Inspect Concealed doorway')).toHaveCount(0);
  await click(button('Reveal hint'));
  await click(button('Next hint'));
  await expect(page.getByText(/look for the angle midway/)).toBeVisible();

  await inspect('Brass mirror');
  await expect(dialog.getByText(/Find the lamp survey/)).toBeVisible();
  await expect(action('Record reflection')).toHaveCount(0);
  await close();
  await inspect('Reflection frieze');
  await expect(dialog.getByText('Record all three reflected inscriptions first.')).toBeVisible();
  await close();
  await inspect('Projection wall');
  await expect(dialog.getByText(/The spotlight is off/)).toBeVisible();
  await close();

  await collectRecord('Survey lectern');
  await collectRecord('Brass floor markers');
  for (const [name, inscription, direction, count] of [
    ['Brass mirror', 'The crown comes immediately before the wave.', 'left', 1],
    ['Silver mirror', 'The eye comes after the wave.', 'right', 2],
    ['Onyx mirror', 'The flame comes last.', 'left', 1],
  ] as const) {
    await inspect(name);
    await expect(dialog.getByText('The reflected beam misses the viewing mark.')).toBeVisible();
    for (let turn = 0; turn < count; turn++) await click(action('Turn mirror ' + direction));
    await expect(dialog.getByText(inscription)).toBeVisible();
    await click(action('Record reflection'));
    await close();
  }
  await expect(progress).toHaveAttribute('value', '1');

  await inspect('Reflection frieze');
  const sockets = ['First', 'Second', 'Third', 'Fourth'];
  await place(sockets, ['Eye', 'Crown', 'Wave', 'Flame']);
  await click(action('Set reflection order'));
  await expect(dialog.getByText(/inscriptions do not support/)).toBeVisible();
  await expect(dialog.getByText('Spotlight instructions')).toHaveCount(0);
  await place(sockets, glyphs);
  await click(action('Set reflection order'));
  await expect(dialog.getByText('Spotlight instructions')).toBeVisible();
  await close();
  await expect(button('Inspect Concealed doorway')).toHaveCount(0);

  await inspect('Projection wall');
  await click(action('Test silhouettes'));
  await expect(dialog.getByText(/shadows still cross/)).toBeVisible();
  for (let turn = 0; turn < 3; turn++) {
    await click(action('Turn Split spear right'));
    await click(action('Turn Bent hook left'));
  }
  await click(action('Turn Broken wing right'));
  await click(action('Test silhouettes'));
  await expect(dialog).not.toBeVisible();
  await expect(progress).toHaveAttribute('value', '3');

  if (isMobile) await inspect('Concealed doorway');
  else await button('Inspect Concealed doorway').press('Enter');
  await expect(room('Inner chamber')).toBeVisible();
  await inspect('Compass table');
  await expect(action('Turn the compass')).toBeDisabled();
  await close();
  await collectRecord('Compass tablet');
  await inspect('Wave pedestal');
  await click(action('Take wave medallion'));
  await inspect('Flame pedestal');
  await click(action('Take flame medallion'));
  await inspect('Hall doorway');
  await expect(room('Hall of Glass')).toBeVisible();
  await collectRecord('Compass foil');
  await inspect('Crown pedestal');
  await click(action('Take crown medallion'));
  await inspect('Eye pedestal');
  await click(action('Take eye medallion'));
  for (const item of ['Eye medallion', 'Wave medallion', 'Flame medallion', 'Crown medallion', 'Compass tablet', 'Compass foil']) {
    await expect(page.locator('aside').getByRole('button', { name: 'Inspect ' + item, exact: true })).toBeVisible();
  }
  await expect(progress).toHaveAttribute('value', '4');
  await inspect('Concealed doorway');

  await inspect('Compass table');
  const compass = ['North', 'East', 'South', 'West'];
  await place(compass, glyphs);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await click(action('Turn the compass'));
  await expect(dialog.getByText(/do not agree with both compass records/)).toBeVisible();

  await page.reload();
  await click(page.getByRole('button', { name: /^Continue.*The Mirror Chamber/ }));
  await expect(room('Inner chamber')).toBeVisible();
  await expect(progress).toHaveAttribute('value', '4');
  await inspect('Compass table');
  await expect(action('East socket')).toHaveAttribute('aria-description', 'Wave');
  await place(compass, ['Crown', 'Flame', 'Eye', 'Wave']);
  await click(action('Turn the compass'));
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  await expect(progress).toHaveAttribute('value', '5');
  expect(await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('room-escape-save')!);
    return { completed: save.completed, previous: save.attempts[3].entry, current: save.attempts[4] };
  })).toEqual({ completed: [1, 2, 3, 4], previous: ['5'], current: undefined });

  await click(action('Play again'));
  await expect(room('Hall of Glass')).toBeVisible();
  await expect(progress).toHaveAttribute('value', '0');
  await expect(button('Inspect Concealed doorway')).toHaveCount(0);
  await inspect('Silver mirror');
  await expect(dialog.getByLabel('Mirror bearing')).toHaveText('0°');
  expect(errors).toEqual([]);
});

test('optics and object controls remain readable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, options?: unknown) {
      return type.startsWith('webgl') || type === 'experimental-webgl' ? null : Reflect.apply(getContext, this, [type, options]);
    } as typeof getContext;
    localStorage.setItem('room-escape-save', JSON.stringify({ version: 1, completed: [1, 2, 3], currentLevel: 3, attempts: {} }));
  });
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Select Level').click();
  await button('Play Level 4').click();
  await button('Start Game').click();
  await expect(page.getByText('3D is unavailable. Select an object to continue.')).toBeVisible();
  for (const name of ['Survey lectern', 'Brass floor markers']) {
    await button('Inspect ' + name).click();
    await button('Close inspection').click();
  }
  await button('Inspect Brass mirror').click();
  await button('Turn mirror left').press('Space');
  await expect(page.getByText('The crown comes immediately before the wave.')).toBeVisible();
  await button('Record reflection').click();
  await expect(button('Reflection recorded')).toBeDisabled();
});
