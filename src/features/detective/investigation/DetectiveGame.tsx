import { useEntrySound } from '../../../shared/hooks/useEntrySound';
import { GameLayout } from '../../../layouts/GameLayout';
import { BottomSheet } from '../../../shared/ui/BottomSheet';
import { PausePanel } from '../../../shared/ui/PausePanel';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Clock3, FileText, Fingerprint, MessageSquare, Search, Settings2, ShieldCheck } from 'lucide-react';
import { audio } from '../../../engine/audio/audio';
import { useText } from '../../../i18n/index';
import { InventoryPanel } from '../../../shared/ui/InventoryPanel';
import type { MenuPage } from '../../../layouts/MenuLayout';
import { SettingsPanel } from '../../../shared/ui/SettingsPanel';
import { Modal } from '../../../shared/ui/Modal';
import { SceneViewport } from '../../../engine/scene/SceneViewport';
import type { Settings } from '../../../storage/settings';
import { caseRooms, evidenceCategories, freshCase, minutes, solvedCase, timePattern, type CaseAttempt, type CaseFile, type Evidence } from '../schema';
import { InterviewPanel } from './InterviewPanel';

type Overlay = { kind: 'intro' | 'board' | 'interviews' | 'timeline' | 'accuse' | 'settings' | 'restart' | 'verdict' | 'pause' | 'item' | 'object' | 'suspect'; id?: string };

function EvidenceDetail({ file, evidence }: { file: CaseFile; evidence: Evidence }) {
  const t = useText();
  return <div className="evidence-detail">
    <span className="case-label">{t(evidence.kind)}</span>
    {evidence.stamp && <strong className="evidence-stamp">{evidence.stamp}</strong>}
    <p>{t(evidence.body)}</p>
    {evidence.id === file.timeline.record && <dl className="record-visits">
      {(file.timeline.visits ?? []).map(({ badge, start, end }) => <div key={badge}><dt>{badge}</dt><dd>{start}–{end}</dd></div>)}
    </dl>}
  </div>;
}

function TimeField({ value, onChange, label = 'Corrected removal time' }: { value: string; onChange: (time: string) => void; label?: string }) {
  const t = useText();
  return <label className="case-field time-field">
    {t(label)}
    <input type="time" value={value} onChange={(event) => onChange(event.target.value)} />
  </label>;
}

