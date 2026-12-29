import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Crown, Eye, Flame, LockKeyhole, Waves } from 'lucide-react';
import { audio } from '../../../../engine/audio/audio';
import { useText } from '../../../../i18n/index';
import type { Inspectable } from '../../schema';
import {
  aligned, casters, changeStep, compassMatches, directions, finalRecords, glyphItem, glyphs, mirrorDegrees, mirrorNotes,
  mirrors, placeGlyph, raysRequired, reflectionMatches, rotateShape, shadowsMatch, type Glyph, type MirrorProgress,
} from './mechanics';
import './mirror.css';

const icons = { Crown, Wave: Waves, Eye, Flame };
const bearing = (angle: number) => (angle > 0 ? '+' : angle < 0 ? '−' : '') + Math.abs(angle) + '°';

export function GlyphArt({ glyph, size = 23 }: { glyph: Glyph; size?: number }) {
  const Icon = icons[glyph];
  return <Icon size={size} aria-hidden="true" />;
}

function GlyphPlacement({ slots, labels, available, onChange }: {
  slots: (Glyph | '')[];
  labels: string[];
  available: Glyph[];
  onChange: (slots: (Glyph | '')[]) => void;
}) {
  const t = useText();
  const [held, setHeld] = useState<Glyph | ''>('');
  return <>
    <p className="mechanism-help">{t('Select a sign, then select its socket. Select a filled socket again to clear it.')}</p>
    <div className="glyph-rack" role="group" aria-label={t('Available signs')}>
      {glyphs.map((glyph) => <button type="button" key={glyph} className="glyph-choice" data-silent
        aria-label={t('Select {glyph}', { glyph: t(glyph) })} aria-pressed={held === glyph} disabled={!available.includes(glyph)}
        onClick={() => { setHeld(held === glyph ? '' : glyph); audio.play('keypad'); }}>
        <GlyphArt glyph={glyph} /><span>{t(glyph)}</span>
      </button>)}
    </div>
    <div className="glyph-sockets" role="group" aria-label={t('Sign sockets')}>
      {slots.map((glyph, index) => <button type="button" key={labels[index]} className="glyph-socket" data-silent
        aria-label={t('{slot} socket', { slot: t(labels[index]) })}
        aria-description={glyph ? t(glyph) : t('Empty')}
        onClick={() => {
          if (!held && !glyph) return;
          onChange(placeGlyph(slots, index, held));
          setHeld('');
          audio.play('keypad');
        }}>
        <span>{t(labels[index])}</span>{glyph ? <GlyphArt glyph={glyph} /> : <i aria-hidden="true" />}
        <small>{glyph ? t(glyph) : t('Empty')}</small>
      </button>)}
    </div>
  </>;
}

