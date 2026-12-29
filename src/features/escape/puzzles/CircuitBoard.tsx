import { Check, RotateCw, Zap } from 'lucide-react';
import { ports, readCircuit, type CircuitSpec } from './circuit';
import { useText } from '../../../i18n/index';

export function CircuitBoard({ board, turns, onRotate }: {
  board: CircuitSpec;
  turns: number[];
  onRotate: (index: number) => void;
}) {
  const t = useText();
  const { tiles, connected, terminalLive, solved } = readCircuit(board, turns);
  return <div className="circuit-console">
    <div className="circuit-key"><span><Zap size={15} />{t('Source')}</span><span className={terminalLive ? 'terminal-live' : ''}><span />{t('Terminal')}</span></div>
    <div className="circuit-grid" role="group" aria-label={t('Circuit tiles')} style={{ gridTemplateColumns: 'repeat(' + board.size + ', minmax(0, 1fr))' }}>
      {tiles.map((mask, index) => {
        const live = connected.has(index);
        const source = index === board.source.tile;
        const terminal = index === board.terminal.tile;
        const row = Math.floor(index / board.size) + 1;
        const column = index % board.size + 1;
        const openings = ports.filter(({ bit }) => mask & bit).map(({ name }) => t(name)).join(', ');
        return <button
          type="button" key={index} data-silent disabled={solved}
          data-tile={index} data-live={live} data-source={source} data-terminal={terminal}
          aria-label={t('Tile {row}, {column}: {ports}', { row, column, ports: openings })}
          onClick={() => onRotate(index)}
        >
          <span className="circuit-trace" aria-hidden="true">
            {ports.map(({ bit, name }) => Boolean(mask & bit) && <i className={'trace-' + name.toLowerCase()} key={name} />)}
            <i className="trace-joint" />
          </span>
          {source && <Zap className="circuit-port source-port" size={13} aria-hidden="true" />}
          {terminal && <span className={'circuit-port terminal-port' + (terminalLive ? ' terminal-live' : '')} aria-hidden="true" />}
        </button>;
      })}
    </div>
    <p className="circuit-status" role="status">
      {solved ? <><Check size={16} /> {t('Circuit complete. Vault keypad powered.')}</>
        : <><RotateCw size={15} /> {t('{connected} of {total} tiles connected', { connected: connected.size, total: tiles.length })}</>}
    </p>
  </div>;
}

