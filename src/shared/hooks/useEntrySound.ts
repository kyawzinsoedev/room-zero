import { useEffect } from 'react';
import { audio } from '../../engine/audio/audio';

export function useEntrySound(started: boolean, attempt: number) {
  useEffect(() => {
    if (!started) return;
    audio.playEntry();
    return () => audio.stopEntry();
  }, [started, attempt]);
}
