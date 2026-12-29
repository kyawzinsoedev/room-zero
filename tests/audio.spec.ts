import { expect, test, type Locator } from '@playwright/test';

type Playback = { loop: boolean; start: number; stop?: number; duration: number; peak: number };
type AudioProbe = { contexts: number; state: string; gain: number; playback: Playback[] };
declare global {
  interface Window { readRoomAudio: () => AudioProbe }
}

test('gesture, saved controls, room loops, and puzzle audio use real Web Audio', async ({ page, isMobile }) => {
  test.setTimeout(110_000);
  await page.addInitScript(() => {
    const NativeContext = window.AudioContext;
    const playback: Playback[] = [];
    let contexts = 0;
    let context: AudioContext | undefined;
    let master: GainNode | undefined;
    let gainTarget: number | undefined;

    class ObservedContext extends NativeContext {
      constructor() {
        super();
        contexts++;
        context = this;
      }
      createGain() {
        const gain = super.createGain();
        if (!master) {
          master = gain;
          const setTarget = gain.gain.setTargetAtTime.bind(gain.gain);
          gain.gain.setTargetAtTime = (target, time, constant) => {
            gainTarget = target;
            return setTarget(target, time, constant);
          };
        }
        return gain;
      }
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        const stop = node.stop.bind(node);
        let event: Playback | undefined;
        node.start = (at = 0) => {
          const buffer = node.buffer!;
          let peak = 0;
          for (const sample of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(sample));
          event = { loop: node.loop, start: at, duration: buffer.duration, peak };
          playback.push(event);
          start(at);
        };
        node.stop = (at = 0) => {
          if (event) event.stop = at || this.currentTime;
          stop(at);
        };
        return node;
      }
    }
    window.AudioContext = ObservedContext;
    window.readRoomAudio = () => ({ contexts, playback, state: context?.state ?? 'uninitialized', gain: gainTarget ?? master?.gain.value ?? -1 });
  });

  const probe = () => page.evaluate(() => window.readRoomAudio());
  const cues = async () => (await probe()).playback.filter((event) => !event.loop);
  const loops = async () => (await probe()).playback.filter((event) => event.loop);
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const dialogButton = (name: string) => dialog.getByRole('button', { name, exact: true });
  const close = () => activate(dialogButton('Close inspection'));
  const inspect = (name: string) => activate(button('Inspect ' + name));
  const duration = async (action: () => Promise<unknown>, expected: number) => {
    const before = (await cues()).length;
    await action();
    const recorded = (await cues()).slice(before);
    expect(recorded).toHaveLength(1);
    expect(recorded[0].duration).toBeCloseTo(expected, 3);
    expect(recorded[0].peak).toBeGreaterThan(.02);
  };

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ROOM ZERO', exact: true })).toBeVisible();
  expect(await probe()).toEqual({ contexts: 0, state: 'uninitialized', gain: -1, playback: [] });
  await duration(() => isMobile ? activate(button('Settings')) : button('Settings').press('Enter'), .038);
  await expect.poll(async () => (await probe()).state).toBe('running');
  expect((await probe()).contexts).toBe(1);

  const volume = page.getByRole('slider', { name: 'Sound volume' });
  const volumeControls = page.locator('.volume-control');
  await volume.fill('25');
  await expect.poll(async () => (await probe()).gain).toBeCloseTo(.25, 2);
  await duration(() => activate(button('Preview sound')), .178);
  await activate(volumeControls.getByRole('button', { name: 'Mute', exact: true }));
  await expect.poll(async () => (await probe()).gain).toBeCloseTo(0, 2);
  const mutedCount = (await cues()).length;
  await activate(button('Back to Main Menu'));
  expect(await cues()).toHaveLength(mutedCount);

  await page.reload();
  expect((await probe()).contexts).toBe(0);
  await activate(button('Settings'));
  await expect(volume).toHaveValue('25');
  await expect(volumeControls.getByRole('button', { name: 'Unmute' })).toBeVisible();
  await expect(button('Preview sound')).toBeDisabled();
  expect(await cues()).toHaveLength(0);
  await activate(volumeControls.getByRole('button', { name: 'Unmute' }));
  await expect.poll(async () => (await probe()).gain).toBeCloseTo(.25, 2);
  await activate(button('Back to Main Menu'));

  await activate(button('New Game'));
  expect(await loops()).toHaveLength(0);
  await duration(() => activate(dialogButton('Start Game')), 2.55);
  await expect.poll(async () => (await loops()).length).toBe(1);
  expect((await loops())[0].duration).toBe(8);
  expect((await loops())[0].peak).toBeGreaterThan(.01);

  await activate(button('Switch to Immersive View'));
  await activate(button('Switch to Classic View'));
  expect((await cues()).filter(({ duration }) => Math.abs(duration - 2.55) < .01)).toHaveLength(1);

  await activate(button('Pause game'));
  await expect.poll(async () => (await loops())[0].stop).toBeDefined();
  await activate(dialogButton('Resume'));
  await expect.poll(async () => (await loops()).length).toBe(2);
  expect((await cues()).filter(({ duration }) => Math.abs(duration - 2.55) < .01)).toHaveLength(1);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await loops())[1].stop).toBeDefined();
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await loops()).length).toBe(3);

  await inspect('Persian rug');
  await duration(() => activate(dialogButton('Take brass key')), .197);
  await inspect('Desk drawer');
  await duration(() => activate(dialogButton('Unlock with brass key')), .479);
  await close();
  for (const target of ['Wall clock', 'Bookshelf', 'Wall pictures']) {
    await inspect(target);
    await close();
  }
  await inspect('Door keypad');
  const digit = (value: string) => isMobile ? activate(dialogButton(value)) : page.keyboard.press(value);
  await duration(() => digit('1'), .065);
  await digit('1');
  await digit('1');
  await duration(() => activate(dialogButton('Submit code')), .28);
  await expect(dialog.getByRole('status')).toHaveText('Incorrect code. Try again.');
  if (!isMobile) await dialog.getByLabel('Code input', { exact: true }).focus();
  for (const value of '835') await digit(value);
  const beforeVictory = (await cues()).length;
  await activate(dialogButton('Submit code'));
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  const victory = (await cues()).slice(beforeVictory);
  expect(victory.map(({ duration }) => Math.round(duration * 1000))).toEqual([178, 802, 490]);
  expect(victory[0].start).toBeLessThan(victory[1].start);
  expect(victory[1].start).toBeLessThan(victory[2].start);
  await expect.poll(async () => (await loops())[2].stop).toBeDefined();

  await activate(dialogButton('Play Level 2'));
  await activate(dialogButton('Start Game'));
  await expect.poll(async () => (await loops()).length).toBe(4);
  expect((await loops())[3].duration).toBe(9);
  await inspect('Maintenance crate');
  await duration(() => activate(dialogButton('Take fuse')), .189);
  await inspect('Electrical panel');
  await duration(() => activate(dialogButton('Install fuse')), .189);
  await inspect('Exit control panel');
  await duration(() => activate(dialogButton('Circle')), .065);
  await close();
  await activate(button('Pause game'));
  await activate(dialogButton('Return to Main Menu'));
  await expect(page.getByRole('button', { name: /^Continue.*The Forgotten Archive/ })).toBeEnabled();
  await activate(page.getByRole('button', { name: /^Continue.*The Forgotten Archive/ }));
  await expect.poll(async () => (await loops()).length).toBe(5);
  for (const target of ['Archivist’s desk', 'Archive shelves', 'Storage cabinets']) {
    await inspect(target);
    await close();
  }
  await inspect('Exit control panel');
  await expect(dialogButton('Circle')).toHaveAttribute('aria-pressed', 'true');
  for (const symbol of ['Square', 'Triangle', 'Star']) await activate(dialogButton(symbol));
  await duration(() => activate(dialogButton('Submit sequence')), .28);
  for (const symbol of ['Triangle', 'Circle', 'Star', 'Square']) await activate(dialogButton(symbol));
  const beforeArchiveVictory = (await cues()).length;
  await activate(dialogButton('Submit sequence'));
  await expect(dialog.getByRole('heading', { name: 'You escaped!' })).toBeVisible();
  const archiveVictory = (await cues()).slice(beforeArchiveVictory);
  expect(archiveVictory.map(({ duration }) => Math.round(duration * 1000))).toEqual([178, 896, 490]);
  await expect.poll(async () => (await loops())[4].stop).toBeDefined();

  const recordings = await loops();
  expect(recordings.every((recording) => recording.stop !== undefined)).toBe(true);
  for (let i = 1; i < recordings.length; i++) {
    expect(recordings[i].start).toBeGreaterThanOrEqual(recordings[i - 1].stop!);
  }
  expect((await probe()).contexts).toBe(1);

});

