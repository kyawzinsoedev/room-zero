import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { audio } from '../engine/audio/audio';
import { cases, caseUnlocked } from '../features/detective/registry';
import type { CaseAttempt } from '../features/detective/schema';
import { emptyDetectiveSave, loadDetectiveSave, loadMode, storeDetectiveSave, storeMode, type DetectiveSave, type Mode } from '../storage/detectiveSave';
import { Locale, useText } from '../i18n/index';
import { levels, levelUnlocked } from '../features/escape/registry';
import { MenuLayout, type MenuPage } from '../layouts/MenuLayout';
import { MENU_ENTRY_MS } from '../engine/scene/menu/MenuScene';
import { Modal } from '../shared/ui/Modal';
import { clearLegacySave, loadSave, storeSave, type Attempt, type Save } from '../storage/escapeSave';
import { loadSettings, storeSettings, type Settings } from '../storage/settings';
import '../shared/theme/menu.css';
import '../features/detective/investigation/detective.css';

const loadGame = () => import('../features/escape/Game').then(({ Game }) => ({ default: Game }));
const loadDetective = () => import('../features/detective/investigation/DetectiveGame').then(({ DetectiveGame }) => ({ default: DetectiveGame }));
const Game = lazy(loadGame);
const DetectiveGame = lazy(loadDetective);

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  useLayoutEffect(() => {
    audio.setSettings(settings.volume, settings.muted);
  }, [settings.volume, settings.muted]);

  useEffect(() => {
    function gesture(event: Event) {
      if (event.isTrusted) audio.unlock();
    }
    const visibility = () => audio.setVisible(!document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pointerup', gesture, true);
    window.addEventListener('keydown', gesture, true);
    window.addEventListener('click', gesture, true);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pointerup', gesture, true);
      window.removeEventListener('keydown', gesture, true);
      window.removeEventListener('click', gesture, true);
    };
  }, []);

  function updateSettings(value: Settings) {
    setSettings(value);
    storeSettings(value);
  }
  return <Locale.Provider value={settings.language}><Navigation settings={settings} onSettings={updateSettings} /></Locale.Provider>;
}

