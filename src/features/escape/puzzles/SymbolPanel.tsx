import { useState } from 'react';
import { Check, Circle, Delete, LockKeyhole, RotateCcw, Square, Star, Triangle } from 'lucide-react';
import { meets, type SymbolName, type SymbolPuzzle } from '../schema';
import { useText } from '../../../i18n/index';
import { audio } from '../../../engine/audio/audio';

const symbolIcons = { Circle, Square, Star, Triangle };

export function SymbolPanel({ puzzle, flags, input, onInput, onEscape }: {
  puzzle: SymbolPuzzle;
  flags: ReadonlySet<string>;
  input: string[];
  onInput: (entry: string[]) => void;
  onEscape: () => void;

}) {
  const t = useText();
  const sequence = input as SymbolName[];
  const [feedback, setFeedback] = useState('');
  if (!flags.has(puzzle.poweredBy)) {
    return <div className="panel-offline"><LockKeyhole size={17} />{t('Offline. Restore power at the electrical panel.')}</div>;
  }

  function edit(next: SymbolName[]) {
    audio.play('keypad');
    onInput(next);
    setFeedback('');
  }

  function submit() {
    if (!meets(flags, puzzle.requires)) {
      setFeedback('Recover all three records before confirming the sequence.');
      audio.play('incorrect');
    } else if (!sequence.every((symbol, index) => symbol === puzzle.solution[index])) {
      onInput([]);
      audio.play('incorrect');
      setFeedback('Incorrect sequence. Try again.');
    } else {
      onEscape();
    }
  }

  return (
    <div className="symbol-panel" role="group" aria-label={t('Symbol input')}>
      <div className="panel-online"><span />{t('Power restored')}</div>
      <ol className="symbol-slots" aria-label={t('Entered sequence')}>
        {puzzle.solution.map((_, index) => {
          const symbol = sequence[index];
          const Icon = symbol && symbolIcons[symbol];
          return <li key={index} aria-label={t(symbol ?? 'Empty')}>{Icon ? <Icon size={24} aria-hidden="true" /> : <span>{index + 1}</span>}</li>;
        })}
      </ol>
      <div className="symbol-choices">
        {puzzle.choices.map((symbol) => {
          const Icon = symbolIcons[symbol];
          return <button
            data-silent
            key={symbol}
            type="button"
            aria-pressed={sequence.includes(symbol)}
            onClick={() => {
              if (!sequence.includes(symbol) && sequence.length < puzzle.solution.length) edit([...sequence, symbol]);
            }}
          ><Icon size={20} />{t(symbol)}</button>;
        })}
      </div>
      <div className="symbol-actions">
        <button type="button" data-silent className="icon-button" aria-label={t('Undo last symbol')} disabled={!sequence.length} onClick={() => edit(sequence.slice(0, -1))}><Delete size={17} /></button>
        <button type="button" data-silent className="icon-button" aria-label={t('Clear symbols')} disabled={!sequence.length} onClick={() => edit([])}><RotateCcw size={16} /></button>
        <button type="button" data-silent className="primary-button" disabled={sequence.length !== puzzle.solution.length} onClick={submit}><Check size={16} />{t('Submit sequence')}</button>
      </div>
      <p className="symbol-feedback" role="status">{t(feedback)}</p>
    </div>
  );
}



