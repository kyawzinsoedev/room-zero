import { Maximize, Minimize, PanelTop, Pause, ScanLine } from 'lucide-react';
import type { ReactNode } from 'react';
import { useText } from '../../i18n';
import type { GameplayView } from '../../storage/settings';

export function TopHUD({ brand, title, subtitle, detail, actions, view, fullscreen, onFullscreen, onView, onPause }: {
  brand: ReactNode;
  title: string;
  subtitle: string;
  detail?: ReactNode;
  actions?: ReactNode;
  view: GameplayView;
  fullscreen: boolean;
  onFullscreen: () => void;
  onView: () => void;
  onPause: () => void;
}) {
  const t = useText();
  const immersive = view === 'immersive';
  return (
    <header className="topbar gameplay-hud">
      <div className="wide topbar-inner">
        <div className="wordmark">{brand}</div>
        <div className="hud-room"><span>{subtitle}</span><strong>{title}</strong></div>
        <div className="hud-detail">{detail}</div>
        <div className="top-actions">
          <div className="hud-mode-actions">{actions}</div>
          <button type="button" className="quiet-button view-switch" aria-label={t(immersive ? 'Switch to Classic View' : 'Switch to Immersive View')} onClick={onView}>
            {immersive ? <ScanLine size={17} aria-hidden /> : <PanelTop size={17} aria-hidden />}
            <span>{t(immersive ? 'Immersive View' : 'Classic View')}</span>
          </button>
          <button type="button" className="quiet-button hud-icon" aria-label={t(fullscreen ? 'Exit fullscreen' : 'Enter fullscreen')}
            title={t(fullscreen ? 'Exit fullscreen' : 'Enter fullscreen')} onClick={onFullscreen}>
            {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
          <button type="button" className="quiet-button pause-button hud-icon" aria-label={t('Pause game')} title={t('Pause game')} onClick={onPause}><Pause size={17} /></button>
        </div>
      </div>
    </header>
  );
}
