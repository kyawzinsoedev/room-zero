import { ChevronDown, ChevronUp, Eye, EyeOff, Layers } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useText } from '../../i18n';

export type ToolbarAction = { label: string; icon: ReactNode; onClick: () => void };

export function ActionToolbar({ actions, immersive, markers, onMarkers, onPanels }: {
  actions: ToolbarAction[];
  immersive: boolean;
  markers: boolean;
  onMarkers: () => void;
  onPanels: () => void;
}) {
  const t = useText();
  const [collapsed, setCollapsed] = useState(false);
  return <nav className="action-toolbar" aria-label={t('Gameplay tools')}>
    {immersive && <button type="button" className="quiet-button toolbar-collapse" aria-expanded={!collapsed}
      aria-label={t(collapsed ? 'Expand toolbar' : 'Collapse toolbar')} onClick={() => setCollapsed(!collapsed)}>
      {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      {t('Tools')}
    </button>}
    <div className="toolbar-items" hidden={immersive && collapsed}>
      {actions.map(({ label, icon, onClick }) => <button type="button" key={label} className="quiet-button toolbar-action" onClick={onClick}>
        {icon}<span>{t(label)}</span>
      </button>)}
      {immersive && <button type="button" className="quiet-button toolbar-action" onClick={onPanels}>
        <Layers size={17} /><span>{t('Panels')}</span>
      </button>}
      <button type="button" className="quiet-button toolbar-action marker-toggle"
        aria-label={t('Object markers')} aria-pressed={markers} onClick={onMarkers}>
        {markers ? <Eye size={17} /> : <EyeOff size={17} />}<span>{t('Markers')}</span>
      </button>
    </div>
  </nav>;
}
