import { expect, test, type Locator } from '@playwright/test';
import { freshCase, minutes, solvedCase } from '../src/features/detective/schema';
import { silentBroadcast as file } from '../src/features/detective/cases/case-02/silentBroadcast';

const support = ['sensor', 'playback', 'studio-cctv', 'departure', 'access', 'card', 'photo', 'transcript', 'min-live'];

test('the documented timeline leaves one suspect and one complete accusation', () => {
  const event = (id: string) => file.timeline.events!.find((record) => record.id === id)!;
  const removed = event('removal').start;
  const during = (id: string) => {
    const range = event(id);
    return minutes(range.start) <= minutes(removed) && minutes(removed) <= minutes(range.end ?? range.start);
  };
  expect(during('visit')).toBe(true);
  expect(during('automatic')).toBe(true);
  expect(during('desk')).toBe(true);
  expect(minutes(event('departure').start)).toBeLessThan(minutes(removed));

  // The authenticated credential roster admits two people. Continuous CCTV eliminates one.
  const credentialHolders = ['min', 'aye'];
  const witnessedAtDesk = ['aye', 'thura'];
  expect(credentialHolders.filter((id) => !during('desk') || !witnessedAtDesk.includes(id))).toEqual(['min']);

  const matches = [];
  for (const suspect of file.suspects) for (let minute = 40; minute <= 50; minute++) {
    for (const alibi of file.findings![0].options) for (const plant of file.findings![1].options) for (const motive of file.findings![2].options) {
      const attempt = {
        ...freshCase(file), found: support, support, suspect: suspect.id, time: '20:' + minute,
        findings: { alibi: alibi.id, plant: plant.id, motive: motive.id },
      };
      if (solvedCase(file, attempt)) matches.push(attempt);
    }
  }
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({ suspect: 'min', time: removed, findings: { alibi: 'automatic', plant: 'planted', motive: 'contest' } });
  expect(solvedCase(file, { ...matches[0], support: support.slice(0, -1) })).toBe(false);
});

