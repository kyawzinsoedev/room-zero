export const ports = [
  { bit: 1, opposite: 4, row: -1, col: 0, name: 'North' },
  { bit: 2, opposite: 8, row: 0, col: 1, name: 'East' },
  { bit: 4, opposite: 1, row: 1, col: 0, name: 'South' },
  { bit: 8, opposite: 2, row: 0, col: -1, name: 'West' },
] as const;

export type CircuitSpec = {
  size: number;
  tiles: number[];
  source: { tile: number; port: number };
  terminal: { tile: number; port: number };
  flag: string;
};

export function rotateTile(mask: number, turns: number) {
  const steps = turns % 4;
  return ((mask << steps) | (mask >>> (4 - steps))) & 15;
}

export function neighbor(size: number, index: number, port: (typeof ports)[number]) {
  const row = Math.floor(index / size) + port.row;
  const col = index % size + port.col;
  return row >= 0 && col >= 0 && row < size && col < size ? row * size + col : -1;
}

export function readCircuit(board: CircuitSpec, turns: readonly number[]) {
  const tiles = board.tiles.map((mask, index) => rotateTile(mask, turns[index] ?? 0));
  const connected = new Set<number>();
  const open: number[] = [];
  let leaks = false;

  if (tiles[board.source.tile] & board.source.port) {
    connected.add(board.source.tile);
    open.push(board.source.tile);
  }

  while (open.length) {
    const index = open.pop()!;
    for (const port of ports) {
      if (!(tiles[index] & port.bit)) continue;
      const next = neighbor(board.size, index, port);
      if (next === -1) {
        const source = index === board.source.tile && port.bit === board.source.port;
        const terminal = index === board.terminal.tile && port.bit === board.terminal.port;
        if (!source && !terminal) leaks = true;
      } else if (!(tiles[next] & port.opposite)) {
        leaks = true;
      } else if (!connected.has(next)) {
        connected.add(next);
        open.push(next);
      }
    }
  }

  const terminalLive = connected.has(board.terminal.tile) && Boolean(tiles[board.terminal.tile] & board.terminal.port);
  return { tiles, connected, terminalLive, solved: terminalLive && !leaks && connected.size === tiles.length };
}
