import { useEntrySound } from '../../shared/hooks/useEntrySound';
import { GameLayout } from '../../layouts/GameLayout';
import { BottomSheet } from '../../shared/ui/BottomSheet';
import { PausePanel } from '../../shared/ui/PausePanel';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Clock3, Delete, DoorOpen, FileText, GalleryVerticalEnd, KeyRound, LayoutGrid, Lightbulb, LockKeyhole, RotateCcw, Zap } from 'lucide-react';
import { audio } from '../../engine/audio/audio';
import { useText } from '../../i18n/index';
import { InventoryPanel } from '../../shared/ui/InventoryPanel';
import { CircuitBoard } from './puzzles/CircuitBoard';
import { readCircuit, type CircuitSpec } from './puzzles/circuit';
import { Journal, ResearchNote } from './puzzles/Journal';
import { meets, type Inspectable, type Item } from './schema';
import type { MenuPage } from '../../layouts/MenuLayout';
import { Controls, SettingsPanel } from '../../shared/ui/SettingsPanel';
import { Modal } from '../../shared/ui/Modal';
import { GlyphArt, MirrorMechanism } from './levels/level-04/MirrorMechanism';
import { aligned, casters, freshMirror, glyphs, mirrors, raysRequired, type MirrorProgress } from './levels/level-04/mechanics';
import { SceneViewport } from '../../engine/scene/SceneViewport';
import { freshAttempt, type Attempt } from '../../storage/escapeSave';
import { type Settings } from '../../storage/settings';
import { bookColors, paintClock, paintPicture } from './levels/level-01/studyScene';
import type { RoomLevel } from './registry';
import { SymbolPanel } from './puzzles/SymbolPanel';
import './levels/level-03/laboratory.css';

type Overlay = { kind: 'object' | 'item'; id: string } | { kind: 'intro' | 'help' | 'restart' | 'victory' | 'pause' | 'settings' | 'journal' | 'inventory' };
const formatTime = (secs: number) => [Math.floor(secs / 60), secs % 60].map((part) => String(part).padStart(2, '0')).join(':');
function PaintedClue({ art }: { art: 'clock' | 'pictures' }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    if (art === 'clock') {
      paintClock(ctx, 512, 512);
    } else {
      paintPicture(ctx, 240, 512, 2);
      ctx.save();
      ctx.translate(272, 0);
      paintPicture(ctx, 240, 512, 3);
      ctx.restore();
    }
  }, [art]);
  return <canvas ref={canvas} width={512} height={512} className={'clue-canvas clue-' + art} aria-hidden="true" />;
}

function FuseIcon({ size }: { size: number }) {
  return <span className="fuse-icon" style={{ fontSize: size }} aria-hidden="true" />;
}

function ObjectArt({ art, revealed }: { art: Inspectable['art']; revealed: boolean }) {
  if (!art || art === 'keypad') return null;
  return (
    <div className={'inspection-art art-' + art} aria-hidden="true">
      {(art === 'clock' || art === 'pictures') && <PaintedClue art={art} />}
      {art === 'rug' && <div className="rug-detail">{!revealed && <KeyRound size={38} />}</div>}
      {art === 'drawer' && <div className="drawer-detail"><span />{revealed ? <FileText size={19} /> : <LockKeyhole size={16} />}</div>}
      {art === 'fuse' && <div className="maintenance-detail">{!revealed && <FuseIcon size={55} />}</div>}
      {art === 'breaker' && <div className={revealed ? 'breaker-detail powered' : 'breaker-detail'}><Zap size={25} /><span /></div>}
      {art === 'books' && <div className="book-detail">{bookColors.map((color, index) => <span key={index} style={{ background: color, height: 52 + index * 13 % 35 }} />)}</div>}
    </div>
  );
}

