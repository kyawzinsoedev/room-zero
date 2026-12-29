import { useRef, useState, type ReactNode } from 'react';
import { useText } from '../i18n';
import { useFullscreen } from '../shared/hooks/useFullscreen';
import { ActionToolbar, type ToolbarAction } from '../shared/ui/ActionToolbar';
import { BottomSheet } from '../shared/ui/BottomSheet';
import { TopHUD } from '../shared/ui/TopHUD';
import type { Settings } from '../storage/settings';
import '../shared/theme/gameplay.css';

export function GameLayout({ mode, brand, title, subtitle, summary, detail, actions, tools, scene, panels, settings, onSettings, onPause, children }: {
  mode: 'escape' | 'detective';
  brand: ReactNode;
  title: string;
  subtitle: string;
  summary: string;
  detail?: ReactNode;
  actions?: ReactNode;
  tools: ToolbarAction[];
  scene: ReactNode;
  panels: ReactNode;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onPause: () => void;
  children: ReactNode;
}) {
  const t = useText();
  const host = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(host);
  const [showPanels, setShowPanels] = useState(false);
  const immersive = settings.view === 'immersive';
  function switchView() {
    setShowPanels(false);
    onSettings({ ...settings, view: immersive ? 'classic' : 'immersive' });
  }
  return (
    <div ref={host} className={'game-screen gameplay-shell screen-entry' + (mode === 'detective' ? ' detective-game' : '')}
      data-game-view={settings.view}>
      <TopHUD brand={brand} title={title} subtitle={subtitle} detail={immersive ? detail : undefined} view={settings.view}
        actions={actions} onPause={onPause} onView={switchView} fullscreen={fullscreen.active} onFullscreen={fullscreen.toggle} />
      <main className="wide main gameplay-main">
        <div className="level-header">
          <div>
            <div className="level-kicker"><span />{subtitle}</div>
            <h1>{title}</h1>
            <p>{summary}</p>
          </div>
          {!immersive && detail}
        </div>
        <div className="game-layout">
          <div className="gameplay-scene">
            {scene}
            <ActionToolbar actions={tools} immersive={immersive} markers={settings.markers}
              onMarkers={() => onSettings({ ...settings, markers: !settings.markers })} onPanels={() => setShowPanels(true)} />
          </div>
          <aside className="side gameplay-sidebar">{panels}</aside>
        </div>
      </main>
      {fullscreen.unavailable && <p className="fullscreen-message" role="status">{t('Fullscreen is unavailable in this browser.')}</p>}
      {immersive && showPanels && <BottomSheet title={t('Game panels')} onClose={() => setShowPanels(false)}>{panels}</BottomSheet>}
      {children}
    </div>
  );
}
