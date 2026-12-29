import { useEffect, useState } from 'react';
import { ArrowLeft, Check, LockKeyhole } from 'lucide-react';
import { useText } from '../../../i18n/index';
import type { Quality } from '../../../storage/settings';
import type { CaseFile, Question, Suspect } from '../schema';
import { SuspectPortrait } from './SuspectPortrait';
import type { Performance } from '../../../engine/scene/characters/suspectRig';

export function InterviewPanel({ suspect, file, found, quality, onAnswer, onBack }: {
  suspect: Suspect;
  file: CaseFile;
  found: ReadonlySet<string>;
  quality: Quality;
  onAnswer: (id: string) => void;
  onBack: () => void;
}) {
  const t = useText();
  const [answer, setAnswer] = useState<{ question: Question } | null>(null);
  const [phase, setPhase] = useState<Performance>('idle');
  const statement = file.evidence.find(({ id }) => id === answer?.question.evidence);
  useEffect(() => {
    if (!answer) return;
    setPhase('thinking');
    const talk = window.setTimeout(() => setPhase('talk'), 260);
    const idle = window.setTimeout(() => setPhase('idle'), 1650);
    return () => { window.clearTimeout(talk); window.clearTimeout(idle); };
  }, [answer]);

  function ask(question: Question) {
    if (question.requires?.some((id) => !found.has(id))) return;
    onAnswer(question.evidence);
    setAnswer({ question });
  }

  return <>
    <p className="interview-role">{t(suspect.role)}</p>
    <div className="closeup-interview">
      {suspect.appearance && <SuspectPortrait appearance={suspect.appearance} phase={phase} quality={quality} />}
      <div className="interview-questions">
        {suspect.questions?.map((question) => {
          const locked = question.requires?.some((id) => !found.has(id));
          return <button type="button" className="menu-action" key={question.id} disabled={locked}
            aria-label={t(question.prompt)} aria-description={locked ? t('Find related evidence') : undefined}
            aria-pressed={answer?.question.id === question.id} onClick={() => ask(question)}>
            <span>{t(question.prompt)}{locked && <small>{t('Find related evidence')}</small>}</span>
            {locked ? <LockKeyhole size={14} /> : found.has(question.evidence) ? <Check size={14} /> : null}
          </button>;
        })}
      </div>
    </div>
    <div className="interview-subtitle" aria-live="polite">
      {statement ? <><strong>{t(suspect.name)}</strong><p>{t(statement.body)}</p></> : <p>{t('Choose a question to begin the interview.')}</p>}
    </div>
    <button type="button" className="quiet-button" onClick={onBack}><ArrowLeft size={16} />{t('Suspect interviews')}</button>
  </>;
}
