import { ArrowLeft, BookOpen, Check, ChevronRight, Crosshair, DoorOpen, Gamepad2, LayoutGrid, LockKeyhole, Mouse, Play, RotateCcw, ScanLine, Settings2, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { audio } from './audio';
import { useText } from './i18n';
import { levels, levelUnlocked } from './levels';
import { MenuRoom } from './MenuRoom';
import { CaseSelection, ModeSelection } from './detective/ModeScreens';
import type { DetectiveSave } from './detective/save';
import { defaults, type Save, type Settings } from './save';

export type MenuPage = 'home' | 'levels' | 'help' | 'settings' | 'modes' | 'cases';

export function Controls() {
  const t = useText();
  const steps = [
    [Mouse, 'Explore the room', 'Drag or swipe to look around. Focus the room and use the arrow keys to move the camera.'],
    [Crosshair, 'Inspect objects', 'Click or tap a marker or an object. With a marker focused, press Enter or Space.'],
    [BookOpen, 'Review your clues', 'Open found items in Inventory. Use Objectives to track progress and Hints when you need a nudge.'],
    [ScanLine, 'Adjust the view', 'Scroll over the room or press + or − to zoom. Reset view returns the camera to its starting position.'],
  ] as const;
  return <ul className="control-guide">{steps.map(([Icon, title, description]) => (
    <li key={title}><Icon size={22} /><div><h3>{t(title)}</h3><p>{t(description)}</p></div></li>
  ))}</ul>;
}

export function SettingsPanel({ settings, onChange, onReset, canReset, resetLabel = 'Reset Progress' }: {
  settings: Settings; onChange: (settings: Settings) => void; onReset: () => void; canReset: boolean; resetLabel?: string;
}) {
  const t = useText();
  const volumeId = useId();
  const sensitivityId = useId();
  const languageId = useId();
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return (
    <div className="settings-body">
      <div className="setting-row">
        <div className="setting-label"><Volume2 size={19} /><label htmlFor={volumeId}>{t('Sound volume')}</label></div>
        <div className="setting-control volume-control">
          <input id={volumeId} type="range" min="0" max="100" value={settings.volume} onChange={(event) => set('volume', Number(event.target.value))} />
          <output htmlFor={volumeId}>{settings.volume}%</output>
          <button type="button" className="icon-button" data-silent aria-label={t(settings.muted ? 'Unmute' : 'Mute')} aria-pressed={settings.muted} onClick={() => set('muted', !settings.muted)}>
            {settings.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button type="button" className="icon-button" data-silent aria-label={t('Preview sound')} onClick={() => audio.play('correct')} disabled={settings.muted || !settings.volume}><Play size={15} /></button>
        </div>
      </div>
      <div className="setting-row">
        <div className="setting-label"><ScanLine size={19} /><span>{t('Graphics quality')}</span></div>
        <div className="segmented setting-control" role="group" aria-label={t('Graphics quality')}>
          {(['low', 'medium', 'high'] as const).map((quality) => (
            <button type="button" key={quality} aria-pressed={settings.quality === quality} onClick={() => set('quality', quality)}>
              {t(quality === 'low' ? 'Low' : quality === 'medium' ? 'Medium' : 'High')}
            </button>
          ))}
        </div>
      </div>
      <div className="setting-row">
        <div className="setting-label"><SlidersHorizontal size={19} /><div><label htmlFor={sensitivityId}>{t('Camera sensitivity')}</label><small>{t('Adjusts drag, swipe, arrow keys, and zoom.')}</small></div></div>
        <div className="setting-control">
          <input id={sensitivityId} type="range" min="40" max="180" step="5" value={settings.sensitivity} onChange={(event) => set('sensitivity', Number(event.target.value))} />
          <output htmlFor={sensitivityId}>{settings.sensitivity}%</output>
        </div>
      </div>
      <div className="setting-row">
        <div className="setting-label"><Gamepad2 size={19} /><div><span>{t('Hints')}</span><small>{t('Show optional hints during play.')}</small></div></div>
        <button type="button" className="switch" role="switch" aria-label={t('Hints')} aria-checked={settings.hints} onClick={() => set('hints', !settings.hints)}><span /></button>
      </div>
      <div className="setting-row">
        <div className="setting-label"><BookOpen size={19} /><label htmlFor={languageId}>{t('Language')}</label></div>
        <select id={languageId} value={settings.language} onChange={(event) => set('language', event.target.value === 'my' ? 'my' : 'en')}>
          <option value="en" lang="en">English</option><option value="my" lang="my">မြန်မာ</option>
        </select>
      </div>
      <div className="settings-actions">
        <button type="button" className="quiet-button" onClick={() => onChange(defaults)}><RotateCcw size={16} />{t('Restore Defaults')}</button>
        <button type="button" className="quiet-button danger-button" disabled={!canReset} onClick={onReset}>{t(resetLabel)}</button>
      </div>
    </div>
  );
}

export function Menu({ page, settings, save, detectiveSave, resumeTitle, onContinue, onPage, onNew, onPlay, onCase, onSettings, onReset, onCaseReset, canReset }: {
  page: MenuPage;
  settings: Settings;
  save: Save;
  detectiveSave: DetectiveSave;
  resumeTitle?: string;
  onContinue: () => void;
  onCase: (id: string) => void;
  onCaseReset: () => void;
  onPage: (page: MenuPage) => void;
  onNew: () => void;
  onPlay: (level: number) => void;
  onSettings: (settings: Settings) => void;
  onReset: () => void;
  canReset: boolean;
}) {
  const t = useText();
  const heading = useRef<HTMLHeadingElement>(null);
  const home = page === 'home';

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [page]);
  const title = { home: 'Main Menu', levels: 'Select Level', help: 'How to Play', settings: 'Settings', modes: 'Mode Selection', cases: 'Case Selection' }[page];
  return (
    <main className={'cinema cinema-' + page}>
      {page !== 'modes' && page !== 'cases' && <MenuRoom quality={settings.quality} />}
      <div className="cinema-shade" />
      <header className="cinema-top">
        {home ? <span className="cinema-mark"><DoorOpen size={21} /></span> : (
          <button type="button" className="menu-back" onClick={() => onPage('home')}><ArrowLeft size={17} />{t('Back to Main Menu')}</button>
        )}
        <button
          type="button"
          className="menu-sound"
          data-silent
          aria-label={t(settings.muted ? 'Unmute' : 'Mute')}
          aria-pressed={settings.muted}
          onClick={() => onSettings({ ...settings, muted: !settings.muted })}
        >{settings.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
      </header>

      {home ? (
        <section className="menu-hero screen-entry" key="home">
          <p className="menu-kicker"><span />{t('A 3D escape-room game')}</p>
          <h1 ref={heading} tabIndex={-1} aria-label={t('Room Escape')}><span>{t('ROOM')}</span><span>{t('ESCAPE')}</span></h1>
          <p className="menu-intro">{t('Search the rooms. Follow the clues. Find your way out.')}</p>
          <nav className="menu-nav" aria-label={t('Main Menu')}>
            <button type="button" className="menu-action menu-primary" onClick={onNew}><Play size={19} />{t('New Game')}<ChevronRight size={17} /></button>
            <button type="button" className="menu-action" disabled={!resumeTitle} onClick={onContinue}>
              <DoorOpen size={18} /><span>{t('Continue')}<small>{resumeTitle ? t(resumeTitle) : t('No saved game')}</small></span><ChevronRight size={17} />
            </button>
            <button type="button" className="menu-action" onClick={() => onPage('levels')}><LayoutGrid size={18} />{t('Select Level')}<ChevronRight size={17} /></button>
            <button type="button" className="menu-action" onClick={() => onPage('modes')}><Gamepad2 size={18} />{t('Game Modes')}<ChevronRight size={17} /></button>
            <div className="menu-nav-minor">
              <button type="button" className="menu-action" onClick={() => onPage('help')}><BookOpen size={17} />{t('How to Play')}</button>
              <button type="button" className="menu-action" onClick={() => onPage('settings')}><Settings2 size={18} />{t('Settings')}</button>
            </div>
          </nav>
        </section>
      ) : (
        <section className={'menu-page screen-entry menu-page-' + page} key={page}>
          <h1 ref={heading} tabIndex={-1}>{t(title)}</h1>
          {page === 'levels' && (
            <div className="room-cards">
              {levels.map((entry) => {
                const { level } = entry;
                const done = save.completed.includes(level.number);
                const locked = !levelUnlocked(entry, save.completed);
                const started = save.attempts[level.number];
                return <article className="room-card" key={level.number} data-locked={locked}>
                  <div className="room-preview">
                    <img src={import.meta.env.BASE_URL + 'rooms/' + entry.preview} alt="" width="820" height="460" />
                    <span className="room-card-badge">{locked ? <LockKeyhole size={14} /> : done ? <Check size={14} /> : <DoorOpen size={14} />}
                      {t(locked ? 'Locked' : done ? 'Completed' : started ? 'In progress' : 'Available')}
                    </span>
                  </div>
                  <div className="room-card-content">
                    <div className="room-card-meta"><span>{t('Level {level}', { level: String(level.number).padStart(2, '0') })}</span><span>{t(entry.difficulty)}</span></div>
                    <h2>{t(level.name)}</h2>
                    <button type="button" className="menu-action" disabled={locked} onClick={() => onPlay(level.number)}>
                      {t(locked ? 'Complete Level {level} to unlock' : started ? 'Resume Level {level}' : 'Play Level {level}', { level: locked ? entry.unlockAfter ?? 1 : level.number })}
                      {locked ? <LockKeyhole size={15} /> : <ChevronRight size={17} />}
                    </button>
                  </div>
                </article>;
              })}
            </div>
          )}
          {page === 'modes' && <ModeSelection quality={settings.quality} onEscape={() => onPage('levels')} onDetective={() => onPage('cases')} />}
          {page === 'cases' && <CaseSelection quality={settings.quality} save={detectiveSave} onPlay={onCase} onReset={onCaseReset} />}
          {page === 'settings' && <SettingsPanel settings={settings} onChange={onSettings} onReset={onReset} canReset={canReset} />}
          {page === 'help' && <Controls />}
        </section>
      )}

      {home && <footer className="cinema-footer">
        <div><span className="footer-progress"><i style={{ width: 100 * save.completed.length / levels.length + '%' }} /></span>{save.completed.length} / {levels.length} {t('Rooms completed')}</div>
        <span>{t('Menu backdrop: The Locked Study')}</span>
      </footer>}
    </main>
  );
}