function Keypad({ puzzle, flags, input, onInput, onEscape }: {
  puzzle: NonNullable<Inspectable['keypad']>; flags: ReadonlySet<string>; input: string[];
  onInput: (entry: string[]) => void; onEscape: () => void;
}) {
  const t = useText();
  const code = input.join('');
  const [feedback, setFeedback] = useState('');
  const size = puzzle.solution.length;
  function handle(key: string) {
    if (key === 'Enter') {
      if (code.length !== size) {
        setFeedback('Enter all {size} digits.');
        audio.play('incorrect');
      } else if (code !== puzzle.solution) {
        setFeedback('Incorrect code. Try again.');
        onInput([]);
        audio.play('incorrect');
      } else if (!meets(flags, puzzle.requires)) {
        setFeedback(puzzle.solvedFlag ? 'Collect all five research notes before confirming.' : 'The lock stays shut. Finish investigating the study first.');
        onInput([]);
        audio.play('incorrect');
      } else {
        onEscape();
      }
    } else if (key === 'Backspace' && input.length) {
      audio.play('keypad');
      onInput(input.slice(0, -1));
      setFeedback('');
    } else if (/^[0-9]$/.test(key) && input.length < size) {
      audio.play('keypad');
      onInput([...input, key]);
      setFeedback('');
    }
  }
  return (
    <div className="keypad" onKeyDown={(event) => {
      if (event.key === 'Backspace' || /^[0-9]$/.test(event.key) || (event.key === 'Enter' && event.target === event.currentTarget)) {
        event.preventDefault();
        handle(event.key);
      }
    }} tabIndex={0} aria-label={t('Code input')} data-initial-focus>
      <div className="keypad-display" aria-label={t('Code {value}', { value: code || t('Empty') })}>{code.padEnd(size, '–')}</div>
      <div className="keypad-buttons">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Backspace', '0', 'Enter'].map((key) => (
          <button type="button" data-silent key={key} onClick={() => handle(key)} aria-label={key === 'Backspace' ? t('Delete digit') : key === 'Enter' ? t('Submit code') : key}>
            {key === 'Backspace' ? <Delete size={18} /> : key === 'Enter' ? <Check size={20} /> : key}
          </button>
        ))}
      </div>
      <p className="keypad-feedback" role="status">{t(feedback, { size })}</p>
    </div>
  );
}


