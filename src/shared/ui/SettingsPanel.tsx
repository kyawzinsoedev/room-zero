import { BookOpen, Crosshair, Gamepad2, Mouse, Play, RotateCcw, ScanLine, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useId } from 'react';
import { audio } from '../../engine/audio/audio';
import { useText } from '../../i18n';
import { defaults, type Settings } from '../../storage/settings';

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

