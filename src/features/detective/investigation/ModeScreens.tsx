import { levels } from '../../escape/registry';
import { ArrowRight, DoorOpen, Search } from 'lucide-react';
import { useText } from '../../../i18n/index';
import { MenuRoom } from '../../../engine/scene/MenuRoom';
import type { Quality } from '../../../storage/settings';
import { cases, caseUnlocked } from '../registry';
import { caseRooms } from '../schema';
import type { DetectiveSave } from '../../../storage/detectiveSave';
import { SelectionCard } from '../../../shared/ui/SelectionCard';

export function ModeSelection({ quality, onEscape, onDetective }: { quality: Quality; onEscape: () => void; onDetective: () => void }) {
  const t = useText();
  const modes = [
    { name: 'Escape Room', preview: 'study', description: 'Solve linked puzzles, open locked doors, and unlock the next room.', Icon: DoorOpen, play: onEscape },
    { name: 'Detective', preview: 'museum', description: 'Examine the scene, compare testimony with evidence, and make an accusation.', Icon: Search, play: onDetective },
  ] as const;
  return <div className="mode-grid">
    {modes.map(({ name, preview, description, Icon, play }) => <article className={'mode-card mode-' + preview} key={name}>
      <div className="mode-visual"><MenuRoom quality={quality} preview={preview} buildRoom={preview === 'study' ? levels[0].buildRoom : caseRooms(cases[0])[0].buildRoom} /><span><Icon size={22} /></span></div>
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
    <div className="room-cards">
      {cases.map((file) => {
        const done = save.completed.includes(file.id);
        const ongoing = Boolean(save.attempts[file.id]);
        const unlocked = caseUnlocked(file, save.completed);
        return <SelectionCard key={file.id} className="case-card" title={t(file.title)} description={t(file.summary)}
          label={t('Case {number}', { number: String(file.number).padStart(2, '0') })} detail={t(file.location)}
          preview={<MenuRoom quality={quality} preview="museum" buildRoom={caseRooms(file)[0].buildRoom} />}
          status={t(!unlocked ? 'Locked' : done ? 'Completed' : ongoing ? 'In progress' : 'Available')}
          action={!unlocked ? t('Complete Case {number} to unlock', { number: cases.find(({ id }) => id === file.unlockAfter)?.number ?? 1 }) :
            t(ongoing ? 'Resume case' : done ? 'Replay case' : 'Open case')}
          locked={!unlocked} completed={done} silent={ongoing} onPlay={() => onPlay(file.id)} />;
      })}
    </div>
    <button type="button" className="quiet-button danger-button reset-detective" disabled={!save.completed.length && !Object.keys(save.attempts).length} onClick={onReset}>
      {t('Reset Detective progress')}
    </button>
  </>;
}