function Reflection({ id, progress, items, onChange, onCollect }: {
  id: string; progress: MirrorProgress; items: string[];
  onChange: (patch: Partial<MirrorProgress>) => void;
  onCollect: (item: string) => void;
}) {
  const t = useText();
  const index = mirrors.findIndex((mirror) => mirror.id === id);
  const mirror = mirrors[index];
  const position = progress.angles[index];
  const normal = mirrorDegrees[position];
  const known = raysRequired.every((item) => items.includes(item));
  const found = known && aligned(index, position);
  const recorded = items.includes(mirror.note);
  const point = (angle: number) => {
    const radians = angle * Math.PI / 180;
    return [120 + Math.sin(radians) * 93, 103 - Math.cos(radians) * 93];
  };
  const normalEnd = point(normal);
  const rayEnd = point(mirror.ray);
  const eyeEnd = point(mirror.eye);
  const reflectedEnd = point(2 * normal - mirror.ray);

  function rotate(delta: number) {
    const next = position + delta;
    if (next < 0 || next >= mirrorDegrees.length) return;
    onChange({ angles: progress.angles.map((value, i) => i === index ? next : value) });
    audio.play('keypad');
  }

  return <div className="reflection-control">
    <div className="optics-chart">
      <svg viewBox="0 0 240 120" aria-hidden="true">
        <path className="optic-baseline" d="M 40 103 H 200 M 120 103 V 9" />
        <line className="optic-normal" x1="120" y1="103" x2={normalEnd[0]} y2={normalEnd[1]} />
        {items.includes('lamp-survey') && <line className="optic-ray" x1={rayEnd[0]} y1={rayEnd[1]} x2="120" y2="103" />}
        {items.includes('lamp-survey') && <line className="optic-return" x1="120" y1="103" x2={reflectedEnd[0]} y2={reflectedEnd[1]} />}
        {items.includes('viewing-marks') && <circle className="optic-eye" cx={eyeEnd[0]} cy={eyeEnd[1]} r="5" />}
      </svg>
      <div className="optics-legend">
        <span>{t('Lamp')}: {items.includes('lamp-survey') ? bearing(mirror.ray) : '—'}</span>
        <span>{t('Viewing mark')}: {items.includes('viewing-marks') ? bearing(mirror.eye) : '—'}</span>
      </div>
    </div>
    <div className="mirror-turn">
      <button type="button" className="icon-button" aria-label={t('Turn mirror left')} disabled={position === 0} data-silent onClick={() => rotate(-1)}><ChevronLeft size={19} /></button>
      <output aria-label={t('Mirror bearing')}>{bearing(normal)}</output>
      <button type="button" className="icon-button" aria-label={t('Turn mirror right')} disabled={position === mirrorDegrees.length - 1} data-silent onClick={() => rotate(1)}><ChevronRight size={19} /></button>
    </div>
    {found ? <div className="reflected-inscription">
      <div aria-hidden="true">{mirror.icons.map((glyph) => <GlyphArt key={glyph} glyph={glyph} />)}</div>
      <p role="status">{t(mirror.mark)}</p>
      <button type="button" className="primary-button" disabled={recorded} onClick={() => onCollect(mirror.note)}>
        <Check size={16} />{t(recorded ? 'Reflection recorded' : 'Record reflection')}
      </button>
    </div> : <p className="mechanism-help" role="status">
      {t(known ? 'The reflected beam misses the viewing mark.' : 'Find the lamp survey and viewing marks to read the reflected beam.')}
    </p>}
  </div>;
}

function ShapeComparison({ index, value }: { index: number; value: number }) {
  const t = useText();
  const shape = casters[index];
  const points = (rotation: number) => rotateShape(shape.points, rotation).map(([x, y]) => (x * 39 + 50) + ',' + (-y * 39 + 50)).join(' ');
  // The first asymmetrical corner is also announced for players comparing the shapes by ear.
  function corner(rotation: number) {
    const [[x, y]] = rotateShape(shape.points, rotation);
    const steps = ['East', 'North-east', 'North', 'North-west', 'West', 'South-west', 'South', 'South-east'];
    return t(steps[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]);
  }
  return <svg viewBox="0 0 100 100" role="img"
    aria-label={t('Marked corner on target: {target}. Marked corner on cast shadow: {current}.', { target: corner(shape.target), current: corner(value) })}>
    <line x1="50" y1="8" x2="50" y2="92" className="shadow-cross" />
    <line x1="8" y1="50" x2="92" y2="50" className="shadow-cross" />
    <polygon points={points(value)} className="cast-outline" />
    <polygon points={points(shape.target)} className="target-outline" />
    {(() => {
      const [[a, b]] = rotateShape(shape.points, shape.target);
      const [[x, y]] = rotateShape(shape.points, value);
      return <><circle className="cast-corner" cx={x * 39 + 50} cy={-y * 39 + 50} r="2.4" />
        <circle className="target-corner" cx={a * 39 + 50} cy={-b * 39 + 50} r="2.7" /></>;
    })()}
  </svg>;
}

