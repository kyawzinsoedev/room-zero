import { clamp, read, record, write } from './localJson';

export type Quality = 'low' | 'medium' | 'high';
export type Language = 'en' | 'my';
export type GameplayView = 'classic' | 'immersive';
export type Settings = {
  volume: number;
  muted: boolean;
  quality: Quality;
  sensitivity: number;
  hints: boolean;
  language: Language;
  view: GameplayView;
  markers: boolean;
};

const settingsKey = 'room-escape-settings';
export const defaults: Settings = { volume: 60, muted: false, quality: 'medium', sensitivity: 100, hints: true, language: 'en', view: 'classic', markers: true };

export function loadSettings(): Settings {
  const saved = record(read(settingsKey));
  return {
    volume: clamp(saved.volume, 0, 100, defaults.volume),
    muted: saved.muted === true,
    quality: saved.quality === 'low' || saved.quality === 'high' ? saved.quality : 'medium',
    sensitivity: clamp(saved.sensitivity, 40, 180, defaults.sensitivity),
    hints: saved.hints !== false,
    view: saved.view === 'immersive' ? 'immersive' : 'classic',
    markers: saved.markers !== false,
    language: saved.language === 'my' ? 'my' : 'en',
  };
}
export const storeSettings = (settings: Settings) => write(settingsKey, settings);