function Timeline({ file, attempt, onTime }: { file: CaseFile; attempt: CaseAttempt; onTime: (time: string) => void }) {
  const t = useText();
  const { visits = [], record, events, window } = file.timeline;
  const rows = events
    ? events.filter((event) => attempt.found.includes(event.evidence))
    : record && attempt.found.includes(record) ? visits.map((visit) => ({ ...visit, id: visit.badge, label: visit.badge })) : [];
  const start = window ? minutes(window.start) : Math.floor(Math.min(...visits.map((visit) => minutes(visit.start))) / 5) * 5;
  const end = window ? minutes(window.end) : Math.ceil(Math.max(...visits.map((visit) => minutes(visit.end))) / 5) * 5;
  const offset = (time: number) => 100 * (time - start) / (end - start);
  const mark = attempt.time && minutes(attempt.time) >= start && minutes(attempt.time) <= end ? offset(minutes(attempt.time)) : null;
  const timeLabel = (time: number) => String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
  return <>
    <p>{t(events ? 'Compare the claims and verified events. Set your estimated removal time to mark it across the timeline.' : 'Align your estimated removal time with the authenticated visits. Your time is carried into the accusation.')}</p>
    <TimeField value={attempt.time} onChange={onTime} label={events ? 'Theft time' : undefined} />
    {rows.length > 0 ? (
      <div className="timeline-display" aria-label={t(events ? 'Collected events' : 'Authenticated visits')}>
        <div className="timeline-scale"><span>{timeLabel(start)}</span><span>{timeLabel(end)}</span></div>
        {rows.map((visit) => {
          const left = offset(minutes(visit.start));
          const width = visit.end ? offset(minutes(visit.end)) - left : 0;
          return <div className="visit" key={visit.id}>
            <div><strong>{t(visit.label)}</strong><span>{visit.start}{visit.end && '–' + visit.end}</span></div>
            <div className="visit-track" aria-hidden="true">
              <span className={visit.end ? "visit-bar" : "visit-bar visit-event"} style={{ left: left + '%', width: width + '%' }} />
              {mark !== null && <span className="visit-mark" style={{ left: mark + '%' }} />}
            </div>
          </div>;
        })}
      </div>
    ) : <p className="case-tip">{t(events ? 'Collect the station records and interview statements to plot events.' : 'Find the authenticated gallery access log to plot the visits.')}</p>}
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
  const [attempt, setAttempt] = useState(() => initial ?? freshCase(file));
  const [started, setStarted] = useState(Boolean(initial));
  const [complete, setComplete] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(() => initial ? null : { kind: 'intro' });
  const [feedback, setFeedback] = useState(false);
  const [run, setRun] = useState(0);
  useEntrySound(started, run);
  const [entrance, setEntrance] = useState<'left' | 'right'>();
  const rooms = useMemo(() => caseRooms(file), [file]);
  const room = rooms.find(({ id }) => id === attempt.room) ?? rooms[0];
  const ambience = room.ambience ?? file.ambience;
  const found = useMemo(() => new Set(attempt.found), [attempt.found]);
  const collected = attempt.found.flatMap((id) => file.evidence.find((item) => item.id === id) ?? []);
  const live = started && !complete && overlay?.kind !== 'settings' && overlay?.kind !== 'restart' && overlay?.kind !== 'pause';
  const settingsFromPause = useRef(false);

  useEffect(() => {
    if (overlay) return;
    function pause(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.fullscreenElement) return;
      event.preventDefault();
      setOverlay({ kind: 'pause' });
    }
    window.addEventListener('keydown', pause);
    return () => window.removeEventListener('keydown', pause);
  }, [overlay]);

  useLayoutEffect(() => {
    if (started && !complete) onSave(file.id, attempt);
  }, [started, complete, file.id, attempt, onSave]);

  useEffect(() => {
    if (!live) return;
    audio.setRoom(ambience);
    return () => audio.setRoom(null);
  }, [live, ambience]);

  function collect(id: string) {
    if (found.has(id)) return;
    setAttempt((state) => state.found.includes(id) ? state : { ...state, found: [...state.found, id] });
    audio.play('key');
  }

  function inspect(id: string) {
    const object = room.objects.find((candidate) => candidate.id === id);
    if (!object) return;
    if (object.door && rooms.some(({ id }) => id === object.door?.room)) {
      setEntrance(object.door.entrance);
      edit({ room: object.door.room });
      audio.play('door-study');
      return;
    }
    if (object.suspect) {
      setOverlay({ kind: 'suspect', id: object.suspect });
      return;
    }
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
    setAttempt(freshCase(file));
    setComplete(false);
    setFeedback(false);
    setEntrance(undefined);
    setRun((value) => value + 1);
    setOverlay(null);
  }

  const close = () => setOverlay(null);
  const open = (kind: Overlay['kind']) => {
    setFeedback(false);
    setOverlay({ kind });
  };
  const object = overlay?.kind === 'object' ? room.objects.find(({ id }) => id === overlay.id) : undefined;
  const evidenceId = object?.evidence ?? (overlay?.kind === 'item' ? overlay.id : '');
  const evidence = file.evidence.find(({ id }) => id === evidenceId);
  const interview = overlay?.kind === 'suspect' ? file.suspects.find(({ id }) => id === overlay.id) : undefined;
  const categorized = file.evidence.some((item) => item.category);
  const hints = file.hints ?? [];
  const currentHint = hints[attempt.hints - 1];
  const notes = [
    { kind: 'board', title: 'Evidence Board', Icon: Fingerprint },
    { kind: 'interviews', title: 'Suspect interviews', Icon: MessageSquare },
    { kind: 'timeline', title: 'Reconstruct timeline', Icon: Clock3 },
    { kind: 'accuse', title: 'Make an accusation', Icon: ShieldCheck },
  ] as const;

  const inventoryPanel = <InventoryPanel slots={Math.max(2, collected.length)} collected={collected} title="Evidence inventory"
            icon={() => <FileText size={21} />} onInspect={(id) => setOverlay({ kind: 'item', id })} />;
  const tools = [
    { label: 'Evidence', icon: <Fingerprint size={17} />, onClick: () => open('board') },
    { label: 'Suspects', icon: <MessageSquare size={17} />, onClick: () => open('interviews') },
    { label: 'Timeline', icon: <Clock3 size={17} />, onClick: () => open('timeline') },
    { label: 'Accuse', icon: <ShieldCheck size={17} />, onClick: () => open('accuse') },
  ];
  return <GameLayout mode="detective" title={t(file.title)} summary={t(file.summary)}
    subtitle={t('Case {number}', { number: String(file.number).padStart(2, '0') }) + ' · ' + t(rooms.length > 1 ? room.name : file.location)}
    brand={<><span className="brand-icon"><Search size={20} /></span>{t('Detective')}</>}
    actions={<><button type="button" className="quiet-button" onClick={() => onExit('cases')}>{t('Cases')}</button>
          <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
          <button type="button" className="quiet-button" aria-label={t('Settings')} onClick={() => { settingsFromPause.current = false; open('settings'); }}><Settings2 size={18} /></button></>} scene={<div className={rooms.length > 1 ? 'case-room-entry' : ''} key={room.id + ':' + run}>
          <SceneViewport objects={room.objects} flags={found} roomName={room.name} onInspect={inspect} buildRoom={room.buildRoom}
            quality={settings.quality} sensitivity={settings.sensitivity} activeAnimation={live && !overlay} entrance={entrance} markers={settings.markers} />
        </div>} panels={<><section className="side-panel case-tools">
            <div className="side-title"><Search size={17} /><h2>{t('Investigation')}</h2></div>
            <div className="case-actions">
              {notes.map(({ kind, title, Icon }) => <button type="button" className="menu-action" key={kind} onClick={() => open(kind)}>
                <Icon size={16} />{t(title)}<ChevronRight size={14} />
              </button>)}
            </div>
            {settings.hints && hints.length > 0 && <div className="case-hints">
              {currentHint && <p aria-live="polite">{t(currentHint)}</p>}
              <button type="button" className="quiet-button" disabled={attempt.hints >= hints.length}
                onClick={() => edit({ hints: attempt.hints + 1 })}>{t(attempt.hints ? 'Next hint' : 'Reveal hint')}</button>
            </div>}
            <button type="button" className="quiet-button" onClick={() => open('restart')}>{t('Restart case')}</button>
          </section>
          {inventoryPanel}</>}
    tools={tools} settings={settings} onSettings={onSettings} onPause={() => open('pause')}>
    {overlay?.kind === 'pause' && <PausePanel onClose={close} onSettings={() => { settingsFromPause.current = true; open('settings'); }}>
      <button type="button" className="menu-action" onClick={() => open('restart')}>{t('Restart case')}<ChevronRight size={17} /></button>
      <button type="button" className="menu-action" onClick={() => onExit('cases')}>{t('Case Selection')}<ChevronRight size={17} /></button>
      <button type="button" className="menu-action" onClick={() => onExit('home')}>{t('Return to Main Menu')}<ChevronRight size={17} /></button>
    </PausePanel>}

    {(object || evidence) && <Modal key={object?.id ?? ('evidence-' + evidence?.id)} title={t(object?.name ?? evidence!.name)} onClose={close}>
      {object && <p>{t(object.description)}</p>}
      {evidence && <EvidenceDetail file={file} evidence={evidence} />}
    </Modal>}

    {overlay?.kind === 'intro' && <Modal key="intro" title={t(file.title)} className="opening">
      <div className="opening-label">{t('Case briefing')}</div>
      <p>{t(file.opening)}</p>
      <div className="dialog-actions">
        <button type="button" className="primary-button" data-silent onClick={() => { setStarted(true); close(); }}>{t('Begin investigation')}<ArrowRight size={16} /></button>
        <button type="button" className="quiet-button" onClick={() => onExit('cases')}>{t('Cases')}</button>
      </div>
    </Modal>}

    {overlay?.kind === 'board' && <BottomSheet key="board" title={t('Evidence Board')} className="detective-modal" onClose={close}>
      {collected.length === 0 && <p>{t(rooms.length > 1 ? 'Inspect station objects and record interviews to build your evidence board.' : 'Inspect gallery objects and record interviews to build your evidence board.')}</p>}
      {(categorized ? evidenceCategories.map((category) => ({ category, items: collected.filter((item) => item.category === category) }))
        : [{ category: '', items: collected }]).filter(({ items }) => items.length).map(({ category, items }) => (
        <section className="evidence-category" key={category}>
          {category && <h3>{t(category)}</h3>}
          <div className="evidence-board">
            {items.map((item) => <article key={item.id}><h3>{t(item.name)}</h3><EvidenceDetail file={file} evidence={item} /></article>)}
          </div>
        </section>
      ))}
    </BottomSheet>}

    {overlay?.kind === 'interviews' && <BottomSheet key="interviews" title={t('Suspect interviews')} className="detective-modal" onClose={close}>
      <div className="interviews">
        {file.suspects.map((suspect) => <article key={suspect.id} className="interview">
          <span className="suspect-mark" aria-hidden="true">{suspect.name.slice(0, 1)}</span>
          <div>
            <h3>{t(suspect.name)}</h3><span className="case-label">{t(suspect.role)}</span>
            {suspect.questions ? <button type="button" className="quiet-button" onClick={() => setOverlay({ kind: 'suspect', id: suspect.id })}>
              {t('Interview {name}', { name: t(suspect.name) })}
            </button> : suspect.evidence && (found.has(suspect.evidence)
              ? <blockquote>{t(file.evidence.find((item) => item.id === suspect.evidence)?.body ?? '')}</blockquote>
              : <button type="button" className="quiet-button" data-silent onClick={() => collect(suspect.evidence!)}>
                {t('Interview {name}', { name: t(suspect.name) })}
              </button>)}
          </div>
        </article>)}
      </div>
    </BottomSheet>}

    {interview && <Modal key={interview.id} title={t(interview.name)} className="detective-modal" onClose={close}>
      <InterviewPanel suspect={interview} file={file} found={found} quality={settings.quality}
        onAnswer={collect} onBack={() => open('interviews')} />
    </Modal>}

    {overlay?.kind === 'timeline' && <BottomSheet key="timeline" title={t('Reconstruct timeline')} className="detective-modal" onClose={close}>
      <Timeline file={file} attempt={attempt} onTime={(time) => edit({ time })} />
    </BottomSheet>}

    {overlay?.kind === 'accuse' && <BottomSheet key="accuse" title={t('Make an accusation')} className="detective-modal" onClose={close}>
      <form onSubmit={(event) => { event.preventDefault(); accuse(); }}>
        <p>{t(file.findings ? 'Choose a suspect, enter the theft time, explain your findings, and select {count} supporting records.' : 'Choose a suspect, enter the corrected removal time, and select {count} supporting records.', { count: file.solution.support.length })}</p>
        <div className="accusation-fields">
          <div className="case-field"><label htmlFor={suspectId}>{t('Suspect')}</label>
            <select id={suspectId} value={attempt.suspect} onChange={(event) => edit({ suspect: event.target.value })}>
              <option value="">{t('Choose a suspect')}</option>
              {file.suspects.map(({ id, name }) => <option key={id} value={id}>{t(name)}</option>)}
            </select>
          </div>
          <TimeField value={attempt.time} onChange={(time) => edit({ time })} label={file.findings ? 'Theft time' : undefined} />
        </div>
        {file.findings && <div className="case-findings">
          {file.findings.map((finding) => <label className="case-field" key={finding.id}>{t(finding.label)}
            <select aria-label={t(finding.label)} value={attempt.findings[finding.id] ?? ''} onChange={(event) => edit({ findings: { ...attempt.findings, [finding.id]: event.target.value } })}>
              <option value="">{t('Choose a finding')}</option>
              {finding.options.map((option) => <option value={option.id} key={option.id}>{t(option.label)}</option>)}
            </select>
          </label>)}
        </div>}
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
        <button type="submit" className="primary-button" data-silent disabled={!attempt.suspect || !timePattern.test(attempt.time) || !attempt.support.length || file.findings?.some(({ id }) => !attempt.findings[id])}>
          {t('Submit accusation')}<ArrowRight size={16} />
        </button>
      </form>
    </BottomSheet>}

    {overlay?.kind === 'settings' && <Modal key="settings" title={t('Settings')} className="settings-modal" onClose={settingsFromPause.current ? () => open('pause') : close}>
      <SettingsPanel settings={settings} onChange={onSettings} canReset={started} onReset={onReset} resetLabel="Reset Detective progress" />
    </Modal>}

    {overlay?.kind === 'restart' && <Modal key="restart" title={t('Restart this case?')} onClose={close}>
      <p>{t('This clears the evidence and accusation draft for this attempt. Completed cases stay recorded.')}</p>
      <button type="button" className="primary-button" onClick={restart}>{t('Restart case')}</button>
    </Modal>}

    {overlay?.kind === 'verdict' && <Modal key="verdict" title={t('Case closed')} className="victory">
      <div className="victory-icon"><Check size={38} /></div>
      {!file.findings && <strong>{t(file.suspects.find(({ id }) => id === attempt.suspect)!.name)} · {attempt.time}</strong>}
      <p>{t(file.solution.verdict)}</p>
      <div className="dialog-actions">
        <button type="button" className="primary-button" onClick={() => onExit('cases')}>{t('Case Selection')}</button>
        <button type="button" className="quiet-button" onClick={restart}>{t('Replay case')}</button>
        <button type="button" className="quiet-button" onClick={() => onExit('home')}>{t('Main Menu')}</button>
      </div>
    </Modal>}
  </GameLayout>;
}