function Navigation({ settings, onSettings }: { settings: Settings; onSettings: (settings: Settings) => void }) {
  const t = useText();
  const [page, setPage] = useState<MenuPage | 'game' | 'detective'>('home');
  const [launching, setLaunching] = useState(false);
  const launchTimer = useRef<number | undefined>(undefined);
  const [active, setActive] = useState(levels[0].level.number);
  const [save, setSave] = useState(loadSave);
  const latest = useRef(save);
  const [confirm, setConfirm] = useState<'new' | 'reset' | 'reset-detective' | null>(null);
  const [mode, setMode] = useState<Mode>(loadMode);
  const [detectiveSave, setDetectiveSave] = useState(loadDetectiveSave);
  const latestDetective = useRef(detectiveSave);
  const [activeCase, setActiveCase] = useState(cases[0].id);
  const hasAttempts = Object.keys(save.attempts).length > 0;
  const canReset = hasAttempts || save.completed.length > 0;
  const entry = levels.find((room) => room.level.number === active)!;
  const next = levels[levels.indexOf(entry) + 1];
  const continueLevel = save.attempts[save.currentLevel] ? save.currentLevel
    : levels.find(({ level }) => save.attempts[level.number])?.level.number
    ?? (save.completed.length ? levels.find((room) => levelUnlocked(room, save.completed) && !save.completed.includes(room.level.number))?.level.number ?? save.currentLevel : undefined);

  const caseFile = cases.find(({ id }) => id === activeCase)!;
  const savedCase = cases.find(({ id }) => id === detectiveSave.currentCase && detectiveSave.attempts[id]) ??
    cases.find(({ id }) => detectiveSave.attempts[id]) ??
    cases.find(({ id }) => id === detectiveSave.currentCase && detectiveSave.completed.includes(id)) ??
    cases.find(({ id }) => detectiveSave.completed.includes(id));
  const escapeResume = levels.find(({ level }) => level.number === continueLevel)?.level;
  const resumeCase = savedCase && (mode === 'detective' || !escapeResume) ? savedCase : undefined;

  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  useEffect(() => () => window.clearTimeout(launchTimer.current), []);

  useEffect(() => {
    if (page === 'game' || page === 'detective' || page === 'home' || confirm) return;
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape' && launchTimer.current === undefined) setPage(page === 'cases' ? 'modes' : 'home');
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [page, confirm]);

  const commit = useCallback((value: Save) => {
    latest.current = value;
    setSave(value);
    storeSave(value);
  }, []);

  const saveAttempt = useCallback((number: number, attempt: Attempt) => {
    const current = latest.current;
    if (current.attempts[number] === attempt) return;
    commit({ ...current, currentLevel: number, attempts: { ...current.attempts, [number]: attempt } });
  }, [commit]);

  const commitDetective = useCallback((value: DetectiveSave) => {
    latestDetective.current = value;
    setDetectiveSave(value);
    storeDetectiveSave(value);
  }, []);

  const saveCase = useCallback((id: string, attempt: CaseAttempt) => {
    const current = latestDetective.current;
    if (current.attempts[id] === attempt) return;
    commitDetective({ ...current, currentCase: id, attempts: { ...current.attempts, [id]: attempt } });
  }, [commitDetective]);

  function rememberMode(value: Mode) {
    setMode(value);
    storeMode(value);
  }

  function enterGame(load: () => Promise<unknown>, enter: () => void) {
    if (launchTimer.current !== undefined) return;
    if (page === 'game' || page === 'detective' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      enter();
      return;
    }
    void load().catch(() => { /* The lazy route handles its loading state. */ });
    setLaunching(true);
    launchTimer.current = window.setTimeout(() => {
      launchTimer.current = undefined;
      setLaunching(false);
      enter();
    }, MENU_ENTRY_MS);
  }

  function playCase(id: string) {
    const file = cases.find((candidate) => candidate.id === id);
    const current = latestDetective.current;
    if (!file || !caseUnlocked(file, current.completed)) return;
    enterGame(loadDetective, () => {
      setActiveCase(id);
      rememberMode('detective');
      commitDetective({ ...latestDetective.current, currentCase: id });
      setPage('detective');
    });
  }

  function completeCase(id: string) {
    const current = latestDetective.current;
    const attempts = { ...current.attempts };
    delete attempts[id];
    commitDetective({ ...current, completed: [...new Set([...current.completed, id])], attempts });
  }

  function complete(number: number) {
    const current = latest.current;
    const attempts = { ...current.attempts };
    delete attempts[number];
    commit({ ...current, completed: [...new Set([...current.completed, number])], attempts });
  }

  function play(number: number, clearAttempts = false) {
    const room = levels.find((candidate) => candidate.level.number === number);
    const current = latest.current;
    if (!room || !levelUnlocked(room, current.completed)) return;
    enterGame(loadGame, () => {
      const progress = latest.current;
      setActive(number);
      rememberMode('escape');
      setPage('game');
      commit({ ...progress, currentLevel: number, attempts: clearAttempts ? {} : progress.attempts });
    });
  }

  function newGame() {
    const current = latest.current;
    if (Object.keys(current.attempts).length) {
      setConfirm('new');
      return;
    }
    play(levels[0].level.number);
  }

  function confirmAction() {
    setConfirm(null);
    const current = latest.current;
    const first = levels[0].level.number;
    if (confirm === 'reset-detective') {
      commitDetective(emptyDetectiveSave());
      if (page === 'detective') setPage('cases');
    } else if (confirm === 'new') {
      play(first, true);
    } else {
      clearLegacySave();
      commit({ version: 1, currentLevel: first, completed: [], attempts: {} });
      if (page === 'game') setPage('home');
    }
  }

  return (
    <div onClickCapture={(event) => {
      const button = event.target instanceof Element ? event.target.closest('button:not(:disabled):not([data-silent])') : null;
      if (button) audio.play('click');
    }}>
      <Suspense fallback={<p className="game-loading" role="status">{t('Loading gameplay…')}</p>}>
      {page === 'game' ? (
        <Game
          key={active}
          entry={entry}
          initial={save.attempts[active]}
          settings={settings}
          nextLevel={next && levelUnlocked(next, save.completed) ? next.level.number : undefined}
          onSave={saveAttempt}
          onComplete={complete}
          onPlay={play}
          onExit={setPage}
          onSettings={onSettings}
          onReset={() => setConfirm('reset')}
          canReset={canReset}
        />
      ) : page === 'detective' ? (
        <DetectiveGame key={activeCase} file={caseFile} initial={detectiveSave.attempts[activeCase]}
          settings={settings} onSettings={onSettings} onSave={saveCase} onComplete={completeCase} onExit={setPage}
          onReset={() => setConfirm('reset-detective')} />
      ) : (
        <MenuLayout page={page} launching={launching} settings={settings} save={save} detectiveSave={detectiveSave} resumeTitle={resumeCase?.title ?? escapeResume?.name}
          onContinue={() => { if (resumeCase) playCase(resumeCase.id); else if (escapeResume) play(escapeResume.number); }}
          onPage={setPage} onNew={newGame} onPlay={play} onCase={playCase} onSettings={onSettings}
          onReset={() => setConfirm('reset')} onCaseReset={() => setConfirm('reset-detective')} canReset={canReset}
        />
      )}
      </Suspense>
      {confirm && (
        <Modal title={t(confirm === 'new' ? 'Starting fresh?' : confirm === 'reset-detective' ? 'Reset Detective progress?' : 'Reset all progress?')} onClose={() => setConfirm(null)} closeLabel="Close">
          <p>{t(confirm === 'new' ? 'New Game clears ongoing attempts and starts Level 1. Completed rooms stay unlocked.' : confirm === 'reset-detective' ? 'This clears Detective attempts and completed cases. Room progress and settings are kept.' : 'This clears Escape Room attempts and completed rooms. Detective progress and settings are kept.')}</p>
          <div className="dialog-actions">
            <button type="button" className="quiet-button" data-initial-focus onClick={() => setConfirm(null)}>{t('Cancel')}</button>
            <button type="button" className="primary-button" onClick={confirmAction}>{t(confirm === 'new' ? 'New Game' : confirm === 'reset-detective' ? 'Reset Detective progress' : 'Reset Progress')}<ArrowRight size={16} /></button>
          </div>
        </Modal>
      )}
    </div>
  );
}



