import { expect, test, type Locator } from '@playwright/test';
import { neighbor, ports, readCircuit, rotateTile } from '../src/features/escape/puzzles/circuit';
import { labCircuit, laboratory } from '../src/features/escape/levels/level-03/laboratory';

test('the laboratory circuit and code each have exactly one solution', () => {
  const chosen: number[] = [];
  let solutions = 0;

  function solve(index: number) {
    if (index === labCircuit.tiles.length) {
      if (readCircuit(labCircuit, chosen).solved) solutions++;
      return;
    }

    const checked = new Set<number>();
    for (let turns = 0; turns < 4; turns++) {
      const mask = rotateTile(labCircuit.tiles[index], turns);
      if (checked.has(mask)) continue;
      checked.add(mask);
      const invalid = ports.some((port) => {
        const next = neighbor(labCircuit.size, index, port);
        const hasPort = Boolean(mask & port.bit);
        if (next === -1) {
          const source = index === labCircuit.source.tile && port.bit === labCircuit.source.port;
          const terminal = index === labCircuit.terminal.tile && port.bit === labCircuit.terminal.port;
          return hasPort !== (source || terminal);
        }
        return next < index && hasPort !== Boolean(rotateTile(labCircuit.tiles[next], chosen[next]) & port.opposite);
      });
      if (invalid) continue;
      chosen[index] = turns;
      solve(index + 1);
    }
  }

  solve(0);
  expect(readCircuit(labCircuit, []).solved).toBe(false);
  expect(solutions).toBe(1);

  const trials = laboratory.items.flatMap((item) => item.note ? [item.note] : []);
  expect(trials).toHaveLength(5);
  const matches: string[] = [];
  for (let candidate = 0; candidate < 10000; candidate++) {
    const digits = String(candidate).padStart(4, '0');
    if (new Set(digits).size !== 4) continue;
    if (trials.every(({ digits: guess, present, exact }) =>
      [...guess].filter((digit) => digits.includes(digit)).length === present &&
      [...guess].filter((digit, position) => digits[position] === digit).length === exact
    )) matches.push(digits);
  }
  expect(matches).toEqual(['5269']);
  expect(laboratory.objects.find((object) => object.id === 'vault-panel')?.keypad?.solution).toBe(matches[0]);
});