export function Game({ entry, initial, settings, nextLevel, onSave, onComplete, onPlay, onExit, onSettings, onReset, canReset }: {
  entry: RoomLevel;
  initial?: Attempt;
  settings: Settings;
  nextLevel?: number;
  onSave: (number: number, attempt: Attempt) => void;
  onComplete: (number: number) => void;
  onPlay: (number: number) => void;
  onExit: (page: MenuPage) => void;
  onSettings: (settings: Settings) => void;
  onReset: () => void;
  canReset: boolean;
}) {
  const t = useText();
  const { level, buildRoom } = entry;
  const newAttempt = () => level.mirrorChamber ? { ...freshAttempt(), room: 'hall', mirror: freshMirror() } : freshAttempt();
  const [attempt, setAttempt] = useState(() => initial ?? newAttempt());
  const [started, setStarted] = useState(Boolean(initial));
  const [overlay, setOverlay] = useState<Overlay | null>(() => initial ? null : { kind: 'intro' });
  const [entrance, setEntrance] = useState<'left' | 'right'>();
  const [run, setRun] = useState(0);
  useEntrySound(started, run);
  const [announcement, setAnnouncement] = useState('');
  const flags = useMemo(() => new Set(attempt.flags), [attempt.flags]);
  const roomId = attempt.room ?? 'hall';
  const room = entry.rooms?.[roomId];
  const roomObjects = useMemo(() => entry.rooms ? level.objects.filter((object) =>
    (object.room ?? 'hall') === roomId && (!object.visibleWhen || flags.has(object.visibleWhen))) : level.objects, [entry.rooms, level.objects, roomId, flags]);
  const positions = useMemo(() => {
    const mirror = attempt.mirror;
    if (!mirror) return undefined;
    const hasBearings = raysRequired.every((id) => attempt.items.includes(id));
    return Object.fromEntries([
      ...mirrors.map(({ id }, index) => [id, mirror.angles[index]]),
      ...mirrors.map(({ id }, index) => ['read-' + id, Number(hasBearings && overlay?.kind === 'object' && overlay.id === id && aligned(index, mirror.angles[index]))]),
      ...casters.map(({ id }, index) => [id, mirror.shadows[index]]),
      ...mirror.compass.map((glyph, index) => ['socket-' + index, glyph ? glyphs.indexOf(glyph) : -1]),
    ]);
  }, [attempt.mirror, attempt.items, overlay]);
  const completed = level.goals.filter((goal) => meets(flags, goal.requires)).length;
  const nextGoal = level.goals.find((goal) => !meets(flags, goal.requires));
  const escaped = flags.has('escape');
  const paused = overlay?.kind === 'pause' || overlay?.kind === 'settings' || overlay?.kind === 'restart' || overlay?.kind === 'help';
  const roomSound = started && !paused && !escaped ? room?.ambience ?? entry.ambience : null;
  const availableHints = nextGoal ? [nextGoal.hint, ...(nextGoal.moreHints ?? []), ...(nextGoal.finalHint ? [nextGoal.finalHint] : [])] : [];
  const hintIndex = nextGoal ? attempt.hints[nextGoal.id] ?? 0 : 0;
  const finalHint = Boolean(nextGoal?.finalHint && hintIndex === availableHints.length - 1);
  const notes = level.items.filter(({ note }) => note);
  const inventory = level.items.filter(({ note }) => !note);
  const carried = attempt.items.filter((id) => inventory.some((item) => item.id === id));
  const elapsedRef = useRef(attempt.elapsed);
  const pauseParent = useRef(false);
  const helpFromPause = useRef(false);

  useEffect(() => {
    audio.setRoom(roomSound);
    return () => audio.setRoom(null);
  }, [roomSound]);

  useLayoutEffect(() => {
    elapsedRef.current = attempt.elapsed;
    if (started && !escaped) onSave(level.number, attempt);
  }, [attempt, started, escaped, level.number, onSave]);

  useEffect(() => {
    if (!started || paused || escaped) return;
    const base = elapsedRef.current;
    const since = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = base + Math.floor((performance.now() - since) / 1000);
      setAttempt((state) => state.elapsed === elapsed ? state : { ...state, elapsed });
    }, 250);
    return () => window.clearInterval(interval);
  }, [started, paused, escaped, run]);

  useEffect(() => {
    if (overlay) return;
    function key(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.fullscreenElement) return;
      event.preventDefault();
      setOverlay({ kind: 'pause' });
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [overlay]);

  function updateAttempt(flag?: string, take?: string, consume?: string) {
    setAttempt((previous) => {
      const flags = flag && !previous.flags.includes(flag) ? [...previous.flags, flag] : previous.flags;
      let items = consume ? previous.items.filter((item) => item !== consume) : previous.items;
      if (take && !items.includes(take)) items = [...items, take];
      return flags === previous.flags && items === previous.items ? previous : { ...previous, flags, items };
    });
    if (take) {
      const item = level.items.find((candidate) => candidate.id === take);
      if (item) setAnnouncement(item.name);
    }
  }

  function inspect(id: string) {
    const object = roomObjects.find((candidate) => candidate.id === id);
    if (!object) return;
    if (object.destination && entry.rooms?.[object.destination]) {
      audio.play('door-archive');
      setEntrance(object.destination === 'inner' ? 'left' : 'right');
      setAttempt((previous) => ({ ...previous, room: object.destination }));
      setOverlay(null);
      return;
    }
    if (object.clue && !attempt.items.includes(object.clue)) updateAttempt(object.clue, object.clue);
    else if (object.onInspect) updateAttempt(object.onInspect);
    setOverlay({ kind: 'object', id });
  }
  function act(option: NonNullable<Inspectable['option']>) {
    if ((option.requires && !attempt.items.includes(option.requires)) || !meets(flags, option.requiresFlags ?? [])) return;
    if (option.complete) {
      escape();
      return;
    }
    updateAttempt(option.flag, option.take, option.consume ? option.requires : undefined);
    if (option.sound) audio.play(option.sound);
    setOverlay(option.take && option.showItem ? { kind: 'item', id: option.take } : null);
  }
  function escape() {
    updateAttempt('escape');
    audio.playEscape(room?.ambience ?? entry.ambience);
    onComplete(level.number);
    setOverlay({ kind: 'victory' });
  }
  function powerTile(id: string, board: CircuitSpec, index: number) {
    if (flags.has(board.flag)) return;
    const turns = board.tiles.map((_, tile) => attempt.circuits[id]?.[tile] ?? 0);
    turns[index] = (turns[index] + 1) % 4;
    const { solved } = readCircuit(board, turns);
    audio.play(solved ? 'correct' : 'keypad');
    setAttempt((previous) => ({
      ...previous,
      circuits: { ...previous.circuits, [id]: turns },
      flags: solved ? [...previous.flags, board.flag] : previous.flags,
    }));
  }
  function acceptCode(puzzle: NonNullable<Inspectable['keypad']>) {
    if (!puzzle.solvedFlag) {
      escape();
      return;
    }
    updateAttempt(puzzle.solvedFlag);
    onInput([]);
    audio.play('correct');
    audio.play('door-archive', .14);
    setOverlay(null);
  }
  function restart() {
    setEntrance(undefined);
    setAttempt(newAttempt());
    setAnnouncement('');
    setStarted(true);
    setRun((previous) => previous + 1);
    setOverlay(null);
  }
  function revealHint() {
    if (!nextGoal || hintIndex >= availableHints.length) return;
    setAttempt((previous) => ({ ...previous, hint: availableHints[hintIndex], hints: { ...previous.hints, [nextGoal.id]: hintIndex + 1 } }));
  }

  function editMirror(patch: Partial<MirrorProgress>) {
    setAttempt((previous) => ({ ...previous, mirror: { ...(previous.mirror ?? freshMirror()), ...patch } }));
  }
  function advanceMirror(flag: 'reflection-solved' | 'shadow-solved') {
    updateAttempt(flag);
    audio.play('correct');
    if (flag === 'shadow-solved') {
      audio.play('door-archive', .14);
      setOverlay(null);
    }
  }

  const selectedObject = overlay?.kind === 'object' ? level.objects.find((object) => object.id === overlay.id) : undefined;
  const selectedItem = overlay?.kind === 'item' ? level.items.find((item) => item.id === overlay.id) : undefined;
  const clue = level.items.find((item) => item.id === selectedObject?.clue);
  const panelOffline = selectedObject?.symbols && !flags.has(selectedObject.symbols.poweredBy);
  const keypad = selectedObject?.keypad;
  const keypadOffline = keypad?.poweredBy && !flags.has(keypad.poweredBy);
  const keypadSolved = keypad?.solvedFlag && flags.has(keypad.solvedFlag);
  const revealed = selectedObject?.reveal && flags.has(selectedObject.reveal.flag);
  const availableDescription = selectedObject?.availableDescription;
  const close = () => setOverlay(null);
  const pause = () => setOverlay({ kind: 'pause' });
  const itemIcon = (item: Item, size: number) => item.icon === 'key' ? <KeyRound size={size} /> : item.icon === 'fuse' ? <FuseIcon size={size} /> : item.glyph ? <GlyphArt glyph={item.glyph} size={size} /> : <FileText size={size} />;
  const onInput = (entry: string[]) => setAttempt((previous) => ({ ...previous, entry }));
  const hintsUsed = Object.values(attempt.hints).reduce((sum, count) => sum + count, 0);

  const inventoryPanel = <InventoryPanel
              slots={inventory.length}
              collected={carried.map((id) => inventory.find((item) => item.id === id)!)}
              icon={(id) => itemIcon(inventory.find((item) => item.id === id)!, 23)}
              onInspect={(id) => setOverlay({ kind: 'item', id })}
            />;
  const tools = [
    { label: 'Inventory', icon: <BookOpen size={17} />, onClick: () => setOverlay({ kind: 'inventory' }) },
    ...(notes.length ? [{ label: 'Journal', icon: <FileText size={17} />, onClick: () => setOverlay({ kind: 'journal' }) }] : []),
  ] as const;
  return (
    <GameLayout mode="escape" title={t(level.name)} subtitle={t('Level {level}', { level: String(level.number).padStart(2, '0') })}
      summary={t(level.intro)} settings={settings} onSettings={onSettings} onPause={pause} tools={[...tools]}
      brand={<><span className="brand-icon"><DoorOpen size={20} /></span><span>{t('ROOM')} <span className="wordmark-accent">{t('ESCAPE')}</span></span></>}
      actions={<><button type="button" className="quiet-button help-button" onClick={() => { helpFromPause.current = false; setOverlay({ kind: 'help' }); }}><CircleHelp size={17} /><span>{t('How to Play')}</span></button>
            <button type="button" className="quiet-button restart-button" onClick={() => { pauseParent.current = false; setOverlay({ kind: 'restart' }); }}><RotateCcw size={16} /><span>{t('Restart level')}</span></button></>}
      detail={<div className="timer"><Clock3 size={20} /><div><span>{t('Time elapsed')}</span><strong aria-label={t('Elapsed time')}>{formatTime(attempt.elapsed)}</strong></div></div>}
      scene={<SceneViewport key={run + roomId} buildRoom={room?.buildRoom ?? buildRoom} flags={flags} roomName={room?.name ?? level.name}
            objects={roomObjects} onInspect={inspect} quality={settings.quality} sensitivity={settings.sensitivity}
            activeAnimation={started && !paused && (!escaped || level.mirrorChamber === true)} entrance={entrance} positions={positions} markers={settings.markers} />}
      panels={<><section className="side-panel objective-panel">
              <div className="side-title"><GalleryVerticalEnd size={17} /><h2>{t('Objectives')}</h2><span className="count">{completed} / {level.goals.length}</span></div>
              <progress className="progress" max={level.goals.length} value={completed} aria-label={t('Objectives completed')} />
              <ul className="objectives">
                {level.goals.map((goal) => {
                  const done = meets(flags, goal.requires);
                  return <li key={goal.id} className={done ? 'done' : goal === nextGoal ? 'current' : ''}><span className="objective-check">{done && <Check size={11} />}</span>{t(goal.label)}</li>;
                })}
              </ul>
            </section>

            {inventoryPanel}

            {notes.length > 0 && (
              <section className="side-panel journal-panel">
                <div className="side-title"><BookOpen size={17} /><h2>{t('Clue journal')}</h2><span className="count">{notes.filter((note) => attempt.items.includes(note.id)).length} / {notes.length}</span></div>
                <button type="button" className="hint-button" onClick={() => setOverlay({ kind: 'journal' })}>{t('Open journal')}<ChevronRight size={16} /></button>
              </section>
            )}

            {settings.hints && (
              <section className="side-panel hint-panel">
                <div className="side-title"><Lightbulb size={18} /><h2>{t('Need a hint?')}</h2></div>
                <p aria-live="polite">{t(attempt.hint ?? 'If you’re stuck, get a nudge toward your next objective.')}</p>
                <button type="button" className="hint-button" onClick={revealHint} disabled={hintIndex >= availableHints.length}>{t(finalHint ? 'Reveal final hint' : hintIndex > 0 && availableHints.length > 1 ? 'Next hint' : 'Reveal hint')} <ChevronRight size={16} /></button>
              </section>
            )}</>}>
      <span className="sr-only" role="status">{announcement && t('{item} added to inventory.', { item: t(announcement) })}</span>

      {overlay?.kind === 'inventory' && <BottomSheet title={t('Inventory')} onClose={close}>{inventoryPanel}</BottomSheet>}

      {selectedObject && (
        <Modal key={selectedObject.id} title={t(selectedObject.name)} onClose={close} className={selectedObject.mechanism ? "mirror-mechanism-modal" : undefined}>
          <ObjectArt art={selectedObject.art} revealed={Boolean(revealed)} />
          {!panelOffline && !keypadOffline && !keypadSolved && <p>{t(revealed ? selectedObject.reveal!.description :
            availableDescription && flags.has(availableDescription.flag) ? availableDescription.description : selectedObject.description)}</p>}
          {clue?.note && <ResearchNote trial={clue.note} />}
          {clue?.description && <blockquote className="archive-record"><span>{t(clue.name)}</span><p>{t(clue.description)}</p></blockquote>}
          {selectedObject.option && !revealed && (
            <button type="button" className="primary-button" data-silent={selectedObject.option.sound || selectedObject.option.complete ? true : undefined} disabled={(!!selectedObject.option.requires && !attempt.items.includes(selectedObject.option.requires)) || !meets(flags, selectedObject.option.requiresFlags ?? [])} onClick={() => act(selectedObject.option!)}>{t(selectedObject.option.label)}<ArrowRight size={16} /></button>
          )}
          {selectedObject.mechanism && attempt.mirror && <MirrorMechanism object={selectedObject} progress={attempt.mirror}
            flags={flags} items={attempt.items} onChange={editMirror} onCollect={(item) => updateAttempt(item, item)} onAdvance={advanceMirror} onEscape={escape} />}
          {selectedObject.circuit && <CircuitBoard board={selectedObject.circuit} turns={attempt.circuits[selectedObject.id] ?? []} onRotate={(index) => powerTile(selectedObject.id, selectedObject.circuit!, index)} />}
          {keypadOffline && <div className="panel-offline"><LockKeyhole size={17} />{t('Offline. Route power at the circuit panel.')}</div>}
          {keypadSolved && <div className="panel-online"><span />{t('Vault unlocked')}</div>}
          {keypad && !keypadOffline && !keypadSolved && <Keypad puzzle={keypad} flags={flags} input={attempt.entry} onInput={onInput} onEscape={() => acceptCode(keypad)} />}
          {selectedObject.symbols && <SymbolPanel puzzle={selectedObject.symbols} flags={flags} input={attempt.entry} onInput={onInput} onEscape={escape} />}
        </Modal>
      )}

      {overlay?.kind === 'journal' && (
        <BottomSheet key="journal" title={t('Clue journal')} className="journal-modal" onClose={close}>
          <Journal items={notes} found={attempt.items} />
        </BottomSheet>
      )}

      {selectedItem && (
        <Modal key={selectedItem.id} title={t(selectedItem.name)} onClose={close}>
          <div className="inspection-art item-art" aria-hidden="true">{itemIcon(selectedItem, 52)}</div>
          {selectedItem.note ? <ResearchNote trial={selectedItem.note} /> : <p>{t(selectedItem.description)}</p>}
          <button type="button" className="primary-button" onClick={close}><ArrowLeft size={16} />{t('Back to the room')}</button>
        </Modal>
      )}

      {overlay?.kind === 'intro' && (
        <Modal key="intro" title={t(level.name)} className="opening">
          <div className="opening-label">{t('Level {level}', { level: String(level.number).padStart(2, '0') })}</div>
          <p>{t(level.opening)}</p>
          <div className="dialog-actions">
            <button type="button" className="primary-button" data-silent onClick={() => { setStarted(true); close(); }}>{t('Start Game')} <ArrowRight size={16} /></button>
            <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
          </div>
        </Modal>
      )}

      {overlay?.kind === 'help' && (
        <Modal key="help" title={t('How to Play')} onClose={helpFromPause.current ? pause : close}><Controls /></Modal>
      )}

      {overlay?.kind === 'pause' && (
        <PausePanel onClose={close} onSettings={() => setOverlay({ kind: 'settings' })}>
          <button type="button" className="menu-action" onClick={() => { helpFromPause.current = true; setOverlay({ kind: 'help' }); }}><CircleHelp size={18} />{t('How to Play')}<ChevronRight size={17} /></button>
          <button type="button" className="menu-action" onClick={() => { pauseParent.current = true; setOverlay({ kind: 'restart' }); }}><RotateCcw size={18} />{t('Restart level')}<ChevronRight size={17} /></button>
            <button type="button" className="menu-action" onClick={() => onExit('levels')}><LayoutGrid size={18} />{t('Select Level')}<ChevronRight size={17} /></button>
            <button type="button" className="menu-action" onClick={() => onExit('home')}><DoorOpen size={18} />{t('Return to Main Menu')}<ChevronRight size={17} /></button>
        </PausePanel>
      )}

      {overlay?.kind === 'settings' && (
        <Modal key="settings" title={t('Settings')} className="settings-modal" onClose={pause} closeLabel="Close">
          <SettingsPanel settings={settings} onChange={onSettings} onReset={onReset} canReset={canReset} />
        </Modal>
      )}

      {overlay?.kind === 'restart' && (
        <Modal key="restart" title={t(level.restartTitle)} onClose={pauseParent.current ? pause : close}>
          <p>{t('Your timer, inventory, and puzzle progress will reset.')}</p>
          <button type="button" className="primary-button" onClick={restart}><RotateCcw size={16} />{t('Restart level')}</button>
        </Modal>
      )}

      {overlay?.kind === 'victory' && (
        <Modal key="victory" title={t('You escaped!')} className="victory">
          <div className="victory-icon"><DoorOpen size={40} /></div>
          <p>{t(level.victory)}</p>
          <div className="victory-stats"><div><strong>{formatTime(attempt.elapsed)}</strong><span>{t('Time elapsed')}</span></div><div><strong>{hintsUsed}</strong><span>{t('Hints used')}</span></div></div>
          <div className="dialog-actions">
            {nextLevel && <button type="button" className="primary-button" onClick={() => onPlay(nextLevel)}>{t('Play Level {level}', { level: nextLevel })}<ArrowRight size={16} /></button>}
            <button type="button" className={nextLevel ? 'quiet-button' : 'primary-button'} onClick={restart}><RotateCcw size={16} />{t('Play again')}</button>
            <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
          </div>
        </Modal>
      )}
    </GameLayout>
  );
}






