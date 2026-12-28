import { useEffect, useId, useLayoutEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Clock3, FileText, Fingerprint, MessageSquare, Search, Settings2, ShieldCheck } from 'lucide-react';
import { audio } from '../audio';
import { useText } from '../i18n';
import { InventoryPanel } from '../InventoryPanel';
import { SettingsPanel, type MenuPage } from '../Menu';
import { Modal } from '../Modal';
import { RoomView } from '../RoomView';
import type { Settings } from '../save';
import { freshCase, minutes, solvedCase, timePattern, type CaseAttempt, type CaseFile, type Evidence } from './case';

type Overlay = { kind: 'intro' | 'board' | 'interviews' | 'timeline' | 'accuse' | 'settings' | 'restart' | 'verdict' | 'item' | 'object'; id?: string };

function EvidenceDetail({ file, evidence }: { file: CaseFile; evidence: Evidence }) {
  const t = useText();
  return <div className="evidence-detail">
    <span className="case-label">{t(evidence.kind)}</span>
    {evidence.stamp && <strong className="evidence-stamp">{evidence.stamp}</strong>}
    <p>{t(evidence.body)}</p>
    {evidence.id === file.timeline.record && <dl className="record-visits">
      {file.timeline.visits.map(({ badge, start, end }) => <div key={badge}><dt>{badge}</dt><dd>{start}–{end}</dd></div>)}
    </dl>}
  </div>;
}