export function MirrorMechanism({ object, progress, flags, items, onChange, onCollect, onAdvance, onEscape }: {
  object: Inspectable; progress: MirrorProgress; flags: ReadonlySet<string>; items: string[];
  onChange: (patch: Partial<MirrorProgress>) => void;
  onCollect: (item: string) => void;
  onAdvance: (flag: 'reflection-solved' | 'shadow-solved') => void;
  onEscape: () => void;
}) {
  const t = useText();
  const [feedback, setFeedback] = useState('');
  function change(patch: Partial<MirrorProgress>) {
    onChange(patch);
    setFeedback('');
  }
  function wrong(text: string) {
    setFeedback(text);
    audio.play('incorrect');
  }
  const status = <p className="mechanism-feedback" role="status">{t(feedback)}</p>;

  if (object.mechanism === 'mirror') return <Reflection id={object.id} progress={progress} items={items} onChange={change} onCollect={onCollect} />;

  if (object.mechanism === 'order') {
    if (flags.has('reflection-solved')) return <div className="mirror-instructions">
      <h3>{t('Spotlight instructions')}</h3>
      <p>{t('The beam is on. Turn each casting until its shadow lies inside the matching outline. When all three match, test the wall.')}</p>
      <div className="recorded-order" aria-label={t('Recorded reflection order')}>
        {progress.order.map((glyph) => glyph && <span key={glyph}><GlyphArt glyph={glyph} />{t(glyph)}</span>)}
      </div>
    </div>;
    if (!mirrorNotes.every((note) => items.includes(note))) return <p className="panel-offline"><LockKeyhole size={17} />{t('Record all three reflected inscriptions first.')}</p>;
    return <>
      <GlyphPlacement slots={progress.order} labels={['First', 'Second', 'Third', 'Fourth']} available={[...glyphs]} onChange={(order) => change({ order })} />
      {status}
      <button type="button" className="primary-button" data-silent disabled={progress.order.includes('')} onClick={() => {
        if (reflectionMatches(progress.order)) onAdvance('reflection-solved');
        else wrong('The inscriptions do not support that order.');
      }}>{t('Set reflection order')}</button>
    </>;
  }

  if (object.mechanism === 'shadows') {
    if (!flags.has('reflection-solved')) return <p className="panel-offline"><LockKeyhole size={17} />{t('The spotlight is off. Solve the reflection frieze to power it.')}</p>;
    if (flags.has('shadow-solved')) return <p className="panel-online"><Check size={17} />{t('The silhouettes match. The concealed doorway is open.')}</p>;
    const focus = casters.findIndex(({ id }) => id === object.id);
    const order = casters.map((_, index) => index).sort((a, b) => Number(b === focus) - Number(a === focus));
    return <>
      <p className="mechanism-help">{t('Compare each cast shadow with the dashed target. Use the marked corner to track rotation.')}</p>
      <div className="shadow-grid">
        {order.map((index) => <section className="shadow-card" key={casters[index].id}>
          <h3>{t(casters[index].name)}</h3>
          <ShapeComparison index={index} value={progress.shadows[index]} />
          <div className="mirror-turn">
            {[-1, 1].map((delta) => <button type="button" key={delta} data-silent className="icon-button"
              aria-label={t(delta < 0 ? 'Turn {object} left' : 'Turn {object} right', { object: t(casters[index].name) })}
              onClick={() => {
                change({ shadows: progress.shadows.map((value, i) => i === index ? changeStep(value, delta, 8) : value) });
                audio.play('keypad');
              }}>{delta < 0 ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button>)}
          </div>
        </section>)}
      </div>
      {status}
      <button type="button" className="primary-button" data-silent onClick={() => {
        if (shadowsMatch(progress.shadows)) onAdvance('shadow-solved');
        else wrong('The shadows still cross the target outlines.');
      }}>{t('Test silhouettes')}</button>
    </>;
  }

  const ready = flags.has('shadow-solved') && finalRecords.every((record) => items.includes(record)) && glyphs.every((glyph) => items.includes(glyphItem(glyph)));
  return <>
    <div className="recorded-order" aria-label={t('Recorded reflection order')}>
      {progress.order.map((glyph) => glyph && <span key={glyph}><GlyphArt glyph={glyph} />{t(glyph)}</span>)}
    </div>
    <GlyphPlacement slots={progress.compass} labels={[...directions]} available={glyphs.filter((glyph) => items.includes(glyphItem(glyph)))}
      onChange={(compass) => change({ compass })} />
    {!ready && <p className="mechanism-help">{t('Bring both compass records and all four medallions to confirm the placement.')}</p>}
    {status}
    <button type="button" className="primary-button" data-silent disabled={!ready || progress.compass.includes('')} onClick={() => {
      if (compassMatches(progress.order, progress.compass)) onEscape();
      else wrong('The medallions do not agree with both compass records.');
    }}>{t('Turn the compass')}</button>
  </>;
}
