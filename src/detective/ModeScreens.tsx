import { ArrowRight, Check, DoorOpen, LockKeyhole, Search } from 'lucide-react';
import { useText } from '../i18n';
import { MenuRoom } from '../MenuRoom';
import type { Quality } from '../save';
import { cases } from './cases';
import { caseRooms } from './case';
import { caseUnlocked, type DetectiveSave } from './save';

export function ModeSelection({ quality, onEscape, onDetective }: { quality: Quality; onEscape: () => void; onDetective: () => void }) {
  const t = useText();
  const modes = [
    { name: 'Escape Room', preview: 'study', description: 'Solve linked puzzles, open locked doors, and unlock the next room.', Icon: DoorOpen, play: onEscape },
    { name: 'Detective', preview: 'museum', description: 'Examine the scene, compare testimony with evidence, and make an accusation.', Icon: Search, play: onDetective },
  ] as const;
  return <div className="mode-grid">
    {modes.map(({ name, preview, description, Icon, play }) => <article className={'mode-card mode-' + preview} key={name}>
      <div className="mode-visual"><MenuRoom quality={quality} preview={preview} /><span><Icon size={22} /></span></div>
      <div className="mode-copy">
        <h2>{t(name)}</h2><p>{t(description)}</p>
        <button type="button" className="menu-action" onClick={play}>{t(name)}<ArrowRight size={17} /></button>
      </div>
    </article>)}
  </div>;
}

export function CaseSelection({ quality, save, onPlay, onReset }: {
  quality: Quality; save: DetectiveSave; onPlay: (id: string) => void; onReset: () => void;
}) {
  const t = useText();
  return <>
    <div className="case-list">
      {cases.map((file) => {
        const done = save.completed.includes(file.id);
        const ongoing = Boolean(save.attempts[file.id]);
        const unlocked = caseUnlocked(file, save.completed);
        return <article className="mode-card case-card" key={file.id}>
          <div className="mode-visual"><MenuRoom quality={quality} preview="museum" buildRoom={caseRooms(file)[0].buildRoom} /></div>
          <div className="mode-copy">
            <div className="case-card-meta">
              <span>{t('Case {number}', { number: String(file.number).padStart(2, '0') })} · {t(file.location)}</span>
              <span>{!unlocked && <LockKeyhole size={13} />}{done && <Check size={14} />}{t(!unlocked ? 'Locked' : done ? 'Completed' : ongoing ? 'In progress' : 'Available')}</span>
            </div>
            <h2>{t(file.title)}</h2><p>{t(file.summary)}</p>
            <button type="button" className="menu-action" disabled={!unlocked} onClick={() => onPlay(file.id)}>
              {!unlocked ? t('Complete Case {number} to unlock', { number: cases.find(({ id }) => id === file.unlockAfter)?.number ?? 1 }) :
                t(ongoing ? 'Resume case' : done ? 'Replay case' : 'Open case')}<ArrowRight size={17} />
            </button>
          </div>
        </article>;
      })}
    </div>
    <button type="button" className="quiet-button danger-button reset-detective" disabled={!save.completed.length && !Object.keys(save.attempts).length} onClick={onReset}>
      {t('Reset Detective progress')}
    </button>
  </>;
}