function TimeField({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const t = useText();
  return <label className="case-field time-field">
    {t('Corrected removal time')}
    <input type="time" value={value} onChange={(event) => onChange(event.target.value)} />
  </label>;
}

function Timeline({ file, attempt, onTime }: { file: CaseFile; attempt: CaseAttempt; onTime: (time: string) => void }) {
  const t = useText();
  const visits = file.timeline.visits;
  const start = Math.floor(Math.min(...visits.map((visit) => minutes(visit.start))) / 5) * 5;
  const end = Math.ceil(Math.max(...visits.map((visit) => minutes(visit.end))) / 5) * 5;
  const offset = (time: number) => 100 * (time - start) / (end - start);
  const mark = attempt.time && minutes(attempt.time) >= start && minutes(attempt.time) <= end ? offset(minutes(attempt.time)) : null;
  const timeLabel = (time: number) => String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
  return <>
    <p>{t('Align your estimated removal time with the authenticated visits. Your time is carried into the accusation.')}</p>
    <TimeField value={attempt.time} onChange={onTime} />
    {attempt.found.includes(file.timeline.record) ? (
      <div className="timeline-display" aria-label={t('Authenticated visits')}>
        <div className="timeline-scale"><span>{timeLabel(start)}</span><span>{timeLabel(end)}</span></div>
        {visits.map((visit) => {
          const left = offset(minutes(visit.start));
          const width = offset(minutes(visit.end)) - left;
          return <div className="visit" key={visit.badge}>
            <div><strong>{visit.badge}</strong><span>{visit.start}–{visit.end}</span></div>
            <div className="visit-track" aria-hidden="true">
              <span className="visit-bar" style={{ left: left + '%', width: width + '%' }} />
              {mark !== null && <span className="visit-mark" style={{ left: mark + '%' }} />}
            </div>
          </div>;
        })}
      </div>
    ) : <p className="case-tip">{t('Find the authenticated gallery access log to plot the visits.')}</p>}
  </>;
}

export function DetectiveGame({ file, initial, settings, onSettings, onSave, onComplete, onExit, onReset }: {
  file: CaseFile;
  initial?: CaseAttempt;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onSave: (id: string, attempt: CaseAttempt) => void;
  onComplete: (id: string) => void;
  onExit: (page: MenuPage) => void;
  onReset: () => void;
}) {
  const t = useText();
  const suspectId = useId();
  const [attempt, setAttempt] = useState(() => initial ?? freshCase());
  const [started, setStarted] = useState(Boolean(initial));
  const [complete, setComplete] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(() => initial ? null : { kind: 'intro' });
  const [feedback, setFeedback] = useState(false);
  const [run, setRun] = useState(0);
  const found = useMemo(() => new Set(attempt.found), [attempt.found]);
  const collected = attempt.found.flatMap((id) => file.evidence.find((item) => item.id === id) ?? []);
  const live = started && !complete && overlay?.kind !== 'settings' && overlay?.kind !== 'restart';

  useLayoutEffect(() => {
    if (started && !complete) onSave(file.id, attempt);
  }, [started, complete, file.id, attempt, onSave]);

  useEffect(() => {
    if (!live) return;
    audio.setRoom(file.ambience);
    return () => audio.setRoom(null);
  }, [live, file.ambience]);

  function collect(id: string) {
    if (found.has(id)) return;
    setAttempt((state) => state.found.includes(id) ? state : { ...state, found: [...state.found, id] });
    audio.play('key');
  }

  function inspect(id: string) {
    const object = file.objects.find((candidate) => candidate.id === id);
    if (!object) return;
    if (object.evidence) collect(object.evidence);
    setOverlay({ kind: 'object', id });
  }

  function edit(patch: Partial<CaseAttempt>) {
    setAttempt((state) => ({ ...state, ...patch }));
    setFeedback(false);
  }

  function accuse() {
    if (!solvedCase(file, attempt)) {
      setFeedback(true);
      audio.play('incorrect');
      return;
    }
    setComplete(true);
    onComplete(file.id);
    audio.play('correct');
    audio.play('complete', .17);
    setOverlay({ kind: 'verdict' });
  }

  function restart() {
    setAttempt(freshCase());
    setComplete(false);
    setFeedback(false);
    setRun((value) => value + 1);
    setOverlay(null);
  }

  const close = () => setOverlay(null);
  const open = (kind: Overlay['kind']) => {
    setFeedback(false);
    setOverlay({ kind });
  };
  const object = overlay?.kind === 'object' ? file.objects.find(({ id }) => id === overlay.id) : undefined;
  const evidenceId = object?.evidence ?? (overlay?.kind === 'item' ? overlay.id : '');
  const evidence = file.evidence.find(({ id }) => id === evidenceId);
  const notes = [
    { kind: 'board', title: 'Evidence Board', Icon: Fingerprint },
    { kind: 'interviews', title: 'Suspect interviews', Icon: MessageSquare },
    { kind: 'timeline', title: 'Reconstruct timeline', Icon: Clock3 },
    { kind: 'accuse', title: 'Make an accusation', Icon: ShieldCheck },
  ] as const;

  return <div className="game-screen detective-game screen-entry">
    <header className="topbar">
      <div className="wide topbar-inner">
        <div className="wordmark"><span className="brand-icon"><Search size={20} /></span>{t('Detective')}</div>
        <div className="top-actions">
          <button type="button" className="quiet-button" onClick={() => onExit('cases')}>{t('Cases')}</button>
          <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
          <button type="button" className="quiet-button" aria-label={t('Settings')} onClick={() => open('settings')}><Settings2 size={18} /></button>
        </div>
      </div>
    </header>
    <main className="wide main">
      <div className="level-header">
        <div>
          <div className="level-kicker"><span />{t('Case {number}', { number: String(file.number).padStart(2, '0') })} · {t(file.location)}</div>
          <h1>{t(file.title)}</h1>
          <p>{t(file.summary)}</p>
        </div>
      </div>
      <div className="game-layout">
        <RoomView key={run} objects={file.objects} flags={found} roomName={file.location} onInspect={inspect} buildRoom={file.buildRoom}
          quality={settings.quality} sensitivity={settings.sensitivity} activeAnimation={live && !overlay} />
        <aside className="side detective-tools">
          <section className="side-panel case-tools">
            <div className="side-title"><Search size={17} /><h2>{t('Investigation')}</h2></div>
            <div className="case-actions">
              {notes.map(({ kind, title, Icon }) => <button type="button" className="menu-action" key={kind} onClick={() => open(kind)}>
                <Icon size={16} />{t(title)}<ChevronRight size={14} />
              </button>)}
            </div>
            <button type="button" className="quiet-button" onClick={() => open('restart')}>{t('Restart case')}</button>
          </section>
          <InventoryPanel slots={Math.max(2, collected.length)} collected={collected} title="Evidence inventory"
            icon={() => <FileText size={21} />} onInspect={(id) => setOverlay({ kind: 'item', id })} />
        </aside>
      </div>
    </main>

    {(object || evidence) && <Modal key={object?.id ?? ('evidence-' + evidence?.id)} title={t(object?.name ?? evidence!.name)} onClose={close}>
      {object && <p>{t(object.description)}</p>}
      {evidence && <EvidenceDetail file={file} evidence={evidence} />}
    </Modal>}

    {overlay?.kind === 'intro' && <Modal key="intro" title={t(file.title)} className="opening">
      <div className="opening-label">{t('Case briefing')}</div>
      <p>{t(file.opening)}</p>
      <div className="dialog-actions">
        <button type="button" className="primary-button" onClick={() => { setStarted(true); close(); }}>{t('Begin investigation')}<ArrowRight size={16} /></button>
        <button type="button" className="quiet-button" onClick={() => onExit('cases')}>{t('Cases')}</button>
      </div>
    </Modal>}

    {overlay?.kind === 'board' && <Modal key="board" title={t('Evidence Board')} className="detective-modal" onClose={close}>
      {collected.length === 0 && <p>{t('Inspect gallery objects and record interviews to build your evidence board.')}</p>}
      <div className="evidence-board">
        {collected.map((item) => <article key={item.id}><h3>{t(item.name)}</h3><EvidenceDetail file={file} evidence={item} /></article>)}
      </div>
    </Modal>}

    {overlay?.kind === 'interviews' && <Modal key="interviews" title={t('Suspect interviews')} className="detective-modal" onClose={close}>
      <div className="interviews">
        {file.suspects.map((suspect) => <article key={suspect.id} className="interview">
          <span className="suspect-mark" aria-hidden="true">{suspect.name.slice(0, 1)}</span>
          <div>
            <h3>{t(suspect.name)}</h3><span className="case-label">{t(suspect.role)}</span>
            {found.has(suspect.evidence) ? <blockquote>{t(file.evidence.find((item) => item.id === suspect.evidence)?.body ?? '')}</blockquote> :
              <button type="button" className="quiet-button" data-silent onClick={() => collect(suspect.evidence)}>
                {t('Interview {name}', { name: t(suspect.name) })}
              </button>}
          </div>
        </article>)}
      </div>
    </Modal>}

    {overlay?.kind === 'timeline' && <Modal key="timeline" title={t('Reconstruct timeline')} className="detective-modal" onClose={close}>
      <Timeline file={file} attempt={attempt} onTime={(time) => edit({ time })} />
    </Modal>}

    {overlay?.kind === 'accuse' && <Modal key="accuse" title={t('Make an accusation')} className="detective-modal" onClose={close}>
      <form onSubmit={(event) => { event.preventDefault(); accuse(); }}>
        <p>{t('Choose a suspect, enter the corrected removal time, and select {count} supporting records.', { count: file.solution.support.length })}</p>
        <div className="accusation-fields">
          <div className="case-field"><label htmlFor={suspectId}>{t('Suspect')}</label>
            <select id={suspectId} value={attempt.suspect} onChange={(event) => edit({ suspect: event.target.value })}>
              <option value="">{t('Choose a suspect')}</option>
              {file.suspects.map(({ id, name }) => <option key={id} value={id}>{t(name)}</option>)}
            </select>
          </div>
          <TimeField value={attempt.time} onChange={(time) => edit({ time })} />
        </div>
        <fieldset className="supporting-evidence">
          <legend>{t('Supporting evidence')}</legend>
          {collected.length === 0 && <p>{t('No evidence collected yet.')}</p>}
          {collected.map(({ id, name }) => <label key={id}>
            <input type="checkbox" checked={attempt.support.includes(id)} onChange={(event) =>
              edit({ support: event.target.checked ? [...attempt.support, id] : attempt.support.filter((key) => key !== id) })} />
            {t(name)}
          </label>)}
        </fieldset>
        <p className="accusation-feedback" role="status">{feedback ? t('The suspect, time, or evidence does not fit. Review your case and try again.') : ''}</p>
        <button type="submit" className="primary-button" data-silent disabled={!attempt.suspect || !timePattern.test(attempt.time) || !attempt.support.length}>
          {t('Submit accusation')}<ArrowRight size={16} />
        </button>
      </form>
    </Modal>}

    {overlay?.kind === 'settings' && <Modal key="settings" title={t('Settings')} className="settings-modal" onClose={close}>
      <SettingsPanel settings={settings} onChange={onSettings} canReset={started} onReset={onReset} resetLabel="Reset Detective progress" />
    </Modal>}

    {overlay?.kind === 'restart' && <Modal key="restart" title={t('Restart this case?')} onClose={close}>
      <p>{t('This clears the evidence and accusation draft for this attempt. Completed cases stay recorded.')}</p>
      <button type="button" className="primary-button" onClick={restart}>{t('Restart case')}</button>
    </Modal>}

    {overlay?.kind === 'verdict' && <Modal key="verdict" title={t('Case closed')} className="victory">
      <div className="victory-icon"><Check size={38} /></div>
      <strong>{t(file.suspects.find(({ id }) => id === attempt.suspect)!.name)} · {attempt.time}</strong>
      <p>{t(file.solution.verdict)}</p>
      <div className="dialog-actions">
        <button type="button" className="primary-button" onClick={() => onExit('cases')}>{t('Case Selection')}</button>
        <button type="button" className="quiet-button" onClick={restart}>{t('Replay case')}</button>
        <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
      </div>
    </Modal>}
  </div>;
}