test('unlock, resume, solve, and restart the secret laboratory', async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('room-escape-save')) localStorage.setItem('room-escape-completions', '[1]');
    localStorage.setItem('room-escape-settings', JSON.stringify({ muted: true }));
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const dialogButton = (name: string) => dialog.getByRole('button', { name, exact: true });
  const close = () => activate(dialogButton('Close inspection'));
  const inspect = (name: string) => activate(button('Inspect ' + name));
  const progress = page.getByRole('progressbar', { name: 'Objectives completed' });
  const tile = (index: number) => dialog.locator('[data-tile="' + index + '"]');
  const start = () => activate(dialogButton('Start Game'));
  const resume = () => activate(page.getByRole('button', { name: /^Continue.*The Secret Laboratory/ }));

  await page.goto('/');
  await activate(button('Select Level'));
  await expect(button('Complete Level 2 to unlock')).toBeDisabled();
  await expect(button('Complete Level 3 to unlock')).toBeDisabled();
  await activate(button('Play Level 2'));
  await start();
  for (const name of ['Archive shelves', 'Storage cabinets', 'Archivist’s desk']) {
    await inspect(name);
    await close();
  }
  await inspect('Maintenance crate');
  await activate(dialogButton('Take fuse'));
  await inspect('Electrical panel');
  await activate(dialogButton('Install fuse'));
  await inspect('Exit control panel');
  for (const symbol of ['Triangle', 'Circle', 'Star', 'Square']) await activate(dialogButton(symbol));
  await activate(dialogButton('Submit sequence'));
  await activate(dialogButton('Play Level 3'));
  await start();
  await expect(progress).toHaveAttribute('value', '0');
  await expect(page.locator('.room-canvas')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  await inspect('Vault keypad');
  await expect(dialog.getByText('Offline. Route power at the circuit panel.')).toBeVisible();
  await close();
  await inspect('Steel vault');
  await expect(dialogButton('Take exit key')).toBeDisabled();
  await close();
  await inspect('Laboratory exit');
  await expect(dialogButton('Unlock the exit')).toBeDisabled();
  await close();

  await activate(button('Open journal'));
  await expect(dialog.getByText(/Undiscovered note/)).toHaveCount(5);
  await close();
  await inspect('Research bench');
  await expect(dialog.getByText('1234')).toBeVisible();
  await close();
  await inspect('Sample lockers');
  await expect(dialog.getByText('9831')).toBeVisible();
  await close();
  await inspect('Circuit panel');
  await expect(dialog.getByRole('button', { name: /^Tile / })).toHaveCount(16);
  const before = await tile(0).getAttribute('aria-label');
  if (isMobile) await activate(tile(0));
  else await tile(0).press('Space');
  await expect(tile(0)).not.toHaveAttribute('aria-label', before!);
  const partial = (await tile(0).getAttribute('aria-label'))!;
  await close();

  await page.reload();
  await resume();
  await activate(button('Open journal'));
  await expect(dialog.getByText('1234')).toBeVisible();
  await expect(dialog.getByText('9831')).toBeVisible();
  await expect(dialog.getByText(/Undiscovered note/)).toHaveCount(3);
  await close();
  await inspect('Circuit panel');
  await expect(tile(0)).toHaveAttribute('aria-label', partial);
  const turns = [2, 0, 2, 3, 2, 1, 1, 1, 0, 2, 1, 3, 2, 0, 1, 1];
  for (const [index, count] of turns.entries()) {
    for (let step = 0; step < count; step++) await activate(tile(index));
  }
  await expect(dialog.getByRole('status')).toHaveText('Circuit complete. Vault keypad powered.');
  await expect(dialog.locator('[data-live="true"]')).toHaveCount(16);
  await close();
  await expect(progress).toHaveAttribute('value', '1');

  for (const [object, guess] of [['Diagnostic monitors', '5678'], ['Research whiteboard', '2409'], ['Instrument cart', '6532']]) {
    await inspect(object);
    await expect(dialog.getByText(guess)).toBeVisible();
    await close();
  }
  await expect(progress).toHaveAttribute('value', '2');
  await activate(button('Open journal'));
  for (const guess of ['1234', '9831', '5678', '2409', '6532']) await expect(dialog.getByRole('cell', { name: guess })).toBeVisible();
  await close();

  await activate(button('Reveal hint'));
  await activate(button('Next hint'));
  await expect(page.getByText(/5269/)).toHaveCount(0);
  await activate(button('Reveal final hint'));
  await expect(page.getByText('The vault code is 5269.')).toBeVisible();

  await inspect('Vault keypad');
  for (const digit of '5296') await activate(dialogButton(digit));
  await activate(dialogButton('Submit code'));
  await expect(dialog.getByRole('status')).toHaveText('Incorrect code. Try again.');
  await expect(progress).toHaveAttribute('value', '2');
  if (isMobile) {
    for (const digit of '5269') await activate(dialogButton(digit));
    await activate(dialogButton('Submit code'));
  } else {
    await dialog.getByLabel('Code input', { exact: true }).focus();
    await page.keyboard.type('5269');
    await page.keyboard.press('Enter');
  }
  await expect(dialog).not.toBeVisible();
  await expect(progress).toHaveAttribute('value', '3');
  await inspect('Steel vault');
  await expect(dialog.getByText(/The vault is open/)).toBeVisible();
  await activate(dialogButton('Take exit key'));
  await expect(button('Inspect Laboratory exit key')).toBeVisible();

  await page.reload();
  await resume();
  await expect(progress).toHaveAttribute('value', '4');
  await expect(button('Inspect Laboratory exit key')).toBeVisible();
  await inspect('Laboratory exit');
  await activate(dialogButton('Unlock the exit'));
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  await expect(dialogButton('Play Level 4')).toBeEnabled();
  await expect(progress).toHaveAttribute('value', '5');
  await activate(dialogButton('Play again'));
  await expect(progress).toHaveAttribute('value', '0');
  await expect(button('Inspect Laboratory exit key')).toHaveCount(0);
  await inspect('Vault keypad');
  await expect(dialog.getByText('Offline. Route power at the circuit panel.')).toBeVisible();
  await close();
  await activate(button('Open journal'));
  await expect(dialog.getByText(/Undiscovered note/)).toHaveCount(5);
  expect(errors).toEqual([]);
});