test('investigate both rooms, interview four suspects, resume, and close Case 02', async ({ page, isMobile }) => {
  test.setTimeout(165_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('room-escape-detective')) {
      localStorage.setItem('room-escape-detective', JSON.stringify({
        version: 1, currentCase: 'missing-diamond', completed: ['missing-diamond'],
        attempts: { 'missing-diamond': { found: ['clock'], time: '21:16', suspect: '', support: [] } },
      }));
    }
    if (!localStorage.getItem('room-escape-save')) {
      localStorage.setItem('room-escape-save', JSON.stringify({
        version: 1, currentLevel: 2, completed: [1], attempts: {},
      }));
    }
    localStorage.setItem('room-escape-settings', JSON.stringify({ muted: true, quality: 'low', hints: true }));
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const dialogButton = (name: string) => dialog.getByRole('button', { name, exact: true });
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const close = () => activate(dialogButton('Close inspection'));
  const inspect = (name: string) => activate(button('Inspect ' + name));
  const ask = (prompt: string) => activate(dialogButton(prompt));
  const time = () => dialog.getByLabel('Theft time', { exact: true });
  const resume = () => activate(page.getByRole('button', { name: /^Continue.*The Silent Broadcast/ }));

  await page.goto('/');
  await activate(button('Game Modes'));
  await activate(button('Detective'));
  const card = page.locator('.case-card').filter({ hasText: 'The Silent Broadcast' });
  await activate(card.getByRole('button', { name: 'Open case' }));
  await activate(dialogButton('Begin investigation'));
  await expect(page.getByRole('region', { name: 'Interactive room: Broadcast Studio' })).toBeVisible();
  await expect(page.locator('.room-canvas')).toBeVisible();
  await activate(button('Reveal hint'));
  await expect(page.getByText(/Start with a fixed event/)).toBeVisible();

  await inspect('Min');
  await expect(dialog.getByText('Radio presenter')).toBeVisible();
  await expect(dialogButton('What does the playback log tell you?')).toBeDisabled();
  await expect(dialog.locator('.suspect-canvas')).toBeVisible();
  await ask('Where were you during the broadcast?');
  await expect(dialog.getByText(/I was presenting live from 20:40 to 20:50/)).toBeVisible();
  await close();
  await inspect('Aye');
  await ask('Where were you during the broadcast?');
  await expect(dialog.getByText(/I was at the mixing desk with Thura/)).toBeVisible();
  await expect(dialogButton('Who can use that archive credential?')).toBeDisabled();
  await close();
  for (const [object, clue] of [
    ['Schedule board', /listed for 20:40–20:50/],
    ['Broadcast monitor', /recorded at 19:10/],
    ['Studio CCTV records', /Aye and Thura together/],
    ['Lobby records', /Su signed out and crossed the lobby exit at 20:41/],
  ] as const) {
    await inspect(object);
    await expect(dialog.getByText(clue)).toBeVisible();
    await close();
  }
  await inspect('Min');
  await ask('What does the playback log tell you?');
  await expect(dialog.getByText(/I can see the automation entry/)).toBeVisible();
  await close();

  if (isMobile) await inspect('Door to Recording Archive');
  else await button('Inspect Door to Recording Archive').press('Enter');
  await expect(page.getByRole('region', { name: 'Interactive room: Recording Archive' })).toBeVisible();
  await expect(page.locator('.room-canvas')).toHaveCount(1);
  await inspect('Thura');
  await expect(dialogButton('Can your ID open the archive?')).toBeDisabled();
  await ask('Where were you during the broadcast?');
  await expect(dialog.getByText(/I stayed at the mixing desk with Aye/)).toBeVisible();
  await close();
  await inspect('Su');
  await ask('When did you leave the station?');
  await expect(dialog.getByText(/I signed out and left through the lobby at 20:41/)).toBeVisible();
  await ask('Why are you back at the station?');
  await expect(dialog.getByText(/I came back later/)).toBeVisible();
  await close();

  for (const [object, clue] of [
    ['Recording terminal', /removal at exactly 20:46/],
    ['Archive access log', /only visit began at 20:45 and ended at 20:48/],
    ['Evidence cabinet', /ID was found beside the empty recording cabinet/],
    ['Security photographs', /where the ID was later recovered, is clear/],
    ['Backup transcript', /changing the station’s listener contest results/],
  ] as const) {
    await inspect(object);
    await expect(dialog.getByText(clue)).toBeVisible();
    await close();
  }
  await inspect('Thura');
  await ask('Can your ID open the archive?');
  await expect(dialog.getByText(/It cannot open the recording archive/)).toBeVisible();
  await close();
  await activate(button('Evidence Board'));
  for (const name of ['Physical evidence', 'Documents', 'Timeline', 'Statements']) {
    await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await expect(dialog.getByRole('heading', { name: 'Min’s live-broadcast claim' })).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Thura’s ID card' })).toBeVisible();
  await close();

  await activate(button('Reconstruct timeline'));
  await expect(dialog.locator('.visit')).toHaveCount(8);
  await time().fill('20:46');
  await expect(dialog.locator('.visit-mark')).toHaveCount(8);
  await close();
  await page.reload();
  await resume();
  await expect(page.getByRole('region', { name: 'Interactive room: Recording Archive' })).toBeVisible();
  await expect(button('Inspect Studio playback log')).toBeVisible();
  await expect(page.getByText(/Start with a fixed event/)).toBeVisible();
  await activate(button('Next hint'));
  await expect(page.getByText(/verified location during the only visit/)).toBeVisible();
  await inspect('Door to Broadcast Studio');
  await inspect('Aye');
  await ask('Who can use that archive credential?');
  await expect(dialog.getByText(/only ones assigned that credential type/)).toBeVisible();
  await close();
  await activate(button('Make an accusation'));
  await expect(time()).toHaveValue('20:46');
  const suspect = dialog.getByLabel('Suspect', { exact: true });
  const submit = dialogButton('Submit accusation');
  const alibi = dialog.getByLabel('What makes the broadcast alibi false?', { exact: true });
  const plant = dialog.getByLabel('How did the ID card become evidence?', { exact: true });
  const motive = dialog.getByLabel('What was the motive?', { exact: true });
  await suspect.selectOption('min');
  await expect(submit).toBeDisabled();
  await alibi.selectOption('clock');
  await plant.selectOption('planted');
  await motive.selectOption('contest');
  const proof = ['Archive recording sensor', 'Studio playback log', 'Continuous studio CCTV', 'Guest departure record', 'Archive door record', 'Thura’s ID card', '20:40 cabinet photograph', 'Backup recording transcript', 'Min’s live-broadcast claim'];
  for (const name of proof) await activate(dialog.getByRole('checkbox', { name, exact: true }));
  await activate(submit);
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  await alibi.selectOption('automatic');
  await suspect.selectOption('thura');
  await activate(submit);
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  await suspect.selectOption('min');
  const cardProof = dialog.getByRole('checkbox', { name: 'Thura’s ID card', exact: true });
  await activate(cardProof);
  await activate(submit);
  await expect(dialog.getByRole('status')).toHaveText(/does not fit/);
  await activate(cardProof);
  await close();

  await page.reload();
  await resume();
  await activate(button('Make an accusation'));
  await expect(alibi).toHaveValue('automatic');
  await expect(cardProof).toBeChecked();
  await activate(submit);
  await expect(dialog.getByRole('heading', { name: 'Case closed' })).toBeVisible();
  await activate(dialogButton('Case Selection'));
  await expect(card.getByText('Completed', { exact: true })).toBeVisible();
  await activate(card.getByRole('button', { name: 'Replay case' }));
  await activate(dialogButton('Begin investigation'));
  await activate(button('Evidence Board'));
  await expect(dialog.getByText(/Inspect station objects/)).toBeVisible();
  await close();
  await activate(button('Cases'));
  await expect(card.getByText('Completed', { exact: true })).toBeVisible();
  const saves = await page.evaluate(() => ({
    rooms: JSON.parse(localStorage.getItem('room-escape-save')!),
    detective: JSON.parse(localStorage.getItem('room-escape-detective')!),
  }));
  expect(saves.rooms.completed).toEqual([1]);
  expect(saves.detective.completed).toEqual(['missing-diamond', 'silent-broadcast']);
  expect(saves.detective.attempts['missing-diamond']).toMatchObject({ found: ['clock'], time: '21:16' });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});
